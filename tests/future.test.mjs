// Node logic tests for lib/future.ts (HerHonour futuristic upgrade).
//
// Imports the TypeScript module directly — Node 24 strips erasable
// types natively, and lib/future.ts uses no browser APIs, so no build
// step is needed. Synthetic / fictional data only.
//
// Run: node tests/future.test.mjs

import assert from "node:assert/strict";
import {
  scanIntervalDays,
  nextScanDate,
  nextScanISO,
  deadlineForCase,
  isOverdue,
  hoursLeft,
  escalationDraft,
  legalRequestDraft,
  protectionScore,
  evidencePackText,
} from "../lib/future.ts";

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

const base = { id: 7, url: "https://example.com/bad-video", platform: "Instagram", createdAt: "2026-12-10T10:00:00.000Z" };

// --- deadlines: 24 hours from creation -----------------------------------
check("deadline is createdAt + 24h", () => {
  assert.equal(
    deadlineForCase(base).toISOString(),
    "2026-12-11T10:00:00.000Z",
  );
});

check("isOverdue: false before the deadline, true after it", () => {
  const c = { ...base, status: "opened" };
  assert.equal(isOverdue(c, new Date("2026-12-10T12:00:00.000Z")), false);
  assert.equal(isOverdue(c, new Date("2026-12-11T10:00:01.000Z")), true);
});

check("isOverdue: removed / rejected cases are never overdue", () => {
  const late = new Date("2026-12-12T10:00:00.000Z");
  assert.equal(isOverdue({ ...base, status: "removed" }, late), false);
  assert.equal(isOverdue({ ...base, status: "rejected" }, late), false);
  assert.equal(isOverdue({ ...base, status: "submitted" }, late), true);
});

check("hoursLeft: positive before the deadline, negative after it", () => {
  assert.equal(hoursLeft(base, new Date("2026-12-10T22:00:00.000Z")), 12);
  assert.equal(hoursLeft(base, new Date("2026-12-11T12:00:00.000Z")), -2);
});

// --- scan intervals --------------------------------------------------------
check("scan intervals: free 30 / shield+shield_human 7 / armour+armour_human+agency 1", () => {
  assert.equal(scanIntervalDays("free"), 30);
  assert.equal(scanIntervalDays("shield"), 7);
  assert.equal(scanIntervalDays("shield_human"), 7);
  assert.equal(scanIntervalDays("armour"), 1);
  assert.equal(scanIntervalDays("armour_human"), 1);
  assert.equal(scanIntervalDays("agency"), 1);
  assert.equal(scanIntervalDays("agency_human"), 1);
  assert.equal(scanIntervalDays("unknown-plan"), 30);
});

check("nextScanDate: last scan + interval, else createdAt + interval", () => {
  const profile = { plan: "shield", createdAt: "2026-12-01T00:00:00.000Z" };
  assert.equal(
    nextScanDate(profile, "2026-12-08T00:00:00.000Z").toISOString(),
    "2026-12-15T00:00:00.000Z",
  );
  assert.equal(
    nextScanDate(profile).toISOString(),
    "2026-12-08T00:00:00.000Z",
  );
  assert.equal(
    nextScanISO({ plan: "free", createdAt: "2026-12-01T00:00:00.000Z" }),
    "2026-12-31T00:00:00.000Z",
  );
});

// --- protection score ------------------------------------------------------
check("protectionScore: verified + email + recent scan scores 65+", () => {
  const recent = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const result = protectionScore({
    verified: true,
    emailVerified: true,
    lastScanAt: recent,
    openCases: 0,
    removedCases: 0,
    plan: "free",
  });
  assert.equal(result.max, 100);
  assert.ok(result.score >= 65, `expected >= 65, got ${result.score}`);
  assert.equal(result.score, 30 + 15 + 20 + 15);
});

check("protectionScore: unverified + no email + no scan is low", () => {
  const result = protectionScore({
    verified: false,
    emailVerified: false,
    lastScanAt: null,
    openCases: 2,
    removedCases: 0,
    plan: "free",
  });
  assert.ok(result.score <= 25, `expected low score, got ${result.score}`);
});

check("protectionScore: full house caps at 100", () => {
  const recent = new Date().toISOString();
  const result = protectionScore({
    verified: true,
    emailVerified: true,
    lastScanAt: recent,
    openCases: 0,
    removedCases: 3,
    plan: "armour",
  });
  assert.equal(result.score, 100);
});

// --- escalation draft ------------------------------------------------------
check('escalationDraft contains "24 hours" and "Rule 3(2)(b)"', () => {
  const draft = escalationDraft(base, "Test Woman", "9999999999");
  assert.ok(draft.includes("24 hours"), "missing '24 hours'");
  assert.ok(draft.includes("Rule 3(2)(b)"), "missing 'Rule 3(2)(b)'");
  assert.ok(draft.includes("case #7"), "missing case id");
  assert.ok(draft.includes(base.url), "missing url");
  assert.ok(draft.includes("Instagram"), "missing platform");
  assert.ok(draft.includes("cybercrime.gov.in"), "missing cybercrime escalation");
  assert.ok(
    draft.includes("does not auto-file"),
    "must say the app does not auto-file it",
  );
});

// --- legal-request draft ---------------------------------------------------
check('legalRequestDraft contains "police" and "IP address"', () => {
  const draft = legalRequestDraft(
    { ...base, contentType: "deepfake", uploaderName: "bad_actor", uploaderProfileUrl: "https://example.com/bad_actor" },
    "Test Woman",
    "9999999999",
    "test@example.com",
  );
  assert.ok(draft.includes("police"), "missing 'police'");
  assert.ok(draft.includes("IP address"), "missing 'IP address'");
  assert.ok(draft.includes("phone number"), "missing phone number request");
  assert.ok(draft.includes("bad_actor"), "missing uploader public details");
  assert.ok(
    draft.includes("ONLY via a police legal request"),
    "must say private details come only via a police legal request",
  );
});

// --- evidence pack ---------------------------------------------------------
check("evidencePackText contains the pack hash line and honest footer", () => {
  const pack = evidencePackText(
    { ...base, contentType: "deepfake", uploaderName: "bad_actor", uploaderProfileUrl: "https://example.com/bad_actor" },
    { name: "Test Woman", verificationStatus: "verified", email: "test@example.com" },
    [
      {
        url: "https://example.com/bad-video",
        capturedAt: "2026-12-10T10:05:00.000Z",
        screenshotName: "shot1.png",
        screenshotHash: "a".repeat(64),
      },
    ],
    [{ label: "Case opened", note: "Report received", createdAt: "2026-12-10T10:00:00.000Z" }],
    [{ label: "Verified face photo", sha256: "b".repeat(64) }],
  );
  assert.ok(pack.includes("HERHONOUR EVIDENCE PACK"), "missing header");
  assert.ok(pack.includes("Case ID: #7"), "missing case id");
  assert.ok(pack.includes("shot1.png"), "missing evidence row");
  assert.ok(pack.includes("Case opened"), "missing case event");
  assert.ok(pack.includes("Verified face photo"), "missing hash fingerprint");
  const hashLine = pack.split("\n").find((l) => l.startsWith("Pack integrity hash: "));
  assert.ok(hashLine, "missing 'Pack integrity hash:' line");
  assert.match(hashLine, /^Pack integrity hash: [0-9a-f]{64}$/);
  assert.ok(
    pack.includes("not a court order and not proof of removal"),
    "missing honest footer",
  );
});

check("protectionScore: Human plans count as paid monitoring plans", () => {
  for (const plan of ["shield_human", "armour_human", "agency_human"]) {
    const r = protectionScore({ verified: false, emailVerified: false, lastScanAt: null, openCases: 0, removedCases: 0, plan });
    assert.equal(r.items.find((i) => i.label.includes("Paid plan")).done, true, plan);
  }
});

console.log(`\n${passed} checks passed.`);
