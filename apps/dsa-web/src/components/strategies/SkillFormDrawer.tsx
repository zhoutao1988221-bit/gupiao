import type React from 'react';
import { useState } from 'react';
import { Button, Drawer, InlineAlert, Input, Select } from '../common';
import { strategiesApi } from '../../api/strategies';
import { getParsedApiError } from '../../api/error';
import type { ParsedApiError } from '../../api/error';
import type { SkillDetail } from '../../types/strategies';
import {
  CATEGORY_OPTIONS,
  formToCreatePayload,
  formToUpdatePayload,
  type SkillFormState,
} from './skillFormTypes';

interface SkillFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  form: SkillFormState;
  onFormChange: (form: SkillFormState) => void;
  onSaved: (skill: SkillDetail) => void;
}

export const SkillFormDrawer: React.FC<SkillFormDrawerProps> = ({
  isOpen,
  onClose,
  mode,
  form,
  onFormChange,
  onSaved,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ParsedApiError | null>(null);

  const updateField = <K extends keyof SkillFormState>(key: K, value: SkillFormState[K]) => {
    onFormChange({ ...form, [key]: value });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'edit') {
        const updated = await strategiesApi.updateSkill(form.name, formToUpdatePayload(form));
        onSaved(updated);
      } else {
        const created = await strategiesApi.createSkill(formToCreatePayload(form));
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
    <Drawer isOpen={isOpen} onClose={onClose} title={mode === 'edit' ? '编辑策略技能' : '新建策略技能'} width="max-w-3xl">
      <div className="space-y-5">
        {error ? (
          <InlineAlert
            variant="warning"
            message={error.message}
            action={<button type="button" onClick={() => setError(null)} className="text-xs underline">关闭</button>}
          />
        ) : null}

        <div className="grid grid-cols-2 gap-4">
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="skill-name">唯一标识 (name)</label>
            <Input id="skill-name" value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="my_strategy" disabled={mode === 'edit'} />
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="skill-display-name">显示名称</label>
            <Input id="skill-display-name" value={form.displayName} onChange={(e) => updateField('displayName', e.target.value)} placeholder="我的策略" />
          </div>
        </div>

        <div className={fieldClass}>
          <label className={labelClass} htmlFor="skill-desc">描述</label>
          <Input id="skill-desc" value={form.description} onChange={(e) => updateField('description', e.target.value)} placeholder="策略适用场景简述" />
        </div>

        <div className={fieldClass}>
          <label className={labelClass} htmlFor="skill-instructions">策略指令 (instructions)</label>
          <textarea
            id="skill-instructions"
            value={form.instructions}
            onChange={(e) => updateField('instructions', e.target.value)}
            placeholder="用自然语言描述判断标准、入场条件、出场条件等…"
            rows={10}
            className="input-surface input-focus-glow w-full rounded-xl border px-4 py-2.5 text-sm text-foreground transition-all focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select label="分类" value={form.category} onChange={(v) => updateField('category', v)} options={CATEGORY_OPTIONS} />
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="skill-priority">默认优先级</label>
            <Input id="skill-priority" type="number" value={String(form.defaultPriority)} onChange={(e) => updateField('defaultPriority', parseInt(e.target.value, 10) || 100)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="skill-core-rules">核心规则 (逗号分隔)</label>
            <Input id="skill-core-rules" value={form.coreRules} onChange={(e) => updateField('coreRules', e.target.value)} placeholder="1, 2, 7" />
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="skill-tools">依赖工具 (逗号分隔)</label>
            <Input id="skill-tools" value={form.requiredTools} onChange={(e) => updateField('requiredTools', e.target.value)} placeholder="get_daily_history, analyze_trend" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="skill-aliases">别名 (逗号分隔)</label>
            <Input id="skill-aliases" value={form.aliases} onChange={(e) => updateField('aliases', e.target.value)} placeholder="龙头, 龙头战法" />
          </div>
          <div className={fieldClass}>
            <label className={labelClass} htmlFor="skill-regimes">市场状态 (逗号分隔)</label>
            <Input id="skill-regimes" value={form.marketRegimes} onChange={(e) => updateField('marketRegimes', e.target.value)} placeholder="trending_up, sector_hot" />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-secondary-text">
            <input type="checkbox" checked={form.defaultActive} onChange={(e) => updateField('defaultActive', e.target.checked)} className="h-4 w-4 rounded border-border" />
            默认激活
          </label>
          <label className="flex items-center gap-2 text-sm text-secondary-text">
            <input type="checkbox" checked={form.defaultRouter} onChange={(e) => updateField('defaultRouter', e.target.checked)} className="h-4 w-4 rounded border-border" />
            路由 fallback
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border/50 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>取消</Button>
          <Button variant="primary" onClick={handleSubmit} disabled={submitting || !form.name || !form.displayName || !form.instructions}>
            {submitting ? '保存中…' : '保存'}
          </Button>
        </div>
      </div>
    </Drawer>
  );
};
