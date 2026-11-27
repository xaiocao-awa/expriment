import type { AppData, AppSettings, BackgroundSetting, NoteConfig, ScheduleItem } from './types';

export const defaultNoteBackground: BackgroundSetting = {
  type: 'color',
  value: '#fbf6ec',
  opacity: 0.94,
  blur: 0,
  fit: 'cover',
};

export const defaultAppBackground: BackgroundSetting = {
  type: 'color',
  value: '#eee8de',
  opacity: 1,
  blur: 0,
  fit: 'cover',
};

export const defaultSettings: AppSettings = {
  defaultReminderMinutes: 5,
  autoLaunch: false,
  alwaysOnTop: false,
  desktopLayer: true,
  soundEnabled: true,
  fontSize: 14,
  themeColor: '#a96632',
  noteVisible: true,
  noteBackground: defaultNoteBackground,
  appBackground: defaultAppBackground,
};

export const createDefaultNote = (id = 'main', name = '今日日程'): NoteConfig => ({
  id,
  name,
  dateMode: 'today',
  fixedDate: '',
  visible: true,
  createdAt: new Date().toISOString(),
});

export const defaultData = (): AppData => ({
  version: 3,
  schedules: [],
  settings: structuredClone(defaultSettings),
  notes: [createDefaultNote()],
  wallpapers: [],
  reminderLog: {},
  snoozes: {},
});

export const createSchedule = (date: string, reminderMinutes: number): ScheduleItem => {
  const now = new Date();
  const roundedMinutes = now.getMinutes() < 30 ? 30 : 60;
  const start = new Date(now);
  start.setMinutes(roundedMinutes, 0, 0);
  const timestamp = now.toISOString();
  return {
    id: '',
    date,
    startTime: `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`,
    endTime: '',
    title: '',
    note: '',
    reminderMinutes,
    repeat: 'none',
    repeatDays: [],
    repeatUntil: '',
    completed: false,
    completedDates: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
};
