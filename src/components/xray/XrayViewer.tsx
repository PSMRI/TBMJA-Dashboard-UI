"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { synthesisePixels, applyWindow } from "@/lib/xray/renderSynthetic";
import type { XrayStudy } from "@/types/beneficiary";

const SIZE = 512;

/**
 * DICOM-style viewer. The controls are real DICOM semantics — window centre and
 * width operate on pixel intensities, not CSS brightness — so when genuine
 * 12-bit pixel data arrives the same controls keep working on it.
 *
 * Pixel data comes from study.source, which is the ONLY place integration
 * touches: add a branch for `dicom` (cornerstone) or `image` (signed URL) and
 * nothing else in this component changes.
 */
export function XrayViewer({ study }: { study: XrayStudy }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [centre, setCentre] = useState(study.windowCenter);
  const [width, setWidth] = useState(study.windowWidth);
  const [invert, setInvert] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showAi, setShowAi] = useState(true);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const suggestive = study.findings.some((f) => f.score >= 0.5);

  const pixels = useMemo(() => {
    if (study.source.kind !== "synthetic") return null;
    return synthesisePixels(SIZE, study.source.seed, suggestive);
  }, [study.source, suggestive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !pixels) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.putImageData(applyWindow(pixels, SIZE, centre, width, invert), 0, 0);

    // Watermark on the pixels themselves, so it survives a screenshot.
    ctx.save();
    ctx.font = "600 13px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,120,90,0.9)";
    ctx.textAlign = "center";
    ctx.fillText("SYNTHETIC SAMPLE - NOT A PATIENT RADIOGRAPH", SIZE / 2, SIZE - 14);
    ctx.restore();
  }, [pixels, centre, width, invert]);

  const reset = () => {
    setCentre(study.windowCenter);
    setWidth(study.windowWidth);
    setInvert(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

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
            <canvas ref={canvasRef} width={SIZE} height={SIZE} className="h-full w-full" />

            {showAi && study.findings.filter((f) => f.score >= 0.5).map((f) => (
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
          </div>

          <div className="pointer-events-none absolute left-2 top-2 font-mono text-[10px] leading-4 text-white/70">
            <div>{study.modality} · {study.bodyPart} · {study.viewPosition}</div>
            <div>{study.kvp} · {study.exposure}</div>
          </div>
          <div className="pointer-events-none absolute right-2 top-2 text-right font-mono text-[10px] leading-4 text-white/70">
            <div>W {Math.round(width)} / C {Math.round(centre)}</div>
            <div>Zoom {zoom.toFixed(1)}x</div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11.5px]">
          <label className="flex items-center gap-2 text-ink-3">
            Window width
            <input type="range" min={200} max={3000} step={50} value={width}
              aria-label="Window width"
              onChange={(e) => setWidth(Number(e.target.value))} className="w-28" />
          </label>
          <label className="flex items-center gap-2 text-ink-3">
            Window centre
            <input type="range" min={-900} max={400} step={10} value={centre}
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
          <Toggle on={showAi} onClick={() => setShowAi((v) => !v)}>AI findings</Toggle>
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

        <Meta title={`AI result · ${study.aiVersion}`}>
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
        </Meta>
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
