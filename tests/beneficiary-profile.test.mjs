import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { configureStore } from "@reduxjs/toolkit";
import { parseBeneficiaryProfile } from "../src/lib/api/adapters/beneficiaryProfileAdapter.ts";
import { profileModel } from "../src/features/profile/profileModel.ts";
import { statusTone } from "../src/lib/programme/statusTone.ts";

process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
const { beneficiaryApi } = await import("../src/lib/api/endpoints/beneficiaryApi.ts");

// The documented response for GET /api/dashboard/beneficiary/45470 (test-report fixture, identifiers already masked).
const documented = JSON.parse(readFileSync(new URL("./fixtures/beneficiary-profile.json", import.meta.url), "utf8"));
const model = () => profileModel(parseBeneficiaryProfile(documented));
const group = (title) => model().groups.find((g) => g.title === title);
const value = (title, label) => group(title).fields.find((f) => f.label === label)?.value;

test("the documented record fills the summary strip from the API's own values", () => {
  const profile = model();
  assert.deepEqual([profile.id, profile.maskedName, profile.age, profile.sex, profile.village], ["45470", "HI•• HDH••", 99, "Male", "Addam"]);
  assert.deepEqual([profile.caseStatus, profile.caseTone], ["Presumptive TB", "warn"]);
  assert.equal(profile.path, "Andhra Pradesh › Anakapalli › Atchutapuram › Addam");
});

test("panels keep the original order and are filled with the API's rows, split where the original screen splits them", () => {
  assert.deepEqual(model().groups.map((g) => g.title), [
    "Identity and demographics", "Address", "Anthropometry", "Vitals", "TB symptom screening", "Chest X-ray", "Sputum and Truenat",
    "Liquid culture", "Clinical assessment", "Whole genome sequencing", "Other tests (Cy-TB, Hb, RBS)", "TB case status", "Treatment", "Household and contacts",
  ]);
  assert.equal(value("Address", "PIN code"), "963333");
  assert.equal(group("Identity and demographics").fields.some((f) => f.label === "PIN code"), false);
  assert.equal(value("Anthropometry", "BMI"), "19.4");
  assert.equal(value("Vitals", "Pulse"), "70 bpm");
  assert.equal(value("TB symptom screening", "Presumptive TB"), "Yes");
  assert.equal(value("TB symptom screening", "Key population risk factors"), "Not Applicable");
  assert.equal(value("Chest X-ray", "Chest X-ray done"), "Yes");
  assert.equal(value("Sputum and Truenat", "Sputum collected"), "Yes");
  assert.equal(value("TB case status", "Current status"), "Presumptive TB");
  assert.equal(value("TB case status", "Last contact"), "24 Aug 2026");
  assert.equal(value("Household and contacts", "Household members"), "3");
  assert.equal(value("Household and contacts", "SS•• SHO•• · Sister"), "29 yrs · Male · screened: No");
});

test("the masked badge follows the value, and sections the API leaves empty say so rather than inventing data", () => {
  const masked = (title, label) => group(title).fields.find((f) => f.label === label).masked;
  assert.equal(masked("Identity and demographics", "Name"), true);
  assert.equal(masked("Identity and demographics", "Mobile"), true);
  assert.equal(masked("Identity and demographics", "Date of birth"), undefined);
  assert.equal(group("Whole genome sequencing").unavailable, "Not available");
});

test("there is no consent record or X-ray image in the API, so none is shown; provenance comes from the audit rows", () => {
  const profile = model();
  assert.equal(profile.consent, null);
  assert.equal(profile.xray, null);
  assert.deepEqual([profile.provenance.capturedBy, profile.provenance.capturedAt, profile.provenance.syncedAt, profile.provenance.device],
    ["4718", "24 Aug 2026", "9 Sep 2026", "509 · Van 407"]);
});

test("a record with missing or malformed sections still loads; one without an ID does not", () => {
  const sparse = profileModel(parseBeneficiaryProfile({ id: 7, identity: [["Age / sex", "x"], 5, ["Mobile", null]], vitals: "nope" }));
  assert.deepEqual([sparse.age, sparse.sex, sparse.village, sparse.caseStatus], [null, "—", "—", "—"]);
  assert.equal(sparse.groups.find((g) => g.title === "Vitals").unavailable, "Not available");
  assert.throws(() => parseBeneficiaryProfile({ name: "A" }), /needs an ID/);
});

test("case status colours", () => {
  assert.deepEqual(["Clinically diagnosed TB", "TB confirmed (microbiologically)", "Abnormal – suggestive of TB", "Abnormal – not suggestive of TB", "Normal", "Presumptive TB"].map(statusTone),
    ["bad", "bad", "warn", "neutral", "ok", "warn"]);
});

async function withMockFetch(fetcher, run) {
  const original = globalThis.fetch;
  const store = configureStore({ reducer: { [beneficiaryApi.reducerPath]: beneficiaryApi.reducer }, middleware: (d) => d().concat(beneficiaryApi.middleware) });
  globalThis.fetch = fetcher;
  try { await run((args) => store.dispatch(beneficiaryApi.endpoints.getBeneficiaryProfile.initiate(args))); }
  finally { store.dispatch(beneficiaryApi.util.resetApiState()); globalThis.fetch = original; }
}

test("the profile is requested by ID alone, an unknown ID reads clearly, and a different record is refused", async () => {
  let url;
  await withMockFetch(async (request) => { url = new URL(request.url); return Response.json(documented); }, async (get) => {
    assert.equal((await get({ id: "45470", sessionKey: "u" }).unwrap()).name, "HI•• HDH••");
  });
  assert.equal(url.pathname, "/api/dashboard/beneficiary/45470");
  assert.equal(url.search, "");
  await withMockFetch(async () => Response.json({ error: "not-found" }, { status: 404 }), async (get) => {
    assert.match((await get({ id: "999999999", sessionKey: "u" })).error.error, /not found/i);
  });
  await withMockFetch(async () => Response.json(documented), async (get) => {
    assert.match((await get({ id: "1", sessionKey: "u" })).error.error, /different beneficiary/);
  });
});

test("an X-ray document opens the viewer with every unsent detail marked unavailable", async () => {
  const { XrayViewer } = await import("../src/components/xray/XrayViewer.tsx");
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const link = "https://bucket.s3.amazonaws.com/cxr/45470.dcm?X-Amz-Signature=abc";
  const documents = [{ orderType: "XRAY_CHEST", contentType: "application/dicom", url: link }];
  const study = profileModel(parseBeneficiaryProfile({ ...documented, documents, documentsViewer: true })).xray;
  assert.deepEqual([study.source, study.findings, study.studyId, study.bodyPart], [{ kind: "dicom", url: link }, [], "—", "Chest"]);
  assert.equal(profileModel(parseBeneficiaryProfile(documented)).xray, null);
  // Until the file is read, the panel says so and shows neither the synthetic watermark nor AI controls.
  const html = renderToStaticMarkup(createElement(XrayViewer, { study }));
  assert.match(html, /Loading image…/);
  assert.doesNotMatch(html, /SYNTHETIC|AI findings|AI result/);
});

test("the X-ray is the record's DICOM document; the heatmap and unusable documents never stand in for it", () => {
  const dcm = "https://bucket.s3.amazonaws.com/1400.dcm?X-Amz-Signature=a";
  const png = "https://bucket.s3.amazonaws.com/1402.png?X-Amz-Signature=b";
  const doc = (over) => ({ id: 1, label: "Chest X-ray image", orderType: "XRAY_CHEST", contentType: "application/dicom", inS3: true, url: dcm, urlExpiresIn: 300, ...over });
  const xray = (documents, extra = {}) => parseBeneficiaryProfile({ ...documented, documents, documentsViewer: true, ...extra }).xray;
  const heatmap = doc({ id: 2, label: "Chest X-ray annotated heatmap", contentType: "image/png", url: png });
  assert.deepEqual(xray([heatmap, doc()]), { url: dcm, kind: "dicom", heatmapUrl: png });
  assert.equal(xray([heatmap]), null);
  assert.deepEqual(xray([doc({ contentType: "image/jpeg", url: png })]), { url: png, kind: "image", heatmapUrl: null });
  assert.equal(xray([doc({ orderType: "LAB_REPORT" })]), null);
  assert.equal(xray([doc({ url: "javascript:alert(1)" }), doc({ url: undefined })]), null);
  assert.equal(xray([doc()], { documentsViewer: false }), null);
  assert.equal(xray([]), null);
  // The file type comes from the content type, not the link text.
  assert.equal(xray([doc({ url: "https://bucket.s3.amazonaws.com/1400?sig=1" })]).kind, "dicom");
});

test("the radiologist read shows the record's chest X-ray result, and — when the record has none", () => {
  const documents = [{ orderType: "XRAY_CHEST", contentType: "application/dicom", url: "https://bucket.s3.amazonaws.com/1.dcm?sig=1" }];
  const read = (cxr) => profileModel(parseBeneficiaryProfile({ ...documented, cxr, documents, documentsViewer: true })).xray.radiologistRead;
  assert.equal(read({ facts: [["Chest X-ray result", "TB Presumptive"]] }), "TB Presumptive");
  assert.equal(read({ facts: [] }), "—");
});

test("the AI reading and heat-map come from what the API sends; scores without a position draw no boxes", async () => {
  const { XrayViewer } = await import("../src/components/xray/XrayViewer.tsx");
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const dcm = "https://bucket.s3.amazonaws.com/1.dcm?sig=a", png = "https://bucket.s3.amazonaws.com/2.png?sig=b";
  const cxr = { facts: [["Chest X-ray result", "TB Presumptive"], ["Visit date", "18 Nov 2026"]], ai: { summary: "TB Presumptive", provider: "DRONGOAI", findings: [
    { name: "Tuberculosis", presence: true, confidence: 0.582 }, { name: "Cardiomegaly", presence: false, confidence: 0.081 }, { name: "Bad", confidence: 4 }, { confidence: 0.5 } ] } };
  const documents = [{ orderType: "XRAY_CHEST", contentType: "application/dicom", url: dcm },
    { orderType: "XRAY_CHEST", label: "Chest X-ray annotated heatmap (image)", contentType: "image/png", url: png }];
  const study = profileModel(parseBeneficiaryProfile({ ...documented, cxr, documents, documentsViewer: true })).xray;
  assert.deepEqual(study.findings, [{ label: "Tuberculosis", score: 0.582 }, { label: "Cardiomegaly", score: 0.081 }]);
  assert.deepEqual([study.heatmapUrl, study.aiSummary, study.aiVersion, study.acquiredAt], [png, "TB Presumptive", "DRONGOAI", "18 Nov 2026"]);
  const html = renderToStaticMarkup(createElement(XrayViewer, { study }));
  assert.match(html, /AI result · DRONGOAI/);
  assert.match(html, /Tuberculosis/);
  assert.match(html, /AI heat-map/);
  assert.doesNotMatch(html, /AI findings/);
  const none = profileModel(parseBeneficiaryProfile({ ...documented, documents, documentsViewer: true })).xray;
  assert.deepEqual([none.findings, none.aiSummary], [[], undefined]);
});
