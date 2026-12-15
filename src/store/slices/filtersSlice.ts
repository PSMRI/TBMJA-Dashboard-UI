import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  ALL_VILLAGES, INITIAL_FILTERS, type DateBasis, type Filters, type Period, type SelectedGeography,
} from "@/types/filters";
import type { Scope } from "@/types/session";
import { selectGeography } from "@/lib/programme/geography";

const filtersSlice = createSlice({
  name: "filters",
  initialState: INITIAL_FILTERS,
  reducers: {
    setPeriod: (state, action: PayloadAction<Period>) => {
      state.period = action.payload;
      if (action.payload !== "Custom") { state.from = undefined; state.to = undefined; }
    },
    setCustomRange: (state, action: PayloadAction<{ from: string; to: string }>) => {
      state.period = "Custom";
      state.from = action.payload.from;
      state.to = action.payload.to;
    },
    setDateBasis: (state, action: PayloadAction<DateBasis>) => { state.dateBasis = action.payload; },
    setCampStatus: (state, action: PayloadAction<string>) => {
      state.campStatus = action.payload;
      // A village already selected may not have the new status, which would
      // leave an impossible combination and an empty screen. Clear it.
      state.village = ALL_VILLAGES;
    },

    // DB-01: changing a level resets everything below it, so an impossible
    // combination can never be selected.
    setState: (state, action: PayloadAction<string>) => {
      selectGeography(state, "state", action.payload);
    },
    setDistrict: (state, action: PayloadAction<string>) => {
      selectGeography(state, "district", action.payload);
    },
    setBlock: (state, action: PayloadAction<string>) => {
      selectGeography(state, "block", action.payload);
    },
    setPhi: (state, action: PayloadAction<string>) => {
      selectGeography(state, "phi", action.payload);
    },
    setVillage: (state, action: PayloadAction<string>) => { selectGeography(state, "village", action.payload); },
    setTeam: (state, action: PayloadAction<string>) => { selectGeography(state, "team", action.payload); },

    resetFilters: () => INITIAL_FILTERS,

    /** Accept the server's resolved parents/defaults only for the current query. */
    reconcileGeography: (state, action: PayloadAction<SelectedGeography>) => {
      Object.assign(state, action.payload);
    },

    /** DB-02: pins the filters a role has no choice about. */
    applyScope: (state, action: PayloadAction<Scope>) => {
      const s = action.payload;
      if (s.state) state.state = s.state;
      if (s.district) state.district = s.district;
      if (s.block) state.block = s.block;
      if (s.phi) state.phi = s.phi;
      if (s.village) state.village = s.village;
      if (s.team) state.team = s.team;
    },
  },
});

export const {
  setPeriod, setCustomRange, setCampStatus, setDateBasis,
  setState, setDistrict, setBlock, setPhi, setVillage, setTeam,
  resetFilters, applyScope, reconcileGeography,
} = filtersSlice.actions;

export type { Filters };
export default filtersSlice.reducer;
