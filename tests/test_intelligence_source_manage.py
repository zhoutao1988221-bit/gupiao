# -*- coding: utf-8 -*-
"""Tests for intelligence source management endpoints (update/toggle/delete)."""

from __future__ import annotations

import os
import socket
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from api.app import create_app
from src.config import Config
from src.storage import DatabaseManager


class IntelligenceSourceManageTestCase(unittest.TestCase):
    def setUp(self) -> None:
        self._temp_dir = tempfile.TemporaryDirectory()
        os.environ["DATABASE_PATH"] = os.path.join(self._temp_dir.name, "intel_manage.db")
        Config._instance = None
        DatabaseManager.reset_instance()
        self._dns_patcher = patch(
            "src.services.intelligence_service.socket.getaddrinfo",
            return_value=[(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", 0))],
        )
        self._dns_patcher.start()
        self.addCleanup(self._dns_patcher.stop)
        self.client = TestClient(create_app(static_dir=Path(self._temp_dir.name)))

    def tearDown(self) -> None:
        DatabaseManager.reset_instance()
        Config._instance = None
        os.environ.pop("DATABASE_PATH", None)
        self._temp_dir.cleanup()

    def _create_source(self, name: str = "manage-feed") -> int:
        resp = self.client.post("/api/v1/intelligence/sources", json={
            "name": name,
            "url": "https://feeds.example.com/rss.xml",
            "source_type": "rss",
            "scope_type": "market",
            "market": "cn",
        })
        self.assertEqual(resp.status_code, 200)
        return resp.json()["id"]

    def test_toggle_source(self) -> None:
        source_id = self._create_source()
        resp = self.client.post(f"/api/v1/intelligence/sources/{source_id}/toggle")
        self.assertEqual(resp.status_code, 200)
        self.assertFalse(resp.json()["enabled"])
        resp2 = self.client.post(f"/api/v1/intelligence/sources/{source_id}/toggle")
        self.assertEqual(resp2.status_code, 200)
        self.assertTrue(resp2.json()["enabled"])

    def test_toggle_nonexistent_returns_404(self) -> None:
        resp = self.client.post("/api/v1/intelligence/sources/9999/toggle")
        self.assertEqual(resp.status_code, 404)

    def test_update_source_partial(self) -> None:
        source_id = self._create_source()
        resp = self.client.patch(f"/api/v1/intelligence/sources/{source_id}", json={"enabled": False})
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertFalse(body["enabled"])
        self.assertEqual(body["name"], "manage-feed")
        self.assertEqual(body["url"], "https://feeds.example.com/rss.xml")

    def test_update_source_full(self) -> None:
        source_id = self._create_source()
        resp = self.client.patch(f"/api/v1/intelligence/sources/{source_id}", json={
            "name": "renamed-feed",
            "url": "https://feeds.example.com/atom.xml",
            "source_type": "atom",
            "market": "us",
        })
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["name"], "renamed-feed")
        self.assertEqual(body["url"], "https://feeds.example.com/atom.xml")
        self.assertEqual(body["source_type"], "atom")
        self.assertEqual(body["market"], "us")

    def test_update_source_validates_url(self) -> None:
        source_id = self._create_source()
        resp = self.client.patch(f"/api/v1/intelligence/sources/{source_id}", json={
            "url": "http://localhost/rss.xml",
        })
        self.assertEqual(resp.status_code, 400)

    def test_update_nonexistent_returns_404(self) -> None:
        resp = self.client.patch("/api/v1/intelligence/sources/9999", json={"name": "x"})
        self.assertEqual(resp.status_code, 404)

    def test_delete_source(self) -> None:
        source_id = self._create_source("to-delete")
        resp = self.client.delete(f"/api/v1/intelligence/sources/{source_id}")
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp.json()["deleted"])
        list_resp = self.client.get("/api/v1/intelligence/sources")
        self.assertEqual(list_resp.status_code, 200)
        self.assertEqual(list_resp.json()["total"], 0)

    def test_delete_nonexistent_returns_404(self) -> None:
        resp = self.client.delete("/api/v1/intelligence/sources/9999")
        self.assertEqual(resp.status_code, 404)

    def test_update_source_duplicate_name(self) -> None:
        self._create_source("first-source")
        second_id = self._create_source("second-source")
        resp = self.client.patch(f"/api/v1/intelligence/sources/{second_id}", json={"name": "first-source"})
        self.assertEqual(resp.status_code, 400)


if __name__ == "__main__":
    unittest.main()
