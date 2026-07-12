import apiClient from './index';
import { toCamelCase } from './utils';
import type {
  IntelligenceDefaultSourceCreateResponse,
  IntelligenceDefaultSourcesCreateRequest,
  IntelligenceFetchResponse,
  IntelligenceItemListQuery,
  IntelligenceItemListResponse,
  IntelligenceSourceCreateRequest,
  IntelligenceSourceDeleteResponse,
  IntelligenceSourceItem,
  IntelligenceSourceListQuery,
  IntelligenceSourceListResponse,
 IntelligenceTemplateCreateRequest,
  IntelligenceSourceTemplateListQuery,
  IntelligenceSourceTemplateListResponse,
  IntelligenceSourceTestResponse,
  IntelligenceSourceUpdateRequest,
} from '../types/intelligence';

function toSourceListParams(query: IntelligenceSourceListQuery = {}): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  if (query.enabled !== undefined) params.enabled = query.enabled;
  if (query.sourceType) params.source_type = query.sourceType;
  if (query.scopeType) params.scope_type = query.scopeType;
  if (query.market) params.market = query.market;
  if (query.page !== undefined) params.page = query.page;
  if (query.pageSize !== undefined) params.page_size = query.pageSize;
  return params;
}

function toTemplateListParams(query: IntelligenceSourceTemplateListQuery = {}): Record<string, string> {
  const params: Record<string, string> = {};
  if (query.sourceType) params.source_type = query.sourceType;
  if (query.market) params.market = query.market;
  return params;
}

function toItemListParams(query: IntelligenceItemListQuery = {}): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (query.scopeType) params.scope_type = query.scopeType;
  if (query.scopeValue) params.scope_value = query.scopeValue;
  if (query.market) params.market = query.market;
  if (query.query) params.query = query.query;
  if (query.days !== undefined) params.days = query.days;
  if (query.page !== undefined) params.page = query.page;
  if (query.pageSize !== undefined) params.page_size = query.pageSize;
  return params;
}

function toSnakeSourcePayload(
  payload: IntelligenceSourceCreateRequest | IntelligenceSourceUpdateRequest,
): Record<string, unknown> {
  const request: Record<string, unknown> = {};
  if (payload.name !== undefined) request.name = payload.name;
  if (payload.url !== undefined) request.url = payload.url;
  if (payload.sourceType !== undefined) request.source_type = payload.sourceType;
  if (payload.enabled !== undefined) request.enabled = payload.enabled;
  if (payload.scopeType !== undefined) request.scope_type = payload.scopeType;
  if (payload.scopeValue !== undefined) request.scope_value = payload.scopeValue;
  if (payload.market !== undefined) request.market = payload.market;
  if (payload.description !== undefined) request.description = payload.description;
  return request;
}

export const intelligenceApi = {
  async listSources(query: IntelligenceSourceListQuery = {}): Promise<IntelligenceSourceListResponse> {
    const response = await apiClient.get<Record<string, unknown>>('/api/v1/intelligence/sources', {
      params: toSourceListParams(query),
    });
    return toCamelCase<IntelligenceSourceListResponse>(response.data);
  },

  async createSource(payload: IntelligenceSourceCreateRequest): Promise<IntelligenceSourceItem> {
    const response = await apiClient.post<Record<string, unknown>>(
      '/api/v1/intelligence/sources',
      toSnakeSourcePayload(payload),
    );
    return toCamelCase<IntelligenceSourceItem>(response.data);
  },

  async updateSource(sourceId: number, payload: IntelligenceSourceUpdateRequest): Promise<IntelligenceSourceItem> {
    const response = await apiClient.patch<Record<string, unknown>>(
      `/api/v1/intelligence/sources/${sourceId}`,
      toSnakeSourcePayload(payload),
    );
    return toCamelCase<IntelligenceSourceItem>(response.data);
  },

  async toggleSource(sourceId: number): Promise<IntelligenceSourceItem> {
    const response = await apiClient.post<Record<string, unknown>>(
      `/api/v1/intelligence/sources/${sourceId}/toggle`,
    );
    return toCamelCase<IntelligenceSourceItem>(response.data);
  },

  async deleteSource(sourceId: number): Promise<IntelligenceSourceDeleteResponse> {
    const response = await apiClient.delete<Record<string, unknown>>(
      `/api/v1/intelligence/sources/${sourceId}`,
    );
    return toCamelCase<IntelligenceSourceDeleteResponse>(response.data);
  },

  async listTemplates(query: IntelligenceSourceTemplateListQuery = {}): Promise<IntelligenceSourceTemplateListResponse> {
    const response = await apiClient.get<Record<string, unknown>>(
      '/api/v1/intelligence/sources/templates',
      { params: toTemplateListParams(query) },
    );
    return toCamelCase<IntelligenceSourceTemplateListResponse>(response.data);
  },

  async createFromTemplate(
    templateId: string,
    payload: IntelligenceTemplateCreateRequest = {},
  ): Promise<IntelligenceSourceItem> {
    const request: Record<string, unknown> = {};
    if (payload.name !== undefined) request.name = payload.name;
    if (payload.enabled !== undefined) request.enabled = payload.enabled;
    if (payload.scopeType !== undefined) request.scope_type = payload.scopeType;
    if (payload.scopeValue !== undefined) request.scope_value = payload.scopeValue;
    if (payload.market !== undefined) request.market = payload.market;
    if (payload.description !== undefined) request.description = payload.description;
    const response = await apiClient.post<Record<string, unknown>>(
      `/api/v1/intelligence/sources/templates/${templateId}`,
      request,
    );
    return toCamelCase<IntelligenceSourceItem>(response.data);
  },

  async createDefaults(payload: IntelligenceDefaultSourcesCreateRequest = {}): Promise<IntelligenceDefaultSourceCreateResponse> {
    const request: Record<string, unknown> = {};
    if (payload.enabled !== undefined) request.enabled = payload.enabled;
    const response = await apiClient.post<Record<string, unknown>>(
      '/api/v1/intelligence/sources/defaults',
      request,
    );
    return toCamelCase<IntelligenceDefaultSourceCreateResponse>(response.data);
  },

  async testSource(payload: IntelligenceSourceCreateRequest): Promise<IntelligenceSourceTestResponse> {
    const response = await apiClient.post<Record<string, unknown>>(
      '/api/v1/intelligence/sources/test',
      toSnakeSourcePayload(payload),
    );
    return toCamelCase<IntelligenceSourceTestResponse>(response.data);
  },

  async fetchSource(sourceId: number, dryRun = false): Promise<IntelligenceFetchResponse> {
    const response = await apiClient.post<Record<string, unknown>>(
      `/api/v1/intelligence/sources/${sourceId}/fetch`,
      null,
      { params: { dry_run: dryRun } },
    );
    return toCamelCase<IntelligenceFetchResponse>(response.data);
  },

  async fetchEnabled(): Promise<IntelligenceFetchResponse> {
    const response = await apiClient.post<Record<string, unknown>>(
      '/api/v1/intelligence/sources/fetch-enabled',
    );
    return toCamelCase<IntelligenceFetchResponse>(response.data);
  },

  async listItems(query: IntelligenceItemListQuery = {}): Promise<IntelligenceItemListResponse> {
    const response = await apiClient.get<Record<string, unknown>>(
      '/api/v1/intelligence/items',
      { params: toItemListParams(query) },
    );
    return toCamelCase<IntelligenceItemListResponse>(response.data);
  },
};
