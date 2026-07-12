import type {
  IntelligenceMarket,
  IntelligenceScopeType,
  IntelligenceSourceCreateRequest,
  IntelligenceSourceItem,
  IntelligenceSourceType,
} from '../../types/intelligence';

export const SOURCE_TYPE_OPTIONS = [
  { value: 'rss', label: 'RSS' },
  { value: 'atom', label: 'Atom' },
  { value: 'newsnow', label: 'NewsNow' },
];

export const SCOPE_TYPE_OPTIONS = [
  { value: 'market', label: 'market' },
  { value: 'sector', label: 'sector' },
  { value: 'symbol', label: 'symbol' },
];

export const MARKET_OPTIONS = [
  { value: 'cn', label: 'cn' },
  { value: 'hk', label: 'hk' },
  { value: 'us', label: 'us' },
  { value: 'jp', label: 'jp' },
  { value: 'kr', label: 'kr' },
  { value: 'tw', label: 'tw' },
  { value: 'global', label: 'global' },
];

export interface SourceFormState {
  name: string;
  url: string;
  sourceType: IntelligenceSourceType;
  enabled: boolean;
  scopeType: IntelligenceScopeType;
  scopeValue: string;
  market: IntelligenceMarket;
  description: string;
}

export const EMPTY_SOURCE_FORM: SourceFormState = {
  name: '',
  url: '',
  sourceType: 'rss',
  enabled: true,
  scopeType: 'market',
  scopeValue: '',
  market: 'cn',
  description: '',
};

export function buildFormFromSource(source: IntelligenceSourceItem): SourceFormState {
  return {
    name: source.name,
    url: source.url,
    sourceType: (source.sourceType as IntelligenceSourceType) || 'rss',
    enabled: source.enabled,
    scopeType: (source.scopeType as IntelligenceScopeType) || 'market',
    scopeValue: source.scopeValue ?? '',
    market: (source.market as IntelligenceMarket) || 'cn',
    description: source.description ?? '',
  };
}

export function formToPayload(form: SourceFormState): IntelligenceSourceCreateRequest {
  return {
    name: form.name.trim(),
    url: form.url.trim(),
    sourceType: form.sourceType,
    enabled: form.enabled,
    scopeType: form.scopeType,
    scopeValue: form.scopeType === 'market' ? form.scopeValue.trim() || undefined : form.scopeValue.trim(),
    market: form.market,
    description: form.description.trim() || undefined,
  };
}
