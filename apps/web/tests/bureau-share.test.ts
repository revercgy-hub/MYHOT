import test from "node:test";
import assert from "node:assert/strict";
import { bureauShare } from "../app/components/fiscal/bureau-share.ts";

const card = { code: "a", sampleSize: 4, focus: [{ name: "预算", count: 3 }] };
const cells = [
  { bureau: "a", category: "金融", state: "value", count: 1 },
  { bureau: "a", category: "预算", state: "value", count: 3 },
  { bureau: "a", category: "债务", state: "zero" },
  { bureau: "b", category: "预算", state: "value", count: 8 },
] as const;
const names = ["金融", "预算", "债务"];

test("bureau shares use the selected bureau sample and exclude other bureaus", () => {
  const result = bureauShare(card, [...cells], names);
  assert.equal(result.complete, true);
  assert.deepEqual(result.rows.map((r) => [r.name, r.share]), [["预算", 0.75], ["金融", 0.25]]);
});

test("partial, failed, duplicate and inconsistent matrices fall back to confirmed focus only", () => {
  for (const matrix of [cells.slice(0, 2), [...cells, cells[0]], [...cells.slice(0, 2), { ...cells[2], state: "failed" as const }], [{ ...cells[0], count: 2 }, ...cells.slice(1)]]) {
    const result = bureauShare(card, matrix, names);
    assert.equal(result.complete, false);
    assert.deepEqual(result.rows, [{ name: "预算", count: 3, share: 0.75 }]);
  }
  assert.deepEqual(bureauShare({ code: "a", sampleSize: 0 }, [], names).rows, []);
  assert.equal(bureauShare({ ...card, sampleSize: null }, [], names).rows[0]?.share, null);
});
