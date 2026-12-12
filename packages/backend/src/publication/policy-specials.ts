import type { PolicySpecialPage } from "@aihot/contracts/site";
import { addDays, beijingMidnight } from "@aihot/contracts/time";
import { POLICY_SPECIALS, policyStage } from "@aihot/industry/policy-specials";
import { sql } from "../db.ts";
import { API_ITEM_COLUMNS, API_ITEM_FROM, listedCondition, type ApiItemRow } from "./items.ts";

export async function loadPolicySpecial(slug: string, now = new Date()): Promise<PolicySpecialPage | null> {
  const special = POLICY_SPECIALS.find((s) => s.slug === slug);
  if (!special) return null;
  const { name, description, from, to, phrase } = special;
  const rows = await sql<(ApiItemRow & { timeline_at: Date; lead: string })[]>`
    SELECT ${API_ITEM_COLUMNS}, p.timeline_at, left(a.body_text, 600) AS lead
    ${API_ITEM_FROM}
    WHERE p.eligible AND ${listedCondition(now)} AND (NOT p.selected OR p.visible_after <= ${now})
      AND p.timeline_at >= ${beijingMidnight(from)} AND p.timeline_at < ${beijingMidnight(addDays(to, 1))}
      AND p.timeline_at <= ${now}
      AND (strpos(p.title, ${phrase}) > 0 OR strpos(left(a.body_text, 600), ${phrase}) > 0)
    ORDER BY p.timeline_at DESC, p.article_id DESC`;
  const items: PolicySpecialPage["items"] = [];
  for (const row of rows) {
    const stage = policyStage(special, row.title, row.source_name, row.lead ?? "");
    if (!stage) continue;
    // Never serialize the lead used for classification, even for first-party sites.
    items.push({ id: row.id, title: row.title, summary: row.summary, source: row.source_name,
      url: row.url, timelineAt: row.timeline_at.toISOString(), stage });
  }
  return { slug, name, description, from, to, items };
}
