import { test } from "node:test";
import assert from "node:assert/strict";
import { getFriendlyErrorMessage } from "../src/utils/errorMessages.ts";

test("known auth errors become readable messages", () => {
  assert.equal(
    getFriendlyErrorMessage({ code: "auth/invalid-credential" }),
    "The email or password is incorrect.",
  );
  assert.equal(
    getFriendlyErrorMessage({ code: "auth/email-already-in-use" }),
    "An account with that email already exists.",
  );
});

test("unknown auth errors get a general sign-in message", () => {
  assert.equal(
    getFriendlyErrorMessage({ code: "auth/something-new" }),
    "We couldn't sign you in. Please check your details and try again.",
  );
});

test("unknown errors use the fallback", () => {
  assert.equal(
    getFriendlyErrorMessage({ code: "some/other" }, "Please try again."),
    "Please try again.",
  );
  assert.equal(getFriendlyErrorMessage(null), "Something went wrong. Please try again.");
});
