import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HotNewsPage from '../HotNewsPage';

const {
  listSources,
  listItems,
  listTemplates,
  fetchEnabled,
  toggleSource,
  deleteSource,
  fetchSource,
} = vi.hoisted(() => ({
  listSources: vi.fn(),
  listItems: vi.fn(),
  listTemplates: vi.fn(),
  fetchEnabled: vi.fn(),
  toggleSource: vi.fn(),
  deleteSource: vi.fn(),
  fetchSource: vi.fn(),
}));

vi.mock('../../api/intelligence', () => ({
  intelligenceApi: {
    listSources,
    listItems,
    listTemplates,
    fetchEnabled,
    toggleSource,
    deleteSource,
    fetchSource,
    createSource: vi.fn(),
    updateSource: vi.fn(),
    createFromTemplate: vi.fn(),
    createDefaults: vi.fn(),
    testSource: vi.fn(),
  },
}));

vi.mock('../../api/portfolio', () => ({
  portfolioApi: {
    getAccounts: vi.fn().mockResolvedValue({ accounts: [] }),
  },
}));

const source = {
  id: 1,
  name: 'cls-hot',
  sourceType: 'newsnow' as const,
  url: 'https://n.busiyi.world/api/s?id=cls-hot',
  enabled: true,
  scopeType: 'market' as const,
  scopeValue: null,
  market: 'cn' as const,
  description: 'CLS hot news',
  lastStatus: 'success',
  lastError: null,
  lastFetchedAt: '2026-07-07T10:00:00',
  createdAt: '2026-07-07T09:00:00',
  updatedAt: '2026-07-07T10:00:00',
};

const newsItem = {
  id: 10,
  sourceId: 1,
  sourceName: 'cls-hot',
  sourceType: 'newsnow',
  title: 'AI hardware sector continues to strengthen',
  summary: 'Policy support boosts industry chain prosperity',
  url: 'https://news.example.com/breaking',
  source: 'cls-hot',
  publishedAt: '2026-07-07T08:00:00',
  fetchedAt: '2026-07-07T10:00:00',
  scopeType: 'market',
  scopeValue: null,
  market: 'cn',
};

beforeEach(() => {
  vi.clearAllMocks();
  listSources.mockResolvedValue({ items: [source], total: 1, page: 1, pageSize: 100 });
  listItems.mockResolvedValue({ items: [newsItem], total: 1, page: 1, pageSize: 20 });
  listTemplates.mockResolvedValue({ items: [], total: 0 });
  fetchEnabled.mockResolvedValue({ ok: true, sourceCount: 1, savedCount: 3, sampleItems: [] });
  toggleSource.mockResolvedValue({ ...source, enabled: false });
  deleteSource.mockResolvedValue({ deleted: true });
  fetchSource.mockResolvedValue({ ok: true, fetchedCount: 5, savedCount: 3, sampleItems: [] });
});

describe('HotNewsPage', () => {
  it('renders news items on load', async () => {
    render(<HotNewsPage />);
    expect(await screen.findByText('AI hardware sector continues to strengthen')).toBeInTheDocument();
    expect(listSources).toHaveBeenCalledWith({ pageSize: 100 });
  });

  it('fetches all enabled sources on button click', async () => {
    render(<HotNewsPage />);
    await screen.findByText('AI hardware sector continues to strengthen');
    const fetchAllBtn = screen.getByTestId('fetch-all-sources');
    fireEvent.click(fetchAllBtn);
    await waitFor(() => expect(fetchEnabled).toHaveBeenCalled());
  });

  it('toggles source enabled state via toggle button', async () => {
    render(<HotNewsPage />);
    await screen.findByText('AI hardware sector continues to strengthen');
    const toggleBtn = screen.getByTestId('toggle-source-1');
    fireEvent.click(toggleBtn);
    await waitFor(() => expect(toggleSource).toHaveBeenCalledWith(1));
  });

  it('opens delete confirmation and deletes source', async () => {
    render(<HotNewsPage />);
    await screen.findByText('AI hardware sector continues to strengthen');
    fireEvent.click(screen.getByTestId('delete-source-1'));
    const confirmBtn = await screen.findByText('确认删除');
    fireEvent.click(confirmBtn);
    await waitFor(() => expect(deleteSource).toHaveBeenCalledWith(1));
  });
});
