import apiClient from './index';
import { toCamelCase } from './utils';
import type { PipelineOrchestration } from '../types/pipeline';

export const pipelineApi = {
  getOrchestration: async (): Promise<PipelineOrchestration> => {
    const response = await apiClient.get('/api/v1/pipeline/orchestration');
    const data = response.data;
    return {
      lanes: data.lanes.map((lane: unknown) => toCamelCase(lane)),
      stages: data.stages.map((stage: unknown) => toCamelCase(stage)),
      edges: data.edges.map((edge: unknown) => toCamelCase(edge)),
    };
  },
};