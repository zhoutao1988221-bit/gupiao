import type React from 'react';
import { useState } from 'react';
import { Button, Drawer, InlineAlert, Input, Select } from '../common';
import { intelligenceApi } from '../../api/intelligence';
import { getParsedApiError } from '../../api/error';
import type { ParsedApiError } from '../../api/error';
import type { IntelligenceMarket, IntelligenceScopeType, IntelligenceSourceItem, IntelligenceSourceType, IntelligenceSourceUpdateRequest } from '../../types/intelligence';
import {
  MARKET_OPTIONS,
  SCOPE_TYPE_OPTIONS,
  SOURCE_TYPE_OPTIONS,
  formToPayload,
  type SourceFormState,
} from './sourceFormTypes';

interface SourceFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  editingId: number | null;
  form: SourceFormState;
  onFormChange: (form: SourceFormState) => void;
  onSaved: (source: IntelligenceSourceItem) => void;
}

export const SourceFormDrawer: React.FC<SourceFormDrawerProps> = ({
  isOpen,
  onClose,
  mode,
  editingId,
  form,
  onFormChange,
  onSaved,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ParsedApiError | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const updateField = <K extends keyof SourceFormState>(key: K, value: SourceFormState[K]) => {
    onFormChange({ ...form, [key]: value });
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await intelligenceApi.testSource(formToPayload(form));
      setTestResult(`测试成功，抓取到 ${result.fetchedCount} 条样本`);
    } catch (err) {
      setTestResult(`测试失败：${getParsedApiError(err).message}`);
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const payload = formToPayload(form);
      if (mode === 'edit' && editingId !== null) {
        const updated = await intelligenceApi.updateSource(editingId, payload as IntelligenceSourceUpdateRequest);
        onSaved(updated);
      } else {
        const created = await intelligenceApi.createSource(payload);
        onSaved(created);
      }
      onClose();
    } catch (err) {
      setError(getParsedApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass = 'flex flex-col gap-1.5';
  const labelClass = 'text-xs font-medium text-secondary-text';

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title={mode === 'edit' ? '编辑资讯源' : '新建资讯源'}>
      <div className="space-y-5">
        {error ? (
          <InlineAlert
            variant="warning"
            message={error.message}
            action={<button type="button" onClick={() => setError(null)} className="text-xs underline">关闭</button>}
          />
        ) : null}

        <div className={fieldClass}>
          <label className={labelClass} htmlFor="src-name">名称</label>
          <Input id="src-name" value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="财联社热门" />
        </div>

        <div className={fieldClass}>
          <label className={labelClass} htmlFor="src-url">URL</label>
          <Input id="src-url" value={form.url} onChange={(e) => updateField('url', e.target.value)} placeholder="https://…" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select label="源类型" value={form.sourceType} onChange={(v) => updateField('sourceType', v as IntelligenceSourceType)} options={SOURCE_TYPE_OPTIONS} />
          <Select label="市场" value={form.market} onChange={(v) => updateField('market', v as IntelligenceMarket)} options={MARKET_OPTIONS} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select label="Scope 类型" value={form.scopeType} onChange={(v) => updateField('scopeType', v as IntelligenceScopeType)} options={SCOPE_TYPE_OPTIONS} />
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="src-scope-value">Scope 值</label>
            <Input id="src-scope-value" value={form.scopeValue} onChange={(e) => updateField('scopeValue', e.target.value)} placeholder={form.scopeType === 'market' ? '（可留空）' : '必填'} />
          </div>
        </div>

        <div className={fieldClass}>
          <label className={labelClass} htmlFor="src-desc">描述</label>
          <Input id="src-desc" value={form.description} onChange={(e) => updateField('description', e.target.value)} placeholder="可选" />
        </div>

        <label className="flex items-center gap-2 text-sm text-secondary-text">
          <input type="checkbox" checked={form.enabled} onChange={(e) => updateField('enabled', e.target.checked)} className="h-4 w-4 rounded border-border" />
          启用此源
        </label>

        {testResult ? <InlineAlert variant={testResult.startsWith('测试成功') ? 'success' : 'warning'} message={testResult} /> : null}

        <div className="flex items-center justify-between border-t border-border/50 pt-4">
          <Button variant="secondary" onClick={handleTest} disabled={testing || submitting || !form.name || !form.url}>
            {testing ? '测试中…' : '测试连接'}
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>取消</Button>
            <Button variant="primary" onClick={handleSubmit} disabled={submitting || !form.name || !form.url}>
              {submitting ? '保存中…' : '保存'}
            </Button>
          </div>
        </div>
      </div>
    </Drawer>
  );
};
