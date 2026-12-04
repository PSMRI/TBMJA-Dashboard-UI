/**
 * Five-level geography, matching prototype v1.1:
 * State -> District -> Block/TU -> PHI -> Village, with one camp team per block.
 *
 * 3 states, 6 districts, 12 blocks, 24 PHIs, 96 villages, 12 camp teams.
 * The tree is built from GEO_DEF so adding a district never means editing
 * four parallel lists.
 */

export type GeoLevel = "state" | "district" | "block" | "phi" | "village" | "team";

export interface GeoNode {
  id: string;
  name: string;
  level: GeoLevel;
  state?: string;
  district?: string;
  block?: string;
  phi?: string;
  team?: string;
  /** Latitude/longitude, for the positive-cases map. */
  ll?: [number, number];
}

const GEO_DEF = [
  {
    name: "Maharashtra", code: "MH",
    districts: [
      { name: "Nandurbar", code: "NDB", ll: [21.37, 74.24] as [number, number], blocks: ["Navapur", "Shahada"] },
      { name: "Gadchiroli", code: "GDC", ll: [19.45, 80.0] as [number, number], blocks: ["Aheri", "Etapalli"] },
    ],
  },
  {
    name: "Rajasthan", code: "RJ",
    districts: [
      { name: "Banswara", code: "BSW", ll: [23.55, 74.44] as [number, number], blocks: ["Ghatol", "Kushalgarh"] },
      { name: "Dungarpur", code: "DGP", ll: [23.84, 73.71] as [number, number], blocks: ["Sagwara", "Aspur"] },
    ],
  },
  {
    name: "Bihar", code: "BR",
    districts: [
      { name: "Gaya", code: "GYA", ll: [24.79, 85.0] as [number, number], blocks: ["Sherghati", "Bodhgaya"] },
      { name: "Purnia", code: "PRN", ll: [25.78, 87.47] as [number, number], blocks: ["Dhamdaha", "Banmankhi"] },
    ],
  },
];

const PHI_POOL = [
  "Khandbara", "Visarwadi", "Mhasawad", "Prakasha", "Kamlapur", "Jimalgatta",
  "Gatta", "Kasansur", "Chhinch", "Ganoda", "Sajjangarh", "Mohkampura",
  "Jetana", "Obri", "Bhiluda", "Punali", "Amas", "Dumaria",
  "Mastipur", "Barachatti", "Bhawanipur", "Rupauli", "Sarsi", "Kajha",
];

const VILLAGE_PREFIX = ["Bor", "Khar", "Pim", "Kel", "Amb", "Sav", "Dev", "Ran", "Mal", "Jam",
                        "Sir", "Nag", "Kus", "Bel", "Hat", "Gor", "Tem", "Dhan", "Sal", "Mor"];
const VILLAGE_SUFFIX = ["pada", "wadi", "gaon", "khed", "pur", "ali", "tola", "khera", "dih", "sar"];

/** 96 distinct village names, generated in a fixed order (never random). */
function villageNames(): string[] {
  const out: string[] = [];
  for (const s of VILLAGE_SUFFIX) {
    for (const p of VILLAGE_PREFIX) {
      out.push(p + s);
      if (out.length === 96) return out;
    }
  }
  return out;
}

export const STATES: GeoNode[] = [];
export const DISTRICTS: GeoNode[] = [];
export const BLOCKS: GeoNode[] = [];
export const PHIS: GeoNode[] = [];
export const VILLAGES: GeoNode[] = [];
export const TEAMS: GeoNode[] = [];

{
  const phiNames = [...PHI_POOL];
  const vNames = villageNames();
  let vIndex = 0;

  for (const s of GEO_DEF) {
    STATES.push({ id: s.code, name: s.name, level: "state" });

    for (const d of s.districts) {
      DISTRICTS.push({ id: d.code, name: d.name, level: "district", state: s.code, ll: d.ll });

      d.blocks.forEach((blockName, bi) => {
        const blockId = `${d.code}-B${bi + 1}`;
        const teamId = `CT-${d.code}-0${bi + 1}`;

        BLOCKS.push({ id: blockId, name: `${blockName} TU`, level: "block", state: s.code, district: d.code });
        TEAMS.push({ id: teamId, name: teamId, level: "team", state: s.code, district: d.code, block: blockId });

        for (let p = 0; p < 2; p++) {
          const phiId = `${blockId}-P${p + 1}`;
          PHIS.push({
            id: phiId, name: `PHC ${phiNames.shift()}`, level: "phi",
            state: s.code, district: d.code, block: blockId,
          });

          for (let v = 0; v < 4; v++) {
            // Spread villages deterministically around the district centre.
            const jitter = (n: number) => ((n * 37) % 50) / 100 - 0.25;
            VILLAGES.push({
              id: `${phiId}-V${v + 1}`,
              name: vNames[vIndex],
              level: "village",
              state: s.code, district: d.code, block: blockId, phi: phiId, team: teamId,
              ll: [d.ll[0] + jitter(vIndex + 1), d.ll[1] + jitter(vIndex + 7)],
            });
            vIndex++;
          }
        }
      });
    }
  }
}

/** Every node by id, for cheap lookups when resolving scope. */
export const GEO_BY_ID: Record<string, GeoNode> = Object.fromEntries(
  [...STATES, ...DISTRICTS, ...BLOCKS, ...PHIS, ...VILLAGES, ...TEAMS].map((n) => [n.id, n])
);

export function stateName(id: string) { return GEO_BY_ID[id]?.name ?? id; }
