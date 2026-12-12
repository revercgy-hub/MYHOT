import type { PolicySpecialPage, PolicySpecialSummary } from "@aihot/contracts/site";
import { addDays, beijingMidnight } from "@aihot/contracts/time";
import { POLICY_SPECIALS, policyStage } from "@aihot/industry/policy-specials";
import { sql } from "../db.ts";
import { API_ITEM_COLUMNS, API_ITEM_FROM, listedCondition, type ApiItemRow } from "./items.ts";

export async function loadPolicySpecial(slug: string, now = new Date()): Promise<PolicySpecialPage | null> {
  const special = POLICY_SPECIALS.find((s) => s.slug === slug);
  if (!special) return null;
  const { name, description, from, to, phrase } = special;
  const lead = special.matchLead ? sql`left(a.body_text, 600)` : sql`''::text`;
  const rows = await sql<(ApiItemRow & { timeline_at: Date; lead: string })[]>`
    SELECT ${API_ITEM_COLUMNS}, p.timeline_at, ${lead} AS lead
    ${API_ITEM_FROM}
    WHERE p.eligible AND ${listedCondition(now)} AND (NOT p.selected OR p.visible_after <= ${now})
      AND p.timeline_at >= ${beijingMidnight(from)} AND p.timeline_at < ${beijingMidnight(addDays(to, 1))}
      AND p.timeline_at <= ${now}
      AND (strpos(p.title, ${phrase}) > 0 OR strpos(${lead}, ${phrase}) > 0)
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

export async function listPolicySpecialSummaries(now = new Date()): Promise<PolicySpecialSummary[]> {
  const pages = await Promise.all(POLICY_SPECIALS.map((special) => loadPolicySpecial(special.slug, now)));
  return pages.flatMap((page) => {
    const latest = page?.items[0];
    if (!page || !latest) return [];
    return [{
      slug: page.slug,
      name: page.name,
      description: page.description,
      from: page.from,
      to: page.to,
      count: page.items.length,
      latest: { title: latest.title, timelineAt: latest.timelineAt },
    }];
  }).sort((a, b) => b.latest.timelineAt.localeCompare(a.latest.timelineAt) || a.slug.localeCompare(b.slug));
}
