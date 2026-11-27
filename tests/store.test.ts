import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Store } from '../electron/store';
import type { ScheduleInput } from '../shared/types';

const input: ScheduleInput = {
  date: '2026-11-22',
  startTime: '19:00',
  endTime: '20:00',
  title: '保存测试',
  note: '重启后仍然存在',
  reminderMinutes: 10,
  repeat: 'daily',
  completed: false,
  completedDates: ['2026-11-22'],
};

describe('JSON 本地持久化', () => {
  let directory: string;
  let file: string;

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'shishijian-store-'));
    file = path.join(directory, 'data.json');
  });

  afterEach(() => {
    fs.rmSync(directory, { recursive: true, force: true });
  });

  it('保存日程和设置后可以从磁盘恢复', () => {
    const store = new Store(file);
    const saved = store.saveSchedule(input);
    store.saveSettings({ autoLaunch: true, fontSize: 16 });

    const restored = new Store(file).snapshot();
    expect(restored.schedules).toHaveLength(1);
    expect(restored.schedules[0]).toMatchObject({ id: saved.id, title: input.title, completedDates: ['2026-11-22'] });
    expect(restored.settings.autoLaunch).toBe(true);
    expect(restored.settings.fontSize).toBe(16);
  });

  it('再次保存会留下上一份数据备份', () => {
    const store = new Store(file);
    const saved = store.saveSchedule(input);
    store.saveSchedule({ ...saved, title: '更新后的标题' });
    expect(fs.existsSync(`${file}.backup`)).toBe(true);
    const backup = JSON.parse(fs.readFileSync(`${file}.backup`, 'utf8'));
    expect(backup.schedules[0].title).toBe('保存测试');
  });

  it('拒绝空标题和无效时间', () => {
    const store = new Store(file);
    expect(() => store.saveSchedule({ ...input, title: '  ' })).toThrow('请填写日程标题');
    expect(() => store.saveSchedule({ ...input, startTime: '25:00' })).toThrow('请选择有效开始时间');
    expect(() => store.saveSchedule({ ...input, endTime: '18:00' })).toThrow('结束时间不能早于开始时间');
  });

  it('自定义星期至少需要一个选中日期', () => {
    const store = new Store(file);
    expect(() => store.saveSchedule({ ...input, repeat: 'custom', repeatDays: [] })).toThrow('自定义重复至少选择一个星期');
  });

  it('支持创建、改名和固定日期多便签', () => {
    const store = new Store(file);
    const second = store.createNote();
    expect(store.snapshot().notes).toHaveLength(2);
    const updated = store.updateNote(second.id, { name: '明日安排', dateMode: 'fixed', fixedDate: '2026-11-23' });
    expect(updated).toMatchObject({ name: '明日安排', dateMode: 'fixed', fixedDate: '2026-11-23' });
    store.deleteNote(second.id);
    expect(store.snapshot().notes).toHaveLength(1);
    expect(() => store.deleteNote(store.snapshot().notes[0].id)).toThrow('至少保留一个便签');
  });

  it('导出备份后可以覆盖恢复日程与便签', () => {
    const store = new Store(file);
    store.saveSchedule(input);
    const second = store.createNote();
    store.updateNote(second.id, { name: '备份便签' });
    const backup = store.exportBackup();
    expect(backup.format).toBe('shishijian-backup');

    const targetFile = path.join(directory, 'target.json');
    const target = new Store(targetFile);
    target.importBackup(backup, 'replace');
    const restored = target.snapshot();
    expect(restored.schedules[0].title).toBe('保存测试');
    expect(restored.notes.some((note) => note.name === '备份便签')).toBe(true);
  });

  it('合并导入保留现有日程并按 ID 更新', () => {
    const store = new Store(file);
    const first = store.saveSchedule(input);
    const backup = store.exportBackup();
    backup.schedules[0].title = '导入后标题';
    backup.schedules.push({ ...first, id: 'another-schedule', title: '额外日程' });
    store.importBackup(backup, 'merge');
    const restored = store.snapshot();
    expect(restored.schedules).toHaveLength(2);
    expect(restored.schedules.find((item) => item.id === first.id)?.title).toBe('导入后标题');
  });

  it('旧版数据会迁移成包含默认便签的 v3 数据', () => {
    const legacyFile = path.join(directory, 'legacy.json');
    fs.writeFileSync(legacyFile, JSON.stringify({
      version: 1,
      schedules: [],
      settings: { autoLaunch: true },
      reminderLog: {},
      snoozes: {},
    }));
    const loaded = new Store(legacyFile).snapshot();
    expect(loaded.version).toBe(3);
    expect(loaded.notes).toHaveLength(1);
    expect(loaded.wallpapers).toEqual([]);
    expect(loaded.settings.desktopLayer).toBe(true);
    expect(loaded.settings.autoLaunch).toBe(true);
  });

  it('壁纸库元数据可持久化并独立删除', () => {
    const store = new Store(file);
    store.addWallpaper({
      id: 'wallpaper-1',
      name: '测试视频壁纸',
      kind: 'video',
      value: 'shishi-media://wallpapers/wallpaper-1/wallpaper.mp4',
      source: 'wallpaper-engine',
      workshopId: '123',
      fileSize: 1024,
      createdAt: '2026-11-22T00:00:00.000Z',
    });
    expect(new Store(file).snapshot().wallpapers).toHaveLength(1);
    const removed = store.deleteWallpaper('wallpaper-1');
    expect(removed?.name).toBe('测试视频壁纸');
    expect(new Store(file).snapshot().wallpapers).toHaveLength(0);
  });
});
