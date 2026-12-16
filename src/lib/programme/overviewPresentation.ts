// Presentation metadata copied from the existing UI; no sample measurements.
export const kpis = [
  {
    "id": "screened",
    "label": "Screened for TB",
    "icon": "◉",
    "color": "var(--series-1)",
    "href": "/beneficiaries"
  },
  {
    "id": "cxr",
    "label": "Chest X-ray done",
    "icon": "▣",
    "color": "var(--series-3)",
    "href": "/beneficiaries?filter=cxr"
  },
  {
    "id": "presumptive",
    "label": "Presumptive TB",
    "icon": "◑",
    "color": "var(--series-2)",
    "href": "/beneficiaries?filter=presumptive"
  },
  {
    "id": "detected",
    "label": "TB diagnosed",
    "icon": "✚",
    "color": "var(--bad)",
    "href": "/beneficiaries?filter=tb-detected"
  },
  {
    "id": "treatment",
    "label": "Started treatment",
    "icon": "✓",
    "color": "var(--ok)",
    "href": "/needs-action"
  },
  // Live API only: the demo builder takes the first five by position.
  {
    "id": "households",
    "label": "Households",
    "icon": "house",
    "color": "var(--warn)",
    "href": "/villages"
  }
] as const;

export const actionTiles = [
  {
    "id": "not-conducted",
    "label": "Camps not conducted",
    "subLabel": "Reason recorded against each",
    "severity": "red"
  },
  {
    "id": "ongoing",
    "label": "Camps ongoing now",
    "subLabel": "Teams in the field today",
    "severity": "amber"
  },
  {
    "id": "mop-up",
    "label": "Villages needing mop-up",
    "subLabel": "Closed below 85% coverage",
    "severity": "amber"
  },
  {
    "id": "conducted",
    "label": "Camps conducted",
    "subLabel": "Completed this cycle",
    "severity": "amber"
  }
] as const;

export const benchmarks = [
  {
    "id": "coverage",
    "label": "Screening coverage",
    "benchmark": 90,
    "unit": "%",
    "aimLabel": "aim ≥90%"
  },
  {
    "id": "cxr",
    "label": "CXR coverage",
    "benchmark": 90,
    "unit": "%",
    "aimLabel": "aim ≥90%"
  },
  {
    "id": "truenat",
    "label": "Truenat completion",
    "benchmark": 95,
    "unit": "%",
    "aimLabel": "≥95% tested"
  },
  {
    "id": "positivity",
    "label": "Truenat positivity",
    "benchmark": 5,
    "unit": "%",
    "aimLabel": "≥5% · scale 0–10%",
    "scaleMax": 10
  },
  {
    "id": "initiation",
    "label": "Treatment initiation",
    "benchmark": 95,
    "unit": "%",
    "aimLabel": "≥95%"
  },
  {
    "id": "camps",
    "label": "Camps conducted",
    "benchmark": 90,
    "unit": "%",
    "aimLabel": "of planned villages"
  }
] as const;

export const paceVsTarget = [
  {
    "id": "1.0",
    "indicator": "screened for TB"
  },
  {
    "id": "1.1",
    "indicator": "screened with CXR"
  },
  {
    "id": "1.2",
    "indicator": "with presumptive TB"
  },
  {
    "id": "2.0",
    "indicator": "diagnosed with TB"
  }
] as const;

export const reach = [
  {
    "level": "state",
    "label": "States"
  },
  {
    "level": "district",
    "label": "Districts"
  },
  {
    "level": "tu",
    "label": "TB units"
  },
  {
    "level": "facility",
    "label": "PHIs"
  },
  {
    "level": "village",
    "label": "Villages"
  },
  {
    "level": "team",
    "label": "Camp teams"
  }
] as const;

export const howTbWasFound = [
  {
    "label": "Bacteriologically confirmed",
    "color": "var(--series-1)"
  },
  {
    "label": "Rifampicin resistant (DR-TB)",
    "color": "var(--bad)"
  },
  {
    "label": "Clinically diagnosed",
    "color": "var(--series-4)"
  }
] as const;

export const presumptiveRoute = [
  {
    "label": "Symptomatic",
    "color": "var(--series-2)"
  },
  {
    "label": "CXR abnormality only",
    "color": "var(--series-4)"
  }
] as const;

