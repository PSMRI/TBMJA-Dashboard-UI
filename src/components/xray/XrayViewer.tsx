"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { synthesisePixels, applyWindow } from "@/lib/xray/renderSynthetic";
import { loadPixels, type LoadedPixels } from "@/lib/xray/loadPixels";
import type { XrayStudy } from "@/types/beneficiary";

const SIZE = 512;
/** Slider limits that suit the synthetic sample; a real file sets its own from its pixel range. */
const SAMPLE_RANGE = { centre: [-900, 400, 10], width: [200, 3000, 50] } as const;

/**
 * DICOM-style viewer. The controls are real DICOM semantics — window centre and
 * width operate on pixel intensities, not CSS brightness — so when genuine
 * 12-bit pixel data arrives the same controls keep working on it.
 *
 * Pixel data comes from study.source, which is the ONLY place integration
 * touches: add a branch for `dicom` (cornerstone) or `image` (signed URL) and
 * nothing else in this component changes.
 */
export function XrayViewer({ study, onRetry }: { study: XrayStudy; /** Fetches the record again, which returns fresh file links. */ onRetry?: () => unknown }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [centre, setCentre] = useState(study.windowCenter);
  const [width, setWidth] = useState(study.windowWidth);
  const [invert, setInvert] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showAi, setShowAi] = useState(true);
  const [showHeat, setShowHeat] = useState(false);
  const [heatFailed, setHeatFailed] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const suggestive = study.findings.some((f) => f.score >= 0.5);
  // Scores arrive without a position; only findings that carry a box can be drawn over the picture.
  const boxed = study.findings.filter((f) => f.box && f.score >= 0.5);
  const heatmap = study.heatmapUrl && heatFailed !== study.heatmapUrl ? study.heatmapUrl : null;
  const { source } = study;
  const link = source.kind === "synthetic" ? null : source.url;
  const kind = source.kind;

  // A real file: loading, ready or failed. `link` identifies the request so a new record never shows the old picture.
  const [file, setFile] = useState<{ link: string; image?: LoadedPixels; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!link || kind === "synthetic") return;
    let current = true;
    loadPixels(kind, link).then(
      (image) => { if (!current) return; setFile({ link, image }); setCentre(image.windowCenter); setWidth(image.windowWidth); setInvert(image.invert); },
      (error) => { if (current) setFile({ link, error: error instanceof Error ? error.message : "The image could not be loaded." }); },
    );
    return () => { current = false; };
  }, [kind, link, attempt]);
  const loaded = link && file?.link === link ? file : null;
  const image = loaded?.image;

  const pixels = useMemo(() => {
    if (study.source.kind === "synthetic") return synthesisePixels(SIZE, study.source.seed, suggestive);
    return image?.pixels ?? null;
  }, [study.source, suggestive, image]);
  const columns = image?.width ?? SIZE;
  const rows = image?.height ?? SIZE;
  // The file's own window defaults must stay reachable, so the bounds include them.
  const step = image ? Math.max((image.max - image.min) / 200, 1) : 1;
  const range = image
    ? { centre: [Math.min(image.min, image.windowCenter), Math.max(image.max, image.windowCenter), step], width: [1, Math.max(image.max - image.min, image.windowWidth, 1), step] }
    : SAMPLE_RANGE;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !pixels) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.putImageData(applyWindow(pixels, columns, centre, width, invert), 0, 0);

    if (study.source.kind !== "synthetic") return;
    // Watermark on the pixels themselves, so it survives a screenshot.
    ctx.save();
    ctx.font = "600 13px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,120,90,0.9)";
    ctx.textAlign = "center";
    ctx.fillText("SYNTHETIC SAMPLE - NOT A PATIENT RADIOGRAPH", SIZE / 2, SIZE - 14);
    ctx.restore();
  }, [pixels, columns, centre, width, invert, study.source.kind]);

  const reset = () => {
    setCentre(image?.windowCenter ?? study.windowCenter);
    setWidth(image?.windowWidth ?? study.windowWidth);
    setInvert(image?.invert ?? false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };
  // File links expire, so Retry first asks for the record again (new links), then loads whatever link it now has.
  const retry = async () => { setFile(null); await onRetry?.(); setAttempt((n) => n + 1); };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div>
        <div
          className="relative overflow-hidden rounded-lg border border-line bg-black"
          style={{ aspectRatio: "1 / 1" }}
          onMouseDown={(e) => { drag.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }; }}
          onMouseMove={(e) => {
            if (!drag.current) return;
            setPan({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y });
          }}
          onMouseUp={() => { drag.current = null; }}
          onMouseLeave={() => { drag.current = null; }}
        >
          <div
            className="absolute inset-0"
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
          >
            <canvas ref={canvasRef} width={columns} height={rows} className="h-full w-full object-contain" />

            {showAi && boxed.map((f) => f.box && (
              <div
                key={f.label}
                className="absolute border-2 border-[#eb6834]"
                style={{
                  left: `${f.box[0] * 100}%`, top: `${f.box[1] * 100}%`,
                  width: `${f.box[2] * 100}%`, height: `${f.box[3] * 100}%`,
                }}
              >
                <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-[#eb6834] px-1 text-[10px] font-semibold text-white">
                  {f.label} {(f.score * 100).toFixed(0)}%
                </span>
              </div>
            ))}

            {showHeat && heatmap && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={heatmap} alt="AI heat-map" onError={() => setHeatFailed(heatmap)} className="absolute inset-0 h-full w-full object-contain" />
            )}
          </div>

          {link && !image && (
            <div className="absolute inset-0 grid place-items-center px-4 text-center text-[12px] text-white/80">
              {loaded?.error ? <span>{loaded.error} <button onClick={retry} className="font-medium underline">Retry</button></span> : "Loading image…"}
            </div>
          )}
          <div className="pointer-events-none absolute left-2 top-2 font-mono text-[10px] leading-4 text-white/70">
            <div>{[study.modality, study.bodyPart, study.viewPosition].filter((part) => part !== "—").join(" · ")}</div>
            <div>{[study.kvp, study.exposure].filter((part) => part !== "—").join(" · ")}</div>
          </div>
          <div className="pointer-events-none absolute right-2 top-2 text-right font-mono text-[10px] leading-4 text-white/70">
            <div>W {Math.round(width)} / C {Math.round(centre)}</div>
            <div>Zoom {zoom.toFixed(1)}x</div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11.5px]">
          <label className="flex items-center gap-2 text-ink-3">
            Window width
            <input type="range" min={range.width[0]} max={range.width[1]} step={range.width[2]} value={width}
              aria-label="Window width"
              onChange={(e) => setWidth(Number(e.target.value))} className="w-28" />
          </label>
          <label className="flex items-center gap-2 text-ink-3">
            Window centre
            <input type="range" min={range.centre[0]} max={range.centre[1]} step={range.centre[2]} value={centre}
              aria-label="Window centre"
              onChange={(e) => setCentre(Number(e.target.value))} className="w-28" />
          </label>
          <label className="flex items-center gap-2 text-ink-3">
            Zoom
            <input type="range" min={1} max={4} step={0.1} value={zoom}
              aria-label="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))} className="w-20" />
          </label>
          <Toggle on={invert} onClick={() => setInvert((v) => !v)}>Invert</Toggle>
          {study.findings.some((f) => f.box) && <Toggle on={showAi} onClick={() => setShowAi((v) => !v)}>AI findings</Toggle>}
          {heatmap && <Toggle on={showHeat} onClick={() => setShowHeat((v) => !v)}>AI heat-map</Toggle>}
          <button onClick={reset} className="font-medium text-primary hover:underline">Reset</button>
        </div>
      </div>

      <div className="space-y-3 text-[12px]">
        <Meta title="Study">
          <Row k="Study UID" v={study.studyId} mono />
          <Row k="Series UID" v={study.seriesId} mono />
          <Row k="Instance" v={study.instanceId} mono />
          <Row k="Acquired" v={study.acquiredAt} />
        </Meta>

        <Meta title="Radiologist read">
          <p className="text-ink-2">{study.radiologistRead}</p>
        </Meta>

        {study.findings.length > 0 && <Meta title={study.aiVersion === "—" ? "AI result" : `AI result · ${study.aiVersion}`}>
          {study.aiSummary && <p className="pb-1 font-medium text-ink-2">{study.aiSummary}</p>}
          {study.findings.map((f) => (
            <div key={f.label} className="flex items-center justify-between gap-2 py-0.5">
              <span className="text-ink-2">{f.label}</span>
              <span className="flex items-center gap-2">
                <span className="block h-1.5 w-16 rounded-full bg-base">
                  <span
                    className={clsx("block h-full rounded-full", f.score >= 0.5 ? "bg-bad" : "bg-wait")}
                    style={{ width: `${f.score * 100}%` }}
                  />
                </span>
                <span className={clsx("w-9 text-right tnum", f.score >= 0.5 ? "font-semibold text-bad" : "text-ink-3")}>
                  {(f.score * 100).toFixed(0)}%
                </span>
              </span>
            </div>
          ))}
        </Meta>}
      </div>
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={clsx(
        "rounded-md border px-2 py-0.5 font-medium transition-colors",
        on ? "border-primary bg-primary text-white" : "border-line bg-panel text-ink-2 hover:border-primary/50"
      )}
    >
      {children}
    </button>
  );
}

function Meta({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line-soft bg-base/40 px-3 py-2">
      <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-ink-3">{title}</div>
      {children}
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2 py-0.5">
      <span className="shrink-0 text-ink-3">{k}</span>
      <span className={clsx("truncate text-right text-ink-2", mono && "font-mono text-[10.5px]")} title={v}>{v}</span>
    </div>
  );
}
