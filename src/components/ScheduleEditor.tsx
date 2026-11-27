import { useState, type FocusEvent, type FormEvent } from 'react';
import { WEEKDAY_LABELS } from '../../shared/recurrence';
import type { RepeatRule, ScheduleInput } from '../../shared/types';

interface ScheduleEditorProps {
  initial: ScheduleInput;
  isNew: boolean;
  onSave: (input: ScheduleInput) => Promise<void>;
  onCancel: () => void;
}

export function ScheduleEditor({ initial, isNew, onSave, onCancel }: ScheduleEditorProps) {
  const [form, setForm] = useState<ScheduleInput>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const update = <K extends keyof ScheduleInput>(key: K, value: ScheduleInput[K]) => setForm((current) => ({ ...current, [key]: value }));
  const selectRepeat = (repeat: RepeatRule) => {
    setForm((current) => ({
      ...current,
      repeat,
      repeatDays: repeat === 'custom' && !current.repeatDays?.length ? [1, 2, 3, 4, 5] : current.repeatDays,
    }));
  };
  const toggleDay = (day: number) => {
    setForm((current) => {
      const days = new Set(current.repeatDays ?? []);
      if (days.has(day)) days.delete(day);
      else days.add(day);
      return { ...current, repeatDays: [...days].sort() };
    });
  };

  const save = async () => {
    if (!form.title.trim()) {
      setError('请填写日程标题');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(form);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setSaving(false);
    }
  };

  const handleBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (saving || event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    if (form.title.trim()) void save();
    else if (isNew) onCancel();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void save();
  };

  return (
    <form className="schedule-editor" onSubmit={submit} onBlur={handleBlur}>
      <div className="editor-topline">
        <input
          className="editor-title"
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
          placeholder="要做什么？"
          maxLength={200}
          autoFocus
          aria-label="日程标题"
        />
      </div>
      <div className="editor-grid">
        <label>日期<input type="date" value={form.date} onChange={(event) => update('date', event.target.value)} /></label>
        <label>重复<select value={form.repeat} onChange={(event) => selectRepeat(event.target.value as RepeatRule)}><option value="none">不重复</option><option value="daily">每天</option><option value="weekdays">工作日</option><option value="custom">自定义星期</option></select></label>
        <label>开始<input type="time" value={form.startTime} onChange={(event) => update('startTime', event.target.value)} /></label>
        <label>结束<input type="time" value={form.endTime ?? ''} onChange={(event) => update('endTime', event.target.value)} /></label>
      </div>
      {form.repeat !== 'none' && (
        <div className="repeat-options">
          {form.repeat === 'custom' && (
            <div className="weekday-picker" aria-label="选择重复星期">
              {WEEKDAY_LABELS.map((label, day) => (
                <button key={label} type="button" className={(form.repeatDays ?? []).includes(day) ? 'active' : ''} onClick={() => toggleDay(day)}>{label.slice(1)}</button>
              ))}
            </div>
          )}
          <label className="repeat-until">重复截止日期（可选）<input type="date" min={form.date} value={form.repeatUntil ?? ''} onChange={(event) => update('repeatUntil', event.target.value)} /></label>
        </div>
      )}
      <label className="editor-field">备注<textarea value={form.note} onChange={(event) => update('note', event.target.value)} placeholder="补充地点、准备事项……" rows={2} maxLength={5000} /></label>
      <label className="editor-field">提醒
        <select value={form.reminderMinutes} onChange={(event) => update('reminderMinutes', Number(event.target.value))}>
          <option value={0}>开始时</option><option value={5}>提前 5 分钟</option><option value={10}>提前 10 分钟</option><option value={15}>提前 15 分钟</option><option value={30}>提前 30 分钟</option><option value={60}>提前 1 小时</option>
        </select>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="editor-actions">
        <span className="autosave-hint">失焦自动保存</span>
        <button type="button" className="button button-ghost" onClick={onCancel}>取消</button>
        <button type="submit" className="button button-primary" disabled={saving}>{saving ? '保存中' : '保存'}</button>
      </div>
    </form>
  );
}
