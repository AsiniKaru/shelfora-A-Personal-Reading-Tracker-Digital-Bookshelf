import { test } from "node:test";
import assert from "node:assert/strict";
import { hasMinLength, isBlank, isEmpty } from "../src/utils/validation.ts";

test("blank values are only whitespace", () => {
  assert.equal(isBlank("   "), true);
  assert.equal(isBlank(" hi "), false);
});

test("empty values have no characters at all", () => {
  assert.equal(isEmpty(""), true);
  assert.equal(isEmpty("  "), false);
});

test("minimum length is inclusive", () => {
  assert.equal(hasMinLength("abc", 3), true);
  assert.equal(hasMinLength("ab", 3), false);
});
