import { CATEGORIES } from "@aihot/industry/taxonomy";
import type { ReportDetail } from "@aihot/contracts/site";

const SECTIONS = new Map<string, string>(CATEGORIES.map(({ key, section }) => [key, section]));
const LEGACY_SECTIONS: Record<string, string> = {
  "fiscal-data": "财政数据", "financial-data": "金融数据", "policy-releases": "政策发布",
  "regulatory-actions": "监管处罚与执法", "local-practices": "地方实践", "accounting-standards": "会计准则",
  "government-funds": "政府投资基金", "special-bonds": "专项债", "debt-resolution": "化债",
  "monetary-policy": "货币政策", "financial-risk": "金融风险", "local-finance": "地方财政",
};

export function dailySectionLabel(value: string): string {
  const label = value.trim();
  return SECTIONS.get(label) ?? (Object.hasOwn(LEGACY_SECTIONS, label) ? LEGACY_SECTIONS[label]! : label || "其他");
}

/** Earlier agent editions stored the paragraph directly as a string. */
export function normalizeDailyLead(value: unknown, fallbackTitle?: string | null): ReportDetail["lead"] {
  const fields = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const title = typeof fields.title === "string" ? fields.title.trim() : "";
  const paragraph = typeof value === "string" ? value.trim()
    : typeof fields.leadParagraph === "string" ? fields.leadParagraph.trim() : "";
  if (!title && !paragraph) return null;
  return { title: title || fallbackTitle?.trim() || "本期要闻", leadParagraph: paragraph };
}
