# -*- coding: utf-8 -*-
"""Atomic YAML writer for skill and blueprint files with concurrency safety."""

from __future__ import annotations

import logging
import os
import threading
from pathlib import Path
from typing import Any, Dict, Optional, Union

logger = logging.getLogger(__name__)

_write_lock = threading.Lock()


def _resolve_skill_directory(config: Any = None) -> Path:
    """Resolve the directory where skill YAML files should be written."""
    if config is not None:
        custom_dir = getattr(config, "agent_skill_dir", None)
        if custom_dir:
            path = Path(custom_dir)
            if path.is_dir():
                return path
    from src.agent.skills.base import _BUILTIN_SKILLS_DIR
    return _BUILTIN_SKILLS_DIR


def _resolve_blueprint_directory() -> Path:
    """Resolve the directory where market blueprint YAML files live."""
    from src.core.market_strategy import _BLUEPRINTS_DIR
    return _BLUEPRINTS_DIR


def save_yaml_atomic(filepath: Union[str, Path], data: Dict[str, Any]) -> None:
    """Write a dict to a YAML file atomically (temp file + rename).

    Uses a threading lock to prevent concurrent writes to the same file.
    Preserves key order and Unicode characters.
    """
    import yaml

    filepath = Path(filepath)
    filepath.parent.mkdir(parents=True, exist_ok=True)

    tmp_path = filepath.with_suffix(filepath.suffix + ".tmp")
    with _write_lock:
        with open(tmp_path, "w", encoding="utf-8") as f:
            yaml.dump(
                data,
                f,
                allow_unicode=True,
                default_flow_style=False,
                sort_keys=False,
                width=200,
            )
        os.replace(str(tmp_path), str(filepath))
    logger.debug("Atomically wrote YAML: %s", filepath)


def save_skill_yaml(
    skill_name: str,
    data: Dict[str, Any],
    *,
    config: Any = None,
) -> str:
    """Save a skill as a YAML file and return the file path.

    The file is named ``<skill_name>.yaml`` in the resolved skill directory.
    """
    directory = _resolve_skill_directory(config)
    filepath = directory / f"{skill_name}.yaml"
    save_yaml_atomic(filepath, data)
    return str(filepath)


def delete_skill_yaml(skill_name: str, *, config: Any = None) -> bool:
    """Delete a skill YAML file. Returns True if deleted, False if not found."""
    directory = _resolve_skill_directory(config)
    filepath = directory / f"{skill_name}.yaml"
    with _write_lock:
        if filepath.exists():
            filepath.unlink()
            logger.info("Deleted skill YAML: %s", filepath)
            return True
    return False


def save_blueprint_yaml(region: str, data: Dict[str, Any]) -> str:
    """Save a market blueprint as a YAML file and return the file path."""
    directory = _resolve_blueprint_directory()
    filepath = directory / f"{region}.yaml"
    save_yaml_atomic(filepath, data)
    return str(filepath)


def get_skill_yaml_path(skill_name: str, *, config: Any = None) -> Optional[Path]:
    """Return the path to a skill YAML file, or None if it doesn't exist."""
    directory = _resolve_skill_directory(config)
    filepath = directory / f"{skill_name}.yaml"
    return filepath if filepath.exists() else None
