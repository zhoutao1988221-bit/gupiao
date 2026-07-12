# -*- coding: utf-8 -*-
"""Tests for market blueprint YAML loading from strategies/market_blueprints/."""

from __future__ import annotations

import unittest

from src.core.market_strategy import (
    MarketStrategyBlueprint,
    _BLUEPRINTS_DIR,
    _load_all_blueprints,
    _load_blueprint_from_yaml,
    reload_market_blueprints,
)


class MarketBlueprintYamlTestCase(unittest.TestCase):
    def setUp(self) -> None:
        reload_market_blueprints()

    def tearDown(self) -> None:
        reload_market_blueprints()

    def test_blueprints_dir_exists(self) -> None:
        self.assertTrue(_BLUEPRINTS_DIR.is_dir(), f"Blueprints dir not found: {_BLUEPRINTS_DIR}")

    def test_all_yaml_files_load(self) -> None:
        yaml_files = sorted(_BLUEPRINTS_DIR.glob("*.yaml"))
        self.assertGreaterEqual(len(yaml_files), 5)
        for f in yaml_files:
            bp = _load_blueprint_from_yaml(f)
            self.assertIsInstance(bp, MarketStrategyBlueprint)
            self.assertTrue(bp.region)
            self.assertTrue(bp.title)
            self.assertGreater(len(bp.principles), 0)
            self.assertGreater(len(bp.dimensions), 0)
            self.assertGreater(len(bp.action_framework), 0)

    def test_load_all_blueprints_returns_expected_regions(self) -> None:
        bps = _load_all_blueprints()
        self.assertGreaterEqual(len(bps), 5)
        for region in ("cn", "hk", "us", "jp", "kr"):
            self.assertIn(region, bps, f"Missing blueprint for region: {region}")

    def test_blueprint_has_three_dimensions(self) -> None:
        bps = _load_all_blueprints()
        for region, bp in bps.items():
            self.assertEqual(len(bp.dimensions), 3, f"{region} should have 3 dimensions")
            for dim in bp.dimensions:
                self.assertTrue(dim.name)
                self.assertTrue(dim.objective)
                self.assertGreater(len(dim.checkpoints), 0)

    def test_blueprint_to_prompt_block(self) -> None:
        bps = _load_all_blueprints()
        for region, bp in bps.items():
            block = bp.to_prompt_block()
            self.assertIsInstance(block, str)
            self.assertIn(bp.title, block)
            self.assertIn("Strategy Principles", block)
            self.assertIn("Analysis Dimensions", block)
            self.assertIn("Action Framework", block)

    def test_reload_clears_cache(self) -> None:
        bps1 = _load_all_blueprints()
        self.assertGreater(len(bps1), 0)
        bps1["__stale__"] = "should_not_survive"
        reload_market_blueprints()
        bps2 = _load_all_blueprints()
        self.assertGreater(len(bps2), 0)
        self.assertNotIn("__stale__", bps2)


if __name__ == "__main__":
    unittest.main()
