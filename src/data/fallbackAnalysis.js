import { mockAnalysis } from './mockAnalysis.js';

function cloneAnalysis(source) {
  return JSON.parse(JSON.stringify(source));
}

function extractTitle(requirement) {
  const firstLine = String(requirement || '').split('\n')[0] || '';
  return firstLine.replace(/^一句话需求：/, '').trim() || '基础设施产品需求评审';
}

function getModule(analysis, id) {
  return analysis.modules.find((module) => module.id === id);
}

function createZooKeeperFallback(requirement) {
  const title = extractTitle(requirement);
  const analysis = cloneAnalysis(mockAnalysis);

  analysis.scenario = {
    title,
    targetUser: '技术产品经理',
    reviewGoal:
      '帮助评审团队判断 ZooKeeper 监控告警能力是否需要产品化建设，并明确功能逻辑、实现方法、竞品差距、风险依赖和会前确认事项。',
  };

  getModule(analysis, 'requirement-breakdown').sections = [
    {
      heading: '功能逻辑介绍',
      points: [
        '面向 ZooKeeper 集群新增监控告警能力，核心目标是让产品、研发和运维可以及时发现节点不可用、连接数异常、请求延迟升高和 leader 选举异常等问题。',
        '控制台需要把监控对象拆成集群、节点、会话、请求、存储和告警规则几个层级，支持查看当前状态、历史趋势、异常明细和告警记录。',
        '首版应重点覆盖高频运维场景：默认指标看板、内置告警模板、阈值配置、通知渠道、告警静默和基础处置建议。',
      ],
    },
    {
      heading: '实现方法',
      points: [
        '指标采集侧可优先复用 ZooKeeper 四字命令、JMX Exporter 或 Prometheus Exporter，统一沉淀为控制台可展示的标准指标模型。',
        '告警侧需要建设规则配置、阈值判断、告警去重、告警升级、通知路由和告警历史记录，避免只提供裸指标而无法形成闭环。',
        '交付侧需要按公有云、私有化和存量集群区分采集部署方式，并明确低版本 ZooKeeper 的指标兼容范围。',
      ],
    },
  ];

  getModule(analysis, 'industry-benchmark').sections = [
    {
      heading: '阿里云方案',
      points: [
        '产品/平台：阿里云云监控 / 可观测监控 Prometheus 版 / MSE 相关可观测能力',
        '已有能力：可提供云资源监控、Prometheus 指标采集、告警规则和通知渠道等通用监控能力',
        '可借鉴点：内置指标模板、告警规则托管、通知渠道集成和云产品监控入口统一',
        '我方差距：需要补齐 ZooKeeper 专属指标口径、默认告警模板和控制台处置闭环',
      ],
    },
    {
      heading: '腾讯云方案',
      points: [
        '产品/平台：腾讯云可观测平台 / Prometheus 监控服务 / 中间件监控能力',
        '已有能力：可覆盖指标采集、仪表盘、告警策略、通知渠道和事件查看等通用能力',
        '可借鉴点：监控视图产品化、告警策略配置、链路化事件查看和多渠道通知',
        '我方差距：需要把 ZooKeeper 节点健康、leader 状态、连接数和请求延迟做成开箱即用模板',
      ],
    },
    {
      heading: '华为云方案',
      points: [
        '产品/平台：华为云云监控服务 CES / 应用运维管理 AOM',
        '已有能力：可提供资源指标采集、阈值告警、日志关联、通知订阅和运维视图',
        '可借鉴点：监控告警与运维事件联动、指标看板沉淀和统一告警管理',
        '我方差距：需要确认 ZooKeeper 托管或自建场景下的采集适配、告警模板和私有化交付能力',
      ],
    },
    {
      heading: '原生平台',
      points: [
        '产品/平台：Apache ZooKeeper 官方能力 + JMX / Prometheus Exporter 生态',
        '已有能力：可通过四字命令、JMX 指标和 Exporter 获取节点状态、连接数、延迟和请求等基础指标',
        '可借鉴点：原生指标可作为底层采集依据，Exporter 生态可作为快速接入方案',
        '我方差距：原生能力偏工具和运维脚本，缺少面向产品评审和控制台交付的指标模板、规则配置和告警闭环',
      ],
    },
  ];

  getModule(analysis, 'product-decision').sections = [
    {
      heading: '风险',
      points: [
        '指标覆盖风险：ZooKeeper 不同版本、部署形态和采集方式暴露的指标不完全一致，需要先确认首版默认指标范围。',
        '告警噪声风险：连接数抖动、瞬时延迟和 leader 选举可能造成频繁告警，需要设计去重、静默、恢复通知和告警升级策略。',
        '采集稳定性风险：私有化或存量集群可能存在网络隔离、权限不足和 exporter 部署受限，导致监控数据不完整。',
      ],
    },
    {
      heading: '依赖',
      points: [
        '采集链路依赖：需要确认使用四字命令、JMX Exporter 还是 Prometheus Exporter，并明确不同方式的版本兼容和安全限制。',
        '告警平台依赖：需要对接现有通知渠道、告警规则引擎、事件中心和用户权限体系，避免告警只能展示不能触达。',
        '交付环境依赖：需要确认公有云、私有化和存量客户是否采用同一套部署方案，以及是否允许在节点侧安装采集组件。',
      ],
    },
  ];

  getModule(analysis, 'review-action-list').sections = [
    {
      heading: '待确认问题',
      items: [
        '首版监控对象是否只覆盖 ZooKeeper 集群和节点，还是需要同时覆盖业务客户端连接视角？',
        '默认指标是否必须包含 leader 状态、节点存活、连接数、请求延迟、磁盘使用和未完成请求数？',
        '告警阈值采用平台默认模板、用户自定义，还是两者同时支持？',
        '私有化环境是否允许部署 Exporter 或开放 JMX 端口，权限和安全边界如何定义？',
        '告警通知需要对接哪些渠道，例如短信、邮件、企业微信、钉钉或现有事件中心？',
      ],
    },
    {
      heading: '会前行动清单',
      items: [
        '整理 ZooKeeper 首版指标清单，标注指标来源、采集方式、刷新频率和默认阈值建议。',
        '准备监控看板草图，覆盖集群概览、节点详情、告警列表和告警规则配置。',
        '梳理公有云、私有化和存量客户三类部署形态下的采集链路差异。',
        '补充告警闭环流程，包括触发、去重、通知、升级、恢复和历史追踪。',
        '会前同步研发、运维和交付团队，确认 Exporter、JMX、权限和网络连通是否存在阻塞项。',
      ],
    },
  ];

  return analysis;
}

function createGenericFallback(requirement) {
  const title = extractTitle(requirement);
  const analysis = cloneAnalysis(mockAnalysis);

  analysis.scenario.title = title;
  analysis.scenario.reviewGoal = `帮助评审团队围绕“${title}”形成可讨论的需求拆解、竞品分析、风险依赖和会前行动清单。`;

  getModule(analysis, 'requirement-breakdown').sections = [
    {
      heading: '功能逻辑介绍',
      points: [
        `围绕“${title}”明确目标用户、核心场景和首版要解决的主问题，避免需求停留在一句技术能力描述。`,
        '把能力拆成控制台入口、配置流程、执行状态、结果展示和异常处理，形成可评审的产品闭环。',
        '首版优先覆盖高频、可验收、可交付的路径，把低频扩展能力放入后续版本。',
      ],
    },
    {
      heading: '实现方法',
      points: [
        '先确认底层技术能力、版本兼容范围、权限边界和部署形态，再设计控制台交互和任务流程。',
        '后端需要沉淀标准状态模型、执行记录、异常原因、审计日志和必要的重试机制。',
        '交付前需要准备验收口径、灰度方案、兜底路径和会前确认清单。',
      ],
    },
  ];

  getModule(analysis, 'product-decision').sections = [
    {
      heading: '风险',
      points: [
        `范围失控风险：“${title}”如果不明确首版边界，容易从一个核心能力扩散成完整平台建设。`,
        '兼容性风险：不同版本、部署形态和存量客户环境可能导致实现方式不一致。',
        '验收风险：如果缺少明确指标、状态和结果展示，评审通过后仍可能无法判断是否交付完成。',
      ],
    },
    {
      heading: '依赖',
      points: [
        '需要研发确认底层能力是否可稳定封装为接口或任务。',
        '需要测试和交付确认存量环境、私有化环境和低版本场景的覆盖范围。',
        '需要产品提前准备原型、验收标准、风险兜底和版本节奏。',
      ],
    },
  ];

  return analysis;
}

export function createFallbackAnalysis(requirement) {
  const normalized = String(requirement || '').toLowerCase();

  if (normalized.includes('zk') || normalized.includes('zookeeper')) {
    return createZooKeeperFallback(requirement);
  }

  if (normalized.includes('milvus')) {
    return cloneAnalysis(mockAnalysis);
  }

  return createGenericFallback(requirement);
}
