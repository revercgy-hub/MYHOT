import assert from "node:assert/strict";
import { test } from "node:test";
import { POLICY_SPECIALS, policyStage } from "@aihot/industry/policy-specials";

const demand = POLICY_SPECIALS.find((special) => special.slug === "fiscal-finance-demand-2026")!;
const conference = POLICY_SPECIALS.find((special) => special.slug === "central-economic-work-conference-2026")!;

test("2026 demand special covers the full calendar year", () => {
  assert.equal(demand.from, "2026-01-01");
  assert.equal(demand.to, "2026-12-31");
  assert.equal(demand.phrase, "财政金融协同促内需");
});

test("public action headlines are classified for the demand special", () => {
  const examples = [
    ["辽宁监管局贯通‘三个环节’督导财政金融协同促内需政策落地", "辽宁监管局", "local"],
    ["财政部北京监管局：多措并举 协同发力 推动财政金融协同促内需政策落地见效", "财政部北京监管局", "local"],
    ["《湖南省财政金融协同促内需若干措施》印发", "湖南省财政厅", "local"],
    ["财政部等三部门联合发文部署进一步做好财政金融协同促内需政策有关工作", "财政部", "department"],
    ["蓝佛安：以更大力度落实财政金融协同促内需一揽子政策", "财政部·财政新闻", "department"],
  ] as const;

  for (const [title, source, stage] of examples) {
    assert.equal(policyStage(demand, title, source, ""), stage, title);
  }
});

test("demand special excludes broad, actionless, and body-only mentions", () => {
  assert.equal(policyStage(demand, "财政金融协同促内需一揽子政策专题", "财政部", ""), null);
  assert.equal(policyStage(demand, "财政金融协同促内需政策有关工作", "财政部", ""), null);
  assert.equal(policyStage(demand, "2026年扩大内需工作部署", "财政部", "财政金融协同促内需政策落地"), null);
});

test("conference original-headline rule remains in place", () => {
  assert.equal(policyStage(conference, "中央经济工作会议在北京举行", "新华社", ""), "original");
});
