// Trimmed copies of the backend's real responses (December 2026). Rows are cut and long explanations are left out;
// every key the dashboard reads is kept, and one village keeps the missing name the API really sends.
export const weekly = {
  "weekly": [
    {
      "d": "2026-09-28",
      "main": 364,
      "date": "2026-09-28",
      "screened": 364,
      "cxr": 364,
      "presumptive": 312,
      "tbDetected": 312,
      "treated": 0,
      "partial": false
    },
    {
      "d": "2026-10-05",
      "main": 364,
      "date": "2026-10-05",
      "screened": 364,
      "cxr": 312,
      "presumptive": 260,
      "tbDetected": 312,
      "treated": 0,
      "partial": false
    },
    {
      "d": "2026-10-19",
      "main": 364,
      "date": "2026-10-19",
      "screened": 364,
      "cxr": 156,
      "presumptive": 156,
      "tbDetected": 104,
      "treated": 0,
      "partial": false
    },
    {
      "d": "2026-10-26",
      "main": 104,
      "date": "2026-10-26",
      "screened": 104,
      "cxr": 104,
      "presumptive": 104,
      "tbDetected": 104,
      "treated": 0,
      "partial": false
    },
    {
      "d": "2026-11-15",
      "main": 208,
      "date": "2026-11-09",
      "screened": 208,
      "cxr": 208,
      "presumptive": 104,
      "tbDetected": 104,
      "treated": 0,
      "partial": false
    },
    {
      "d": "2026-11-16",
      "main": 4729,
      "date": "2026-11-16",
      "screened": 4729,
      "cxr": 3169,
      "presumptive": 2756,
      "tbDetected": 1768,
      "treated": 52,
      "partial": false
    },
    {
      "d": "2026-11-23",
      "main": 3272,
      "date": "2026-11-23",
      "screened": 3272,
      "cxr": 1455,
      "presumptive": 2598,
      "tbDetected": 1091,
      "treated": 260,
      "partial": false
    },
    {
      "d": "2026-11-30",
      "main": 156,
      "date": "2026-11-30",
      "screened": 156,
      "cxr": 0,
      "presumptive": 0,
      "tbDetected": 0,
      "treated": 0,
      "partial": false
    }
  ]
};

export const outcomes = {
  "screened": 8261,
  "cxr": 4988,
  "presumptive": 5614,
  "abnormalXray": 2132,
  "sputum": 3845,
  "truenat": 3845,
  "tbDetected": 3067,
  "asymptomaticTb": 1560,
  "conf": 3067,
  "tbDx": 3067,
  "treated": 312,
  "newRelapseTreated": 208,
  "rif": 2131,
  "drtb": 1872,
  "drtbTreated": 260,
  "cxrEligible": 8261,
  "tnEligible": 5614,
  "sputumCollected": 6237,
  "change": {
    "screened": -96.9,
    "cxr": -95.7,
    "presumptive": -97.6,
    "tbDetected": -55.6,
    "treated": -85.7
  },
  "tbFound": {
    "bacteriologicallyConfirmed": 3067,
    "rifampicinResistant": 1872,
    "drugSensitive": 1195,
    "clinicallyDiagnosed": null
  }
};

export const camps = {
  "period": {
    "from": "2026-11-14",
    "to": "2026-12-13",
    "defaultRange": true,
    "defaultDays": 30,
    "campStatus": []
  },
  "summary": {
    "total": 1021,
    "conducted": 1021,
    "ongoing": 0,
    "notConducted": null,
    "planned": null,
    "mopUp": 1019,
    "mopUpThreshold": 85,
    "villages": 1021,
    "teams": 1,
    "people": 11016
  },
  "sync": {
    "lastSyncAt": "2026-11-30T13:32:54",
    "oldestTeamSyncAt": "2026-11-30T13:32:54",
    "teamsNeverSynced": 0,
    "staleCamps": 0,
    "staleTeams": 0,
    "staleTeamIds": [],
    "staleHours": 24,
    "pendingRows": null,
    "failedRows": null,
    "fleetAvailable": false,
    "checkedAt": "2026-12-13T15:36:29"
  },
  "camps": [
    {
      "id": "403-6677",
      "startDate": "2026-11-17",
      "endDate": "2026-11-30",
      "days": 6,
      "people": 12,
      "status": "CONDUCTED",
      "statusLabel": "Conducted",
      "stateId": 5,
      "districtId": 151,
      "tuId": 1352,
      "facilityId": 165126,
      "villageId": 6677,
      "teamId": 403,
      "sync": {
        "teamLastSyncAt": "2026-11-30T13:32:54",
        "campDataLastSyncAt": null,
        "hoursSinceSync": 314,
        "status": "OK",
        "laptop": null
      },
      "stateName": "Karnataka",
      "districtName": "Raichur",
      "tuName": "DEODURGA 1",
      "facilityName": "AMRUTHA CHILD CARE CENTRE",
      "villageName": "Advi Khanapur",
      "teamName": "Van 1",
      "label": "Karnataka · Raichur · DEODURGA 1 · AMRUTHA CHILD CARE CENTRE · Advi Khanapur · Team Van 1"
    },
    {
      "id": "403-9119",
      "startDate": "2026-11-17",
      "endDate": "2026-11-30",
      "days": 7,
      "people": 13,
      "status": "CONDUCTED",
      "statusLabel": "Conducted",
      "stateId": 7,
      "districtId": 226,
      "tuId": 1947,
      "facilityId": 76355,
      "villageId": 9119,
      "teamId": 403,
      "sync": {
        "teamLastSyncAt": "2026-11-30T13:32:54",
        "campDataLastSyncAt": null,
        "hoursSinceSync": 314,
        "status": "OK",
        "laptop": null
      },
      "stateName": "Maharashtra",
      "districtName": "Dhule",
      "tuName": "Shirpur",
      "facilityName": "Seva Hospital",
      "villageName": "Alane",
      "teamName": "Van 1",
      "label": "Maharashtra · Dhule · Shirpur · Seva Hospital · Alane · Team Van 1"
    }
  ]
};

export const villageSummary = {
  "village": {
    "villageId": 6677,
    "villageName": "Advi Khanapur",
    "facilityId": 165126,
    "facilityName": "AMRUTHA CHILD CARE CENTRE",
    "tuId": 1352,
    "tuName": "DEODURGA 1",
    "districtId": 151,
    "districtName": "Raichur",
    "stateId": 5,
    "stateName": "Karnataka"
  },
  "period": {
    "from": "2026-11-14",
    "to": "2026-12-13",
    "defaultRange": true,
    "defaultDays": 30,
    "campStatus": []
  },
  "camp": {
    "status": "CONDUCTED",
    "statusLabel": "Conducted",
    "startDate": "2026-11-17",
    "endDate": "2026-11-30",
    "lastVisitDate": "2026-11-30",
    "actualDays": 6,
    "estimatedDays": null,
    "reasonNotConducted": null,
    "peopleSeen": 12,
    "teams": [
      {
        "id": 403,
        "name": "Van 1"
      }
    ],
    "lastCampDate": "2026-11-30"
  },
  "households": 23,
  "population": {
    "estimated": null,
    "enumerated": 5065,
    "screened": 17,
    "unscreened": 5048
  },
  "screenedBreakdown": [
    {
      "k": "M",
      "l": "Male",
      "grp": "By sex",
      "group": "M",
      "scr": 10,
      "sym": 10,
      "cxr": 2,
      "tn": 1,
      "cxrEligible": 10,
      "tnEligible": 3,
      "symPct": 100.0,
      "cxrPct": 20.0,
      "tnPct": 33.3
    },
    {
      "k": "F",
      "l": "Female",
      "grp": "By sex",
      "group": "F",
      "scr": 7,
      "sym": 7,
      "cxr": 3,
      "tn": 2,
      "cxrEligible": 7,
      "tnEligible": 4,
      "symPct": 100.0,
      "cxrPct": 42.9,
      "tnPct": 50.0
    },
    {
      "k": "T",
      "l": "Transgender",
      "grp": "By sex",
      "group": "T",
      "scr": 0,
      "sym": 0,
      "cxr": 0,
      "tn": 0,
      "cxrEligible": 0,
      "tnEligible": 0,
      "symPct": null,
      "cxrPct": null,
      "tnPct": null
    },
    {
      "k": "U",
      "l": "Sex not recorded",
      "grp": "By sex",
      "group": "U",
      "scr": 0,
      "sym": 0,
      "cxr": 0,
      "tn": 0,
      "cxrEligible": 0,
      "tnEligible": 0,
      "symPct": null,
      "cxrPct": null,
      "tnPct": null
    },
    {
      "k": "PW",
      "l": "Pregnant women",
      "grp": "By sex",
      "sub": true,
      "group": "PW",
      "scr": 2,
      "sym": 2,
      "cxr": 0,
      "tn": 0,
      "cxrEligible": 2,
      "tnEligible": 1,
      "symPct": 100.0,
      "cxrPct": 0.0,
      "tnPct": 0.0
    },
    {
      "k": "a0",
      "l": "Children 0–1 yr",
      "grp": "By age",
      "group": "a0",
      "scr": 0,
      "sym": 0,
      "cxr": 0,
      "tn": 0,
      "cxrEligible": 0,
      "tnEligible": 0,
      "symPct": null,
      "cxrPct": null,
      "tnPct": null
    },
    {
      "k": "a1",
      "l": "Children >1–5 yrs",
      "grp": "By age",
      "group": "a1",
      "scr": 0,
      "sym": 0,
      "cxr": 0,
      "tn": 0,
      "cxrEligible": 0,
      "tnEligible": 0,
      "symPct": null,
      "cxrPct": null,
      "tnPct": null
    },
    {
      "k": "a5",
      "l": "Children >5–15 yrs",
      "grp": "By age",
      "group": "a5",
      "scr": 1,
      "sym": 1,
      "cxr": 1,
      "tn": 1,
      "cxrEligible": 1,
      "tnEligible": 1,
      "symPct": 100.0,
      "cxrPct": 100.0,
      "tnPct": 100.0
    },
    {
      "k": "a15",
      "l": "Adults >15–30 yrs",
      "grp": "By age",
      "group": "a15",
      "scr": 6,
      "sym": 6,
      "cxr": 1,
      "tn": 1,
      "cxrEligible": 6,
      "tnEligible": 3,
      "symPct": 100.0,
      "cxrPct": 16.7,
      "tnPct": 33.3
    },
    {
      "k": "a30",
      "l": "Adults >30–60 yrs",
      "grp": "By age",
      "group": "a30",
      "scr": 8,
      "sym": 8,
      "cxr": 3,
      "tn": 1,
      "cxrEligible": 8,
      "tnEligible": 3,
      "symPct": 100.0,
      "cxrPct": 37.5,
      "tnPct": 33.3
    },
    {
      "k": "a60",
      "l": "Adults >60 yrs",
      "grp": "By age",
      "group": "a60",
      "scr": 2,
      "sym": 2,
      "cxr": 0,
      "tn": 0,
      "cxrEligible": 2,
      "tnEligible": 0,
      "symPct": 100.0,
      "cxrPct": 0.0,
      "tnPct": null
    },
    {
      "k": "aU",
      "l": "Age not recorded",
      "grp": "By age",
      "group": "aU",
      "scr": 0,
      "sym": 0,
      "cxr": 0,
      "tn": 0,
      "cxrEligible": 0,
      "tnEligible": 0,
      "symPct": null,
      "cxrPct": null,
      "tnPct": null
    },
    {
      "k": "ALL",
      "l": "Total",
      "grp": "Total",
      "group": "ALL",
      "scr": 17,
      "sym": 17,
      "cxr": 5,
      "tn": 3,
      "cxrEligible": 17,
      "tnEligible": 7,
      "symPct": 100.0,
      "cxrPct": 29.4,
      "tnPct": 42.9
    }
  ],
  "unscreenedBreakdown": {
    "total": 5048,
    "male": 2537,
    "female": 2511,
    "transgender": 0,
    "sexNotRecorded": 0,
    "pregnantWomen": 0,
    "children15OrBelow": 5,
    "reasons": [],
    "note": "Not recorded in AMRIT: STOP-TB captures refusal reasons only for X-ray, sputum and MDR/RIF tests, not a reason for not being screened (absent, migrated, refused)."
  },
  "dataAsOf": {
    "at": "2026-11-30T13:32:54",
    "oldestTeamSyncAt": "2026-11-17T14:38:37",
    "teams": 2,
    "teamsNeverSynced": 0,
    "source": "MAX(SyncedDate / synced_date) per van, tables in m_synctabledetail"
  },
  "notAvailable": [
    {
      "requirement": "DB-11",
      "field": "camp.reasonNotConducted",
      "reason": "Reason camp not conducted: needs camp plans (FR-4 microplanning); AMRIT has none"
    },
    {
      "requirement": "DB-13",
      "field": "population.estimated",
      "reason": "Estimated village population: microplanning (FR-4)"
    },
    {
      "requirement": "DB-16",
      "field": "camp.estimatedDays",
      "reason": "Estimated camp days: microplanning (FR-4); actualDays is shown"
    },
    {
      "requirement": "DB-23",
      "field": "unscreenedBreakdown.reasons",
      "reason": "Reasons for not screening are not recorded in AMRIT"
    }
  ]
};

export const followup = {
  "lists": [
    {
      "key": "noSputum",
      "label": "Presumptive TB, sputum not collected",
      "count": 104,
      "rule": "Presumptive TB (1.2) with no record of a sputum sample: sputum collected, a sputum submission or collection date, or a sputum / Truenat result.",
      "listOutcome": "noSputum",
      "over14Days": 104,
      "ageing": {
        "0-7": 0,
        "8-14": 0,
        "15-30": 104,
        "31+": 0
      }
    },
    {
      "key": "noCxr",
      "label": "Presumptive TB, chest X-ray not done",
      "count": 572,
      "rule": "Presumptive TB (1.2) with no record of a chest X-ray: X-ray done or an X-ray result.",
      "listOutcome": "noCxr",
      "over14Days": 572,
      "ageing": {
        "0-7": 0,
        "8-14": 0,
        "15-30": 572,
        "31+": 0
      }
    },
    {
      "key": "noNaat",
      "label": "Sputum collected, NAAT result not recorded",
      "count": 2639,
      "rule": "People with a record of a sputum sample but no sputum / Truenat (NAAT) result.",
      "listOutcome": "noNaat",
      "over14Days": 2639,
      "ageing": {
        "0-7": 0,
        "8-14": 0,
        "15-30": 2639,
        "31+": 0
      }
    },
    {
      "key": "noDrtbTx",
      "label": "RR/MDR-TB not started on DR-TB treatment",
      "count": 1612,
      "rule": "RR/MDR-TB diagnosed (4.1) with no treatment start date: 4.1 less 5.0.",
      "listOutcome": "noDrtbTx",
      "over14Days": 1612,
      "ageing": {
        "0-7": 0,
        "8-14": 0,
        "15-30": 1612,
        "31+": 0
      }
    },
    {
      "key": "noTx",
      "label": "TB detected, treatment not started",
      "count": 2755,
      "rule": "TB detected (2.0) with no treatment start date: 2.0 less 3.0.",
      "listOutcome": "noTx",
      "over14Days": 2755,
      "ageing": {
        "0-7": 0,
        "8-14": 0,
        "15-30": 2755,
        "31+": 0
      }
    }
  ],
  "ageingBuckets": [
    "0-7",
    "8-14",
    "15-30",
    "31+"
  ],
  "byDistrict": [
    {
      "districtId": 1,
      "noSputum": 6,
      "noCxr": 51,
      "noNaat": 228,
      "noDrtbTx": 135,
      "noTx": 214,
      "total": 634,
      "districtName": "Alluri Sitharama Raju"
    },
    {
      "districtId": 312,
      "noSputum": 6,
      "noCxr": 42,
      "noNaat": 171,
      "noDrtbTx": 103,
      "noTx": 171,
      "total": 493,
      "districtName": "Koraput"
    },
    {
      "districtId": 32,
      "noSputum": 5,
      "noCxr": 35,
      "noNaat": 159,
      "noDrtbTx": 101,
      "noTx": 167,
      "total": 467,
      "districtName": "Bastar"
    }
  ],
  "teamBacklog": [
    {
      "teamId": 403,
      "noSputum": 52,
      "noCxr": 572,
      "noNaat": 2279,
      "noDrtbTx": 936,
      "noTx": 1923,
      "total": 5762,
      "teamName": "Van 1"
    },
    {
      "teamId": 404,
      "noSputum": 52,
      "noCxr": 0,
      "noNaat": 51,
      "noDrtbTx": 676,
      "noTx": 832,
      "total": 1611,
      "teamName": "Koraput Team I"
    },
    {
      "teamId": 0,
      "noSputum": 0,
      "noCxr": 0,
      "noNaat": 52,
      "noDrtbTx": 0,
      "noTx": 0,
      "total": 52
    },
    {
      "teamId": 407,
      "noSputum": 0,
      "noCxr": 0,
      "noNaat": 52,
      "noDrtbTx": 0,
      "noTx": 0,
      "total": 52,
      "teamName": "Sahebganj Van I"
    }
  ],
  "reportingAsOf": "2026-12-10 17:01:00"
};

export const breakdown = {
  "level": "village",
  "period": {
    "from": "2026-11-14",
    "to": "2026-12-13",
    "defaultRange": true,
    "defaultDays": 30,
    "campStatus": []
  },
  "rows": [
    {
      "id": "7306062",
      "name": "Abhayamukhi",
      "screened": 40,
      "enumerated": 73,
      "coverage": 54.8,
      "presumptive": 24,
      "detected": 16,
      "treated": 0,
      "cxrDone": 40,
      "abnormalCxr": 26,
      "sputum": 26,
      "naatTested": 25,
      "yieldPerLakh": 40000.0,
      "mopUpRequired": true
    },
    {
      "id": "5821",
      "name": null,
      "screened": 27,
      "enumerated": 325,
      "coverage": 8.3,
      "presumptive": 23,
      "detected": 18,
      "treated": 0,
      "cxrDone": 21,
      "abnormalCxr": 17,
      "sputum": 27,
      "naatTested": 18,
      "yieldPerLakh": 66666.7,
      "mopUpRequired": true
    },
    {
      "id": "6681",
      "name": "Advibhavi (Mudgal)",
      "screened": 26,
      "enumerated": 5045,
      "coverage": 0.5,
      "presumptive": 23,
      "detected": 9,
      "treated": 0,
      "cxrDone": 15,
      "abnormalCxr": 14,
      "sputum": 25,
      "naatTested": 11,
      "yieldPerLakh": 34615.4,
      "mopUpRequired": true
    }
  ],
  "totals": {
    "areas": 1241,
    "enumerated": 1018007,
    "screened": 8257,
    "presumptive": 5614,
    "detected": 3067,
    "treated": 312,
    "cxrDone": 4988,
    "abnormalCxr": 3690,
    "sputum": 6237,
    "naatTested": 3844,
    "coverage": 0.8,
    "yieldPerLakh": 37144.2
  },
  "mopUpThreshold": 85
};

export const indicators = {
  "period": {
    "from": "2026-11-14",
    "to": "2026-12-13",
    "defaultRange": true,
    "defaultDays": 30,
    "campStatus": []
  },
  "people": 8781,
  "reportingAsOf": "2026-12-10 17:01:00",
  "quarter": {
    "from": "2026-10-01",
    "to": "2026-12-31",
    "daysElapsed": 74,
    "daysInQuarter": 92
  },
  "indicators": [
    {
      "code": "1.0",
      "name": "Number of people screened for TB",
      "value": 8261,
      "available": true,
      "monthly": {
        "2026-11": 8261,
        "2026-12": 0
      },
      "breakdown": [
        {
          "code": "1.0.1",
          "name": "Male",
          "group": "sex",
          "value": 5144,
          "monthly": {
            "2026-11": 5144,
            "2026-12": 0
          },
          "enumerated": 39240,
          "coverage": 13.5
        },
        {
          "code": "1.0.2",
          "name": "Female",
          "group": "sex",
          "value": 3065,
          "monthly": {
            "2026-11": 3065,
            "2026-12": 0
          },
          "enumerated": 36119,
          "coverage": 9.3
        },
        {
          "code": "1.0.3",
          "name": "≤15 years",
          "group": "age",
          "value": 1454,
          "monthly": {
            "2026-11": 1454,
            "2026-12": 0
          },
          "enumerated": 2078,
          "coverage": 67.5
        },
        {
          "code": "1.0.4",
          "name": ">15 years",
          "group": "age",
          "value": 6807,
          "monthly": {
            "2026-11": 6807,
            "2026-12": 0
          },
          "enumerated": 73333,
          "coverage": 10.0
        }
      ],
      "target": null,
      "expectedToday": null
    },
    {
      "code": "1.1",
      "name": "Number of people screened with CXR",
      "value": 4988,
      "available": true,
      "monthly": {
        "2026-11": 4988,
        "2026-12": 0
      },
      "breakdown": [
        {
          "code": "1.1.1",
          "name": "Male",
          "group": "sex",
          "value": 3067,
          "monthly": {
            "2026-11": 3067,
            "2026-12": 0
          }
        },
        {
          "code": "1.1.2",
          "name": "Female",
          "group": "sex",
          "value": 1869,
          "monthly": {
            "2026-11": 1869,
            "2026-12": 0
          }
        },
        {
          "code": "1.1.3",
          "name": "≤15 years",
          "group": "age",
          "value": 728,
          "monthly": {
            "2026-11": 728,
            "2026-12": 0
          }
        },
        {
          "code": "1.1.4",
          "name": ">15 years",
          "group": "age",
          "value": 4260,
          "monthly": {
            "2026-11": 4260,
            "2026-12": 0
          }
        }
      ],
      "target": null,
      "expectedToday": null
    },
    {
      "code": "1.2",
      "name": "Number of people with presumptive TB",
      "value": 5614,
      "available": true,
      "monthly": {
        "2026-11": 5614,
        "2026-12": 0
      },
      "breakdown": [
        {
          "code": "1.2.1",
          "name": "Male",
          "group": "sex",
          "value": 3275,
          "monthly": {
            "2026-11": 3275,
            "2026-12": 0
          }
        },
        {
          "code": "1.2.2",
          "name": "Female",
          "group": "sex",
          "value": 2287,
          "monthly": {
            "2026-11": 2287,
            "2026-12": 0
          }
        },
        {
          "code": "1.2.3",
          "name": "≤15 years",
          "group": "age",
          "value": 1143,
          "monthly": {
            "2026-11": 1143,
            "2026-12": 0
          }
        },
        {
          "code": "1.2.4",
          "name": ">15 years",
          "group": "age",
          "value": 4471,
          "monthly": {
            "2026-11": 4471,
            "2026-12": 0
          }
        }
      ],
      "target": null,
      "expectedToday": null
    },
    {
      "code": "3.0",
      "name": "Number of bacteriologically confirmed TB started on treatment",
      "value": 312,
      "available": true,
      "monthly": {
        "2026-11": 312,
        "2026-12": 0
      },
      "breakdown": [
        {
          "code": "3.0.1",
          "name": "Male",
          "group": "sex",
          "value": 208,
          "monthly": {
            "2026-11": 208,
            "2026-12": 0
          }
        },
        {
          "code": "3.0.2",
          "name": "Female",
          "group": "sex",
          "value": 104,
          "monthly": {
            "2026-11": 104,
            "2026-12": 0
          }
        },
        {
          "code": "3.0.3",
          "name": "≤15 years",
          "group": "age",
          "value": 104,
          "monthly": {
            "2026-11": 104,
            "2026-12": 0
          }
        },
        {
          "code": "3.0.4",
          "name": ">15 years",
          "group": "age",
          "value": 208,
          "monthly": {
            "2026-11": 208,
            "2026-12": 0
          }
        }
      ],
      "target": null,
      "expectedToday": null
    }
  ],
  "enumerated": {
    "enumerated": 75411,
    "screened": 8729,
    "coverage": 11.6,
    "bySex": {
      "M": {
        "enumerated": 39240,
        "screened": 5300,
        "coverage": 13.5
      },
      "F": {
        "enumerated": 36119,
        "screened": 3377,
        "coverage": 9.3
      },
      "T": {
        "enumerated": 52,
        "screened": 52,
        "coverage": 100.0
      },
      "U": {
        "enumerated": 0,
        "screened": 0,
        "coverage": null
      }
    },
    "byAge": {
      "Y": {
        "enumerated": 2078,
        "screened": 1402,
        "coverage": 67.5
      },
      "O": {
        "enumerated": 73333,
        "screened": 7327,
        "coverage": 10.0
      },
      "U": {
        "enumerated": 0,
        "screened": 0,
        "coverage": null
      }
    },
    "monthly": {
      "2026-11": {
        "enumerated": 75411,
        "screened": 8729,
        "coverage": 11.6
      },
      "2026-12": {
        "enumerated": 0,
        "screened": 0,
        "coverage": null
      }
    }
  },
  "sputumCollectedMonthly": {
    "2026-11": 6237,
    "2026-12": 0
  }
};

