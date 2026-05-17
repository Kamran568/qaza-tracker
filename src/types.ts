export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  createdAt: string;
  lastQazaCalculationDate: string | null;
  currentStreak?: number;
  tahajjudStreak?: number;
  maxStreak?: number;
  isAdmin?: boolean;
  birthday?: string; // ISO format yyyy-MM-dd
  globalCustomPrayers?: { id: string, name: string }[];
  notificationSettings?: {
    dailyReminders: boolean;
    qazaReminders: boolean;
    reminderTime: string; // "HH:mm"
  };
}

export interface PrayerStatus {
  completed: boolean;
  qazaCompleted: boolean;
  missed?: boolean;
}

export interface CustomPrayer {
  id: string;
  name: string;
  completed: boolean;
}

export interface PrayerDay {
  fajr: PrayerStatus;
  dhuhr: PrayerStatus;
  asr: PrayerStatus;
  maghrib: PrayerStatus;
  isha: PrayerStatus;
  customPrayers?: CustomPrayer[];
}

export interface QazaStats {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface QazaCounts {
  debt: QazaStats;
  fulfilled: QazaStats;
}

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}
