# -*- coding: utf-8 -*-
"""Schemas for strategy skill and market blueprint management."""

from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


class SkillDetail(BaseModel):
    name: str
    display_name: str
    description: str
    instructions: str = ""
    category: str = "trend"
    core_rules: List[int] = Field(default_factory=list)
    required_tools: List[str] = Field(default_factory=list)
    aliases: List[str] = Field(default_factory=list)
    enabled: bool = False
    source: str = "builtin"
    entrypoint: str = ""
    user_invocable: bool = True
    default_active: bool = False
    default_router: bool = False
    default_priority: int = 100
    market_regimes: List[str] = Field(default_factory=list)


class SkillCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    display_name: str = Field(..., min_length=1, max_length=100)
    description: str = Field(..., min_length=1)
    instructions: str = Field(..., min_length=1)
    category: str = "trend"
    core_rules: List[int] = Field(default_factory=list)
    required_tools: List[str] = Field(default_factory=list)
    aliases: List[str] = Field(default_factory=list)
    default_active: bool = False
    default_router: bool = False
    default_priority: int = 100
    market_regimes: List[str] = Field(default_factory=list)


class SkillUpdateRequest(BaseModel):
    display_name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    instructions: Optional[str] = None
    category: Optional[str] = None
    core_rules: Optional[List[int]] = None
    required_tools: Optional[List[str]] = None
    aliases: Optional[List[str]] = None
    default_active: Optional[bool] = None
    default_router: Optional[bool] = None
    default_priority: Optional[int] = None
    market_regimes: Optional[List[str]] = None


class SkillListResponse(BaseModel):
    skills: List[SkillDetail] = Field(default_factory=list)
    total: int


class SkillDeleteResponse(BaseModel):
    deleted: bool


class BlueprintDimension(BaseModel):
    name: str
    objective: str
    checkpoints: List[str] = Field(default_factory=list)


class BlueprintDetail(BaseModel):
    region: str
    title: str
    positioning: str
    principles: List[str] = Field(default_factory=list)
    dimensions: List[BlueprintDimension] = Field(default_factory=list)
    action_framework: List[str] = Field(default_factory=list)


class BlueprintUpdateRequest(BaseModel):
    title: Optional[str] = None
    positioning: Optional[str] = None
    principles: Optional[List[str]] = None
    dimensions: Optional[List[BlueprintDimension]] = None
    action_framework: Optional[List[str]] = None


class BlueprintListResponse(BaseModel):
    blueprints: List[BlueprintDetail] = Field(default_factory=list)
    total: int
