import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  ApiErrorAlert,
  AppPage,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  InlineAlert,
  Loading,
  PageHeader,
} from '../components/common';
import {
  EMPTY_SKILL_FORM,
  buildFormFromSkill,
  type SkillFormState,
} from '../components/strategies/skillFormTypes';
import { SkillFormDrawer } from '../components/strategies/SkillFormDrawer';
import { strategiesApi } from '../api/strategies';
import type { ToolDefineDetail } from '../types/strategies';
import { getParsedApiError } from '../api/error';
import type { ParsedApiError } from '../api/error';
import type {
  BlueprintDetail,
  SkillDetail,
} from '../types/strategies';

type Tab = 'skills' | 'blueprints';

const TOOL_DESCRIPTION_CN: Record<string, string> = {
  analyze_pattern: '检测K线和图表形态（十字星、锤子线、流星线、早晨/黄昏之星、吞没形态、双底、突破、箱体震荡等）',
  analyze_trend: '综合技术趋势分析（均线排列、乖离率、MACD、RSI、成交量、支撑压力位、买卖信号）',
  calculate_ma: '计算移动平均线（MA5/10/20/30/60/120/250或自定义周期）',
  get_volume_analysis: '量价关系分析（成交量比率、涨跌日平均成交量、量能趋势、量价配合/背离判断）',
  get_analysis_context: '获取历史分析上下文（今日和昨日OHLCV数据、均线状态、成交量和价格变化）',
  get_capital_flow: '获取主力资金流数据（今日净流入、5日和10日累计流入、行业资金流排名）',
  get_chip_distribution: '获取筹码分布分析（获利比例、平均成本、90%/70%集中度）',
  get_daily_history: '获取日线历史数据（OHLCV + MA5/MA10/MA20指标）',
  get_portfolio_snapshot: '获取组合快照摘要和风险分析',
  get_realtime_quote: '获取实时行情（价格、涨跌幅、量比、换手率、PE、PB、市值）',
  get_sector_rankings: '获取行业板块涨跌幅排名',
  get_skill_backtest_summary: '获取特定技能的回测数据摘要',
  get_stock_backtest_summary: '获取特定股票的回测表现数据',
  get_stock_info: '获取股票基本面信息（估值、成长、盈利、机构资金流、所属板块）',
  get_strategy_backtest_summary: '获取整体回测表现摘要（旧版别名）',
  get_market_indices: '获取主要市场指数（上证指数、深证成指、沪深300等）',
  search_comprehensive_intel: '多维度智能搜索（新闻、市场分析、风险、盈利前景、行业趋势）',
  search_stock_news: '搜索股票最新新闻',
};

const StrategiesPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>('skills');

  // Skills state
  const [skills, setSkills] = useState<SkillDetail[]>([]);
  const [skillsLoading, setSkillsLoading] = useState(false);
  const [skillsError, setSkillsError] = useState<ParsedApiError | null>(null);
  const [toolsData, setToolsData] = useState<ToolDefineDetail[]>([]);
  const [toolsLoading, setToolsLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [form, setForm] = useState<SkillFormState>(EMPTY_SKILL_FORM);
  const [deleteTarget, setDeleteTarget] = useState<SkillDetail | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toggleBusyName, setToggleBusyName] = useState<string | null>(null);
  const [message, setMessage] = useState<{ variant: 'success' | 'warning'; text: string } | null>(null);

  // Blueprints state
  const [blueprints, setBlueprints] = useState<BlueprintDetail[]>([]);
  const [blueprintsLoading, setBlueprintsLoading] = useState(false);
  const [blueprintsError, setBlueprintsError] = useState<ParsedApiError | null>(null);
  const [expandedRegion, setExpandedRegion] = useState<string | null>(null);

  const loadSkills = useCallback(async () => {
    setSkillsLoading(true);
    setSkillsError(null);
    try {
      const res = await strategiesApi.listSkills();
      setSkills(res.skills);
    } catch (err) {
      setSkillsError(getParsedApiError(err));
    } finally {
      setSkillsLoading(false);
    }
  }, []);

  const loadTools = useCallback(async () => {
    setToolsLoading(true);
    try {
      const res = await strategiesApi.listTools();
      setToolsData(res.tools);
    } catch {
      setToolsData([]);
    } finally {
      setToolsLoading(false);
    }
  }, []);

  const loadBlueprints = useCallback(async () => {
    setBlueprintsLoading(true);
    setBlueprintsError(null);
    try {
      const res = await strategiesApi.listBlueprints();
      setBlueprints(res.blueprints);
    } catch (err) {
      setBlueprintsError(getParsedApiError(err));
    } finally {
      setBlueprintsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  useEffect(() => {
    void loadTools();
  }, [loadTools]);

  useEffect(() => {
    if (tab === 'blueprints' && blueprints.length === 0) {
      void loadBlueprints();
    }
  }, [tab, blueprints.length, loadBlueprints]);

  const handleToggle = useCallback(async (skill: SkillDetail) => {
    setToggleBusyName(skill.name);
    try {
      const updated = await strategiesApi.toggleSkill(skill.name);
      setSkills((prev) => prev.map((s) => (s.name === updated.name ? updated : s)));
    } catch (err) {
      setSkillsError(getParsedApiError(err));
    } finally {
      setToggleBusyName(null);
    }
  }, []);

  const openCreate = useCallback(() => {
    setFormMode('create');
    setForm(EMPTY_SKILL_FORM);
    setDrawerOpen(true);
  }, []);

  const openEdit = useCallback((skill: SkillDetail) => {
    setFormMode('edit');
    setForm(buildFormFromSkill(skill));
    setDrawerOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await strategiesApi.deleteSkill(deleteTarget.name);
      setSkills((prev) => prev.filter((s) => s.name !== deleteTarget.name));
      setDeleteTarget(null);
    } catch (err) {
      setSkillsError(getParsedApiError(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget]);

  const tabButtonClass = (active: boolean) =>
    `rounded-xl px-4 py-2 text-sm font-medium transition-colors ${active ? 'bg-cyan text-slate-950' : 'border border-border/60 text-secondary-text hover:bg-hover'}`;

  return (
    <AppPage>
      <PageHeader
        eyebrow="STRATEGIES"
        title="策略管理"
        description="管理交易策略技能与市场复盘蓝图，支持查看、新增、编辑、删除和启停配置"
      />

      {message ? (
        <div className="mt-4">
          <InlineAlert
            variant={message.variant}
            message={message.text}
            action={<button type="button" onClick={() => setMessage(null)} className="text-xs underline">关闭</button>}
          />
        </div>
      ) : null}

      <div className="mt-5 flex gap-2">
        <button type="button" className={tabButtonClass(tab === 'skills')} onClick={() => setTab('skills')}>交易策略技能</button>
        <button type="button" className={tabButtonClass(tab === 'blueprints')} onClick={() => setTab('blueprints')}>市场复盘蓝图</button>
      </div>

      <section className="mt-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-secondary-text">可用工具（共 {toolsData.length} 个）</span>
        </div>

        {toolsLoading ? (
          <Loading />
        ) : toolsData.length === 0 ? (
          <Card className="p-8">
            <EmptyState title="暂无可用工具" description="工具将在服务启动时自动注册。" />
          </Card>
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10 bg-surface-1">
                  <tr className="border-b border-border/60 text-left text-xs text-secondary-text">
                    <th className="px-4 py-3 font-medium">工具名称</th>
                    <th className="px-4 py-3 font-medium">分类</th>
                    <th className="px-4 py-3 font-medium">描述</th>
                    <th className="px-4 py-3 font-medium">中文描述</th>
                    <th className="px-4 py-3 font-medium">参数</th>
                  </tr>
                </thead>
                <tbody>
                  {toolsData.map((tool) => (
                    <tr key={tool.name} className="border-b border-border/40 last:border-0">
                      <td className="px-4 py-3">
                        <code className="font-mono font-medium text-cyan">{tool.name}</code>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="default">{tool.category}</Badge>
                      </td>
                      <td className="px-4 py-3 text-secondary-text">{tool.description}</td>
                      <td className="px-4 py-3 text-secondary-text">
                        {TOOL_DESCRIPTION_CN[tool.name] || '-'}
                      </td>
                      <td className="px-4 py-3">
                        {tool.parameters.length > 0 ? (
                          <code className="text-xs text-secondary-text">
                            ({tool.parameters.map((p) => p.name).join(', ')})
                          </code>
                        ) : (
                          <span className="text-xs text-secondary-text">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </section>

      {tab === 'skills' ? (
        <section className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-secondary-text">共 {skills.length} 个策略</span>
            <Button variant="secondary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              新建策略
            </Button>
          </div>

          {skillsError ? <ApiErrorAlert error={skillsError} /> : null}

          {skillsLoading ? (
            <Loading />
          ) : skills.length === 0 ? (
            <Card className="p-8">
              <EmptyState title="还没有策略" description="新建一个策略技能开始使用 Agent 分析。" />
            </Card>
          ) : (
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/60 text-left text-xs text-secondary-text">
                      <th className="px-4 py-3 font-medium">名称</th>
                      <th className="px-4 py-3 font-medium">分类</th>
                      <th className="px-4 py-3 font-medium">默认激活</th>
                      <th className="px-4 py-3 font-medium">优先级</th>
                      <th className="px-4 py-3 font-medium">来源</th>
                      <th className="px-4 py-3 text-right font-medium">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {skills.map((skill) => (
                      <tr key={skill.name} className="border-b border-border/40 last:border-0">
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground">{skill.displayName}</div>
                          <div className="mt-0.5 text-xs text-secondary-text">{skill.name}</div>
                        </td>
                        <td className="px-4 py-3"><Badge variant="default">{skill.category}</Badge></td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            data-testid={`toggle-skill-${skill.name}`}
                            disabled={toggleBusyName === skill.name}
                            onClick={() => handleToggle(skill)}
                            className="inline-flex h-6 w-11 items-center rounded-full border border-border/60 p-0.5 transition-colors disabled:opacity-50"
                            aria-label={skill.defaultActive ? '禁用' : '启用'}
                          >
                            <span className={`h-5 w-5 rounded-full bg-cyan transition-transform ${skill.defaultActive ? 'translate-x-5' : 'translate-x-0'}`} />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-secondary-text">{skill.defaultPriority}</td>
                        <td className="px-4 py-3"><Badge variant={skill.source === 'builtin' ? 'info' : 'success'}>{skill.source}</Badge></td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button type="button" title="编辑" data-testid={`edit-skill-${skill.name}`} onClick={() => openEdit(skill)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 text-secondary-text hover:bg-hover">
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button type="button" title="删除" data-testid={`delete-skill-${skill.name}`} onClick={() => setDeleteTarget(skill)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 text-secondary-text hover:bg-hover hover:text-danger">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </section>
      ) : (
        <section className="mt-4 space-y-4">
          {blueprintsError ? <ApiErrorAlert error={blueprintsError} /> : null}

          {blueprintsLoading ? (
            <Loading />
          ) : blueprints.length === 0 ? (
            <Card className="p-8">
              <EmptyState title="暂无蓝图" description="市场复盘蓝图将在配置后显示。" />
            </Card>
          ) : (
            <div className="space-y-3">
              {blueprints.map((bp) => (
                <Card key={bp.region} className="p-4">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between text-left"
                    onClick={() => setExpandedRegion(expandedRegion === bp.region ? null : bp.region)}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="info">{bp.region.toUpperCase()}</Badge>
                        <span className="font-medium text-foreground">{bp.title}</span>
                      </div>
                      <p className="mt-1 text-sm text-secondary-text line-clamp-1">{bp.positioning}</p>
                    </div>
                    <span className="text-xs text-secondary-text">{expandedRegion === bp.region ? '收起' : '展开'}</span>
                  </button>

                  {expandedRegion === bp.region ? (
                    <div className="mt-4 space-y-4 border-t border-border/40 pt-4">
                      <div>
                        <h4 className="mb-2 text-xs font-medium text-secondary-text">策略原则</h4>
                        <ul className="space-y-1">
                          {bp.principles.map((p, i) => (
                            <li key={i} className="text-sm text-foreground">{p}</li>
                          ))}
                        </ul>
                      </div>
                      {bp.dimensions.map((dim, i) => (
                        <div key={i}>
                          <h4 className="text-xs font-medium text-secondary-text">{dim.name}: {dim.objective}</h4>
                          <ul className="mt-1 space-y-0.5 pl-4">
                            {dim.checkpoints.map((cp, j) => (
                              <li key={j} className="text-xs text-secondary-text">- {cp}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      <div>
                        <h4 className="mb-2 text-xs font-medium text-secondary-text">行动框架</h4>
                        <ul className="space-y-1">
                          {bp.actionFramework.map((a, i) => (
                            <li key={i} className="text-sm text-foreground">{a}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : null}
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      <SkillFormDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        mode={formMode}
        form={form}
        onFormChange={setForm}
        onSaved={(skill) => {
          setSkills((prev) => {
            const exists = prev.find((s) => s.name === skill.name);
            return exists ? prev.map((s) => (s.name === skill.name ? skill : s)) : [...prev, skill];
          });
        }}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="删除策略"
        message={`确定要删除「${deleteTarget?.displayName ?? ''}」吗？删除后不可恢复。`}
        isDanger
        confirmDisabled={deleting}
        cancelDisabled={deleting}
        confirmText={deleting ? '删除中…' : '确认删除'}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppPage>
  );
};

export default StrategiesPage;
