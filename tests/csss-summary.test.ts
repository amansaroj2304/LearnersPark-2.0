import test from "node:test";
import assert from "node:assert/strict";
import { availabilityNote } from "../src/components/csss/summary-panel";

test("summary note reflects the current number of tests", () => {
  assert.equal(
    availabilityNote(3, 0),
    "All 3 full tests are currently available. Section tests will be added soon.",
  );
  assert.equal(
    availabilityNote(1, 0),
    "All 1 full test is currently available. Section tests will be added soon.",
  );
  assert.equal(
    availabilityNote(3, 2),
    "All 3 full tests and 2 section tests are currently available.",
  );
  assert.equal(
    availabilityNote(0, 2),
    "All 2 section tests are currently available. Full tests will be added soon.",
  );
  assert.equal(availabilityNote(0, 0), "New tests will be added soon.");
});
