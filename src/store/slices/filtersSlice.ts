import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  ALL_BLOCKS, ALL_CAMP_STATUS, ALL_DISTRICTS, ALL_PHIS, ALL_STATES, ALL_TEAMS, ALL_VILLAGES,
  INITIAL_FILTERS, type Filters, type Period,
} from "@/types/filters";
import type { Scope } from "@/types/session";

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
    setCampStatus: (state, action: PayloadAction<string>) => {
      state.campStatus = action.payload;
      // A village already selected may not have the new status, which would
      // leave an impossible combination and an empty screen. Clear it.
      state.village = ALL_VILLAGES;
    },

    // DB-01: changing a level resets everything below it, so an impossible
    // combination can never be selected.
    setState: (state, action: PayloadAction<string>) => {
      state.state = action.payload;
      state.district = ALL_DISTRICTS; state.block = ALL_BLOCKS;
      state.phi = ALL_PHIS; state.village = ALL_VILLAGES; state.team = ALL_TEAMS;
    },
    setDistrict: (state, action: PayloadAction<string>) => {
      state.district = action.payload;
      state.block = ALL_BLOCKS; state.phi = ALL_PHIS;
      state.village = ALL_VILLAGES; state.team = ALL_TEAMS;
    },
    setBlock: (state, action: PayloadAction<string>) => {
      state.block = action.payload;
      state.phi = ALL_PHIS; state.village = ALL_VILLAGES; state.team = ALL_TEAMS;
    },
    setPhi: (state, action: PayloadAction<string>) => {
      state.phi = action.payload;
      state.village = ALL_VILLAGES;
    },
    setVillage: (state, action: PayloadAction<string>) => { state.village = action.payload; },
    setTeam: (state, action: PayloadAction<string>) => { state.team = action.payload; },

    resetFilters: () => INITIAL_FILTERS,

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
  setPeriod, setCustomRange, setCampStatus,
  setState, setDistrict, setBlock, setPhi, setVillage, setTeam,
  resetFilters, applyScope,
} = filtersSlice.actions;

export type { Filters };
export default filtersSlice.reducer;
