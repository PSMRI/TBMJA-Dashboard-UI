import { selectDistricts } from "./legacyRows";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { TeamsData, TeamStatusRow, UserRow } from "@/types/teams";

const ROLES = [
  "Block Team Lead",
  "Registration Officer",
  "Nurse",
  "Lab Technician",
  "X-ray Technician",
  "Counselling Officer",
];

const GIVEN = ["Ramesh", "Sunita", "Anil", "Pooja", "Mahesh", "Kavita", "Dinesh", "Rekha", "Vijay", "Sarita"];
const FAMILY = ["Netam", "Kashyap", "Markam", "Bhagat", "Oraon", "Munda", "Nag", "Sahu", "Patel", "Minz"];

/** Teams that have not synced recently sit at the top, longest gap first. */
export function deriveTeams(filters: Filters, scope: Scope): TeamsData {
  const districts = selectDistricts(filters, scope);

  const teams = districts.flatMap((district, di) =>
    district.tus.map((tu, ti) => {
      const index = di * 4 + ti;
      // A small, deterministic minority are stale.
      const daysSinceSync = index % 7 === 0 ? 2.8 - (index % 3) * 0.4 : index % 5 === 0 ? 1.2 : 0.3;
      const screened = Math.round(district.screened / district.tus.length);
      const flags = index % 6 === 0 ? (index % 12 === 0 ? 3 : 1) : 0;
      return {
        team: `${tu} Block Team`,
        tuDistrict: `${tu} · ${district.district}`,
        lastSync: daysSinceSync > 1 ? `22 Nov, 14:30` : `25 Nov, 0${(index % 6) + 3}:15`,
        daysSinceSync,
        lastFieldDay: daysSinceSync > 1 ? "21 Nov" : "25 Nov",
        fieldDays: 30 + (index % 9),
        screened,
        dataChecks: flags === 0 ? "No flags" : `${flags} flag${flags > 1 ? "s" : ""}`,
        checksClean: flags === 0,
      } satisfies TeamStatusRow;
    })
  );

  const sorted = [...teams].sort((a, b) => b.daysSinceSync - a.daysSinceSync);

  const users: UserRow[] = districts.flatMap((district, di) =>
    district.tus.flatMap((tu, ti) =>
      ROLES.slice(0, 3).map((role, ri) => {
        const seed = di * 19 + ti * 7 + ri;
        const given = GIVEN[seed % GIVEN.length];
        const family = FAMILY[(seed * 3) % FAMILY.length];
        return {
          name: `${given} ${family}`,
          employeeId: `PSMRI-${district.district.slice(0, 3).toUpperCase()}-${String(seed).padStart(4, "0")}`,
          username: `${given.toLowerCase()}.${family.toLowerCase()}${seed % 10}`,
          role,
          blockDistrict: `${tu} · ${district.district}`,
          maskedContact: `******${String(2000 + (seed * 137) % 7999)}`,
          active: seed % 11 !== 0,
        };
      })
    )
  );

  return {
    notSynced: teams.filter((t) => t.daysSinceSync >= 1).length,
    totalTeams: teams.length,
    villagesWithData: districts.reduce((t, r) => t + r.villages, 0),
    syncBars: sorted.slice(0, 12).map((t) => ({
      team: t.team.replace(" Block Team", ""),
      daysSinceSync: Number(t.daysSinceSync.toFixed(1)),
    })),
    teamStatus: sorted,
    roles: ROLES,
    inactiveUsers: users.filter((u) => !u.active).length,
    totalUsers: users.length,
    users,
  };
}
