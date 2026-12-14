import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateGoalPercent,
  calculateProgressPercent,
} from "../src/utils/progressCalculator.ts";

test("progress is a rounded percentage", () => {
  assert.equal(calculateProgressPercent(50, 100), 50);
  assert.equal(calculateProgressPercent(1, 3), 33);
});

test("progress never goes over 100 or divides by zero", () => {
  assert.equal(calculateProgressPercent(150, 100), 100);
  assert.equal(calculateProgressPercent(10, 0), 0);
});

test("goal percentage is capped at 100", () => {
  assert.equal(calculateGoalPercent(5, 20), 25);
  assert.equal(calculateGoalPercent(30, 20), 100);
  assert.equal(calculateGoalPercent(5, 0), 0);
});
