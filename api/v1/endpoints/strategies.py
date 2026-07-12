# -*- coding: utf-8 -*-
"""Strategy skill and market blueprint management endpoints."""

from __future__ import annotations

import logging
from typing import Any, List, Optional

from fastapi import APIRouter, HTTPException

from api.v1.schemas.common import ErrorResponse
from api.v1.schemas.strategies import (
    BlueprintDetail,
    BlueprintListResponse,
    BlueprintUpdateRequest,
    BlueprintDimension,
    SkillCreateRequest,
    SkillDeleteResponse,
    SkillDetail,
    SkillListResponse,
    SkillUpdateRequest,
)
from pydantic import BaseModel, Field
from src.config import get_config

logger = logging.getLogger(__name__)
router = APIRouter()


def _bad_request(message: str) -> HTTPException:
    return HTTPException(status_code=400, detail={"error": "validation_error", "message": message})


def _not_found(message: str) -> HTTPException:
    return HTTPException(status_code=404, detail={"error": "not_found", "message": message})


def _internal_error(message: str, exc: Exception) -> HTTPException:
    logger.error("%s: %s", message, exc)
    return HTTPException(
        status_code=500,
        detail={"error": "internal_error", "message": f"{message}: internal strategy service error"},
    )


def _skill_to_detail(skill) -> SkillDetail:
    return SkillDetail(
        name=skill.name,
        display_name=skill.display_name,
        description=skill.description,
        instructions=skill.instructions,
        category=skill.category,
        core_rules=skill.core_rules,
        required_tools=skill.required_tools,
        aliases=skill.aliases,
        enabled=skill.enabled,
        source=skill.source,
        entrypoint=skill.entrypoint,
        user_invocable=skill.user_invocable,
        default_active=skill.default_active,
        default_router=skill.default_router,
        default_priority=skill.default_priority,
        market_regimes=skill.market_regimes,
    )


def _get_skill_manager():
    from src.agent.factory import get_skill_manager
    return get_skill_manager(get_config())


def _skill_to_yaml_dict(skill) -> dict:
    return {
        "name": skill.name,
        "display_name": skill.display_name,
        "description": skill.description,
        "instructions": skill.instructions,
        "category": skill.category,
        "core_rules": skill.core_rules,
        "required_tools": skill.required_tools,
        "aliases": skill.aliases,
        "default_active": skill.default_active,
        "default_router": skill.default_router,
        "default_priority": skill.default_priority,
        "market_regimes": skill.market_regimes,
    }


@router.get("/skills", response_model=SkillListResponse, responses={500: {"model": ErrorResponse}}, summary="List all strategy skills")
def list_skills() -> SkillListResponse:
    try:
        manager = _get_skill_manager()
        skills = sorted(
            manager.list_skills(),
            key=lambda s: (s.default_priority, s.display_name, s.name),
        )
        return SkillListResponse(
            skills=[_skill_to_detail(s) for s in skills],
            total=len(skills),
        )
    except Exception as exc:
        raise _internal_error("List strategy skills failed", exc)


@router.get("/skills/{name}", response_model=SkillDetail, responses={404: {"model": ErrorResponse}, 500: {"model": ErrorResponse}}, summary="Get a single strategy skill")
def get_skill(name: str) -> SkillDetail:
    try:
        manager = _get_skill_manager()
        skill = manager.get(name)
        if skill is None:
            raise _not_found(f"Strategy skill not found: {name}")
        return _skill_to_detail(skill)
    except HTTPException:
        raise
    except Exception as exc:
        raise _internal_error("Get strategy skill failed", exc)


@router.post("/skills", response_model=SkillDetail, responses={400: {"model": ErrorResponse}, 500: {"model": ErrorResponse}}, summary="Create a strategy skill")
def create_skill(request: SkillCreateRequest) -> SkillDetail:
    try:
        manager = _get_skill_manager()
        if manager.get(request.name) is not None:
            raise _bad_request(f"Strategy skill already exists: {request.name}")
        from src.agent.skills.base import Skill
        from src.agent.skills.skill_writer import save_skill_yaml
        skill = Skill(
            name=request.name.strip(),
            display_name=request.display_name.strip(),
            description=request.description.strip(),
            instructions=request.instructions.strip(),
            category=request.category,
            core_rules=request.core_rules,
            required_tools=request.required_tools,
            aliases=request.aliases,
            enabled=False,
            source="custom",
            entrypoint="",
            default_active=request.default_active,
            default_router=request.default_router,
            default_priority=request.default_priority,
            market_regimes=request.market_regimes,
        )
        yaml_data = _skill_to_yaml_dict(skill)
        save_skill_yaml(skill.name, yaml_data, config=get_config())
        from src.agent.factory import invalidate_skill_manager_cache
        invalidate_skill_manager_cache()
        manager.register(skill)
        return _skill_to_detail(skill)
    except HTTPException:
        raise
    except Exception as exc:
        raise _internal_error("Create strategy skill failed", exc)


@router.put("/skills/{name}", response_model=SkillDetail, responses={400: {"model": ErrorResponse}, 404: {"model": ErrorResponse}, 500: {"model": ErrorResponse}}, summary="Update a strategy skill")
def update_skill(name: str, request: SkillUpdateRequest) -> SkillDetail:
    try:
        manager = _get_skill_manager()
        existing = manager.get(name)
        if existing is None:
            raise _not_found(f"Strategy skill not found: {name}")
        from src.agent.skills.base import Skill
        from src.agent.skills.skill_writer import save_skill_yaml
        merged = _skill_to_yaml_dict(existing)
        update_data = request.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            merged[key] = value
        skill = Skill(
            name=name,
            display_name=merged["display_name"],
            description=merged["description"],
            instructions=merged["instructions"],
            category=merged["category"],
            core_rules=merged["core_rules"],
            required_tools=merged["required_tools"],
            aliases=merged["aliases"],
            enabled=existing.enabled,
            source=existing.source,
            entrypoint=existing.entrypoint,
            default_active=merged["default_active"],
            default_router=merged["default_router"],
            default_priority=merged["default_priority"],
            market_regimes=merged["market_regimes"],
        )
        save_skill_yaml(name, _skill_to_yaml_dict(skill), config=get_config())
        from src.agent.factory import invalidate_skill_manager_cache
        invalidate_skill_manager_cache()
        manager.register(skill)
        return _skill_to_detail(skill)
    except HTTPException:
        raise
    except Exception as exc:
        raise _internal_error("Update strategy skill failed", exc)


@router.delete("/skills/{name}", response_model=SkillDeleteResponse, responses={404: {"model": ErrorResponse}, 500: {"model": ErrorResponse}}, summary="Delete a strategy skill")
def delete_skill(name: str) -> SkillDeleteResponse:
    try:
        manager = _get_skill_manager()
        if manager.get(name) is None:
            raise _not_found(f"Strategy skill not found: {name}")
        from src.agent.skills.skill_writer import delete_skill_yaml
        deleted = delete_skill_yaml(name, config=get_config())
        from src.agent.factory import invalidate_skill_manager_cache
        invalidate_skill_manager_cache()
        if not deleted:
            raise _bad_request(f"Strategy skill YAML file not found for: {name}")
        manager._skills.pop(name, None)
        return SkillDeleteResponse(deleted=True)
    except HTTPException:
        raise
    except Exception as exc:
        raise _internal_error("Delete strategy skill failed", exc)


@router.post("/skills/{name}/toggle", response_model=SkillDetail, responses={404: {"model": ErrorResponse}, 500: {"model": ErrorResponse}}, summary="Toggle strategy skill default_active state")
def toggle_skill(name: str) -> SkillDetail:
    try:
        manager = _get_skill_manager()
        existing = manager.get(name)
        if existing is None:
            raise _not_found(f"Strategy skill not found: {name}")
        from src.agent.skills.base import Skill
        from src.agent.skills.skill_writer import save_skill_yaml
        updated = Skill(
            name=existing.name,
            display_name=existing.display_name,
            description=existing.description,
            instructions=existing.instructions,
            category=existing.category,
            core_rules=existing.core_rules,
            required_tools=existing.required_tools,
            aliases=existing.aliases,
            enabled=existing.enabled,
            source=existing.source,
            entrypoint=existing.entrypoint,
            default_active=not existing.default_active,
            default_router=existing.default_router,
            default_priority=existing.default_priority,
            market_regimes=existing.market_regimes,
        )
        save_skill_yaml(name, _skill_to_yaml_dict(updated), config=get_config())
        from src.agent.factory import invalidate_skill_manager_cache
        invalidate_skill_manager_cache()
        manager.register(updated)
        return _skill_to_detail(updated)
    except HTTPException:
        raise
    except Exception as exc:
        raise _internal_error("Toggle strategy skill failed", exc)


@router.get("/blueprints", response_model=BlueprintListResponse, responses={500: {"model": ErrorResponse}}, summary="List all market strategy blueprints")
def list_blueprints() -> BlueprintListResponse:
    try:
        from src.core.market_strategy import _load_all_blueprints
        blueprints = _load_all_blueprints()
        items = [
            BlueprintDetail(
                region=bp.region,
                title=bp.title,
                positioning=bp.positioning,
                principles=bp.principles,
                dimensions=[
                    BlueprintDimension(name=d.name, objective=d.objective, checkpoints=d.checkpoints)
                    for d in bp.dimensions
                ],
                action_framework=bp.action_framework,
            )
            for bp in blueprints.values()
        ]
        return BlueprintListResponse(blueprints=items, total=len(items))
    except Exception as exc:
        raise _internal_error("List market blueprints failed", exc)


@router.get("/blueprints/{region}", response_model=BlueprintDetail, responses={404: {"model": ErrorResponse}, 500: {"model": ErrorResponse}}, summary="Get a single market strategy blueprint")
def get_blueprint(region: str) -> BlueprintDetail:
    try:
        from src.core.market_strategy import _load_all_blueprints
        blueprints = _load_all_blueprints()
        bp = blueprints.get(region)
        if bp is None:
            raise _not_found(f"Market blueprint not found: {region}")
        return BlueprintDetail(
            region=bp.region,
            title=bp.title,
            positioning=bp.positioning,
            principles=bp.principles,
            dimensions=[
                BlueprintDimension(name=d.name, objective=d.objective, checkpoints=d.checkpoints)
                for d in bp.dimensions
            ],
            action_framework=bp.action_framework,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise _internal_error("Get market blueprint failed", exc)


@router.put("/blueprints/{region}", response_model=BlueprintDetail, responses={400: {"model": ErrorResponse}, 404: {"model": ErrorResponse}, 500: {"model": ErrorResponse}}, summary="Update a market strategy blueprint")
def update_blueprint(region: str, request: BlueprintUpdateRequest) -> BlueprintDetail:
    try:
        from src.core.market_strategy import _load_all_blueprints, reload_market_blueprints, _load_blueprint_from_yaml, _BLUEPRINTS_DIR
        blueprints = _load_all_blueprints()
        existing = blueprints.get(region)
        if existing is None:
            raise _not_found(f"Market blueprint not found: {region}")
        merged = {
            "region": existing.region,
            "title": request.title if request.title is not None else existing.title,
            "positioning": request.positioning if request.positioning is not None else existing.positioning,
            "principles": request.principles if request.principles is not None else existing.principles,
            "dimensions": [
                {"name": d.name, "objective": d.objective, "checkpoints": d.checkpoints}
                for d in (request.dimensions if request.dimensions is not None else existing.dimensions)
            ] if request.dimensions is not None else [
                {"name": d.name, "objective": d.objective, "checkpoints": d.checkpoints}
                for d in existing.dimensions
            ],
            "action_framework": request.action_framework if request.action_framework is not None else existing.action_framework,
        }
        from src.agent.skills.skill_writer import save_blueprint_yaml
        save_blueprint_yaml(region, merged)
        reload_market_blueprints()
        bp = _load_blueprint_from_yaml(_BLUEPRINTS_DIR / f"{region}.yaml")
        return BlueprintDetail(
            region=bp.region,
            title=bp.title,
            positioning=bp.positioning,
            principles=bp.principles,
            dimensions=[
                BlueprintDimension(name=d.name, objective=d.objective, checkpoints=d.checkpoints)
                for d in bp.dimensions
            ],
            action_framework=bp.action_framework,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise _internal_error("Update market blueprint failed", exc)


class ToolParameterSchema(BaseModel):
    name: str
    type: str
    description: str
    required: bool = True
    enum: Optional[List[str]] = None
    default: Any = None


class ToolDefineSchema(BaseModel):
    name: str
    description: str
    parameters: List[ToolParameterSchema] = Field(default_factory=list)
    category: str = 'data'


class ToolListResponse(BaseModel):
    tools: List[ToolDefineSchema] = Field(default_factory=list)
    total: int


@router.get('/tools', response_model=ToolListResponse, responses={500: {'model': ErrorResponse}}, summary='List all available tools')
def list_tools() -> ToolListResponse:
    try:
        from src.agent.factory import get_tool_registry
        registry = get_tool_registry()
        tools = sorted(registry.list_tools(), key=lambda t: t.name)
        items = [
            ToolDefineSchema(
                name=t.name,
                description=t.description,
                parameters=[
                    ToolParameterSchema(
                        name=p.name,
                        type=p.type,
                        description=p.description,
                        required=p.required,
                        enum=p.enum,
                        default=p.default,
                    )
                    for p in t.parameters
                ],
                category=t.category,
            )
            for t in tools
        ]
        return ToolListResponse(tools=items, total=len(items))
    except Exception as exc:
        raise _internal_error('List tools failed', exc)
