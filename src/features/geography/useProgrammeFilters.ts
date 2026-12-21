"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAppDispatch } from "@/lib/hooks/redux";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useGetFiltersQuery } from "@/lib/api/endpoints/filtersApi";
import { GEOGRAPHY_FIELDS } from "@/lib/programme/geography";
import { apiErrorMessage } from "@/lib/api/errors";
import { CAMP_STATUSES } from "@/lib/programme/campStatus";
import { applyScope, reconcileGeography, resetFilters, setBlock, setCampStatus, setCustomRange, setDateBasis, setDistrict, setPeriod, setPhi, setState, setTeam, setVillage } from "@/store/slices/filtersSlice";
import { filterProfileFor } from "@/lib/programme/filterProfiles";
import { ALL_CAMP_STATUS, DATE_BASES, type DateBasis } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { FilterBarProps } from "@/components/layout/FilterBar";
import type { GeographyOptions } from "@/lib/api/contracts/filters";

const EMPTY_OPTIONS: GeographyOptions = { states: [], districts: [], blocks: [], phis: [], villages: [], teams: [] };
const NATIONAL: Scope = { level: "national" };
const ACTIONS = { state: setState, district: setDistrict, block: setBlock, phi: setPhi, village: setVillage, team: setTeam };

export function useProgrammeFilters(): FilterBarProps {
  const dispatch = useAppDispatch();
  const query = useProgrammeQuery();
  const { filters, session, today } = query;
  const [showRange, setShowRange] = useState(false);
  const profile = filterProfileFor(usePathname());

  const result = useGetFiltersQuery(query.context, { skip: query.skip });
  const data = query.validationError ? undefined : result.currentData;
  const scope = session?.scope ?? NATIONAL;
  const options = data?.options ?? EMPTY_OPTIONS;
  const error = query.validationError ?? (result.isError ? apiErrorMessage(result.error) : null);

  useEffect(() => { if (data) dispatch(reconcileGeography(data.applied)); }, [data, dispatch]);

  const controls = GEOGRAPHY_FIELDS.map(({ field, all, label, optionsKey, parent }) => {
    const parentField = GEOGRAPHY_FIELDS.find((entry) => entry.field === parent);
    return {
      field, label, all, value: filters[field], options: options[optionsKey],
      locked: Boolean(scope[field]), selectedName: data?.names[field],
      visible: !parentField || filters[parentField.field] !== parentField.all,
    };
  });
  const select = (field: string, value: string) => { if (field in ACTIONS) dispatch(ACTIONS[field as keyof typeof ACTIONS](value)); };
  const breadcrumb = controls.filter((control) => control.field !== "team" && control.value !== control.all)
    .map((control) => control.selectedName ?? control.options.find((option) => option.id === control.value)?.name ?? control.value);

  return {
    controls, period: filters.period, periods: profile.periods, campStatus: filters.campStatus,
    dateBasis: profile.dateBasis ? { value: filters.dateBasis, options: DATE_BASES, onChange: (value) => dispatch(setDateBasis(value as DateBasis)) } : undefined,
    campStatuses: CAMP_STATUSES.map((value) => ({ id: value, name: value })), allCampStatuses: ALL_CAMP_STATUS,
    range: {
      visible: showRange || profile.rangeAlways, fixed: profile.rangeAlways,
      from: filters.from ?? data?.period.from ?? `${today.slice(0, 7)}-01`,
      to: filters.to ?? data?.period.to ?? today,
    },
    breadcrumb: breadcrumb.length ? breadcrumb : ["All states"],
    loading: result.isFetching, error,
    onChange: select,
    onPeriodChange: (period) => { dispatch(setPeriod(period)); setShowRange(false); },
    onCampStatusChange: (status) => { dispatch(setCampStatus(status)); },
    onRangeChange: (range) => { dispatch(setCustomRange(range)); },
    onToggleRange: () => setShowRange((value) => !value),
    onReset: () => { dispatch(resetFilters()); dispatch(applyScope(scope)); },
  };
}
