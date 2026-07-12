import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight, Flame, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { ApiErrorAlert, AppPage, Badge, Button, Card, ConfirmDialog, EmptyState, InlineAlert, Loading, PageHeader, Pagination, Select } from '../components/common';
import { Input } from '../components/common/Input';
import { SourceFormDrawer } from '../components/hotnews/SourceFormDrawer';
import { EMPTY_SOURCE_FORM, buildFormFromSource, type SourceFormState } from '../components/hotnews/sourceFormTypes';
import { intelligenceApi } from '../api/intelligence';
import { getParsedApiError } from '../api/error';
import type { ParsedApiError } from '../api/error';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import type { IntelligenceItem, IntelligenceItemListQuery, IntelligenceSourceItem, IntelligenceSourceListResponse, IntelligenceSourceTemplateItem } from '../types/intelligence';
import { formatDateTime } from '../utils/format';

const PAGE_SIZE = 20;
const MARKET_FILTER_OPTIONS = [{ value: '', label: '全部市场' }, { value: 'cn', label: 'cn' }, { value: 'hk', label: 'hk' }, { value: 'us', label: 'us' }, { value: 'global', label: 'global' }];
const SCOPE_FILTER_OPTIONS = [{ value: '', label: '全部范围' }, { value: 'market', label: 'market' }, { value: 'sector', label: 'sector' }, { value: 'symbol', label: 'symbol' }];

function statusVariant(status?: string | null): 'success' | 'warning' | 'danger' | 'default' {
  if (status === 'success') return 'success';
  if (status === 'failed') return 'danger';
  if (status) return 'warning';
  return 'default';
}

const HotNewsPage: React.FC = () => {
  const { t } = useUiLanguage();
  const [sources, setSources] = useState<IntelligenceSourceItem[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [sourcesError, setSourcesError] = useState<ParsedApiError | null>(null);
  const [items, setItems] = useState<IntelligenceItem[]>([]);
  const [itemsTotal, setItemsTotal] = useState(0);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemsError, setItemsError] = useState<ParsedApiError | null>(null);
  const [itemsPage, setItemsPage] = useState(1);
  const [templates, setTemplates] = useState<IntelligenceSourceTemplateItem[]>([]);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [fetchingAll, setFetchingAll] = useState(false);
  const [fetchMessage, setFetchMessage] = useState<{ variant: 'success' | 'warning'; text: string } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [form, setForm] = useState<SourceFormState>(EMPTY_SOURCE_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IntelligenceSourceItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toggleBusyId, setToggleBusyId] = useState<number | null>(null);
  const [fetchBusyId, setFetchBusyId] = useState<number | null>(null);
  const [itemQuery, setItemQuery] = useState('');
  const [itemMarket, setItemMarket] = useState('');
  const [itemScopeType, setItemScopeType] = useState('');

  const loadSources = useCallback(async () => {
    setSourcesLoading(true);
    setSourcesError(null);
    try {
      const res: IntelligenceSourceListResponse = await intelligenceApi.listSources({ pageSize: 100 });
      setSources(res.items);
    } catch (err) {
      setSourcesError(getParsedApiError(err));
    } finally {
      setSourcesLoading(false);
    }
  }, []);

  const loadItems = useCallback(async () => {
    setItemsLoading(true);
    setItemsError(null);
    try {
      const query: IntelligenceItemListQuery = { page: itemsPage, pageSize: PAGE_SIZE };
      if (itemQuery.trim()) query.query = itemQuery.trim();
      if (itemMarket) query.market = itemMarket;
      if (itemScopeType) query.scopeType = itemScopeType;
      const res = await intelligenceApi.listItems(query);
      setItems(res.items);
      setItemsTotal(res.total);
    } catch (err) {
      setItemsError(getParsedApiError(err));
    } finally {
      setItemsLoading(false);
    }
  }, [itemsPage, itemQuery, itemMarket, itemScopeType]);

  useEffect(() => { void loadSources(); }, [loadSources]);
  useEffect(() => { void loadItems(); }, [loadItems]);
  useEffect(() => { void intelligenceApi.listTemplates().then((r) => setTemplates(r.items)).catch(() => undefined); }, []);

  const handleFetchAll = useCallback(async () => {
    setFetchingAll(true);
    setFetchMessage(null);
    try {
      const result = await intelligenceApi.fetchEnabled();
      setFetchMessage({ variant: 'success', text: `已拉取 ${result.sourceCount ?? 0} 个源，新增 ${result.savedCount ?? 0} 条新闻` });
      await loadItems();
    } catch (err) {
      setFetchMessage({ variant: 'warning', text: getParsedApiError(err).message });
    } finally {
      setFetchingAll(false);
    }
  }, [loadItems]);

  const handleFetchOne = useCallback(async (source: IntelligenceSourceItem) => {
    setFetchBusyId(source.id);
    try {
      const r = await intelligenceApi.fetchSource(source.id);
      setFetchMessage({ variant: 'success', text: `${source.name}：抓取 ${r.fetchedCount ?? 0} 条，新增 ${r.savedCount ?? 0} 条` });
      await loadSources();
      await loadItems();
    } catch (err) {
      setFetchMessage({ variant: 'warning', text: `${source.name}：${getParsedApiError(err).message}` });
    } finally {
      setFetchBusyId(null);
    }
  }, [loadSources, loadItems]);

  const handleToggle = useCallback(async (source: IntelligenceSourceItem) => {
    setToggleBusyId(source.id);
    try {
      const updated = await intelligenceApi.toggleSource(source.id);
      setSources((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err) {
      setSourcesError(getParsedApiError(err));
    } finally {
      setToggleBusyId(null);
    }
  }, []);

  const openCreate = useCallback(() => {
    setFormMode('create');
    setForm(EMPTY_SOURCE_FORM);
    setEditingId(null);
    setDrawerOpen(true);
  }, []);

  const openEdit = useCallback((source: IntelligenceSourceItem) => {
    setFormMode('edit');
    setForm(buildFormFromSource(source));
    setEditingId(source.id);
    setDrawerOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await intelligenceApi.deleteSource(deleteTarget.id);
      setSources((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setSourcesError(getParsedApiError(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget]);

  const handleCreateFromTemplate = useCallback(async (tpl: IntelligenceSourceTemplateItem) => {
    setTemplatesOpen(false);
    try {
      const created = await intelligenceApi.createFromTemplate(tpl.templateId);
      setSources((prev) => [...prev, created]);
      setFetchMessage({ variant: 'success', text: `已从模板创建源：${created.name}` });
    } catch (err) {
      setFetchMessage({ variant: 'warning', text: getParsedApiError(err).message });
    }
  }, []);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(itemsTotal / PAGE_SIZE)), [itemsTotal]);
  const enabledCount = sources.filter((s) => s.enabled).length;

 return (
   <AppPage>
      <PageHeader
        eyebrow="INTELLIGENCE"
        title={t('layout.nav.hotNews')}
        description="管理热点资讯源、手动拉取最新新闻、检索历史拉取记录"
        actions={
          <Button variant="primary" onClick={handleFetchAll} disabled={fetchingAll || enabledCount === 0} data-testid="fetch-all-sources">
            <RefreshCw className={fetchingAll ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            {fetchingAll ? '拉取中…' : '立即拉取所有启用源'}
          </Button>
        }
      />

      {fetchMessage ? (
        <div className="mt-4">
          <InlineAlert
            variant={fetchMessage.variant}
            message={fetchMessage.text}
            action={<button type="button" onClick={() => setFetchMessage(null)} className="text-xs underline">关闭</button>}
          />
        </div>
      ) : null}

      <section className="mt-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">资讯源</h2>
          <div className="flex flex-wrap items-center gap-2">
            {templates.length > 0 ? (
              <div className="relative">
                <Button variant="secondary" onClick={() => setTemplatesOpen((v) => !v)}>
                  <Plus className="h-4 w-4" />
                  从模板创建
                </Button>
                {templatesOpen ? (
                  <div className="absolute right-0 z-30 mt-1 w-72 rounded-xl border border-border/70 bg-elevated p-1 shadow-2xl" role="menu">
                    {templates.map((tpl) => (
                      <button key={tpl.templateId} type="button" className="flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-hover" onClick={() => handleCreateFromTemplate(tpl)}>
                        <span className="font-medium text-foreground">{tpl.name}</span>
                        <span className="text-xs text-secondary-text">{tpl.sourceType} · {tpl.market}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <Button variant="secondary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              新建自定义源
            </Button>
          </div>
        </div>

        {sourcesError ? <ApiErrorAlert error={sourcesError} /> : null}

        {sourcesLoading ? (
          <Loading />
        ) : sources.length === 0 ? (
          <Card className="p-8">
            <EmptyState icon={<Flame className="h-10 w-10" />} title="还没有资讯源" description="从内置模板创建财经热点源，或新建自定义 RSS/Atom/NewsNow 源开始拉取新闻。" />
          </Card>
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/60 text-left text-xs text-secondary-text">
                    <th className="px-4 py-3 font-medium">名称</th>
                    <th className="px-4 py-3 font-medium">类型</th>
                    <th className="px-4 py-3 font-medium">启用</th>
                    <th className="px-4 py-3 font-medium">市场</th>
                    <th className="px-4 py-3 font-medium">状态</th>
                    <th className="px-4 py-3 font-medium">最近拉取</th>
                    <th className="px-4 py-3 text-right font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {sources.map((source) => (
                    <tr key={source.id} className="border-b border-border/40 last:border-0">
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">{source.name}</div>
                        {source.description ? <div className="mt-0.5 text-xs text-secondary-text line-clamp-1">{source.description}</div> : null}
                      </td>
                      <td className="px-4 py-3"><Badge variant="default">{source.sourceType}</Badge></td>
                      <td className="px-4 py-3">
                        <button type="button" data-testid={`toggle-source-${source.id}`} disabled={toggleBusyId === source.id} onClick={() => handleToggle(source)} className="inline-flex h-6 w-11 items-center rounded-full border border-border/60 p-0.5 transition-colors disabled:opacity-50" aria-label={source.enabled ? '禁用' : '启用'}>
                          <span className={`h-5 w-5 rounded-full bg-cyan transition-transform ${source.enabled ? 'translate-x-5' : 'translate-x-0'}`} />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-secondary-text">{source.market}</td>
                      <td className="px-4 py-3"><Badge variant={statusVariant(source.lastStatus)}>{source.lastStatus ?? '—'}</Badge></td>
                      <td className="px-4 py-3 text-xs text-secondary-text">{source.lastFetchedAt ? formatDateTime(source.lastFetchedAt) : '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" title="抓取" disabled={fetchBusyId === source.id || !source.enabled} onClick={() => handleFetchOne(source)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 text-secondary-text hover:bg-hover disabled:opacity-40">
                            <RefreshCw className={fetchBusyId === source.id ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
                          </button>
                          <button type="button" title="编辑" onClick={() => openEdit(source)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 text-secondary-text hover:bg-hover">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" title="删除" data-testid={`delete-source-${source.id}`} onClick={() => setDeleteTarget(source)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 text-secondary-text hover:bg-hover hover:text-danger">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </section>

      <section className="mt-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">新闻条目</h2>
          <span className="text-sm text-secondary-text">共 {itemsTotal} 条</span>
        </div>

        <Card className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-text" />
              <Input value={itemQuery} onChange={(e) => { setItemQuery(e.target.value); setItemsPage(1); }} placeholder="搜索标题或摘要…" className="pl-9" />
            </div>
            <Select value={itemMarket} onChange={(v) => { setItemMarket(v); setItemsPage(1); }} options={MARKET_FILTER_OPTIONS} className="w-36" />
            <Select value={itemScopeType} onChange={(v) => { setItemScopeType(v); setItemsPage(1); }} options={SCOPE_FILTER_OPTIONS} className="w-36" />
          </div>
        </Card>

        {itemsError ? <ApiErrorAlert error={itemsError} /> : null}

        {itemsLoading ? (
          <Loading />
        ) : items.length === 0 ? (
          <Card className="p-8">
            <EmptyState icon={<ChevronRight className="h-10 w-10" />} title="暂无新闻条目" description="拉取启用的资讯源后，新闻将出现在这里。" />
          </Card>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <Card key={item.id} className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {item.sourceName ? <Badge variant="info">{item.sourceName}</Badge> : null}
                      <Badge variant="default">{item.market}</Badge>
                      {item.publishedAt ? <span className="text-xs text-secondary-text">{formatDateTime(item.publishedAt)}</span> : null}
                    </div>
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 block font-medium text-foreground hover:text-cyan">
                      {item.title}
                    </a>
                    {item.summary ? <p className="mt-1 text-sm text-secondary-text line-clamp-2">{item.summary}</p> : null}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {totalPages > 1 ? (
          <Pagination currentPage={itemsPage} totalPages={totalPages} onPageChange={setItemsPage} />
        ) : null}
      </section>

      <SourceFormDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        mode={formMode}
        editingId={editingId}
        form={form}
        onFormChange={setForm}
        onSaved={(source) => {
          setSources((prev) => {
            const exists = prev.find((s) => s.id === source.id);
            return exists ? prev.map((s) => (s.id === source.id ? source : s)) : [...prev, source];
          });
        }}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="删除资讯源"
        message={`确定要删除「${deleteTarget?.name ?? ''}」吗？已拉取的新闻条目将保留。`}
        isDanger
        confirmDisabled={deleting}
        cancelDisabled={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        confirmText={deleting ? '删除中…' : '确认删除'}
      />
    </AppPage>
 );
};

export default HotNewsPage;
