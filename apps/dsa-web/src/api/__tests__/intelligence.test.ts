import { beforeEach, describe, expect, it, vi } from 'vitest';
import { intelligenceApi } from '../intelligence';

const { get, post, patch, deleteRequest } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  deleteRequest: vi.fn(),
}));

vi.mock('../index', () => ({
  default: {
    get,
    post,
    patch,
    delete: deleteRequest,
  },
}));

describe('intelligenceApi', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    patch.mockReset();
    deleteRequest.mockReset();
  });

  it('lists sources with snake_case query params and camelCase response', async () => {
    get.mockResolvedValueOnce({
      data: {
        items: [{
          id: 1, name: 'cls-hot', source_type: 'newsnow', url: 'https://n.busiyi.world/api/s?id=cls-hot',
          enabled: true, scope_type: 'market', scope_value: null, market: 'cn',
          description: 'test', last_status: 'success', last_error: null, last_fetched_at: '2026-07-07T10:00:00',
          created_at: '2026-07-07T09:00:00', updated_at: '2026-07-07T10:00:00',
        }],
        total: 1, page: 1, page_size: 100,
      },
    });

    const result = await intelligenceApi.listSources({ enabled: true, pageSize: 100 });

    expect(get).toHaveBeenCalledWith('/api/v1/intelligence/sources', {
      params: { enabled: true, page_size: 100 },
    });
    expect(result.items[0].sourceType).toBe('newsnow');
    expect(result.items[0].lastStatus).toBe('success');
    expect(result.items[0].lastFetchedAt).toBe('2026-07-07T10:00:00');
  });

  it('creates source with snake_case payload', async () => {
    post.mockResolvedValueOnce({
      data: {
        id: 2, name: 'my-feed', source_type: 'rss', url: 'https://feeds.example.com/rss.xml',
        enabled: true, scope_type: 'market', scope_value: null, market: 'cn', description: null,
      },
    });

    const created = await intelligenceApi.createSource({
      name: 'my-feed', url: 'https://feeds.example.com/rss.xml', sourceType: 'rss', enabled: true, scopeType: 'market', market: 'cn',
    });

    expect(post).toHaveBeenCalledWith('/api/v1/intelligence/sources', {
      name: 'my-feed', url: 'https://feeds.example.com/rss.xml', source_type: 'rss',
      enabled: true, scope_type: 'market', market: 'cn',
    });
    expect(created.sourceType).toBe('rss');
  });

  it('updates source via PATCH with snake_case payload', async () => {
    patch.mockResolvedValueOnce({
      data: {
        id: 1, name: 'renamed', source_type: 'rss', url: 'https://feeds.example.com/rss.xml',
        enabled: false, scope_type: 'market', scope_value: null, market: 'cn', description: null,
      },
    });

    const updated = await intelligenceApi.updateSource(1, { name: 'renamed', enabled: false });

    expect(patch).toHaveBeenCalledWith('/api/v1/intelligence/sources/1', {
      name: 'renamed', enabled: false,
    });
    expect(updated.enabled).toBe(false);
  });

  it('toggles source enabled state', async () => {
    post.mockResolvedValueOnce({
      data: {
        id: 1, name: 'feed', source_type: 'rss', url: 'https://x.example.com',
        enabled: false, scope_type: 'market', scope_value: null, market: 'cn', description: null,
      },
    });

    const result = await intelligenceApi.toggleSource(1);
    expect(post).toHaveBeenCalledWith('/api/v1/intelligence/sources/1/toggle');
    expect(result.enabled).toBe(false);
  });

  it('deletes source', async () => {
    deleteRequest.mockResolvedValueOnce({ data: { deleted: true } });

    const result = await intelligenceApi.deleteSource(1);
    expect(deleteRequest).toHaveBeenCalledWith('/api/v1/intelligence/sources/1');
    expect(result.deleted).toBe(true);
  });

  it('lists items with snake_case query params', async () => {
    get.mockResolvedValueOnce({
      data: {
        items: [{
          id: 10, source_id: 1, source_name: 'cls-hot', source_type: 'newsnow',
          title: 'Breaking news', summary: 'Summary text', url: 'https://news.example.com/breaking',
          source: 'cls-hot', published_at: '2026-07-07T08:00:00', fetched_at: '2026-07-07T10:00:00',
          scope_type: 'market', scope_value: null, market: 'cn',
        }],
        total: 1, page: 1, page_size: 20,
      },
    });

    const result = await intelligenceApi.listItems({ query: 'breaking', market: 'cn', page: 1, pageSize: 20 });

    expect(get).toHaveBeenCalledWith('/api/v1/intelligence/items', {
      params: { query: 'breaking', market: 'cn', page: 1, page_size: 20 },
    });
    expect(result.items[0].sourceName).toBe('cls-hot');
    expect(result.items[0].publishedAt).toBe('2026-07-07T08:00:00');
  });

  it('fetches all enabled sources', async () => {
    post.mockResolvedValueOnce({
      data: { ok: true, source_count: 3, saved_count: 12, sample_items: [] },
    });

    const result = await intelligenceApi.fetchEnabled();
    expect(post).toHaveBeenCalledWith('/api/v1/intelligence/sources/fetch-enabled');
    expect(result.sourceCount).toBe(3);
    expect(result.savedCount).toBe(12);
  });

  it('creates source from template', async () => {
    post.mockResolvedValueOnce({
      data: {
        id: 5, name: 'NewsNow cls-hot', source_type: 'newsnow', url: 'https://n.busiyi.world/api/s?id=cls-hot',
        enabled: true, scope_type: 'market', scope_value: null, market: 'cn', description: null,
      },
    });

    const created = await intelligenceApi.createFromTemplate('newsnow-cls-hot', { enabled: true });

    expect(post).toHaveBeenCalledWith('/api/v1/intelligence/sources/templates/newsnow-cls-hot', {
      enabled: true,
    });
    expect(created.sourceType).toBe('newsnow');
  });
});
