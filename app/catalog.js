export const verifiedOn = '2026-12-19';

// 原币月付常规价。models 只列有订阅证据的代表性模型，不能与 clients 做笛卡尔积。
const us = { region: 'US', currency: 'USD', tax: '美国官网价，含税情况未知，以结账页为准。' };
const cn = { region: 'CN', currency: 'CNY', tax: '中国内地官网价，含税情况未知，以订单为准。' };
const monthlyOnly = '不提供年付';
const annualUnknown = '支持年付，年费与折月价未知';
const toolsOnly = '套餐密钥仅供本人在支持的工具内交互使用，禁止脚本、应用后端及非交互批量调用。';

function yearly(currency, amount) {
  const average = Number((amount / 12).toFixed(2));
  return `${currency} ${amount} / 年，折合 ${currency} ${average} / 月`;
}

const openai = 'https://help.openai.com/en/articles/';
const chatGPT = {
  ...us, vendor: 'OpenAI', annual: monthlyOnly,
  entry: '使用 ChatGPT 账号登录 Codex，避免误用单独计费的 API Key。',
  clients: ['ChatGPT 网页', 'ChatGPT App', 'Codex CLI', 'Codex IDE 扩展'],
  models: ['GPT-6.3 Astra', 'GPT-6.2 Sol', 'GPT-6 Sol', 'GPT-5.6 Sol'],
  api: 'OpenAI API 独立计费。',
};
const chatSources = [
  ['美国定价与权益', 'https://chatgpt.com/pricing/'],
  ['Go 权益与个人订阅周期', openai + '11989085-what-is-chatgpt-go'],
  ['模型与推理档', openai + '20001354-choosing-a-model-in-chatgpt'],
  ['Codex 入口与云端资格', openai + '11369540-using-codex-with-your-chatgpt-plan'],
];

function chatPro(monthly, speed) {
  return {
    ...chatGPT, id: `chatgpt-pro-${monthly}`, name: `ChatGPT Pro ${monthly}`, monthly,
    access: `含 Codex Cloud，视开放进度而定。ChatGPT 的 Pro 推理档对应 Codex 的 Ultra。GPT-6.3 Astra 无 Ultrafast。${speed}`,
    limits: ['每周共享额度', '无 5 小时限制'],
    quota: 'ChatGPT 与 Codex 共享周额度，无五小时窗口。100、200、500 档周额依次增加，提速可能加快消耗。用尽可等重置或另购适用点数。固定 Token 数未披露。',
    api: `API 单独计量。符合资格并激活后每月可获 USD ${monthly} 抵用额，首次按比例发放，当期到期。`,
    sources: [['价格、周额度与加速', openai + '9793128-about-chatgpt-pro-tiers'], ...chatSources],
  };
}

const claude = 'https://support.claude.com/en/articles/';
function claudePlan(tier, monthly, details, quota) {
  const pro = tier === 'Pro';
  return {
    ...us, vendor: 'Anthropic', id: 'claude-' + tier.toLowerCase(), name: 'Claude ' + tier, monthly,
    annual: pro ? yearly('USD', 200) : monthlyOnly, tax: '美国官网标价未含适用税费。',
    clients: ['Claude 网页', 'Claude Desktop', 'Claude Code'],
    entry: 'Claude Code 通过个人订阅登录，与 Claude 网页和桌面端共享用量。',
    models: ['Claude Opus 5.5', 'Claude Sonnet 5.5', 'Claude Haiku 5.5', ...(pro ? [] : ['Claude Fable 5.2'])],
    access: pro ? 'Fable 5.2 需另付用量点数，不计入常规权益。' : '含 Fable 5.2，最多可用周额度的一半。',
    limits: pro ? ['5 小时 + 每周', '多端共享额度'] : tier === 'Max' ? ['5 小时 + 每周', 'Pro 额度的 5 倍'] : ['周额度为 Pro 的 10 倍', '另有账号验证限制'],
    quota: quota + '各入口共享，消耗随模型、对话和文件大小变化。固定 Token 数未披露。',
    api: pro ? 'Claude API 独立计费，不含每月 API 抵用额。'
      : `API 单独计量。新订户满七天后可绑定 Console 组织领取每月 USD ${monthly} 抵用额。`,
    sources: [
      ['美国定价、税费与模型', 'https://claude.com/pricing'],
      ['周期与额度限制', claude + details],
      ['共享额度', claude + '11647753-how-do-usage-and-length-limits-work'],
      ['模型版本与额外消耗', 'https://claude.com/resources/articles/using-claude-opus-5-5-as-your-daily-driver-for-knowledge-work'],
      ['平台抵用额与资格', claude + '17154008-monthly-api-credits-for-max-ultra-and-team-plans'],
    ],
  };
}

const github = 'https://docs.github.com/en/copilot/';
const copilotModels = ['Claude Haiku 5.5', 'Claude Sonnet 5', 'Claude Sonnet 5.5', 'Gemini 4 Hydrogen',
  'Gemini Helium', 'GPT-5.3-Codex', 'GPT-5.6 Luna', 'GPT-6 Luna', 'GPT-6.1 Terra'];
function copilotPlan(id, name, monthly, base, flex) {
  const legacy = id !== 'max';
  return {
    ...us, vendor: 'GitHub', id: 'copilot-' + id, name: 'Copilot ' + name, monthly,
    annual: legacy ? '新购年费未知。旧年付按高级请求计量，到期转免费档，可改月付。' : '年付资格及价格未知',
    clients: ['GitHub.com', 'VS Code', 'Copilot CLI', 'Copilot App'],
    entry: '限已订阅的 GitHub 个人账号，IDE 中需启用 Copilot。',
    models: id === 'pro' ? copilotModels : [...copilotModels, 'Claude Opus 5.5', 'Claude Fable 5.2',
      'Gemini 4 Carbon', 'Gemini 4 Neon', 'GPT-6.2 Sol', 'GPT-6.2 Astra', 'GPT-6.3 Astra'],
    access: (id === 'pro' ? '仅部分模型可选。' : id === 'max' ? '优先访问高级模型。' : '可访问高级模型。')
      + '列举月付套餐模型，各客户端的模型、上下文与推理档有差异。',
    limits: [`${(base + flex).toLocaleString('en-US')} AI Credits`, '每月重置，含浮动额度'],
    quota: `每月 ${base} 基础 + ${flex} 浮动 Flex，共 ${base + flex} AI Credits。先扣基础，跨入口共享，每月 1 日 UTC 00:00 重置，不结转。固定 Token 数未披露。`,
    api: '可设预算另购 Copilot 用量，每 AI Credit 为 USD 0.01。通用模型 API 权益未知。',
    sources: [
      ['价格与分档模型表', github + 'get-started/plans'],
      ['额度、重置与超额计费', github + 'concepts/billing-and-usage/individuals/billing'],
      ['客户端与模型', github + 'reference/ai-models/supported-models'],
      ...(legacy ? [['存量年付过渡', 'https://blog.github.com/news-insights/company-news/github-copilot-is-moving-to-usage-based-billing/']] : []),
    ],
  };
}

function googlePlan(id, name, monthly, limit) {
  const ultra = id.startsWith('ultra');
  const plus = id === 'plus';
  const codingModels = ultra ? ['Gemini 4 Neon', 'Gemini 4 Carbon'] : ['Gemini 4 Neon'];
  return {
    ...us, vendor: 'Google', id: 'google-ai-' + id, name: 'Google AI ' + name, monthly,
    annual: ultra ? monthlyOnly : annualUnknown,
    clients: plus ? ['Gemini', 'Gmail'] : ['Gemini', 'Gmail', 'Google Antigravity', 'Google AI Studio'],
    entry: '使用订阅 Google One 的个人 Google 账号。工作或学校账号另有规则。',
    models: ['Gemini Helium', 'Gemini 4 Hydrogen', ...(plus ? [] : codingModels)],
    access: plus ? 'Gemini 应用上下文 128K。Antigravity 仅列有限访问，具体模型未知。'
      : `Gemini 应用上下文 1M。Antigravity 和 AI Studio 可用 ${codingModels.join('、')}。`,
    limits: ['5 小时 + 每周', '算力为' + limit.trim()],
    quota: `Gemini 算力上限为${limit}，每五小时刷新，受周上限约束。按模型、功能与对话复杂度扣减。固定 Token 数未披露。`,
    api: '通用 Gemini API 调用额度未知，未计入应用权益。',
    sources: [
      ['美国月价、模型与入口', 'https://gemini.google/us/subscriptions/'],
      ['可选付款周期', 'https://support.google.com/googleone/answer/9004013?hl=en'],
      ['上下文与用量窗口', 'https://support.google.com/gemini/answer/16275805?hl=en'],
    ],
  };
}

function kimiPlan(tier, monthly, total, agent) {
  const code = tier !== 'Go';
  const highspeed = code && tier !== 'Plus';
  return {
    ...cn, vendor: 'Kimi', id: 'kimi-' + tier.toLowerCase(), name: 'Kimi ' + tier, monthly,
    annual: yearly('CNY', total),
    clients: ['Kimi 网页', 'Kimi App', ...(code ? ['Kimi Code', 'Kimi Code CLI', 'VS Code'] : [])],
    entry: code ? 'Kimi Code 可通过桌面端、终端或编辑器访问，多设备共用额度。' : '通过 Kimi 个人会员入口使用。',
    models: code ? ['Kimi K3', 'Kimi K3 256K', 'Kimi K3.1 Pro', 'Kimi K2.8 Preview',
      ...(highspeed ? ['Kimi K3.1 Pro Highspeed'] : [])] : [],
    access: code ? '列举 Kimi Code 模型。K3.1 Pro 系列仅支持思考模式，默认 high。'
      + (highspeed ? 'K3 和 K3.1 Pro 支持 1M 上下文。Highspeed 消耗约为标准版两倍。' : 'K3.1 Pro Highspeed 需 Pro 及以上。')
      : '可用深度研究与文件处理，不含 Kimi Code。具体模型版本未知。',
    limits: [code ? agent.slice(1) : '可同时运行 1 个任务', code ? '代码另限 5 小时窗口' : '每月重置'],
    quota: `新套餐${agent}。会员功能共享月额度，年付也按月刷新，不结转。固定 Token 数未披露。`
      + (code ? 'Kimi Code 另有滚动五小时限制，无周限额。' : ''),
    api: 'Kimi 开放平台独立计费，会员权益与开放平台余额不互通。',
    sources: [
      ['国内会员月价、年价与额度', 'https://www.kimi.com/help/membership/membership-pricing'],
      ['分档权益与共享规则', 'https://www.kimi.com/help/membership/membership-overview'],
      ['编程入口与模型权限', 'https://www.kimi.com/resources/coding-plan'],
      ['开放平台计费边界', 'https://www.kimi.com/help/kimi-api/api-troubleshooting'],
    ],
  };
}

const aliyun = 'https://help.aliyun.com/zh/model-studio/';
function bailianPlan(tier, monthly, credits, agents, promo) {
  return {
    ...cn, vendor: '阿里云百炼', id: 'bailian-token-' + tier.toLowerCase(), name: '百炼 Token Plan ' + tier,
    monthly, annual: annualUnknown,
    models: ['qwen4-max', 'qwen3.8-max', 'qwen3.8-flash', 'qwen3.7-max', 'qwen3.7-plus', 'qwen3.6-flash',
      'deepseek-v4.1-flash-1214', 'deepseek-v4-pro-0813', 'GLM-5.4', 'GLM-5.3', 'GLM-5.2'],
    clients: ['Claude Code', 'Qwen Code', 'Qoder', 'OpenClaw', 'Grok Build'],
    entry: '在工具中配置百炼 Token Plan 的密钥和接入地址。',
    access: `个人版限华北 2（北京），列举编程相关模型。支持 ${agents} 个并发 Agent。`
      + (promo ? `符合条件的新客限时价 CNY ${promo} / 月，至北京时间 2027-01-01 00:00。` : ''),
    limits: [credits.toLocaleString('en-US') + ' Credits', '按订阅月重置'],
    quota: `每订阅月 ${credits} Credits，部分模型有分时优惠。用尽可另购用量包。固定 Token 数未披露。`,
    api: toolsOnly,
    sources: [
      ['个人版定价、并发与模型', aliyun + 'token-plan-personal-overview'],
      ['接入工具与使用限制', aliyun + 'token-plan-permissions-and-usage'],
    ],
  };
}

function tencentPlan(series, tier, monthly, credits) {
  const hy = series === 'Hy';
  return {
    ...cn, vendor: '腾讯云', id: `tencent-${hy ? 'hy' : 'general'}-${tier.toLowerCase()}`,
    name: `${series} Token Plan ${tier}`, monthly, annual: '仅核实包月，年付资格及价格未知',
    models: hy ? ['Hy4', 'Hy4 flash', 'Hy3'] : ['Hy4', 'Hy4 flash', 'DeepSeek-V4.1-Flash-1214',
      'DeepSeek-V4-Pro 0813', 'MiniMax-M4', 'MiniMax-M4-Highspeed', 'GLM-5.4', 'GLM-5.3', 'GLM-5.3-Flash',
      'Kimi K3.1 Pro', 'Kimi K3', 'Kimi K2.8 Preview', 'MiMo-V2.6-Flash', 'Step 5'],
    clients: ['Claude Code', 'Codex CLI', 'OpenCode', 'Cline', 'Cursor', 'Kilo Code', 'OpenClaw', 'CodeBuddy'],
    entry: '通用与 Hy 使用同一套个人版密钥，按模型 ID 匹配套餐。',
    access: hy ? '限混元模型，暂不支持多模态。Hy3 计划于 2026-12-30 下线。'
      : '通用个人版四档共享同一模型清单，列举部分可选版本。选择 Auto 时由平台路由。',
    limits: [credits.toLocaleString('en-US') + ' 积分', '按订阅月重置'],
    quota: `每订阅月 ${credits} 积分，各工具共享，到期不结转。并发随套餐与资源动态调整，固定 Token 数未披露。`,
    api: toolsOnly,
    sources: [['个人版价格、积分、模型与工具', 'https://cloud.tencent.com/document/product/1823/130060']],
  };
}

export const catalog = [
  {
    ...chatGPT, id: 'chatgpt-go', name: 'ChatGPT Go', monthly: 8,
    clients: ['ChatGPT 网页', 'ChatGPT App', 'Codex 桌面端'], models: ['GPT-6 Luna'],
    access: '聊天默认使用 GPT-6 Luna，可单次延长思考，无模型选择器。不含 Codex Cloud。',
    limits: ['动态额度', '高峰期可能限流'],
    quota: '上传、生成图片等工具额度高于免费档，高峰期可能临时限流。固定 Token 数未披露。',
    sources: chatSources,
  },
  {
    ...chatGPT, id: 'chatgpt-plus', name: 'ChatGPT Plus', monthly: 20,
    access: '可选推理档，聊天不含 Pro 模型。GPT-6.3 Astra 可在 Work 或 Codex 中查找。云端 Codex 按资格开放。',
    limits: ['5 小时 + 每周', '多端共享逐步开放'],
    quota: '正逐步推出 ChatGPT 与 Codex 共享额度。五小时和每周窗口均需有余量。用尽可等重置或另购适用点数。固定 Token 数未披露。',
    sources: [['月费与共享额度', openai + '6950777-what-is-chatgpt-plus'], ...chatSources],
  },
  chatPro(100, '不含 Ultrafast。'),
  chatPro(200, '仅 GPT-6.2 Sol Work 可用 Ultrafast。'),
  chatPro(500, 'Ultrafast 支持 GPT-6.2 Sol Work、GPT-6.1 Sol，GPT-6.2 Astra 与 GPT-6 Astra 视开放情况而定。'),
  claudePlan('Pro', 20, '8325606-what-is-the-pro-plan', '五小时和每周双重限制，按账号指定时间周重置。'),
  claudePlan('Max', 100, '11049741-what-is-the-max-plan', '五小时与每周额度均为 Pro 的 5 倍，按账号指定时间周重置。'),
  claudePlan('Ultra', 200, '17728952-what-is-the-ultra-plan', '周额度为 Pro 的 10 倍。已验证账号无五小时限制，未验证账号有临时限制。'),
  copilotPlan('pro', 'Pro', 10, 1000, 500),
  copilotPlan('pro-plus', 'Pro+', 39, 3900, 3100),
  copilotPlan('max', 'Max', 100, 10000, 10000),
  googlePlan('plus', 'Plus', 4.99, '标准档的 2 倍'),
  googlePlan('pro', 'Pro', 19.99, '标准档的 4 倍'),
  googlePlan('ultra-5x', 'Ultra 5x', 99.99, 'Pro 的 5 倍'),
  googlePlan('ultra-20x', 'Ultra 20x', 199.99, 'Pro 的 20 倍'),
  kimiPlan('Go', 49, 468, '同时可运行 1 个 Agent 任务'),
  kimiPlan('Plus', 99, 948, '含 2 倍 Agent 额度'),
  kimiPlan('Pro', 199, 1908, '含 4 倍 Agent 额度'),
  kimiPlan('Max', 699, 6708, '含 14 倍 Agent 额度'),
  kimiPlan('Ultra', 1399, 13428, '含 28 倍 Agent 额度'),
  {
    ...cn, vendor: '阿里云百炼', id: 'bailian-coding-pro', name: '百炼 Coding Plan Pro',
    monthly: 200, annual: monthlyOnly,
    clients: ['Claude Code', 'Codex CLI', 'Qwen Code', 'Qoder', 'OpenCode', 'OpenClaw', 'Cline'],
    entry: '在工具中配置百炼 Coding Plan 专用密钥和接入地址。',
    models: ['qwen3.7-plus', 'qwen3.6-plus', 'kimi-k2.5', 'glm-5', 'MiniMax-M2.5', 'qwen3.5-plus'],
    access: '仅支持所列版本。限量发售，新客首月 CNY 39.90，优惠截止日未知，续费按常规价。',
    limits: ['90,000 次请求 / 月', '另有 5 小时和周限制'],
    quota: '按模型请求计，滚动五小时 6,000 次，每周 45,000 次，每月 90,000 次。北京时间周一及订阅日零点分别重置周、月额度。用尽即停。固定 Token 数未披露。',
    api: toolsOnly,
    sources: [
      ['月费、模型与请求窗口', aliyun + 'coding-plan'],
      ['订阅周期与超额规则', aliyun + 'coding-plan-faq'],
    ],
  },
  bailianPlan('Lite', 39, 20000, '1–2', 19.5),
  bailianPlan('Essential', 79, 45000, '2–3', 39.5),
  bailianPlan('Standard', 139, 80000, '3–4'),
  bailianPlan('Pro', 312, 200000, '6–8'),
  tencentPlan('通用', 'Lite', 39, 780),
  tencentPlan('通用', 'Standard', 99, 1980),
  tencentPlan('通用', 'Pro', 299, 5980),
  tencentPlan('通用', 'Max', 599, 11980),
  tencentPlan('Hy', 'Lite', 28, 560),
  tencentPlan('Hy', 'Standard', 78, 1560),
  tencentPlan('Hy', 'Pro', 238, 4760),
  tencentPlan('Hy', 'Max', 468, 9360),
].map(plan => ({ verifiedOn, ...plan }));
