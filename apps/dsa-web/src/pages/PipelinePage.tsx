import type React from 'react';
import { useCallback, useEffect, useState, useRef } from 'react';
import { Settings2, Zap, AlertTriangle, ChevronRight, ChevronDown, ToggleLeft, ToggleRight } from 'lucide-react';
import { AppPage, Badge, Card, Loading, PageHeader } from '../components/common';
import { pipelineApi } from '../api/pipeline';
import { systemConfigApi } from '../api/systemConfig';
import type { PipelineOrchestration, PipelineStage } from '../types/pipeline';
import { getParsedApiError } from '../api/error';
import type { ParsedApiError } from '../api/error';

const FALLBACK_LABELS: Record<string, string> = {
  fail_open: '继续执行',
  skip: '跳过',
  degrade_to_historical: '降级为历史数据',
  fallback_to_traditional: '降级为传统路径',
};

interface PipelineGraphProps {
  lanes: { id: string; label: string; order: number }[];
  stages: PipelineStage[];
  edges: { from: string; to: string; kind: string }[];
  selectedStageId?: string | null;
  onSelectStage?: (stage: PipelineStage) => void;
  onToggleStage?: (stage: PipelineStage) => void;
}

const LANE_WIDTH = 280;
const NODE_WIDTH = 240;
const LEFT_PADDING = 20;
const TOP_PADDING = 18;

const PipelineGraph: React.FC<PipelineGraphProps> = ({
  lanes,
  stages,
  edges,
  selectedStageId,
  onSelectStage,
  onToggleStage,
}) => {
  const [expandedStageIds, setExpandedStageIds] = useState<Set<string>>(new Set());
  const [edgePaths, setEdgePaths] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const handleToggleStage = (stage: PipelineStage, event: React.MouseEvent) => {
    event.stopPropagation();
    onToggleStage?.(stage);
  };

  const sortedLanes = lanes.sort((a, b) => a.order - b.order);

  const stagesByLane = new Map<string, PipelineStage[]>();
  stages.forEach((stage) => {
    const items = stagesByLane.get(stage.lane) || [];
    items.push(stage);
    stagesByLane.set(stage.lane, items);
  });
  stagesByLane.forEach((items, lane) => {
    stagesByLane.set(lane, items.sort((a, b) => a.order - b.order));
  });

  const stageById = new Map<string, PipelineStage>();
  stages.forEach((stage) => {
    stageById.set(stage.id, stage);
  });

  const [hoveredStageId, setHoveredStageId] = useState<string | null>(null);

  useEffect(() => {
    const paths: string[] = [];
    edges.forEach((edge) => {
      const fromEl = stageRefs.current.get(edge.from);
      const toEl = stageRefs.current.get(edge.to);
      if (!fromEl || !toEl || !containerRef.current) return;

      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();

      const startX = fromRect.left - containerRect.left + fromRect.width / 2;
      const startY = fromRect.bottom - containerRect.top;
      const endX = toRect.left - containerRect.left + toRect.width / 2;
      const endY = toRect.top - containerRect.top;

      if (Math.abs(startX - endX) < 1) {
        paths.push(`M ${startX} ${startY} V ${endY}`);
      } else {
        const midY = (startY + endY) / 2;
        const cp1x = endX;
        const cp1y = startY + (midY - startY) * 0.7;
        const cp2x = startX;
        const cp2y = endY - (endY - midY) * 0.7;
        paths.push(`M ${startX} ${startY} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${endX} ${endY}`);
      }
    });
    setEdgePaths(paths);
  }, [expandedStageIds, edges]);

  const isEdgeVisible = (edge: { from: string; to: string }) => {
    if (!hoveredStageId) return true;
    return edge.from === hoveredStageId || edge.to === hoveredStageId;
  };

  const handleToggleExpand = (stageId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    const newExpanded = new Set(expandedStageIds);
    if (newExpanded.has(stageId)) {
      newExpanded.delete(stageId);
    } else {
      newExpanded.add(stageId);
    }
    setExpandedStageIds(newExpanded);
  };

  const totalWidth = LEFT_PADDING + sortedLanes.length * LANE_WIDTH;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="p-4 border-b border-border/60">
        <p className="text-sm font-medium text-foreground">分析流水线编排</p>
        <p className="mt-1 text-xs text-secondary-text">展示股票分析的完整流程定义</p>
      </div>
      <div className="overflow-x-auto">
        <div
          ref={containerRef}
          className="relative"
          style={{ width: totalWidth, minHeight: 400 }}
        >
          <svg
            className="pointer-events-none absolute inset-0 z-10"
            width={totalWidth}
            height={1000}
            viewBox={`0 0 ${totalWidth} 1000`}
          >
            {edgePaths.map((path, index) => {
              const edge = edges[index];
              const visible = isEdgeVisible(edge);
              return (
                <path
                  key={index}
                  d={path}
                  fill="none"
                  stroke={visible ? 'hsl(var(--primary))' : 'hsl(var(--muted-text))'}
                  strokeWidth={visible ? 2 : 1}
                  strokeDasharray={visible ? 'none' : '4 4'}
                  markerEnd={visible ? 'url(#arrow)' : 'none'}
                  opacity={visible ? 0.7 : 0.15}
                  className="transition-all duration-200"
                />
              );
            })}
            <defs>
              <marker
                id="arrow"
                markerWidth="4"
                markerHeight="4"
                refX="3.5"
                refY="2"
                orient="auto"
                markerUnits="strokeWidth"
              >
                <path d="M 0 0 L 4 2 L 0 4 z" fill="hsl(var(--primary))" />
              </marker>
            </defs>
          </svg>

          <div className="flex" style={{ paddingTop: TOP_PADDING, paddingLeft: LEFT_PADDING }}>
            {sortedLanes.map((lane) => {
              const laneStages = stagesByLane.get(lane.id) || [];
              return (
                <div key={lane.id} style={{ width: LANE_WIDTH, marginRight: LANE_WIDTH - NODE_WIDTH }}>
                  <div className="mb-3 rounded-lg border border-subtle bg-elevated/75 px-3 py-2 text-xs font-medium text-secondary-text backdrop-blur-sm">
                    {lane.label}
                  </div>
                  <div className="space-y-[20px]">
                    {laneStages.map((stage) => {
                      const selected = selectedStageId === stage.id;
                      const expanded = expandedStageIds.has(stage.id);
                      const hasInputs = stage.inputs.length > 0;

                      return (
                        <div
                          key={stage.id}
                          ref={(el) => {
                            if (el) stageRefs.current.set(stage.id, el);
                          }}
                          className="z-30"
                          style={{ width: NODE_WIDTH }}
                          onMouseEnter={() => setHoveredStageId(stage.id)}
                          onMouseLeave={() => setHoveredStageId(null)}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectStage?.(stage)}
                            aria-pressed={selected}
                            className={`box-border flex w-full flex-col items-start rounded-lg border-2 text-left transition-all hover:-translate-y-0.5 hover:border-primary/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cyan/15 ${
                              selected
                                ? 'border-primary/85 bg-primary/8 shadow-lg ring-2 ring-primary/25'
                                : 'border-subtle/80 bg-elevated/92 ring-1 ring-white/5'
                            }`}
                          >
                            <div className="flex w-full items-start justify-between gap-2 px-3 py-2">
                              <div className="min-w-0 flex-1">
                                <span className="block max-w-full truncate text-sm font-semibold text-foreground">
                                  {stage.label}
                                </span>
                                <span className="mt-0.5 block max-w-full truncate text-xs text-muted-text">
                                  {stage.id}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {stage.configKey && (
                                  <button
                                    type="button"
                                    onClick={(e) => handleToggleStage(stage, e)}
                                    title={`切换 ${stage.configKey}`}
                                    className={`inline-flex h-5 w-9 items-center justify-center rounded-full transition-colors ${
                                      stage.isEnabled
                                        ? 'bg-primary/20 text-primary'
                                        : 'bg-muted-text/30 text-muted-text'
                                    }`}
                                  >
                                    {stage.isEnabled ? (
                                      <ToggleRight className="h-3.5 w-3.5" />
                                    ) : (
                                      <ToggleLeft className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                )}
                                {stage.optional && (
                                  <Badge variant="info" className="shrink-0">
                                    可选
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex w-full items-center justify-between gap-2 px-3 pb-2">
                              <span className="text-xs text-secondary-text">{stage.description}</span>
                              {hasInputs && (
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleExpand(stage.id, e)}
                                  title={`查看${stage.inputs.length}个依赖`}
                                  className={`inline-flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                                    expanded
                                      ? 'border-primary bg-primary/15 text-primary'
                                      : 'border-subtle bg-base/60 text-secondary-text hover:border-primary/60 hover:text-primary'
                                  }`}
                                >
                                  {expanded ? (
                                    <ChevronDown className="h-3 w-3" />
                                  ) : (
                                    <ChevronRight className="h-3 w-3" />
                                  )}
                                </button>
                              )}
                            </div>

                            {expanded && hasInputs && (
                              <div className="w-full border-t border-subtle/40 px-3 py-2.5">
                                <span className="mb-1.5 block text-[10px] font-medium text-muted-text">依赖上游 ({stage.inputs.length})</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {stage.inputs.map((inputId) => {
                                    const inputStage = stageById.get(inputId);
                                    return (
                                      <span
                                        key={inputId}
                                        className="inline-flex items-center rounded border border-subtle/60 bg-base/80 px-2 py-0.5 text-[11px] text-secondary-text"
                                      >
                                        <ChevronRight className="mr-0.5 h-2 w-2 text-muted-text" />
                                        {inputStage?.label || inputId}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const PipelineStageDetail: React.FC<{
  stage: PipelineStage;
  onClose: () => void;
  onToggle?: (stage: PipelineStage) => void;
}> = ({ stage, onClose, onToggle }) => {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{stage.label}</h3>
          <p className="mt-0.5 text-xs text-muted-text">{stage.id}</p>
        </div>
        <div className="flex items-center gap-2">
          {stage.configKey && onToggle && (
            <button
              type="button"
              onClick={() => onToggle(stage)}
              title={`切换 ${stage.configKey}`}
              className={`inline-flex h-5 w-9 items-center justify-center rounded-full transition-colors ${
                stage.isEnabled
                  ? 'bg-primary/20 text-primary'
                  : 'bg-muted-text/30 text-muted-text'
              }`}
            >
              {stage.isEnabled ? (
                <ToggleRight className="h-3.5 w-3.5" />
              ) : (
                <ToggleLeft className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-secondary-text hover:bg-hover hover:text-foreground"
          >
            ✕
          </button>
        </div>
      </div>
      <div className="p-4 space-y-4">
        <div>
          <p className="text-xs font-medium text-secondary-text">描述</p>
          <p className="mt-1 text-sm text-foreground">{stage.description}</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-secondary-text">所属阶段</p>
            <Badge className="mt-1">{stage.lane}</Badge>
          </div>
          <div>
            <p className="text-xs font-medium text-secondary-text">执行顺序</p>
            <p className="mt-1 text-sm text-foreground">{stage.order}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-secondary-text">可选</p>
            <p className="mt-1 text-sm text-foreground">{stage.optional ? '是' : '否'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-secondary-text">默认启用</p>
            <p className="mt-1 text-sm text-foreground">{stage.enabledByDefault ? '是' : '否'}</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-secondary-text">降级策略</p>
          <div className="mt-1 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <p className="text-sm text-foreground">{FALLBACK_LABELS[stage.fallbackStrategy] || stage.fallbackStrategy}</p>
          </div>
        </div>

        {stage.configKey && (
          <div>
            <p className="text-xs font-medium text-secondary-text">控制配置项</p>
            <div className="mt-1 flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-cyan" />
              <code className="text-sm font-mono text-cyan">{stage.configKey}</code>
            </div>
          </div>
        )}

        {stage.inputs.length > 0 && (
          <div>
            <p className="text-xs font-medium text-secondary-text">依赖上游</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {stage.inputs.map((input) => (
                <Badge key={input} variant="info">
                  {input}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {stage.outputs.length > 0 && (
          <div>
            <p className="text-xs font-medium text-secondary-text">产出数据</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {stage.outputs.map((output) => (
                <Badge key={output} variant="default">
                  <Zap className="mr-1 h-3 w-3" />
                  {output}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

const PipelinePage: React.FC = () => {
  const [orchestration, setOrchestration] = useState<PipelineOrchestration | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ParsedApiError | null>(null);
  const [selectedStage, setSelectedStage] = useState<PipelineStage | null>(null);
  const [configVersion, setConfigVersion] = useState<string>('');

  const loadOrchestration = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [config, orchestrationData] = await Promise.all([
        systemConfigApi.getConfig(false),
        pipelineApi.getOrchestration(),
      ]);
      setConfigVersion(config.configVersion);
      setOrchestration(orchestrationData);
    } catch (e) {
      setError(getParsedApiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrchestration();
  }, [loadOrchestration]);

  const handleToggleStage = useCallback(async (stage: PipelineStage) => {
    if (!stage.configKey || !configVersion) return;
    try {
      const newValue = !stage.isEnabled;
      const result = await systemConfigApi.update({
        configVersion,
        items: [{ key: stage.configKey, value: newValue ? 'true' : 'false' }],
      });
      setConfigVersion(result.configVersion);
      setOrchestration((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          stages: prev.stages.map((s) =>
            s.id === stage.id ? { ...s, isEnabled: newValue } : s
          ),
        };
      });
      if (selectedStage?.id === stage.id) {
        setSelectedStage({ ...stage, isEnabled: newValue });
      }
    } catch (e) {
      console.error('Failed to update stage config:', e);
    }
  }, [selectedStage, configVersion]);

  const stats = {
    totalStages: orchestration?.stages.length || 0,
    optionalStages: orchestration?.stages.filter((s) => s.optional).length || 0,
    fallbackPaths: orchestration?.stages.filter((s) => s.fallbackStrategy !== 'fail_open').length || 0,
  };

  return (
    <AppPage>
      <PageHeader
        title="分析流水线"
        description="可视化展示股票分析的完整流程编排定义，了解每个阶段的作用和依赖关系"
      />

      <section className="mt-4 grid grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-2xl font-bold text-primary">{stats.totalStages}</p>
          <p className="mt-1 text-xs text-secondary-text">阶段总数</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-bold text-cyan">{stats.optionalStages}</p>
          <p className="mt-1 text-xs text-secondary-text">可选阶段</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xl font-bold text-warning">{stats.fallbackPaths}</p>
          <p className="mt-1 text-xs text-secondary-text">降级路径</p>
        </Card>
      </section>

      <section className="mt-6">
        {loading ? (
          <Loading />
        ) : error ? (
          <Card className="p-8">
            <p className="text-center text-secondary-text">加载编排定义失败</p>
          </Card>
        ) : (
          <PipelineGraph
            lanes={orchestration!.lanes}
            stages={orchestration!.stages}
            edges={orchestration!.edges}
            selectedStageId={selectedStage?.id || null}
            onSelectStage={setSelectedStage}
            onToggleStage={handleToggleStage}
          />
        )}
      </section>

      {selectedStage && (
        <section className="mt-6">
          <PipelineStageDetail stage={selectedStage} onClose={() => setSelectedStage(null)} onToggle={handleToggleStage} />
        </section>
      )}
    </AppPage>
  );
};

export default PipelinePage;