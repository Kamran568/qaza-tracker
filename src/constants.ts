import { PrayerDay, UserProfile, QazaCounts } from './types';

export enum PrayerName {
  FAJR = 'fajr',
  DHUHR = 'dhuhr',
  ASR = 'asr',
  MAGHRIB = 'maghrib',
  ISHA = 'isha'
}

export const PRAYER_DISPLAY_NAMES: Record<PrayerName, string> = {
  [PrayerName.FAJR]: 'Fajr',
  [PrayerName.DHUHR]: 'Dhuhr',
  [PrayerName.ASR]: 'Asr',
  [PrayerName.MAGHRIB]: 'Maghrib',
  [PrayerName.ISHA]: 'Isha'
};
