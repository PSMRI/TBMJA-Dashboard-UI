"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { loadProfile } from "@/store/slices/profileSlice";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { XrayViewer } from "@/components/xray/XrayViewer";
import type { ProfileGroup } from "@/types/beneficiary";

const TONE = {
  ok: "bg-ok-bg text-ok",
  warn: "bg-warn-bg text-[#9a6210]",
  bad: "bg-bad-bg text-bad",
  neutral: "bg-base text-ink-2",
};

export function ProfilePage({ id }: { id: string }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { data, status } = useAppSelector((s) => s.profile);
  const filters = useAppSelector((s) => s.filters);
  const session = useAppSelector((s) => s.auth.session);

  useEffect(() => {
    if (!session) return;
    dispatch(loadProfile({ id, filters, scope: session.scope }));
  }, [dispatch, id, filters, session]);

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load this beneficiary.</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading beneficiary…</div>;
  }

  return (
    <div className="space-y-4">
      {/* Sticky summary strip */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-line bg-panel px-4 py-3 shadow-[var(--shadow)]">
        <button onClick={() => router.push("/beneficiaries")} className="text-[12px] font-medium text-primary hover:underline">
          ← Beneficiaries
        </button>
        <div>
          <div className="text-[15px] font-semibold text-ink">{data.maskedName}</div>
          <div className="font-mono text-[11px] text-ink-3">{data.id}</div>
        </div>
        <div className="text-[12.5px] text-ink-2">{data.age} · {data.sex}</div>
        <div className="text-[12.5px] text-ink-2">{data.village}</div>
        <span className={clsx("rounded-md px-2 py-0.5 text-[11.5px] font-medium", TONE[data.caseTone])}>
          {data.caseStatus}
        </span>
        <span className="ml-auto flex items-center gap-1.5 text-[11.5px] text-ok">
          ✓ Consent captured {data.consent.capturedAt}
        </span>
      </div>

      <p className="text-[11px] text-ink-3">{data.path} · {data.consent.label}</p>

      {/* DB-25: the X-ray viewer sits with the rest of the record. */}
      {data.xray && (
        <Panel>
          <PanelHeader
            title="Chest X-ray"
            helper="Window, zoom and pan act on pixel values, as a DICOM viewer does"
          />
          <PanelBody>
            <XrayViewer study={data.xray} />
          </PanelBody>
          <PanelFooter sources={["TBMJA_Beneficiary_Profile", "qXR v4.0"]} />
        </Panel>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {data.groups.map((g) => <Group key={g.title} group={g} />)}
      </div>

      {/* DB-26 */}
      <Panel>
        <PanelHeader title="Record provenance" helper="Who captured this record, on what, and when it reached the central server" />
        <PanelBody>
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5 text-[12.5px]">
            <Field label="Captured by" value={data.provenance.capturedBy} />
            <Field label="Role" value={data.provenance.role} />
            <Field label="Device" value={data.provenance.device} mono />
            <Field label="Captured at" value={data.provenance.capturedAt} />
            <Field label="Synced at" value={data.provenance.syncedAt} />
          </div>
        </PanelBody>
        <PanelFooter sources={["TBMJA_Lastsyncdate"]} />
      </Panel>

      <p className="text-[11px] text-ink-3">
        The name and other identifiers are masked for every dashboard user, on screen and in
        exports. With live data, masking is applied on the server so an unmasked value never
        reaches the browser.
      </p>
    </div>
  );
}

function Group({ group }: { group: ProfileGroup }) {
  return (
    <Panel>
      <PanelHeader title={group.title} />
      <PanelBody>
        {group.unavailable ? (
          <p className="text-[12.5px] text-ink-3">— {group.unavailable}</p>
        ) : (
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 text-[12.5px]">
            {group.fields.map((f) => (
              <Field key={f.label} label={f.label} value={f.notCaptured ? `— ${f.notCaptured}` : f.value} masked={f.masked} muted={Boolean(f.notCaptured)} />
            ))}
          </div>
        )}
      </PanelBody>
    </Panel>
  );
}

function Field({
  label, value, masked, mono, muted,
}: { label: string; value: string; masked?: boolean; mono?: boolean; muted?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex items-center gap-1.5 text-[11px] text-ink-3">
        {label}
        {masked && <span className="rounded bg-base px-1 text-[9.5px] font-medium text-ink-3">masked</span>}
      </span>
      <span className={clsx("font-medium", mono && "font-mono text-[11.5px]", muted ? "text-ink-3" : "text-ink")}>
        {value || "—"}
      </span>
    </div>
  );
}
