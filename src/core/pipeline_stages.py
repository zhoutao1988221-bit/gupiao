from dataclasses import dataclass, field
from typing import List, Optional


@dataclass(frozen=True)
class PipelineStage:
    id: str
    label: str
    description: str
    order: int
    lane: str
    optional: bool = False
    enabled_by_default: bool = True
    inputs: List[str] = field(default_factory=list)
    outputs: List[str] = field(default_factory=list)
    fallback_strategy: str = "fail_open"
    config_key: Optional[str] = None
    is_enabled: bool = True


LANES = [
    {"id": "entry", "label": "入口", "order": 0},
    {"id": "data_source", "label": "数据源", "order": 1},
    {"id": "analysis", "label": "分析", "order": 2},
    {"id": "artifact", "label": "产出", "order": 3},
]


STAGES: List[PipelineStage] = [
    PipelineStage(
        id="market_phase",
        label="市场阶段上下文",
        description="构建当前市场阶段上下文，包括交易时段、有效日期、盘中/盘后状态",
        order=1,
        lane="entry",
        inputs=[],
        outputs=["market_phase_context", "effective_date"],
        fallback_strategy="fail_open",
    ),
    PipelineStage(
        id="daily_market_context",
        label="日度市场上下文",
        description="加载当日市场整体环境数据，用于护栏判断",
        order=2,
        lane="entry",
        inputs=["market_phase"],
        outputs=["daily_market_context"],
        fallback_strategy="skip",
        config_key="DAILY_MARKET_CONTEXT_ENABLED",
    ),
    PipelineStage(
        id="realtime_quote",
        label="实时行情",
        description="获取实时行情数据（价格、量比、换手率、PE、PB、市值等）",
        order=3,
        lane="data_source",
        optional=True,
        enabled_by_default=True,
        inputs=["market_phase"],
        outputs=["realtime_price", "volume_ratio", "turnover_rate"],
        fallback_strategy="degrade_to_historical",
        config_key="ENABLE_REALTIME_QUOTE",
    ),
    PipelineStage(
        id="chip_distribution",
        label="筹码分布",
        description="获取筹码分布分析（获利比例、平均成本、90%/70%集中度）",
        order=4,
        lane="data_source",
        optional=True,
        enabled_by_default=True,
        inputs=["realtime_quote"],
        outputs=["profit_ratio", "avg_cost", "concentration"],
        fallback_strategy="skip",
        config_key="ENABLE_CHIP_DISTRIBUTION",
    ),
    PipelineStage(
        id="fundamental_context",
        label="基本面聚合",
        description="聚合基本面数据（估值、成长、盈利、机构资金流、所属板块）",
        order=5,
        lane="data_source",
        inputs=["realtime_quote"],
        outputs=["valuation", "growth", "earnings", "sector_info"],
        fallback_strategy="fail_open",
    ),
    PipelineStage(
        id="trend_analysis",
        label="趋势分析",
        description="基于历史K线进行趋势分析（均线排列、MACD、RSI、量价关系）",
        order=6,
        lane="analysis",
        inputs=["realtime_quote"],
        outputs=["trend_status", "ma_alignment", "buy_signal", "signal_score"],
        fallback_strategy="fail_open",
    ),
    PipelineStage(
        id="intel_search",
        label="多维情报搜索",
        description="搜索股票最新新闻、市场分析、风险排查、业绩预期等情报",
        order=7,
        lane="analysis",
        optional=True,
        enabled_by_default=True,
        inputs=["realtime_quote"],
        outputs=["news_context", "risk_info", "earnings_outlook"],
        fallback_strategy="skip",
        config_key="ENABLE_INTEL_SEARCH",
    ),
    PipelineStage(
        id="social_sentiment",
        label="社交舆情（美股）",
        description="获取美股社交平台（Reddit/X/Polymarket）舆情数据",
        order=8,
        lane="analysis",
        optional=True,
        enabled_by_default=False,
        inputs=["intel_search"],
        outputs=["social_sentiment"],
        fallback_strategy="skip",
        config_key="ENABLE_SOCIAL_SENTIMENT",
    ),
    PipelineStage(
        id="agent_analysis",
        label="Agent分析",
        description="使用Agent模式进行深度分析（与传统路径互斥）",
        order=9,
        lane="analysis",
        optional=True,
        enabled_by_default=False,
        inputs=["trend_analysis", "fundamental_context", "chip_distribution"],
        outputs=["agent_result"],
        fallback_strategy="fallback_to_traditional",
        config_key="ENABLE_AGENT_ANALYSIS",
    ),
    PipelineStage(
        id="context_enhance",
        label="上下文增强",
        description="整合所有数据构建增强分析上下文",
        order=10,
        lane="analysis",
        inputs=["trend_analysis", "fundamental_context", "chip_distribution", "intel_search"],
        outputs=["enhanced_context"],
        fallback_strategy="fail_open",
    ),
    PipelineStage(
        id="llm_generation",
        label="LLM生成",
        description="调用大语言模型生成综合分析报告",
        order=11,
        lane="analysis",
        inputs=["context_enhance"],
        outputs=["analysis_result", "report_text"],
        fallback_strategy="fail_open",
    ),
    PipelineStage(
        id="decision_guardrail",
        label="决策护栏",
        description="应用阶段决策护栏和日度市场护栏，修正分析结果",
        order=12,
        lane="artifact",
        inputs=["llm_generation", "daily_market_context"],
        outputs=["guarded_result"],
        fallback_strategy="fail_open",
    ),
    PipelineStage(
        id="report_formatting",
        label="报告格式化",
        description="格式化分析报告，填充价格位置和决策动作字段",
        order=13,
        lane="artifact",
        inputs=["decision_guardrail"],
        outputs=["formatted_report"],
        fallback_strategy="fail_open",
    ),
    PipelineStage(
        id="save_history",
        label="保存历史",
        description="保存分析历史记录和决策信号到数据库",
        order=14,
        lane="artifact",
        inputs=["report_formatting"],
        outputs=["history_id", "signal_record"],
        fallback_strategy="skip",
    ),
    PipelineStage(
        id="notification",
        label="通知推送",
        description="通过配置的渠道推送分析结果通知",
        order=15,
        lane="artifact",
        optional=True,
        enabled_by_default=False,
        inputs=["save_history"],
        outputs=["notification_status"],
        fallback_strategy="skip",
        config_key="ENABLE_NOTIFICATION",
    ),
]


EDGES = [
    {"from": "market_phase", "to": "daily_market_context", "kind": "data"},
    {"from": "market_phase", "to": "realtime_quote", "kind": "data"},
    {"from": "realtime_quote", "to": "chip_distribution", "kind": "data"},
    {"from": "realtime_quote", "to": "fundamental_context", "kind": "data"},
    {"from": "realtime_quote", "to": "trend_analysis", "kind": "data"},
    {"from": "realtime_quote", "to": "intel_search", "kind": "data"},
    {"from": "intel_search", "to": "social_sentiment", "kind": "data"},
    {"from": "trend_analysis", "to": "agent_analysis", "kind": "data"},
    {"from": "fundamental_context", "to": "agent_analysis", "kind": "data"},
    {"from": "chip_distribution", "to": "agent_analysis", "kind": "data"},
    {"from": "trend_analysis", "to": "context_enhance", "kind": "data"},
    {"from": "fundamental_context", "to": "context_enhance", "kind": "data"},
    {"from": "chip_distribution", "to": "context_enhance", "kind": "data"},
    {"from": "intel_search", "to": "context_enhance", "kind": "data"},
    {"from": "context_enhance", "to": "llm_generation", "kind": "data"},
    {"from": "llm_generation", "to": "decision_guardrail", "kind": "data"},
    {"from": "daily_market_context", "to": "decision_guardrail", "kind": "data"},
    {"from": "decision_guardrail", "to": "report_formatting", "kind": "data"},
    {"from": "report_formatting", "to": "save_history", "kind": "data"},
    {"from": "save_history", "to": "notification", "kind": "data"},
]


def get_all_stages() -> List[PipelineStage]:
    return STAGES


def get_stage_by_id(stage_id: str) -> Optional[PipelineStage]:
    for stage in STAGES:
        if stage.id == stage_id:
            return stage
    return None


def get_stage_inputs(stage_id: str) -> List[PipelineStage]:
    stage = get_stage_by_id(stage_id)
    if not stage:
        return []
    return [s for s in STAGES if s.id in stage.inputs]


def get_stage_outputs(stage_id: str) -> List[PipelineStage]:
    stage = get_stage_by_id(stage_id)
    if not stage:
        return []
    return [s for s in STAGES if stage.id in s.inputs]


_CONFIG_TO_STAGE_MAP = {
    "ENABLE_REALTIME_QUOTE": "realtime_quote",
    "ENABLE_CHIP_DISTRIBUTION": "chip_distribution",
    "ENABLE_INTEL_SEARCH": "intel_search",
    "ENABLE_SOCIAL_SENTIMENT": "social_sentiment",
    "ENABLE_AGENT_ANALYSIS": "agent_analysis",
    "ENABLE_NOTIFICATION": "notification",
}


def get_stages_with_config_status() -> List[PipelineStage]:
    try:
        from src.config import Config
        config = Config.get_instance()
        result = []
        for stage in STAGES:
            config_key = stage.config_key
            if config_key:
                is_enabled = getattr(config, config_key.lower(), stage.enabled_by_default)
                result.append(PipelineStage(
                    id=stage.id,
                    label=stage.label,
                    description=stage.description,
                    order=stage.order,
                    lane=stage.lane,
                    optional=stage.optional,
                    enabled_by_default=stage.enabled_by_default,
                    inputs=stage.inputs,
                    outputs=stage.outputs,
                    fallback_strategy=stage.fallback_strategy,
                    config_key=stage.config_key,
                    is_enabled=bool(is_enabled),
                ))
            else:
                result.append(stage)
        return result
    except Exception:
        return STAGES