# -*- coding: utf-8 -*-
"""Tests for pipeline orchestration endpoint."""

import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from api.app import create_app


def _make_client():
    temp_dir = tempfile.TemporaryDirectory()
    return temp_dir, TestClient(create_app(static_dir=Path(temp_dir.name)))


class PipelineOrchestrationTestCase(unittest.TestCase):
    """Pipeline orchestration endpoint should return valid stage definitions."""

    @classmethod
    def setUpClass(cls):
        cls._temp_dir, cls.client = _make_client()

    @classmethod
    def tearDownClass(cls):
        cls._temp_dir.cleanup()

    def test_orchestration_returns_200(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        self.assertEqual(resp.status_code, 200)

    def test_orchestration_has_required_fields(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        body = resp.json()
        self.assertIn("lanes", body)
        self.assertIn("stages", body)
        self.assertIn("edges", body)
        self.assertIsInstance(body["lanes"], list)
        self.assertIsInstance(body["stages"], list)
        self.assertIsInstance(body["edges"], list)

    def test_lanes_structure(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        body = resp.json()
        lanes = body["lanes"]
        self.assertGreater(len(lanes), 0)
        for lane in lanes:
            self.assertIn("id", lane)
            self.assertIn("label", lane)
            self.assertIn("order", lane)
            self.assertIsInstance(lane["order"], int)

    def test_stages_structure(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        body = resp.json()
        stages = body["stages"]
        self.assertEqual(len(stages), 15)
        for stage in stages:
            self.assertIn("id", stage)
            self.assertIn("label", stage)
            self.assertIn("description", stage)
            self.assertIn("order", stage)
            self.assertIn("lane", stage)
            self.assertIn("optional", stage)
            self.assertIn("enabled_by_default", stage)
            self.assertIn("inputs", stage)
            self.assertIn("outputs", stage)
            self.assertIn("fallback_strategy", stage)
            self.assertIsInstance(stage["inputs"], list)
            self.assertIsInstance(stage["outputs"], list)
            self.assertIsInstance(stage["optional"], bool)
            self.assertIsInstance(stage["enabled_by_default"], bool)

    def test_edges_structure(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        body = resp.json()
        edges = body["edges"]
        self.assertGreater(len(edges), 0)
        for edge in edges:
            self.assertIn("id", edge)
            self.assertIn("from", edge)
            self.assertIn("to", edge)
            self.assertIn("kind", edge)

    def test_stage_ids_are_unique(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        body = resp.json()
        stage_ids = [stage["id"] for stage in body["stages"]]
        self.assertEqual(len(stage_ids), len(set(stage_ids)))

    def test_edge_ids_are_unique(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        body = resp.json()
        edge_ids = [edge["id"] for edge in body["edges"]]
        self.assertEqual(len(edge_ids), len(set(edge_ids)))

    def test_stage_inputs_reference_valid_stages(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        body = resp.json()
        stage_ids = {stage["id"] for stage in body["stages"]}
        for stage in body["stages"]:
            for input_id in stage["inputs"]:
                self.assertIn(input_id, stage_ids, f"Stage {stage['id']} has invalid input {input_id}")

    def test_edge_from_to_reference_valid_stages(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        body = resp.json()
        stage_ids = {stage["id"] for stage in body["stages"]}
        for edge in body["edges"]:
            self.assertIn(edge["from"], stage_ids, f"Edge {edge['id']} has invalid 'from' {edge['from']}")
            self.assertIn(edge["to"], stage_ids, f"Edge {edge['id']} has invalid 'to' {edge['to']}")

    def test_lane_reference_valid(self):
        resp = self.client.get("/api/v1/pipeline/orchestration")
        body = resp.json()
        lane_ids = {lane["id"] for lane in body["lanes"]}
        for stage in body["stages"]:
            self.assertIn(stage["lane"], lane_ids, f"Stage {stage['id']} has invalid lane {stage['lane']}")


if __name__ == "__main__":
    unittest.main()