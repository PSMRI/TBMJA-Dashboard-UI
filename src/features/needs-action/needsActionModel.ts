import type { CampsData } from "@/lib/api/contracts/camps";
import type { FollowupCounts, FollowupData, FollowupList } from "@/lib/api/contracts/dashboard";
import type { NeedsActionData, NeedsActionQueue, SupportingList, SupportingListRow } from "@/types/needsAction";
import { formatIndianNumber } from "@/lib/utils/format";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SOURCE = "dashboard/followup";
const TOP_AREAS = 10;

/** The four work queues, in page order. `key` is the API list that fills each one. */
const QUEUES = [
  { key: "noTx", id: "diagnosed-not-on-treatment", title: "Diagnosed with TB, not on treatment", subtitle: "NTEP ACF benchmark ≥95% initiation · target 0 waiting", severity: "bad", detailHeader: "Basis" },
  { key: "noDrtbTx", id: "rr-mdr-not-started", title: "RR / MDR-TB not started on DR-TB treatment", subtitle: "Rifampicin resistance detected on TrueNat", severity: "bad", detailHeader: "Ni-kshay ID" },
  { key: "noNaat", id: "naat-pending", title: "Sputum collected, NAAT result not recorded", subtitle: "Specimen at the TU lab with no result against it", severity: "warn", detailHeader: "Specimen" },
  // The database holds no follow-up due dates, so this queue can never be filled.
  { key: "followupOverdue", id: "followup-overdue", title: "Treatment follow-up overdue", subtitle: "Scheduled follow-up date has passed", severity: "warn", detailHeader: "Phase", tracked: false },
] as const;

/** Panels that list districts, filled from the same API lists. */
const DISTRICT_PANELS = [
  { key: "noSputum", id: "sputum-not-collected", title: "Presumptive, sputum not collected", subtitle: "Presumptive TB with no specimen against them" },
  { key: "noCxr", id: "cxr-not-done", title: "Presumptive, chest X-ray not done", subtitle: "Screened but no CXR recorded" },
] as const;

/** The block-team panel, filled from the follow-up API's team backlog. */
const TEAM_PANEL = { id: "block-team-followup", title: "Follow-up list by block team", subtitle: "What each team lead needs to close", columns: ["Block team", "Awaiting treatment", "Open items"] } as const;

/** Filled from the camps API's stale team IDs, named from the camps list. */
const STALE_TEAMS_PANEL = { id: "teams-not-synced", title: "Block teams not synced", subtitle: "Their latest field days are missing from the central server", columns: ["Block team", "District", "Last sync"] } as const;

/** Filled from the camps API's `mopUpVillages`, which carries no district name. */
const MOPUP_PANEL = { id: "mopup-candidates", title: "Villages finished with screening coverage below 85%", subtitle: "Mop-up round candidates", columns: ["Village", "Screened of enumerated", "Coverage"] } as const;

const NOT_YET = "Not available from the API yet.";
const NOT_TRACKED = "Not tracked: the database holds no follow-up due dates.";
const NOT_SPLIT = "The split is not available for this selection.";
const dayLabel = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/** "0-7" → "0–7 d", "31+" → "31+ d": the API's band names, labelled as days. */
const bandLabel = (label: string) => `${label.replace("-", "–")} d`;

function queueFor(definition: (typeof QUEUES)[number], found: FollowupList | undefined): NeedsActionQueue {
  const { id, title, subtitle, severity, detailHeader } = definition;
  const base = { id, key: definition.key, title, subtitle, severity, detailHeader, count: found?.count ?? null, over14Days: found?.over14Days ?? null, sources: [SOURCE], rule: found?.rule ?? undefined };
  const ageing = found?.ageing?.map((band) => ({ label: bandLabel(band.label), count: band.count })) ?? [];
  if ("tracked" in definition) return { ...base, ageing, rows: [], unavailable: NOT_TRACKED, untracked: true };
  if (!found) return { ...base, ageing, rows: [], unavailable: NOT_YET };
  // The people behind a list are opened on the Beneficiaries page, not sent with the counts.
  if (!found.rows) {
    return {
      ...base, ageing, rows: [], unavailable: "The people in this list are on the Beneficiaries page.",
      ...(found.listOutcome ? { href: `/beneficiaries?outcome=${encodeURIComponent(found.listOutcome)}` } : {}),
    };
  }
  return {
    ...base, ageing, unavailable: undefined,
    rows: found.rows.map((person) => ({
      maskedName: person.name, beneficiaryId: person.id, age: person.age, sex: person.sex, village: person.village, team: person.team,
      since: dayLabel(person.since), waitingDays: person.waitingDays, detail: person.detail,
    })),
  };
}

/**
 * People waiting across the queues, for the tab badge. A total with a tracked queue missing would understate the
 * work, so it waits until every tracked queue has a count; a queue that can never have one does not hold it back.
 */
export function needsActionBadge(queues: NeedsActionQueue[]): number {
  const tracked = queues.filter((queue) => !queue.untracked);
  return tracked.length > 0 && tracked.every((queue) => queue.count !== null) ? tracked.reduce((sum, queue) => sum + (queue.count ?? 0), 0) : 0;
}

/** The follow-up API's lists, laid out as the Needs action page. Anything it does not send is marked unavailable. */
/** `camps` is optional: the panels it feeds read "not available" until the camps API answers. */
export function needsActionModel(data: FollowupData, camps?: (Pick<CampsData, "camps" | "sync" | "mopUpVillages"> & { summary?: Pick<CampsData["summary"], "mopUp"> }) | null): NeedsActionData {
  const mopUpVillages = camps?.mopUpVillages;
  const byKey = (key: string) => data.lists.find((entry) => entry.key === key);
  /** Areas with open items in one queue, largest first. */
  const topAreas = <T extends { name: string; counts: FollowupCounts }>(areas: T[], queue: keyof FollowupCounts) =>
    areas.flatMap((area) => (area.counts[queue] ?? 0) > 0 ? [{ area, n: area.counts[queue]! }] : []).sort((a, b) => b.n - a.n);

  const district = DISTRICT_PANELS.map((panel): SupportingList => {
    const found = byKey(panel.key);
    const areas = data.byDistrict ? topAreas(data.byDistrict, panel.key) : [];
    const share = (n: number) => found && found.count > 0 ? `${Math.round(n / found.count * 100)}%` : "—";
    return {
      id: panel.id, title: panel.title, columns: ["District", "Share of all", "People"], sources: [SOURCE], explainScope: "byDistrict",
      subtitle: found ? `${panel.subtitle} · ${formatIndianNumber(found.count)} people in all` : panel.subtitle,
      rows: areas.map(({ area, n }): SupportingListRow => ({ name: area.name, context: share(n), value: formatIndianNumber(n) })),
      unavailable: !found ? NOT_YET : data.byDistrict ? undefined : NOT_SPLIT,
    };
  });
  const teams = data.teamBacklog ? topAreas(data.teamBacklog, "noTx") : null;
  const teamPanel: SupportingList = {
    ...TEAM_PANEL, columns: [...TEAM_PANEL.columns], sources: [SOURCE], explainScope: "teamBacklog",
    rows: [...(data.teamBacklog ?? [])].filter((team) => (team.total ?? 0) > 0).sort((a, b) => (b.total ?? 0) - (a.total ?? 0)).slice(0, TOP_AREAS)
      .map((team): SupportingListRow => ({ name: team.name, context: formatIndianNumber(team.counts.noTx), value: formatIndianNumber(team.total) })),
    unavailable: data.teamBacklog ? undefined : NOT_SPLIT,
  };
  const staleIds = camps?.sync.staleTeamIds;
  const staleTeams: SupportingList = {
    ...STALE_TEAMS_PANEL, columns: [...STALE_TEAMS_PANEL.columns], sources: ["camps"],
    rows: (staleIds ?? []).map((id) => {
      const camp = camps?.camps.find((entry) => entry.selection.team === id);
      return { id, name: camp?.names.team ?? `Team ${id}`, district: camp?.names.district ?? "—", syncedAt: camp?.lastSyncAt ?? null };
    }).sort((a, b) => (a.syncedAt ?? "").localeCompare(b.syncedAt ?? ""))
      .map((team): SupportingListRow => ({ key: team.id, name: team.name, context: team.district, value: team.syncedAt ? `${dayLabel(team.syncedAt)}, ${team.syncedAt.slice(11, 16)}` : "Never" })),
    unavailable: !staleIds ? NOT_YET : staleIds.length === 0 ? `Every block team has synced within ${camps?.sync.staleHours ?? 24} h.` : undefined,
  };
  // The list says how many it holds; when the API counts more villages than it listed, say so rather than imply it is complete.
  const mopUpTotal = camps?.summary?.mopUp ?? null;
  const mopUpNote = mopUpVillages && mopUpVillages.length > 0
    ? ` · ${formatIndianNumber(mopUpVillages.length)} villages${mopUpTotal !== null && mopUpTotal > mopUpVillages.length ? ` listed of ${formatIndianNumber(mopUpTotal)}` : ""}` : "";
  const mopUp: SupportingList = {
    ...MOPUP_PANEL, columns: [...MOPUP_PANEL.columns], sources: ["camps"], subtitle: `${MOPUP_PANEL.subtitle}${mopUpNote}`,
    rows: [...(mopUpVillages ?? [])].sort((a, b) => (a.coverage ?? 0) - (b.coverage ?? 0))
      .map((village): SupportingListRow => ({ key: village.id, name: village.name, context: `${formatIndianNumber(village.screened)} of ${formatIndianNumber(village.enumerated)}`, value: village.coverage === null ? "—" : `${Math.round(village.coverage)}%` })),
    unavailable: !mopUpVillages ? NOT_YET : mopUpVillages.length === 0 ? "No finished villages below the threshold." : undefined,
  };
  return {
    queues: QUEUES.map((definition) => queueFor(definition, byKey(definition.key))),
    teamBacklog: (teams ?? []).slice(0, TOP_AREAS).map(({ area, n }) => ({ team: area.name, count: n })),
    supportingLists: [teamPanel, ...district, staleTeams, mopUp],
  };
}
