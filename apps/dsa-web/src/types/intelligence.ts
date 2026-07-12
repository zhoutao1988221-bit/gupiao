export type IntelligenceSourceType = 'rss' | 'atom' | 'newsnow';
export type IntelligenceScopeType = 'symbol' | 'market' | 'sector';
export type IntelligenceMarket = 'cn' | 'hk' | 'us' | 'jp' | 'kr' | 'tw' | 'global';

export interface IntelligenceSourceItem {
  id: number;
  name: string;
  sourceType: IntelligenceSourceType | string;
  url: string;
  enabled: boolean;
  scopeType: IntelligenceScopeType | string;
  scopeValue?: string | null;
  market: IntelligenceMarket | string;
  description?: string | null;
  lastStatus?: string | null;
  lastError?: string | null;
  lastFetchedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface IntelligenceSourceCreateRequest {
  name: string;
  url: string;
  sourceType?: IntelligenceSourceType;
  enabled?: boolean;
  scopeType?: IntelligenceScopeType;
  scopeValue?: string;
  market?: IntelligenceMarket;
  description?: string;
}

export interface IntelligenceSourceUpdateRequest {
  name?: string;
  url?: string;
  sourceType?: IntelligenceSourceType;
  enabled?: boolean;
  scopeType?: IntelligenceScopeType;
  scopeValue?: string;
  market?: IntelligenceMarket;
  description?: string;
}

export interface IntelligenceSourceListResponse {
  items: IntelligenceSourceItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface IntelligenceSourceListQuery {
  enabled?: boolean;
  sourceType?: string;
  scopeType?: string;
  market?: string;
  page?: number;
  pageSize?: number;
}

export interface IntelligenceSourceTemplateItem {
  templateId: string;
  name: string;
  sourceType: string;
  url: string;
  scopeType: string;
  scopeValue?: string | null;
  market: string;
  description?: string | null;
}

export interface IntelligenceSourceTemplateListResponse {
  items: IntelligenceSourceTemplateItem[];
  total: number;
}

export interface IntelligenceSourceTemplateListQuery {
  sourceType?: string;
  market?: string;
}

export interface IntelligenceTemplateCreateRequest {
  name?: string;
  enabled?: boolean;
  scopeType?: IntelligenceScopeType;
  scopeValue?: string;
  market?: IntelligenceMarket;
  description?: string;
}

export interface IntelligenceDefaultSourcesCreateRequest {
  enabled?: boolean;
}

export interface IntelligenceDefaultSourceResult {
  created: boolean;
  source: IntelligenceSourceItem;
}

export interface IntelligenceDefaultSourceCreateResponse {
  items: IntelligenceDefaultSourceResult[];
  createdCount: number;
  total: number;
}

export interface IntelligenceSampleItem {
  title: string;
  summary?: string | null;
  url: string;
  source?: string | null;
  publishedAt?: string | null;
}

export interface IntelligenceSourceTestResponse {
  ok: boolean;
  source: Record<string, unknown>;
  fetchedCount: number;
  sampleItems: IntelligenceSampleItem[];
}

export interface IntelligenceFetchResponse {
  ok: boolean;
  sourceId?: number | null;
  sourceCount?: number | null;
  fetchedCount?: number | null;
  savedCount?: number | null;
  retentionDeleted?: number | null;
  dryRun?: boolean | null;
  sampleItems: IntelligenceSampleItem[];
  results?: Array<Record<string, unknown>> | null;
  error?: string | null;
}

export interface IntelligenceItem {
  id: number;
  sourceId?: number | null;
  sourceName?: string | null;
  sourceType: string;
  title: string;
  summary?: string | null;
  url: string;
  source?: string | null;
  publishedAt?: string | null;
  fetchedAt?: string | null;
  scopeType: string;
  scopeValue?: string | null;
  market: string;
}

export interface IntelligenceItemListResponse {
  items: IntelligenceItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface IntelligenceItemListQuery {
  scopeType?: string;
  scopeValue?: string;
  market?: string;
  query?: string;
  days?: number;
  page?: number;
  pageSize?: number;
}

export interface IntelligenceSourceDeleteResponse {
  deleted: boolean;
}
