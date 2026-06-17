import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import OpenAI from 'openai';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = Number(process.env.PORT || 3001);
const provider = (process.env.AI_PROVIDER || 'openai').toLowerCase();
const openAIModel = process.env.OPENAI_MODEL || 'gpt-5.5';
const deepSeekModel = process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash';
const modelTimeoutMs = Number(process.env.MODEL_TIMEOUT_MS || 60000);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

if (process.env.NODE_ENV !== 'production') {
  app.get('/', (_request, response) => {
    response.json({
      message: 'AI Infrastructure Decision Copilot API is running.',
      frontend: 'http://127.0.0.1:5173/',
      health: '/api/health',
    });
  });
}

app.get('/api/health', (_request, response) => {
  response.json({
    ok: true,
    provider,
    model: provider === 'deepseek' ? deepSeekModel : openAIModel,
  });
});

const analysisSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['scenario', 'modules'],
  properties: {
    scenario: {
      type: 'object',
      additionalProperties: false,
      required: ['title', 'targetUser', 'reviewGoal'],
      properties: {
        title: { type: 'string' },
        targetUser: { type: 'string' },
        reviewGoal: { type: 'string' },
      },
    },
    modules: {
      type: 'array',
      minItems: 4,
      maxItems: 4,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'order', 'title', 'sections'],
        properties: {
          id: { type: 'string' },
          order: { type: 'string' },
          title: { type: 'string' },
          sections: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['heading', 'points', 'items', 'table', 'officialDoc'],
              properties: {
                heading: { type: 'string' },
                points: {
                  type: 'array',
                  items: { type: 'string' },
                },
                items: {
                  type: 'array',
                  items: { type: 'string' },
                },
                table: {
                  anyOf: [
                    {
                      type: 'object',
                      additionalProperties: false,
                      required: ['columns', 'rows'],
                      properties: {
                        columns: {
                          type: 'array',
                          minItems: 2,
                          items: { type: 'string' },
                        },
                        rows: {
                          type: 'array',
                          items: {
                            type: 'array',
                            minItems: 2,
                            items: { type: 'string' },
                          },
                        },
                      },
                    },
                    { type: 'null' },
                  ],
                },
                officialDoc: {
                  anyOf: [
                    {
                      type: 'object',
                      additionalProperties: false,
                      required: ['label', 'url'],
                      properties: {
                        label: { type: 'string' },
                        url: { type: 'string' },
                      },
                    },
                    { type: 'null' },
                  ],
                },
              },
            },
          },
        },
      },
    },
  },
};

const instructions = `
你是一个面向技术产品经理的 AI 需求评审准备助手。
请根据用户输入的基础设施产品需求，生成产品评审前可直接使用的分析材料。

输出必须是 JSON，且结构对齐：
1. scenario: title, targetUser, reviewGoal
2. modules: 四个模块，顺序必须是：
   - 01 需求拆解
   - 02 竞品分析与能力差距
   - 03 风险与依赖
   - 04 评审问题与会前行动

内容要求：
- 使用产品经理评审材料口吻，不要写成纯技术科普。
- 每个 section 的 points 或 items 使用数组。
- 01 需求拆解必须包含两个 section：功能逻辑、实现方法；每个 section 的 points 固定 3 条。
- 02 竞品分析与能力差距必须包含四个 section，顺序固定为：阿里云方案、腾讯云方案、华为云方案、原生平台；每个 section 的 points 固定 4 条，顺序必须是：产品/平台、已有能力、可借鉴点、我方差距。内容必须围绕用户输入需求，不要输出“来源状态”，不要沿用示例里的 Milvus 内容。
- 03 风险与依赖必须包含两个 section：风险、依赖；每个 section 的 points 固定 3 条。内容必须点名用户输入里的技术对象和需求场景，例如 ZooKeeper 监控告警要围绕指标覆盖、采集链路、阈值噪声、告警路由、通知升级、部署形态和权限边界展开，不要写泛泛而谈的通用风险。
- 04 评审问题与会前行动必须包含两个 section：待确认问题、会前行动清单；每个 section 的 items 固定 5 条。
- 不要输出一句话结论、评审作战卡、MVP 范围与非目标、方案决策、分析依据。
`;

const jsonOutputExample = `
请输出 json，示例结构如下：
{
  "scenario": {
    "title": "用户输入的需求标题",
    "targetUser": "中间件产品经理",
    "reviewGoal": "评审目标"
  },
    "modules": [
    {
      "id": "requirement-breakdown",
      "order": "01",
      "title": "需求拆解",
      "sections": [
        {
          "heading": "功能逻辑",
          "points": ["固定输出 3 条"],
          "items": [],
          "table": null,
          "officialDoc": null
        }
      ]
    }
  ]
}
`;

const moduleDefaults = [
  { id: 'requirement-breakdown', order: '01', title: '需求拆解' },
  { id: 'industry-benchmark', order: '02', title: '竞品分析与能力差距' },
  { id: 'product-decision', order: '03', title: '风险与依赖' },
  { id: 'review-action-list', order: '04', title: '评审问题与会前行动' },
];

function parseResponseJson(response) {
  const text = response.output_text;

  if (!text) {
    throw new Error('OpenAI response did not include output_text.');
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`OpenAI response was not valid JSON: ${error.message}`);
  }
}

function parseChatCompletionJson(completion) {
  const text = completion.choices?.[0]?.message?.content;

  if (!text) {
    throw new Error('Model response did not include message content.');
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`Model response was not valid JSON: ${error.message}`);
  }
}

function toStringArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item) => typeof item === 'string' && item.trim());
}

function normalizeTable(table) {
  if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows)) {
    return null;
  }

  const columns = toStringArray(table.columns);
  const rows = table.rows
    .filter((row) => Array.isArray(row))
    .map((row) => row.map((cell) => String(cell || '').trim()).filter(Boolean))
    .filter((row) => row.length >= 2);

  if (columns.length < 2 || rows.length === 0) {
    return null;
  }

  return { columns, rows };
}

function normalizeOfficialDoc(officialDoc) {
  if (!officialDoc?.url) {
    return null;
  }

  return {
    label: officialDoc.label || '查看官方文档',
    url: officialDoc.url,
  };
}

function normalizeSection(section, fallbackHeading) {
  const points = toStringArray(section?.points);
  const items = toStringArray(section?.items);

  return {
    heading: section?.heading || fallbackHeading,
    points,
    items,
    table: normalizeTable(section?.table),
    officialDoc: normalizeOfficialDoc(section?.officialDoc),
  };
}

function normalizeAnalysis(analysis, requirement) {
  const modules = Array.isArray(analysis?.modules) ? analysis.modules : [];

  return {
    scenario: {
      title: analysis?.scenario?.title || requirement,
      targetUser: analysis?.scenario?.targetUser || '中间件产品经理',
      reviewGoal:
        analysis?.scenario?.reviewGoal ||
        '帮助评审团队快速理解需求价值、方案边界、行业对标、落地路径和关键风险。',
    },
    modules: moduleDefaults.map((defaultModule, index) => {
      const source =
        modules.find((module) => module?.id === defaultModule.id) ||
        modules.find((module) => module?.order === defaultModule.order) ||
        modules[index] ||
        {};
      const sourceSections = Array.isArray(source.sections) ? source.sections : [];
      const sections =
        sourceSections.length > 0
          ? sourceSections.map((section, sectionIndex) =>
              normalizeSection(section, `分析要点 ${sectionIndex + 1}`),
            )
          : [
              normalizeSection(
                {
                  points: ['模型未返回该模块的详细内容，建议在评审前补充确认。'],
                },
                '待补充内容',
              ),
            ];

      return {
        id: defaultModule.id,
        order: defaultModule.order,
        title: defaultModule.title,
        sections,
      };
    }),
  };
}

function createClient() {
  if (provider === 'deepseek') {
    if (!process.env.DEEPSEEK_API_KEY) {
      throw new Error('DEEPSEEK_API_KEY is not configured on the server.');
    }

    return new OpenAI({
      apiKey: process.env.DEEPSEEK_API_KEY,
      baseURL: 'https://api.deepseek.com',
    });
  }

  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not configured on the server.');
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

function withTimeout(promise, timeoutMs) {
  let timeoutId;

  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`Model request timed out after ${timeoutMs}ms.`));
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => {
    clearTimeout(timeoutId);
  });
}

async function generateWithOpenAI(client, requirement) {
  const result = await withTimeout(
    client.responses.create({
      model: openAIModel,
      instructions,
      input: JSON.stringify({ requirement }),
      text: {
        format: {
          type: 'json_schema',
          name: 'infrastructure_analysis',
          strict: true,
          schema: analysisSchema,
        },
      },
    }),
    modelTimeoutMs,
  );

  return parseResponseJson(result);
}

async function generateWithDeepSeek(client, requirement) {
  const completion = await withTimeout(
    client.chat.completions.create({
      model: deepSeekModel,
      messages: [
        {
          role: 'system',
          content: `${instructions}\n${jsonOutputExample}`,
        },
        {
          role: 'user',
          content: `请基于以下基础设施产品需求生成 json 分析材料：${requirement}`,
        },
      ],
      response_format: {
        type: 'json_object',
      },
      stream: false,
    }),
    modelTimeoutMs,
  );

  return parseChatCompletionJson(completion);
}

app.post('/api/analyze', async (request, response) => {
  const requirement = String(request.body?.requirement || '').trim();

  if (!requirement) {
    return response.status(400).json({
      error: 'INVALID_REQUIREMENT',
      message: 'requirement is required.',
    });
  }

  try {
    const client = createClient();
    const result =
      provider === 'deepseek'
        ? await generateWithDeepSeek(client, requirement)
        : await generateWithOpenAI(client, requirement);

    return response.json(normalizeAnalysis(result, requirement));
  } catch (error) {
    console.error(error);

    return response.status(500).json({
      error: 'MODEL_GENERATION_FAILED',
      message: error instanceof Error ? error.message : 'Unknown model generation error.',
    });
  }
});

if (process.env.NODE_ENV === 'production') {
  const distPath = path.resolve(__dirname, '../dist');

  app.use(express.static(distPath));
  app.get('*', (request, response) => {
    if (request.path.startsWith('/api')) {
      return response.status(404).json({
        error: 'NOT_FOUND',
        message: 'API route not found.',
      });
    }

    return response.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(port, () => {
  console.log(`API server listening on http://127.0.0.1:${port}`);
  console.log(`AI provider: ${provider}`);
});
