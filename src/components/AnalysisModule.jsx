import { useState } from 'react';

const fallbackCompetitorMatrix = [
  {
    target: '阿里云',
    platform: '阿里云相关云产品 / 可观测与中间件能力',
    capability: '待结合当前需求核验对应产品能力、控制台入口和文档说明',
    reference: '关注云产品模板化配置、告警规则托管、任务化流程和通知渠道集成',
    gap: '需要补齐我方在当前需求场景下的产品化闭环、默认模板和评审材料',
  },
  {
    target: '腾讯云',
    platform: '腾讯云相关云产品 / 可观测与中间件能力',
    capability: '待结合当前需求核验指标、任务、规则、告警或运维流程能力',
    reference: '关注控制台视图、策略配置、事件记录、通知触达和用户操作路径',
    gap: '需要把技术能力封装成可配置、可观测、可验收的产品能力',
  },
  {
    target: '华为云',
    platform: '华为云相关云产品 / 云监控与应用运维能力',
    capability: '待结合当前需求核验资源监控、流程编排、告警订阅和运维视图能力',
    reference: '关注统一运维入口、指标看板、阈值告警和多环境交付适配',
    gap: '需要明确我方在私有化、存量客户和低版本环境中的交付边界',
  },
  {
    target: '原生平台',
    platform: '官方开源生态 / 原生工具链',
    capability: '待核验官方文档、Exporter、CLI、API、插件或社区工具提供的底层能力',
    reference: '可作为底层实现依据，但需要产品侧补齐控制台体验、状态观测和交付说明',
    gap: '原生能力通常偏工具化，需要我方补齐面向技术产品经理的评审级产品体验',
  },
];

function DataTable({ table }) {
  if (!table) return null;

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead className="bg-[#F5F5F7] text-[#6E6E73]">
            <tr>
              {table.columns.map((column) => (
                <th
                  className={`border-b border-black/[0.06] px-4 py-3 font-semibold ${
                    column === '对标对象' ? 'w-32 whitespace-nowrap' : ''
                  }`}
                  key={column}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06]">
            {table.rows.map((row) => (
              <tr className="transition hover:bg-[#F5F5F7]" key={row.join('-')}>
                {row.map((cell, index) => (
                  <td
                    className={`px-4 py-3 align-top ${
                      index === 0 ? 'w-36 font-semibold text-[#1D1D1F]' : 'text-[#424245]'
                    }`}
                    key={`${cell}-${index}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TextList({ items, compact = false, variant = 'default' }) {
  if (!items?.length) return null;

  const isNotice = ['risk', 'dependency', 'logic', 'implementation'].includes(variant);
  const accentClass =
    variant === 'risk'
      ? 'bg-[#FF9500]'
      : variant === 'dependency'
        ? 'bg-[#06B6D4]'
        : variant === 'implementation'
          ? 'bg-[#A855F7]'
          : 'bg-[#0071E3]';
  const noticeClass =
    variant === 'risk'
      ? 'border-[#FF9500]/16 bg-white/45'
      : variant === 'dependency'
        ? 'border-[#06B6D4]/16 bg-white/45'
        : variant === 'implementation'
          ? 'border-[#A855F7]/16 bg-white/45'
          : 'border-[#0071E3]/16 bg-white/45';

  return (
    <ul className={compact ? 'mt-3 space-y-2' : 'mt-4 space-y-3'}>
      {items.map((item) => (
        <li
          className={`flex gap-3 text-sm leading-7 text-[#424245] ${
            isNotice
              ? `rounded-2xl border px-4 py-2.5 ${noticeClass}`
              : ''
          }`}
          key={item}
        >
          <span
            className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${
              isNotice ? accentClass : 'bg-[#0071E3]'
            }`}
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function fixedItems(items, fallbackItems = [], count = 3) {
  const merged = [...(items || []), ...fallbackItems];
  return merged.slice(0, count);
}

function StandardSection({ section, fallbackItems, heading, emphasis = false, table }) {
  const resolvedHeading = heading || section?.heading;
  const items = section?.points || section?.items || fallbackItems;
  const resolvedTable = table || section?.table;
  const isRisk = resolvedHeading.includes('风险');
  const isDependency = resolvedHeading.includes('依赖');
  const isLogic = resolvedHeading.includes('功能逻辑');
  const isImplementation = resolvedHeading.includes('实现');

  if (!resolvedHeading) return null;

  return (
    <section
      className={`rounded-2xl border p-5 transition duration-200 hover:-translate-y-0.5 ${
        isRisk
          ? 'border-[#FF9500]/22 bg-[linear-gradient(135deg,#FFE0B8_0%,#FFF2DC_52%,#FFFFFF_100%)] hover:shadow-[0_14px_38px_rgba(255,149,0,0.10)]'
          : isDependency
            ? 'border-[#06B6D4]/22 bg-[linear-gradient(135deg,#CFF9F5_0%,#DCEEFF_58%,#FFFFFF_100%)] hover:shadow-[0_14px_38px_rgba(6,182,212,0.08)]'
            : emphasis
              ? 'border-[#0071E3]/22 bg-[linear-gradient(135deg,#D4EAFF_0%,#EAF4FF_55%,#FFFFFF_100%)] hover:shadow-[0_14px_38px_rgba(0,113,227,0.10)]'
              : isImplementation
                ? 'border-[#A855F7]/22 bg-[linear-gradient(135deg,#E8D4FF_0%,#F5EAFF_55%,#FFFFFF_100%)] hover:shadow-[0_14px_38px_rgba(168,85,247,0.09)]'
                : 'border-black/[0.06] bg-[linear-gradient(135deg,#FFFFFF_0%,#EEF4FF_58%,#FFF7FB_100%)] backdrop-blur hover:shadow-[0_14px_38px_rgba(0,0,0,0.07)]'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold text-[#1D1D1F]">{resolvedHeading}</h3>
      </div>
      <DataTable table={resolvedTable} />
      {!resolvedTable && (
        <TextList
          items={items}
          variant={
            isRisk
              ? 'risk'
              : isDependency
                ? 'dependency'
                : isImplementation
                  ? 'implementation'
                  : isLogic
                    ? 'logic'
                    : 'default'
          }
        />
      )}
    </section>
  );
}

function ChecklistSection({ heading, items, storageKey }) {
  const [checkedItems, setCheckedItems] = useState({});
  const isAction = storageKey === 'actions';

  function toggleItem(index) {
    setCheckedItems((current) => ({
      ...current,
      [`${storageKey}-${index}`]: !current[`${storageKey}-${index}`],
    }));
  }

  return (
    <section
      className={`rounded-2xl border p-5 transition duration-200 hover:-translate-y-0.5 ${
        isAction
          ? 'border-[#34C759]/22 bg-[linear-gradient(135deg,#D3F4DC_0%,#EAFBEF_58%,#FFFFFF_100%)] hover:shadow-[0_14px_38px_rgba(52,199,89,0.09)]'
          : 'border-[#0071E3]/20 bg-[linear-gradient(135deg,#DCEEFF_0%,#EAF4FF_58%,#FFFFFF_100%)] hover:shadow-[0_14px_38px_rgba(0,113,227,0.08)]'
      }`}
    >
      <h3 className="text-base font-semibold text-[#1D1D1F]">{heading}</h3>
      <ul className="mt-4 space-y-3">
        {items.map((item, index) => {
          const checked = Boolean(checkedItems[`${storageKey}-${index}`]);

          return (
            <li key={item}>
              <button
                className="flex w-full items-start gap-3 rounded-2xl border border-black/[0.06] bg-white/82 px-3 py-3 text-left backdrop-blur transition hover:-translate-y-0.5 hover:border-[#0071E3]/20 hover:bg-white hover:shadow-[0_8px_20px_rgba(0,0,0,0.05)]"
                onClick={() => toggleItem(index)}
                type="button"
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                    checked
                      ? 'border-[#34C759]/30 bg-[#34C759] text-white'
                      : 'border-[#0071E3]/20 bg-white text-transparent'
                  }`}
                >
                  ✓
                </span>
                <span
                  className={`text-sm leading-6 ${
                    checked ? 'text-[#86868B] line-through decoration-[#86868B]' : 'text-[#424245]'
                  }`}
                >
                  {item}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function buildCompetitorRows(module) {
  const sections = Array.isArray(module?.sections) ? module.sections : [];
  const rows = sections
    .filter((section) => section?.heading)
    .map((section, index) => {
      const fallback = fallbackCompetitorMatrix[index] || fallbackCompetitorMatrix.at(-1);
      const points = section.points?.length ? section.points : section.items || [];
      const point = (position) => points[position]?.replace(/^.*?[：:]\s*/, '').trim();
      const target = section.heading.includes('阿里')
        ? '阿里云'
        : section.heading.includes('腾讯')
          ? '腾讯云'
          : section.heading.includes('华为')
            ? '华为云'
            : section.heading.includes('原生')
              ? '原生平台'
              : fallback.target;

      return {
        target,
        platform: point(0) || fallback.platform,
        capability: point(1) || points[0] || fallback.capability,
        reference: point(2) || points[1] || fallback.reference,
        gap: point(3) || points[2] || fallback.gap,
      };
    });

  return fallbackCompetitorMatrix.map((fallback, index) => rows[index] || fallback);
}

function CompetitorMatrixTable({ module }) {
  const columns = ['对标对象', '产品/平台', '已有能力', '可借鉴点', '我方差距'];
  const competitorRows = buildCompetitorRows(module);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#0071E3]/18 bg-[linear-gradient(135deg,#FFFFFF_0%,#EAF4FF_58%,#F8EFFF_100%)] shadow-[0_12px_34px_rgba(0,0,0,0.06)] backdrop-blur">
      <div className="overflow-x-auto">
        <table className="min-w-[920px] border-collapse text-left text-sm">
          <thead className="bg-[linear-gradient(135deg,#EAF4FF,#F8F7FF)] text-[#6E6E73]">
            <tr>
              {columns.map((column) => (
                <th className="border-b border-black/[0.06] px-4 py-3 font-semibold" key={column}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06]">
            {competitorRows.map((row) => (
              <tr className="align-top transition hover:bg-[#F5F5F7]" key={row.target}>
                <td className="w-32 whitespace-nowrap px-4 py-4 font-semibold text-[#1D1D1F]">
                  {row.target}
                </td>
                <td className="px-4 py-4 text-[#0071E3]">{row.platform}</td>
                <td className="px-4 py-4 text-[#424245]">{row.capability}</td>
                <td className="px-4 py-4 text-[#424245]">{row.reference}</td>
                <td className="px-4 py-4 text-[#424245]">{row.gap}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CompetitiveGapAnalysis({ module }) {
  return <CompetitorMatrixTable module={module} />;
}

function ReviewPackageCard({ children, description, order, title }) {
  return (
    <article className="rounded-[28px] border border-black/[0.06] bg-[linear-gradient(135deg,#FFFFFF_0%,#EEF4FF_58%,#FFF0F6_100%)] p-6 shadow-[0_18px_55px_rgba(0,0,0,0.07)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_22px_70px_rgba(0,0,0,0.09)] lg:p-7">
      <header className="mb-5 flex flex-col gap-3 border-b border-black/[0.06] pb-5 sm:flex-row sm:items-start">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0071E3] text-base font-bold text-white shadow-[0_10px_24px_rgba(0,113,227,0.20)]">
          {order}
        </span>
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.01em] text-[#1D1D1F]">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-[#6E6E73]">{description}</p>
        </div>
      </header>
      {children}
    </article>
  );
}

const moduleLookup = {
  'requirement-breakdown': {
    aliases: ['requirement-breakdown', 'demand-breakdown'],
    order: '01',
    titleKeywords: ['需求拆解'],
  },
  'industry-benchmark': {
    aliases: [
      'industry-benchmark',
      'competitive-analysis',
      'competitor-analysis',
      'competitive-gap-analysis',
    ],
    order: '02',
    titleKeywords: ['竞品', '对标', '能力差距'],
  },
  'product-decision': {
    aliases: ['product-decision', 'risk-dependency', 'risks-and-dependencies'],
    order: '03',
    titleKeywords: ['风险', '依赖'],
  },
  'review-action-list': {
    aliases: ['review-action-list', 'review-actions', 'action-list'],
    order: '04',
    titleKeywords: ['评审问题', '会前行动', '行动清单'],
  },
};

function getModule(analysis, id) {
  const modules = Array.isArray(analysis?.modules) ? analysis.modules : [];
  const lookup = moduleLookup[id] || { aliases: [id] };

  return (
    modules.find((module) => lookup.aliases.includes(module?.id)) ||
    modules.find((module) => module?.order === lookup.order) ||
    modules.find((module) =>
      lookup.titleKeywords?.some((keyword) => module?.title?.includes(keyword)),
    )
  );
}

function getSection(module, keyword) {
  return module?.sections.find((section) => section.heading.includes(keyword));
}

function getSectionAny(module, keywords) {
  return module?.sections.find((section) =>
    keywords.some((keyword) => section.heading.includes(keyword)),
  );
}

function ReviewPackage({ analysis }) {
  const breakdown = getModule(analysis, 'requirement-breakdown');
  const benchmark = getModule(analysis, 'industry-benchmark');
  const decision = getModule(analysis, 'product-decision');
  const actions = getModule(analysis, 'review-action-list');

  const functionSection = getSectionAny(breakdown, ['功能', '需求']) || breakdown?.sections[0];
  const implementationSection = getSectionAny(breakdown, ['实现', '原理', '方法']);
  const riskSection = getSectionAny(decision, ['风险', '兜底']);
  const dependencySection = getSectionAny(decision, ['依赖', '权限', '版本', '环境']);
  const questions = getSectionAny(actions, ['待确认', '问题']) || actions?.sections[0];
  const next = getSectionAny(actions, ['下一步', '产物', '行动']);

  const functionItems = fixedItems(functionSection?.points || functionSection?.items, [
    '说明需求要解决的用户问题、核心场景和首要产品价值。',
    '明确用户在控制台中需要完成的关键任务，以及任务成功后的可见结果。',
    '把能力边界拆成可评审、可验收、可交付的产品功能点。',
  ]);
  const implementationItems = fixedItems(implementationSection?.points || implementationSection?.items, [
    '梳理底层能力依赖、控制台任务流程、状态回写和失败处理方式。',
    '明确接口、权限、版本兼容、任务调度和执行日志等后端依赖。',
    '定义异常处理、重试机制、校验方式和交付兜底路径。',
  ]);
  const questionItems = fixedItems(questions?.items || questions?.points, [
    '确认目标用户、版本范围、交付形态、权限边界和验收标准。',
    '确认首版必须覆盖的核心场景，以及暂不进入本期的能力边界。',
    '确认是否涉及存量客户、私有化环境、低版本兼容或生产数据变更。',
    '确认异常失败后的重试、回滚、审计和人工接管方式。',
    '确认评审通过后需要输出的 PRD、原型、文档和研发排期材料。',
  ], 5);
  const actionItems = fixedItems(next?.items || next?.points, [
    '准备竞品截图、流程草图、接口依赖、风险清单和 MVP 边界说明。',
    '补充版本能力矩阵，明确不同部署形态下的支持范围。',
    '整理用户场景和验收标准，避免评审现场只讨论技术实现。',
    '准备风险兜底说明，覆盖失败重试、权限控制、数据校验和审计。',
    '会前同步研发、测试、交付和运维，确认是否存在明显阻塞项。',
  ], 5);
  const riskSourceItems = riskSection?.points || riskSection?.items || [];
  const dependencySourceItems = dependencySection?.points || dependencySection?.items || [];
  const riskItems = fixedItems(
    riskSourceItems,
    [
      '需要确认目标技术版本是否支持本需求所依赖的底层能力。',
      '需要明确控制台操作权限、数据变更边界和误操作兜底机制。',
      '需要确认异常失败后的重试、回滚、审计和人工接管方式。',
    ],
    3,
  );
  const dependencyItems = fixedItems(
    dependencySourceItems,
    [
      '需要确认公有云、私有化和存量客户环境是否采用同一套交付方案。',
      '需要提前明确网络连通、账号权限、数据写入和审计要求。',
      '需要同步研发、测试、交付和运维团队确认关键阻塞项。',
    ],
    3,
  );

  const cards = [
    {
      order: '01',
      title: '需求拆解',
      description: '把需求拆成产品侧能评审的功能逻辑和实现方法。',
      content: (
        <div className="grid gap-4 lg:grid-cols-2">
          <StandardSection
            emphasis
            heading="功能逻辑"
            fallbackItems={functionItems}
          />
          <StandardSection
            heading="实现方法"
            fallbackItems={implementationItems}
          />
        </div>
      ),
    },
    {
      order: '02',
      title: '竞品分析与能力差距',
      description: '对照阿里云、腾讯云、华为云和原生生态，识别可借鉴能力与我方差距。',
      content: <CompetitiveGapAnalysis module={benchmark} />,
    },
    {
      order: '03',
      title: '风险与依赖',
      description: '把权限、版本、数据安全、兼容性和交付兜底等评审风险提前暴露。',
      content: (
        <div className="grid gap-4 lg:grid-cols-2">
          <StandardSection heading="风险" fallbackItems={riskItems} />
          <StandardSection heading="依赖" fallbackItems={dependencyItems} />
        </div>
      ),
    },
    {
      order: '04',
      title: '评审问题与会前行动',
      description: '沉淀评审会上必须确认的问题，以及会前需要准备的材料和动作。',
      content: (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChecklistSection heading="待确认问题" items={questionItems} storageKey="questions" />
          <ChecklistSection heading="会前行动清单" items={actionItems} storageKey="actions" />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {cards.map((card) => (
        <ReviewPackageCard
          description={card.description}
          key={card.order}
          order={card.order}
          title={card.title}
        >
          {card.content}
        </ReviewPackageCard>
      ))}
    </div>
  );
}

export function AnalysisModule({ module }) {
  return (
    <article className="rounded-[28px] border border-black/[0.06] bg-white/90 p-6 shadow-[0_18px_55px_rgba(0,0,0,0.07)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_22px_70px_rgba(0,0,0,0.09)] lg:p-7">
      <header className="mb-6 flex flex-col gap-3 border-b border-black/[0.06] pb-5 sm:flex-row sm:items-center">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0071E3] text-lg font-semibold text-white">
          {module.order}
        </span>
        <div>
          <p className="text-sm font-semibold text-[#0071E3]">评审材料</p>
          <h2 className="text-2xl font-semibold text-[#1D1D1F]">{module.title}</h2>
        </div>
      </header>

      <div className="grid gap-4">
        {module.sections.map((section) => (
          <StandardSection key={section.heading} section={section} />
        ))}
      </div>
    </article>
  );
}

export function ReviewPackageView({ analysis }) {
  return <ReviewPackage analysis={analysis} />;
}
