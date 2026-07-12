# -*- coding: utf-8 -*-
"""Tests for strategy skill and market blueprint management endpoints."""

from __future__ import annotations

import os
import shutil
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from api.app import create_app
from src.config import Config
from src.storage import DatabaseManager


class StrategyManageTestCase(unittest.TestCase):
     def setUp(self) -> None:
         self._temp_dir = tempfile.TemporaryDirectory()
         os.environ["DATABASE_PATH"] = os.path.join(self._temp_dir.name, "strat_manage.db")
         Config._instance = None
         DatabaseManager.reset_instance()

         # Create a custom skill directory so writes go to a temp location
         self._skill_dir = os.path.join(self._temp_dir.name, "custom_skills")
         os.makedirs(self._skill_dir, exist_ok=True)
         os.environ["AGENT_SKILL_DIR"] = self._skill_dir

         # Invalidate the skill manager prototype cache
         from src.agent.factory import invalidate_skill_manager_cache
         invalidate_skill_manager_cache()

         self.client = TestClient(create_app(static_dir=Path(self._temp_dir.name)))

     def tearDown(self) -> None:
         DatabaseManager.reset_instance()
         Config._instance = None
         from src.agent.factory import invalidate_skill_manager_cache
         invalidate_skill_manager_cache()
         os.environ.pop("DATABASE_PATH", None)
         os.environ.pop("AGENT_SKILL_DIR", None)
         self._temp_dir.cleanup()

     def _create_skill(self, name: str = "test-strategy") -> dict:
         resp = self.client.post("/api/v1/strategies/skills", json={
             "name": name,
             "display_name": "Test Strategy",
             "description": "A test strategy for unit testing",
             "instructions": "When price breaks above resistance with volume, enter long.",
             "category": "trend",
             "core_rules": [1, 2, 7],
             "required_tools": ["get_daily_history"],
             "aliases": ["test"],
             "default_active": False,
             "default_router": False,
             "default_priority": 100,
             "market_regimes": ["trending_up"],
         })
         self.assertEqual(resp.status_code, 200, resp.text)
         return resp.json()

     def test_list_skills(self) -> None:
         resp = self.client.get("/api/v1/strategies/skills")
         self.assertEqual(resp.status_code, 200)
         body = resp.json()
         self.assertIn("skills", body)
         self.assertIn("total", body)
         self.assertIsInstance(body["skills"], list)

     def test_get_skill(self) -> None:
         created = self._create_skill("get-test")
         resp = self.client.get(f"/api/v1/strategies/skills/get-test")
         self.assertEqual(resp.status_code, 200)
         body = resp.json()
         self.assertEqual(body["name"], "get-test")
         self.assertEqual(body["display_name"], created["display_name"])

     def test_get_skill_not_found(self) -> None:
         resp = self.client.get("/api/v1/strategies/skills/nonexistent-skill")
         self.assertEqual(resp.status_code, 404)

     def test_create_skill(self) -> None:
         body = self._create_skill("create-test")
         self.assertEqual(body["name"], "create-test")
         self.assertEqual(body["display_name"], "Test Strategy")
         self.assertEqual(body["source"], "custom")
         self.assertFalse(body["default_active"])
         self.assertEqual(body["core_rules"], [1, 2, 7])

     def test_create_duplicate_skill(self) -> None:
         self._create_skill("dup-test")
         resp = self.client.post("/api/v1/strategies/skills", json={
             "name": "dup-test",
             "display_name": "Duplicate",
             "description": "Should fail",
             "instructions": "Should fail",
         })
         self.assertEqual(resp.status_code, 400)

     def test_update_skill(self) -> None:
         self._create_skill("update-test")
         resp = self.client.put("/api/v1/strategies/skills/update-test", json={
             "display_name": "Updated Name",
             "default_priority": 50,
         })
         self.assertEqual(resp.status_code, 200, resp.text)
         body = resp.json()
         self.assertEqual(body["display_name"], "Updated Name")
         self.assertEqual(body["default_priority"], 50)
         # Unchanged fields should persist
         self.assertEqual(body["name"], "update-test")

     def test_update_skill_not_found(self) -> None:
         resp = self.client.put("/api/v1/strategies/skills/nonexistent", json={
             "display_name": "X",
         })
         self.assertEqual(resp.status_code, 404)

     def test_delete_skill(self) -> None:
         self._create_skill("delete-test")
         resp = self.client.delete("/api/v1/strategies/skills/delete-test")
         self.assertEqual(resp.status_code, 200)
         self.assertTrue(resp.json()["deleted"])
         # Verify it's gone
         get_resp = self.client.get("/api/v1/strategies/skills/delete-test")
         self.assertEqual(get_resp.status_code, 404)

     def test_delete_skill_not_found(self) -> None:
         resp = self.client.delete("/api/v1/strategies/skills/nonexistent")
         self.assertEqual(resp.status_code, 404)

     def test_toggle_skill(self) -> None:
         self._create_skill("toggle-test")
         # Default is False, toggle should make it True
         resp = self.client.post("/api/v1/strategies/skills/toggle-test/toggle")
         self.assertEqual(resp.status_code, 200, resp.text)
         self.assertTrue(resp.json()["default_active"])
         # Toggle back
         resp2 = self.client.post("/api/v1/strategies/skills/toggle-test/toggle")
         self.assertEqual(resp2.status_code, 200)
         self.assertFalse(resp2.json()["default_active"])

     def test_toggle_skill_not_found(self) -> None:
         resp = self.client.post("/api/v1/strategies/skills/nonexistent/toggle")
         self.assertEqual(resp.status_code, 404)

     def test_list_blueprints(self) -> None:
         resp = self.client.get("/api/v1/strategies/blueprints")
         self.assertEqual(resp.status_code, 200)
         body = resp.json()
         self.assertIn("blueprints", body)
         self.assertGreater(body["total"], 0)
         regions = [bp["region"] for bp in body["blueprints"]]
         self.assertIn("cn", regions)
         self.assertIn("us", regions)

     def test_get_blueprint(self) -> None:
         resp = self.client.get("/api/v1/strategies/blueprints/us")
         self.assertEqual(resp.status_code, 200)
         body = resp.json()
         self.assertEqual(body["region"], "us")
         self.assertTrue(len(body["title"]) > 0)
         self.assertGreater(len(body["dimensions"]), 0)

     def test_get_blueprint_not_found(self) -> None:
         resp = self.client.get("/api/v1/strategies/blueprints/xx")
         self.assertEqual(resp.status_code, 404)

     def test_update_blueprint(self) -> None:
         resp = self.client.put("/api/v1/strategies/blueprints/us", json={
             "title": "Updated US Blueprint",
         })
         self.assertEqual(resp.status_code, 200, resp.text)
         body = resp.json()
         self.assertEqual(body["title"], "Updated US Blueprint")
         self.assertEqual(body["region"], "us")


if __name__ == "__main__":
     unittest.main()
