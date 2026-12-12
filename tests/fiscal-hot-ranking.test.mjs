import test from "node:test";
import assert from "node:assert/strict";
import { rankEvents } from "../scripts/fiscal/nas-hot-aggregate.mjs";

const now = Date.parse("2026-12-12T10:30:00Z");
const article = (id, score, days, more = {}) => ({
  id, title: id, src_id: "s1", score, selected: true, timeline_at: new Date(now - days * 86400000), ...more,
});

test("a recent important release can outrank duplicate notices without a keyword pin", () => {
  const notice = article("notice", 60, 0, { selected: false });
  const event = article("major", 92, 2);
  const ranked = rankEvents([notice, event, { ...notice, id: "copy" }], now);
  assert.equal(ranked[0].rep.id, "major");
  assert.equal(ranked[1].heat, rankEvents([notice], now)[0].heat);
  assert.equal(rankEvents([article("newer", 92, 0), event], now)[0].rep.id, "newer");
});

test("independent sources are capped and an old event loses half its heat in five days", () => {
  const a = article("main", 85, 0);
  const heat = rankEvents([a], now)[0].heat;
  assert.equal(rankEvents([a], now + 5 * 86400000)[0].heat, heat / 2);
  const copies = Array.from({length: 20}, (_, i) => ({...a, id: String(i), src_id: String(i)}));
  const [group] = rankEvents([a, ...copies], now);
  assert.ok(Math.abs(group.heat / heat - 1.4) < 1e-6);
  assert.equal(group.sources.length, 21);
});

test("a weak follow-up does not refresh the importance of the original", () => {
  const main = article("印发《中央财政资金管理办法》", 95, 10);
  const follow = article("解读《中央财政资金管理办法》", 45, 0, {selected: false});
  assert.equal(rankEvents([main, follow], now)[0].heat, rankEvents([main], now)[0].heat);
});

test("merge equivalent policy headlines but distinguish auction numbers", () => {
  const rows = ["财政部等三部门明确平潭综合实验区货物进出口税收政策",
    "财政部等三部门发布平潭综合实验区货物进出口税收政策的通知",
    "某省2026年国库现金管理商业银行定期存款第十一期招标公告",
    "某省2026年国库现金管理商业银行定期存款第十二期招标公告"].map((s) => article(s, 80, 1));
  assert.equal(rankEvents(rows, now).length, 3);
  assert.deepEqual(rankEvents(rows, now), rankEvents(rows.reverse(), now));
});
