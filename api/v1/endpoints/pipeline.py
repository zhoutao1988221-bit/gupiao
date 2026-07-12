# -*- coding: utf-8 -*-
"""Pipeline orchestration endpoints."""

from __future__ import annotations

from typing import Any, List

from fastapi import APIRouter
from pydantic import BaseModel, Field

from src.core.pipeline_stages import LANES, EDGES, get_stages_with_config_status

router = APIRouter()


class PipelineStageSchema(BaseModel):
    id: str
    label: str
    description: str
    order: int
    lane: str
    optional: bool = False
    enabled_by_default: bool = True
    inputs: List[str] = Field(default_factory=list)
    outputs: List[str] = Field(default_factory=list)
    fallback_strategy: str = "fail_open"
    config_key: str | None = None
    is_enabled: bool = True


class PipelineEdgeSchema(BaseModel):
    model_config = {"populate_by_name": True}

    id: str
    from_node: str = Field(..., alias="from")
    to_node: str = Field(..., alias="to")
    kind: str


class PipelineLaneSchema(BaseModel):
    id: str
    label: str
    order: int


class PipelineOrchestrationResponse(BaseModel):
    lanes: List[PipelineLaneSchema]
    stages: List[PipelineStageSchema]
    edges: List[PipelineEdgeSchema]


@router.get("/orchestration", response_model=PipelineOrchestrationResponse)
def get_pipeline_orchestration() -> PipelineOrchestrationResponse:
    stages = [
        PipelineStageSchema(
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
            is_enabled=stage.is_enabled,
        )
        for stage in get_stages_with_config_status()
    ]

    edges = [
        PipelineEdgeSchema(
            id=f"{edge['from']}_{edge['to']}",
            from_node=edge["from"],
            to_node=edge["to"],
            kind=edge["kind"],
        )
        for edge in EDGES
    ]

    lanes = [
        PipelineLaneSchema(
            id=lane["id"],
            label=lane["label"],
            order=lane["order"],
        )
        for lane in LANES
    ]

    return PipelineOrchestrationResponse(
        lanes=lanes,
        stages=stages,
        edges=edges,
    )