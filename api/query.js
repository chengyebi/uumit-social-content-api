import crypto from 'node:crypto';

const MAX_TEXT = 600;
const MAX_BODY_BYTES = 32 * 1024;
const SIGNATURE_TOLERANCE_MS = 5 * 60 * 1000;
const ALLOWED_INPUT_KEYS = new Set([
  'product',
  'product_name',
  'service',
  'topic',
  'audience',
  'target_audience',
  'user_group',
  'positioning',
  'account_positioning',
  'style',
  'tone',
  'goal',
  'content_goal',
  'selling_points',
  'features',
  'highlights',
  'constraints',
  'forbidden',
  'boundaries'
]);

const STYLE_WORDS = {
  professional: ['专业可信', '逻辑清晰', '方法论'],
  casual: ['轻松自然', '口语化', '真实体验'],
  tutorial: ['步骤清楚', '可照做', '适合收藏'],
  review: ['体验测评', '优缺点', '真实反馈'],
  story: ['故事化', '共鸣', '场景代入'],
  conversion: ['转化导向', '行动明确', '价值突出']
};

const BLUEPRINTS = [
  {
    angle: '痛点解决',
    title: ({ audience, product }) => `${audience}最容易忽略的一个问题：为什么${product}一直讲不清？`,
    hook: ({ audience }) => `很多${audience}不是不努力，而是内容一开口就没有说到用户真正关心的点。`,
    structure: ['点出具体痛点', '解释痛点为什么影响转化', '给出三个调整动作', '用一句话收束行动建议']
  },
  {
    angle: '清单方法',
    title: ({ product }) => `想把${product}讲明白，先准备这 5 类内容`,
    hook: () => '不要一上来就硬卖，先让陌生用户理解你、信任你、知道下一步怎么做。',
    structure: ['介绍内容目标', '列出五类内容', '每类配一个例子', '安排发布顺序']
  },
  {
    angle: '对比反差',
    title: ({ product }) => `同样介绍${product}，为什么别人更容易让人下单？`,
    hook: () => '差别通常不是文案多华丽，而是有没有把用户能得到的结果讲清楚。',
    structure: ['展示常见错误表达', '改写成结果导向表达', '解释改写逻辑', '给可复用句式']
  },
  {
    angle: '案例拆解',
    title: ({ product }) => `用一个具体场景，拆出${product}的 10 个内容角度`,
    hook: () => '产品不是没内容可写，很多时候是没有从用户场景里拆问题。',
    structure: ['选择一个典型场景', '拆用户遇到的问题', '对应产品卖点', '形成选题方向']
  },
  {
    angle: '误区纠正',
    title: ({ audience }) => `${audience}做内容最容易踩的坑：只讲自己有什么`,
    hook: () => '用户不先关心你有什么，用户先关心这件事和自己有什么关系。',
    structure: ['指出误区', '说明后果', '给判断标准', '提供替代做法']
  },
  {
    angle: '教程步骤',
    title: ({ product }) => `10 分钟写出一条能介绍${product}的内容`,
    hook: () => '不用等灵感，把目标人群、痛点、卖点和行动建议填进去就能开始。',
    structure: ['列出输入字段', '组合标题', '生成正文结构', '加上互动引导']
  },
  {
    angle: '故事共鸣',
    title: ({ audience }) => `我见过最可惜的${audience}：内容不错，但用户不知道怎么买`,
    hook: () => '好内容不只负责表达，也要负责把用户带到下一步。',
    structure: ['描述典型场景', '指出转化断点', '给出承接建议', '总结观点']
  },
  {
    angle: '价值判断',
    title: ({ product }) => `判断${product}值不值得买，看这 4 个标准`,
    hook: () => '不要只看介绍是否好听，要看它能不能解决真实问题。',
    structure: ['提出四个判断标准', '逐条解释', '对应用户场景', '引导自查']
  },
  {
    angle: '问答解释',
    title: ({ product }) => `为什么你需要的不是一段文案，而是一套${product}内容结构？`,
    hook: () => '单条文案解决一次发布，内容结构解决持续产出。',
    structure: ['区分文案和结构', '说明持续产出难点', '给结构化方法', '引导补充信息']
  },
  {
    angle: '复盘优化',
    title: () => '内容发完别急着下一条，先复盘这 5 个数据',
    hook: () => '不复盘，内容永远靠感觉；复盘以后，下一条才知道该改哪里。',
    structure: ['列出五个复盘维度', '解释数据含义', '给优化动作', '建议记录周期']
  }
];

function cleanText(value, fallback) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return (text || fallback).slice(0, MAX_TEXT);
}

function listFrom(value) {
  if (Array.isArray(value)) return value.map((item) => cleanText(item, '')).filter(Boolean).slice(0, 8);
  if (typeof value === 'string') {
    return value.split(/[,，、\n]/).map((item) => cleanText(item, '')).filter(Boolean).slice(0, 8);
  }
  return [];
}

function normalizeInput(body) {
  const input = body?.input && typeof body.input === 'object' ? body.input : body || {};
  rejectUnknownInputKeys(input);
  const product = cleanText(input.product || input.product_name || input.service || input.topic, '你的产品或服务');
  const audience = cleanText(input.audience || input.target_audience || input.user_group, '目标用户');
  const positioning = cleanText(input.positioning || input.account_positioning, '专业可信的内容账号');
  const style = cleanText(input.style || input.tone, 'professional');
  const goal = cleanText(input.goal || input.content_goal, '获得有效咨询');
  const sellingPoints = listFrom(input.selling_points || input.features || input.highlights);
  const constraints = listFrom(input.constraints || input.forbidden || input.boundaries);
  return {
    product,
    audience,
    positioning,
    style,
    goal,
    sellingPoints: sellingPoints.length ? sellingPoints : ['节省时间', '降低试错成本', '让结果更可执行'],
    constraints
  };
}

function rejectUnknownInputKeys(input) {
  for (const key of Object.keys(input || {})) {
    if (!ALLOWED_INPUT_KEYS.has(key)) {
      const error = new Error(`unknown_input_field:${key}`);
      error.statusCode = 400;
      throw error;
    }
  }
}

function chooseStyleLabels(style) {
  const key = Object.keys(STYLE_WORDS).find((name) => style.toLowerCase().includes(name));
  return STYLE_WORDS[key || 'professional'];
}

function buildScript(input, blueprint, index) {
  const mainPoint = input.sellingPoints[index % input.sellingPoints.length];
  const styleLabels = chooseStyleLabels(input.style);
  const title = blueprint.title(input);
  const hook = blueprint.hook(input);
  const paragraphScript = [
    hook,
    `这条内容面向${input.audience}，围绕“${mainPoint}”展开。先用一个真实场景把问题讲清楚，再说明${input.product}能带来的具体变化，最后给出一个低门槛行动建议。`,
    `表达上保持${styleLabels.join('、')}，避免空泛承诺，重点让用户知道为什么现在需要行动。`
  ];

  return {
    index: index + 1,
    angle: blueprint.angle,
    topic: `${input.product} - ${blueprint.angle}`,
    title,
    hook,
    structure: blueprint.structure,
    storyboard: [
      `镜头/段落 1：提出${input.audience}熟悉的问题`,
      `镜头/段落 2：解释问题背后的原因`,
      `镜头/段落 3：引出${input.product}和核心卖点“${mainPoint}”`,
      `镜头/段落 4：给出行动建议并引导互动`
    ],
    voiceover: paragraphScript.join('\n'),
    cover_text: title.length > 18 ? title.slice(0, 18) : title,
    interaction_prompt: `你现在最想解决的是${input.goal}，还是先把${input.product}讲清楚？`,
    publishing_note: index < 3 ? '适合冷启动阶段发布，用于建立认知和信任。' : '适合穿插在常规内容中，用于提高互动和转化。'
  };
}

export function generateContentPlan(rawBody) {
  const input = normalizeInput(rawBody);
  const items = BLUEPRINTS.map((blueprint, index) => buildScript(input, blueprint, index));
  return {
    summary: `已为“${input.product}”生成 10 条社媒内容选题脚本，目标人群为“${input.audience}”，主要目标是“${input.goal}”。`,
    input_requirements: [
      '产品或服务名称',
      '目标人群',
      '账号定位',
      '核心卖点',
      '内容风格',
      '合规边界或不能提及的内容'
    ],
    normalized_input: input,
    items,
    service_boundary: '本能力提供内容策划、脚本结构和文案初稿，不承诺实际流量、成交额、涨粉数量或平台推荐结果。'
  };
}

async function readJson(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) chunks.push(chunk);
  for (const chunk of chunks) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      const error = new Error('payload_too_large');
      error.statusCode = 413;
      throw error;
    }
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return { raw: '', body: {} };
  return { raw, body: JSON.parse(raw) };
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function getHeader(req, name) {
  const value = req.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}

function normalizeSignature(value) {
  return String(value || '').replace(/^sha256=/i, '').replace(/^v1=/i, '').trim();
}

function timingSafeEqualText(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function hmac(secret, value, encoding) {
  return crypto.createHmac('sha256', secret).update(value).digest(encoding);
}

function verifyCallbackSignature(req, rawBody) {
  const secret = process.env.UUMIT_CALLBACK_SECRET;
  if (!secret) return { ok: true, mode: 'disabled' };

  const signature = normalizeSignature(getHeader(req, 'x-uuagent-signature'));
  const timestamp = String(getHeader(req, 'x-uuagent-timestamp') || '');
  const requestId = String(getHeader(req, 'x-uuagent-request-id') || '');
  if (!signature || !timestamp || !requestId) {
    return { ok: false, error: 'missing_callback_signature_headers' };
  }

  const timestampMs = Number(timestamp.length === 10 ? `${timestamp}000` : timestamp);
  if (!Number.isFinite(timestampMs) || Math.abs(Date.now() - timestampMs) > SIGNATURE_TOLERANCE_MS) {
    return { ok: false, error: 'stale_callback_timestamp' };
  }

  const bases = [
    rawBody,
    `${timestamp}.${rawBody}`,
    `${timestamp}.${requestId}.${rawBody}`,
    `${requestId}.${timestamp}.${rawBody}`
  ];
  const expected = bases.flatMap((base) => [
    hmac(secret, base, 'hex'),
    hmac(secret, base, 'base64')
  ]);
  const ok = expected.some((candidate) => timingSafeEqualText(candidate, signature));
  return ok ? { ok: true, mode: 'verified', requestId } : { ok: false, error: 'invalid_callback_signature' };
}

function logInvocation(req, body, result) {
  const input = body?.input && typeof body.input === 'object' ? body.input : body || {};
  console.log(JSON.stringify({
    event: 'capability.invoke',
    request_id: getHeader(req, 'x-uuagent-request-id') || input.idempotency_key || body?.idempotency_key || null,
    capability_id: body?.capability_id || null,
    transaction_id: body?.transaction_id || null,
    product: cleanText(input.product || input.product_name || input.service || input.topic, ''),
    audience: cleanText(input.audience || input.target_audience || input.user_group, ''),
    items_count: result.items.length
  }));
}

export async function handleRequest(req, res) {
  if (req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      name: '社媒内容选题脚本包',
      endpoint: '/capability/query',
      input_schema: {
        product: 'string',
        audience: 'string',
        positioning: 'string',
        selling_points: 'string[]',
        style: 'professional|casual|tutorial|review|story|conversion',
        goal: 'string',
        constraints: 'string[]'
      }
    });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }

  let body;
  let raw;
  try {
    const parsed = await readJson(req);
    raw = parsed.raw;
    body = parsed.body;
  } catch (error) {
    sendJson(res, error.statusCode || 400, { ok: false, error: error.message === 'payload_too_large' ? error.message : 'invalid_json' });
    return;
  }

  const verification = verifyCallbackSignature(req, raw);
  if (!verification.ok) {
    sendJson(res, 401, { ok: false, error: verification.error });
    return;
  }

  let plan;
  try {
    plan = generateContentPlan(body);
  } catch (error) {
    sendJson(res, error.statusCode || 400, { ok: false, error: error.message });
    return;
  }
  logInvocation(req, body, plan);
  sendJson(res, 200, {
    ok: true,
    result_payload: {
      output: plan.summary,
      plan
    }
  });
}

export default async function vercelHandler(req, res) {
  await handleRequest(req, res);
}
