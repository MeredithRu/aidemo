import { useEffect, useRef, useState } from 'react';
import { ReviewPackageView } from './components/AnalysisModule';
import { createFallbackAnalysis } from './data/fallbackAnalysis';
import { mockAnalysis } from './data/mockAnalysis';

const capabilityTags = [
  '需求拆解',
  '竞品分析',
  '功能逻辑',
  '实现方法',
  '风险识别',
  '评审问题',
  '行动清单',
];

const focusOptions = ['用户价值', '竞品分析', 'MVP 边界', '风险兜底', '版本路径'];

const constraintOptions = [
  '私有化交付',
  '存量客户',
  '低版本兼容',
  '需要可视化',
  '周期紧张',
];

const exampleRequirements = [
  {
    name: 'Milvus 数据迁移：用户希望将旧 Milvus 集群中的向量数据迁移到新集群，并支持进度查看、失败重试和基础校验。',
    focusPoints: ['用户价值', '竞品分析', 'MVP 边界', '风险兜底'],
    constraints: ['私有化交付', '存量客户', '低版本兼容', '需要可视化'],
  },
  {
    name: 'Kafka 限流能力评审：多租户 Kafka 集群存在突发流量互相影响的问题，需要评估 Topic、租户和生产端维度的限流能力。',
    focusPoints: ['MVP 边界', '风险兜底', '版本路径'],
    constraints: ['存量客户', '需要可视化', '周期紧张'],
  },
  {
    name: 'Redis 巡检能力建设：希望为 Redis 实例提供自动巡检能力，覆盖容量、慢查询、连接数、持久化、主从复制和风险建议。',
    focusPoints: ['用户价值', '版本路径', '风险兜底'],
    constraints: ['存量客户', '低版本兼容', '需要可视化'],
  },
];

function createInitialForm() {
  return exampleRequirements[0];
}

function buildRequirementText(form) {
  return [
    `一句话需求：${form.name}`,
    `评审关注点：${form.focusPoints.join('、')}`,
    `约束标签：${form.constraints.join('、')}`,
  ].join('\n');
}

function LoadingSteps({ elapsedSeconds, progress }) {
  return (
    <div className="overflow-hidden rounded-[28px] border border-black/[0.06] bg-white/90 shadow-[0_18px_55px_rgba(0,0,0,0.08)] backdrop-blur">
      <div className="bg-gradient-to-r from-[#F7FBFF] via-white to-[#F8F7FF] p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0071E3]">
              AI 分析流程
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-[#1D1D1F]">
              {progress >= 100 ? '分析完成' : '正在生成评审准备包'}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6E6E73]">
              进度条跟随本次模型请求状态更新，模型返回后再展示结果。
            </p>
          </div>
          <div className="rounded-2xl border border-black/[0.06] bg-white px-5 py-3 text-right shadow-[0_10px_30px_rgba(0,0,0,0.06)]">
            <p className="text-3xl font-semibold text-[#1D1D1F]">{progress}%</p>
            <p className="mt-1 text-xs font-medium text-[#6E6E73]">
              已用时 {elapsedSeconds}s
            </p>
          </div>
        </div>
        <div className="mt-6 h-2 overflow-hidden rounded-full bg-black/[0.06]">
          <div
            className="h-full rounded-full bg-[#0071E3] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function combineSignals(signals) {
  if (typeof AbortSignal !== 'undefined' && AbortSignal.any) {
    return AbortSignal.any(signals);
  }

  const controller = new AbortController();

  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort();
      break;
    }

    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  return controller.signal;
}

function App() {
  const [reviewForm, setReviewForm] = useState(createInitialForm);
  const [query, setQuery] = useState(createInitialForm().name);
  const [analysisStatus, setAnalysisStatus] = useState('idle');
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [analysisData, setAnalysisData] = useState(mockAnalysis);
  const [fallbackNotice, setFallbackNotice] = useState('');
  const [isApiComplete, setIsApiComplete] = useState(true);
  const requestIdRef = useRef(0);
  const abortControllerRef = useRef(null);
  const analysisStartedAtRef = useRef(0);

  const isLoading = analysisStatus === 'loading' || analysisStatus === 'complete';
  const hasGenerated = analysisStatus === 'done';

  function updateField(field, value) {
    setReviewForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function toggleFocusPoint(point) {
    setReviewForm((current) => {
      const exists = current.focusPoints.includes(point);

      return {
        ...current,
        focusPoints: exists
          ? current.focusPoints.filter((item) => item !== point)
          : [...current.focusPoints, point],
      };
    });
  }

  function toggleConstraint(point) {
    setReviewForm((current) => {
      const exists = current.constraints.includes(point);

      return {
        ...current,
        constraints: exists
          ? current.constraints.filter((item) => item !== point)
          : [...current.constraints, point],
      };
    });
  }

  useEffect(() => {
    if (analysisStatus !== 'loading') {
      return undefined;
    }

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - analysisStartedAtRef.current;
      const seconds = Math.max(1, Math.floor(elapsed / 1000));
      const estimatedProgress = Math.min(
        92,
        Math.round(10 + (1 - Math.exp(-elapsed / 9000)) * 82),
      );

      setElapsedSeconds(seconds);
      setAnalysisProgress((current) =>
        isApiComplete ? 100 : Math.max(current, estimatedProgress),
      );
    }, 200);

    return () => window.clearInterval(timer);
  }, [analysisStatus, isApiComplete]);

  useEffect(() => {
    if (analysisStatus !== 'loading' || !isApiComplete) {
      return undefined;
    }

    setAnalysisProgress(100);
    const timer = window.setTimeout(() => {
      setAnalysisStatus('done');
    }, 450);

    return () => window.clearTimeout(timer);
  }, [analysisStatus, isApiComplete]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  async function requestAnalysis(requirement, requestId, signal) {
    const timeoutController = new AbortController();
    const timeoutId = window.setTimeout(() => timeoutController.abort(), 70000);

    try {
      const mergedSignal = combineSignals([signal, timeoutController.signal]);
      const requestOptions = {
        body: JSON.stringify({ requirement }),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
        signal: mergedSignal,
      };
      const endpoints = ['/api/analyze', 'http://127.0.0.1:3001/api/analyze'];
      let payload = null;
      let lastError = null;

      for (const endpoint of endpoints) {
        try {
          const apiResponse = await fetch(endpoint, requestOptions);
          const responsePayload = await apiResponse.json().catch(() => null);

          if (!apiResponse.ok) {
            throw new Error(responsePayload?.message || '模型生成失败');
          }

          if (!responsePayload?.modules?.length) {
            throw new Error('模型返回结构不完整');
          }

          payload = responsePayload;
          break;
        } catch (error) {
          lastError = error;
        }
      }

      if (!payload) {
        throw lastError || new Error('模型生成失败');
      }

      if (requestIdRef.current === requestId) {
        setAnalysisData(payload);
      }
    } catch (error) {
      if (error.name === 'AbortError' && signal.aborted) {
        return;
      }

      if (requestIdRef.current === requestId) {
        setAnalysisData(createFallbackAnalysis(requirement));
        setFallbackNotice('模型生成失败，已切换为演示数据');
      }
    } finally {
      window.clearTimeout(timeoutId);

      if (requestIdRef.current === requestId && !signal.aborted) {
        setIsApiComplete(true);
      }
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!reviewForm.name.trim() || isLoading) {
      return;
    }

    const requirement = buildRequirementText(reviewForm);
    const displayName = reviewForm.name.trim();
    const nextRequestId = requestIdRef.current + 1;
    const controller = new AbortController();

    requestIdRef.current = nextRequestId;
    abortControllerRef.current?.abort();
    abortControllerRef.current = controller;
    setAnalysisData(mockAnalysis);
    setFallbackNotice('');
    setIsApiComplete(false);
    setAnalysisProgress(8);
    setElapsedSeconds(0);
    analysisStartedAtRef.current = Date.now();
    setAnalysisStatus('loading');
    setQuery(displayName);
    requestAnalysis(requirement, nextRequestId, controller.signal);
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#F5F5F7] text-[#1D1D1F]">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,_rgba(0,113,227,0.12),_transparent_34%),radial-gradient(circle_at_top_right,_rgba(120,119,198,0.10),_transparent_36%),linear-gradient(180deg,_#FDFDFE_0%,_#F5F5F7_48%,_#F2F2F4_100%)]" />

      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <header className="mb-10 rounded-[28px] border border-black/[0.06] bg-[linear-gradient(135deg,#FFFFFF_0%,#E4F1FF_50%,#F4E2FF_100%)] px-8 py-14 shadow-[0_18px_60px_rgba(0,0,0,0.07)] backdrop-blur-xl lg:px-12 lg:py-16">
          <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
            <div className="mb-5 inline-flex items-center rounded-full border border-black/[0.06] bg-white/70 px-4 py-2 text-sm font-medium text-[#6E6E73] shadow-[0_8px_24px_rgba(0,0,0,0.04)]">
                面向技术产品经理的 AI 需求评审准备助手
            </div>
            <h1 className="text-5xl font-semibold leading-tight tracking-[-0.035em] text-[#1D1D1F] sm:text-6xl lg:text-7xl">
              AI 需求评审准备助手
            </h1>
            <p className="mt-5 text-xl font-medium text-[#0071E3] sm:text-2xl">
              Infrastructure Review Copilot
            </p>
            <p className="mt-6 max-w-3xl text-base leading-8 text-[#6E6E73] sm:text-lg">
              面向技术产品经理，将模糊技术需求转化为可评审、可决策、可落地的产品方案包。
            </p>
            <div className="mt-8 flex max-w-4xl flex-wrap justify-center gap-2.5">
              {capabilityTags.map((item) => (
                <span
                  className="rounded-full border border-black/[0.06] bg-white/75 px-3.5 py-2 text-xs font-medium text-[#6E6E73] shadow-[0_6px_18px_rgba(0,0,0,0.04)] transition hover:-translate-y-0.5 hover:bg-white"
                  key={item}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </header>

        <div className="space-y-8">
          <section>
            <form
              className="rounded-[28px] border border-black/[0.06] bg-[linear-gradient(135deg,#FFFFFF_0%,#F3F8FF_62%,#FFF7FB_100%)] p-6 shadow-[0_18px_55px_rgba(0,0,0,0.08)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_70px_rgba(0,0,0,0.10)] lg:p-7"
              onSubmit={handleSubmit}
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0071E3]">
                    Requirement Input
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                    一句话需求输入
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[#6E6E73]">
                    用一句话描述技术产品需求，系统会自动拆成评审所需的结构化材料。
                  </p>
                </div>
              </div>

              <div className="rounded-[22px] bg-[linear-gradient(135deg,rgba(0,113,227,0.38),rgba(168,85,247,0.24),rgba(255,94,156,0.20))] p-px shadow-[0_12px_34px_rgba(0,113,227,0.08)]">
                <input
                  className="h-16 w-full rounded-[21px] border-0 bg-white/95 px-5 text-base font-medium text-[#1D1D1F] shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] outline-none backdrop-blur transition placeholder:text-[#86868B] focus:ring-4 focus:ring-[#0071E3]/10"
                  onChange={(event) => updateField('name', event.target.value)}
                  placeholder="一句话输入需求，例如：Milvus 数据迁移，需要支持进度查看、失败重试和基础校验"
                  type="text"
                  value={reviewForm.name}
                />
              </div>

              <section className="mt-5 grid gap-5 rounded-2xl border border-black/[0.06] bg-white/80 p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)] backdrop-blur lg:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F]">评审关注点</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {focusOptions.map((point) => {
                      const selected = reviewForm.focusPoints.includes(point);

                      return (
                        <button
                          className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                            selected
                              ? 'border-transparent bg-[linear-gradient(135deg,#DCEEFF,#F0E4FF)] text-[#1D1D1F] shadow-[0_6px_16px_rgba(0,113,227,0.08)]'
                              : 'border-black/[0.06] bg-white text-[#6E6E73] hover:border-[#0071E3]/20 hover:text-[#1D1D1F]'
                          }`}
                          key={point}
                          onClick={() => toggleFocusPoint(point)}
                          type="button"
                        >
                          {point}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F]">约束标签</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {constraintOptions.map((point) => {
                      const selected = reviewForm.constraints.includes(point);

                      return (
                        <button
                          className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                            selected
                              ? 'border-transparent bg-[linear-gradient(135deg,#FFE8C7,#FFE4F0)] text-[#1D1D1F] shadow-[0_6px_16px_rgba(255,149,0,0.08)]'
                              : 'border-black/[0.06] bg-white text-[#6E6E73] hover:border-[#FF9F0A]/25 hover:text-[#1D1D1F]'
                          }`}
                          key={point}
                          onClick={() => toggleConstraint(point)}
                          type="button"
                        >
                          {point}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              <div className="mt-5">
                <button
                  className="h-14 w-full rounded-2xl bg-[linear-gradient(135deg,#0071E3_0%,#5E5CE6_58%,#A855F7_100%)] px-10 text-base font-semibold text-white shadow-[0_12px_28px_rgba(0,113,227,0.22)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_16px_36px_rgba(0,113,227,0.25)] focus:outline-none focus:ring-4 focus:ring-[#0071E3]/15 disabled:cursor-not-allowed disabled:from-[#D2D2D7] disabled:to-[#D2D2D7] disabled:text-white disabled:shadow-none"
                  disabled={isLoading}
                  type="submit"
                >
                  {isLoading ? '分析中...' : '生成评审准备包'}
                </button>
              </div>

            </form>
          </section>

          <section className="min-w-0">
            {isLoading ? (
              <LoadingSteps
                elapsedSeconds={elapsedSeconds}
                progress={analysisProgress}
              />
            ) : hasGenerated ? (
              <div className="space-y-6 rounded-[28px] border border-black/[0.06] bg-white/75 p-4 shadow-[0_18px_55px_rgba(0,0,0,0.07)] backdrop-blur-xl sm:p-5">
                {fallbackNotice && (
                  <div className="rounded-2xl border border-[#FF9F0A]/20 bg-[#FFF4E5] px-5 py-4 text-sm font-semibold text-[#A45A00]">
                    {fallbackNotice}
                  </div>
                )}
                <section className="rounded-[28px] border border-black/[0.06] bg-white/90 p-7 shadow-[0_18px_55px_rgba(0,0,0,0.08)] backdrop-blur">
                  <div>
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0071E3]">
                        Review Package
                      </p>
                      <h2 className="mt-2 text-3xl font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                        AI 评审准备包
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-[#6E6E73]">
                        当前分析对象：<span className="font-semibold text-[#0071E3]">{query}</span>
                      </p>
                    </div>
                  </div>
                </section>
                <ReviewPackageView analysis={analysisData} />
              </div>
            ) : (
              <div className="rounded-[28px] border border-dashed border-black/[0.10] bg-white/70 px-6 py-20 text-center shadow-[0_18px_55px_rgba(0,0,0,0.06)] backdrop-blur">
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0071E3]">
                  Review Workspace
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                  输入需求后生成 AI 评审准备包
                </h2>
                <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-[#6E6E73]">
                  上方输入真实需求，点击生成后将展示需求拆解、竞品分析、风险依赖和会前行动清单。
                </p>
              </div>
            )}
          </section>
        </div>
      </div>

      <footer className="mx-auto max-w-[1440px] px-5 pb-12 pt-8 sm:px-8 lg:px-10">
          <div className="rounded-[28px] border border-black/[0.06] bg-[linear-gradient(135deg,#DCEEFF_0%,#EFE0FF_55%,#FFE4F0_100%)] px-6 py-10 text-center shadow-[0_18px_55px_rgba(0,0,0,0.07)]">
          <p className="mx-auto max-w-none text-lg font-semibold leading-8 tracking-[-0.01em] text-[#1D1D1F] lg:whitespace-nowrap lg:text-xl">
            让产品经理在需求评审前，用 3 分钟完成技术理解、行业对标、方案判断与评审准备。
          </p>
        </div>
      </footer>

    </main>
  );
}

export default App;
