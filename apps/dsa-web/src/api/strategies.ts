import apiClient from './index';
import { toCamelCase } from './utils';
import type {
  BlueprintDetail,
  BlueprintListResponse,
  BlueprintUpdateRequest,
  ToolListResponse,
  SkillCreateRequest,
  SkillDeleteResponse,
  SkillDetail,
  SkillListResponse,
  SkillUpdateRequest,
} from '../types/strategies';

function toSnakeSkillPayload(
  payload: SkillCreateRequest | SkillUpdateRequest,
): Record<string, unknown> {
  const request: Record<string, unknown> = {};
  if ('name' in payload && payload.name !== undefined) request.name = payload.name;
  if (payload.displayName !== undefined) request.display_name = payload.displayName;
  if (payload.description !== undefined) request.description = payload.description;
  if (payload.instructions !== undefined) request.instructions = payload.instructions;
  if (payload.category !== undefined) request.category = payload.category;
  if (payload.coreRules !== undefined) request.core_rules = payload.coreRules;
  if (payload.requiredTools !== undefined) request.required_tools = payload.requiredTools;
  if (payload.aliases !== undefined) request.aliases = payload.aliases;
  if (payload.defaultActive !== undefined) request.default_active = payload.defaultActive;
  if (payload.defaultRouter !== undefined) request.default_router = payload.defaultRouter;
  if (payload.defaultPriority !== undefined) request.default_priority = payload.defaultPriority;
  if (payload.marketRegimes !== undefined) request.market_regimes = payload.marketRegimes;
  return request;
}

function toSnakeBlueprintPayload(payload: BlueprintUpdateRequest): Record<string, unknown> {
  const request: Record<string, unknown> = {};
  if (payload.title !== undefined) request.title = payload.title;
  if (payload.positioning !== undefined) request.positioning = payload.positioning;
  if (payload.principles !== undefined) request.principles = payload.principles;
  if (payload.dimensions !== undefined) {
    request.dimensions = payload.dimensions.map((d) => ({
      name: d.name,
      objective: d.objective,
      checkpoints: d.checkpoints,
    }));
  }
  if (payload.actionFramework !== undefined) request.action_framework = payload.actionFramework;
  return request;
}

export const strategiesApi = {
  async listSkills(): Promise<SkillListResponse> {
    const response = await apiClient.get<Record<string, unknown>>('/api/v1/strategies/skills');
    return toCamelCase<SkillListResponse>(response.data);
  },

  async getSkill(name: string): Promise<SkillDetail> {
    const response = await apiClient.get<Record<string, unknown>>(`/api/v1/strategies/skills/${name}`);
    return toCamelCase<SkillDetail>(response.data);
  },

  async createSkill(payload: SkillCreateRequest): Promise<SkillDetail> {
    const response = await apiClient.post<Record<string, unknown>>(
      '/api/v1/strategies/skills',
      toSnakeSkillPayload(payload),
    );
    return toCamelCase<SkillDetail>(response.data);
  },

  async updateSkill(name: string, payload: SkillUpdateRequest): Promise<SkillDetail> {
    const response = await apiClient.put<Record<string, unknown>>(
      `/api/v1/strategies/skills/${name}`,
      toSnakeSkillPayload(payload),
    );
    return toCamelCase<SkillDetail>(response.data);
  },

  async deleteSkill(name: string): Promise<SkillDeleteResponse> {
    const response = await apiClient.delete<Record<string, unknown>>(`/api/v1/strategies/skills/${name}`);
    return toCamelCase<SkillDeleteResponse>(response.data);
  },

  async toggleSkill(name: string): Promise<SkillDetail> {
    const response = await apiClient.post<Record<string, unknown>>(`/api/v1/strategies/skills/${name}/toggle`);
    return toCamelCase<SkillDetail>(response.data);
  },

  async listTools(): Promise<ToolListResponse> {
    const response = await apiClient.get<Record<string, unknown>>('/api/v1/strategies/tools');
    return toCamelCase<ToolListResponse>(response.data);
  },

  async listBlueprints(): Promise<BlueprintListResponse> {
    const response = await apiClient.get<Record<string, unknown>>('/api/v1/strategies/blueprints');
    return toCamelCase<BlueprintListResponse>(response.data);
  },

  async getBlueprint(region: string): Promise<BlueprintDetail> {
    const response = await apiClient.get<Record<string, unknown>>(`/api/v1/strategies/blueprints/${region}`);
    return toCamelCase<BlueprintDetail>(response.data);
  },

  async updateBlueprint(region: string, payload: BlueprintUpdateRequest): Promise<BlueprintDetail> {
    const response = await apiClient.put<Record<string, unknown>>(
      `/api/v1/strategies/blueprints/${region}`,
      toSnakeBlueprintPayload(payload),
    );
    return toCamelCase<BlueprintDetail>(response.data);
  },
};
