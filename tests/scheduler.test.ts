import { describe, expect, it } from 'vitest';
import { formatLocalDate } from '../shared/date';
import type { ScheduleItem } from '../shared/types';
import { findDueReminders, occurrenceKey, occursOn } from '../electron/scheduler';

const schedule = (patch: Partial<ScheduleItem> = {}): ScheduleItem => ({
  id: 'schedule-1',
  date: '2026-11-22',
  startTime: '19:00',
  endTime: '',
  title: '测试日程',
  note: '',
  reminderMinutes: 5,
  repeat: 'none',
  completed: false,
  completedDates: [],
  createdAt: '2026-11-22T08:00:00.000Z',
  updatedAt: '2026-11-22T08:00:00.000Z',
  ...patch,
});

describe('日程提醒调度', () => {
  it('到达提前量后产生一次提醒', () => {
    const item = schedule();
    const now = new Date(2026, 10, 22, 18, 55);
    const due = findDueReminders([item], now, {}, {});
    expect(due).toHaveLength(1);
    expect(due[0].key).toBe(occurrenceKey(item, '2026-11-22'));
    expect(findDueReminders([item], now, { [due[0].key]: { triggeredAt: now.toISOString() } }, {})).toHaveLength(0);
  });

  it('未到提醒时间不触发', () => {
    expect(findDueReminders([schedule()], new Date(2026, 10, 22, 18, 54), {}, {})).toHaveLength(0);
  });

  it('完成的日程不触发', () => {
    expect(findDueReminders([schedule({ completed: true })], new Date(2026, 10, 22, 18, 55), {}, {})).toHaveLength(0);
  });

  it('每天重复从起始日期开始生效', () => {
    const daily = schedule({ repeat: 'daily' });
    expect(occursOn(daily, '2026-11-21')).toBe(false);
    expect(occursOn(daily, '2026-11-23')).toBe(true);
    expect(findDueReminders([daily], new Date(2026, 10, 23, 18, 55), {}, {})).toHaveLength(1);
  });

  it('每日日程可仅完成当天 occurrence', () => {
    const daily = schedule({ repeat: 'daily', completedDates: ['2026-11-22'] });
    expect(findDueReminders([daily], new Date(2026, 10, 22, 18, 55), {}, {})).toHaveLength(0);
    expect(findDueReminders([daily], new Date(2026, 10, 23, 18, 55), {}, {})).toHaveLength(1);
  });

  it('稍后提醒到期后重新触发', () => {
    const item = schedule();
    const now = new Date(2026, 10, 22, 19, 0);
    const key = occurrenceKey(item, formatLocalDate(now));
    const log = { [key]: { triggeredAt: new Date(2026, 10, 22, 18, 55).toISOString() } };
    expect(findDueReminders([item], now, log, { [key]: new Date(2026, 10, 22, 19, 5).toISOString() })).toHaveLength(0);
    expect(findDueReminders([item], new Date(2026, 10, 22, 19, 5), log, { [key]: new Date(2026, 10, 22, 19, 5).toISOString() })).toHaveLength(1);
  });

  it('过期太久的日程不在启动时集中弹出', () => {
    expect(findDueReminders([schedule()], new Date(2026, 10, 22, 19, 31), {}, {})).toHaveLength(0);
  });

  it('工作日规则跳过周六与周日', () => {
    const workday = schedule({ repeat: 'weekdays', date: '2026-11-20' });
    expect(occursOn(workday, '2026-11-23')).toBe(true);
    expect(occursOn(workday, '2026-11-28')).toBe(false);
    expect(occursOn(workday, '2026-11-29')).toBe(false);
    expect(findDueReminders([workday], new Date(2026, 10, 23, 18, 55), {}, {})).toHaveLength(1);
  });

  it('自定义星期只匹配选中的日期，并尊重截止日期', () => {
    const custom = schedule({ repeat: 'custom', repeatDays: [1, 3, 5], repeatUntil: '2026-11-30' });
    expect(occursOn(custom, '2026-11-23')).toBe(true);
    expect(occursOn(custom, '2026-11-24')).toBe(false);
    expect(occursOn(custom, '2026-11-30')).toBe(true);
    expect(occursOn(custom, '2026-12-02')).toBe(false);
  });
});
