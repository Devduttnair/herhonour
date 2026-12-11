// Plan structure tests (2026-12-11 AI + Human plans). Run: node tests/plans.test.mjs
import assert from "node:assert/strict";
import { PLAN_AMOUNTS, PLAN_LABELS, isPaidPlan } from "../lib/plans.ts";
assert.deepEqual(
  { free: PLAN_AMOUNTS.free, shield: PLAN_AMOUNTS.shield, armour: PLAN_AMOUNTS.armour, shield_human: PLAN_AMOUNTS.shield_human, armour_human: PLAN_AMOUNTS.armour_human, agency: PLAN_AMOUNTS.agency, emergency: PLAN_AMOUNTS.emergency },
  { free: 0, shield: 599, armour: 1999, shield_human: 2999, armour_human: 4999, agency: 9999, emergency: 1999 },
);
assert.equal(PLAN_LABELS.shield, "Shield AI");
assert.equal(PLAN_LABELS.armour, "Armour AI");
assert.equal(PLAN_LABELS.shield_human, "Shield Human");
assert.equal(PLAN_LABELS.armour_human, "Armour Human");
assert.equal(PLAN_LABELS.agency, "Agency AI");
for (const p of ["shield", "armour", "shield_human", "armour_human", "agency", "emergency"]) assert.equal(isPaidPlan(p), true, p);
assert.equal(isPaidPlan("free"), false);
console.log("plans checks passed.");
