// One edition per date window. Keep the edition URL stable after the event ends.
export const POLICY_SPECIALS = [
  {
    slug: "central-economic-work-conference-2026",
    name: "2026 年中央经济工作会议",
    description: "从会议通稿出发，跟踪 2027 年经济工作的部委部署、政策解读与地方落实。",
    from: "2026-12-10",
    to: "2027-11-30",
    phrase: "中央经济工作会议",
    matchLead: true,
    workYear: 2027,
    original: /中央经济工作会议在北京(?:举行|召开)|^中央经济工作会议(?:公报|通稿|全文)/,
  },
  {
    slug: "fiscal-finance-demand-2026",
    name: "2026 年财政金融协同促内需专题",
    description: "跟踪财政金融协同促内需政策的部委部署与地方落实。",
    from: "2026-01-01",
    to: "2026-12-31",
    phrase: "财政金融协同促内需",
    matchLead: false,
    workYear: 2026,
  },
];

type Special = { slug: string; phrase: string; workYear: number; original?: RegExp };
const local = /省(?!略)|自治区|特别行政区|市(?!场)|县|监管局|分行|财政厅|财政局|分局|地方政府|地方两会/;
const regions = /^(?:北京|天津|河北|山西|内蒙古|辽宁|吉林|黑龙江|上海|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|广西|海南|重庆|四川|贵州|云南|西藏|陕西|甘肃|青海|宁夏|新疆|厦门|深圳|大连|青岛|宁波)/;
const national = /全国|国务院|中央财办|发展改革委|发改委|财政部|商务部|人民银行|央行|金融监管总局|证监会|国家\S{1,8}(?:局|委|部|办)|部委/;
const action = /部署|落实|贯彻|印发|实施|出台|推进|举措|行动方案|工作安排/;
const demandAction = /部署|落实|贯彻|印发|实施|出台|推进|推动|助推|督导|护航|落地|举措|行动方案|工作安排/;
const explain = /解读|答记者问|问答|怎么看|如何理解|权威访谈|详解/;

export function policyStage(special: Special, title: string, source: string, lead: string) {
  const text = title.replace(/\s/g, "");
  const { phrase, workYear } = special;
  if (special.slug === "fiscal-finance-demand-2026") {
    // This edition is title-only: a body mention or broad topic headline is not enough.
    if (!text.includes(phrase) || !demandAction.test(text)) return null;
    if (local.test(source) || regions.test(source) || regions.test(text) || local.test(text)) return "local";
    if (national.test(text + source)) return "department";
    return null;
  }
  const edition = text.match(/(20\d{2})年?中央经济工作会议/);
  if (edition && Number(edition[1]) !== workYear - 1) return null;
  const direct = text.includes(phrase);
  if (direct && explain.test(text)) return "interpretation";
  if (direct && special.original?.test(text) && !/回顾|回眸|传达|学习/.test(text)) return "original";
  // A passing mention in the body is insufficient. Indirect coverage needs
  // both an explicit implementation statement and the target work year.
  if (!direct && !(lead.includes("落实" + phrase) && (text + lead).includes(workYear + "年"))) return null;
  if (!action.test(text) || (/学习|传达/.test(text) && !/部署|举措|印发|出台|方案|安排/.test(text))) return null;
  if (local.test(source) || regions.test(source) || regions.test(text)) return "local";
  if (national.test(text + source)) return "department";
  if (local.test(text)) return "local";
  return null;
}
