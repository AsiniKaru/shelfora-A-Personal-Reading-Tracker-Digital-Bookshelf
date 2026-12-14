import { test } from "node:test";
import assert from "node:assert/strict";
import {
  enumerateDatesInclusive,
  formatDate,
  parseDateLocal,
  shiftDateString,
} from "../src/utils/dateHelpers.ts";

test("dates are padded to YYYY-MM-DD", () => {
  assert.equal(formatDate(2026, 0, 5), "2026-01-05");
});

test("a date string can be parsed and shifted", () => {
  assert.equal(parseDateLocal("2026-12-31")?.getFullYear(), 2026);
  assert.equal(shiftDateString("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDateString("2026-03-01", -1), "2026-02-28");
});

test("a range lists every day, and reversed ranges are empty", () => {
  assert.deepEqual(enumerateDatesInclusive("2026-01-01", "2026-01-03"), [
    "2026-01-01",
    "2026-01-02",
    "2026-01-03",
  ]);
  assert.deepEqual(enumerateDatesInclusive("2026-01-03", "2026-01-01"), []);
});

test("invalid dates parse to null", () => {
  assert.equal(parseDateLocal("not-a-date"), null);
});
