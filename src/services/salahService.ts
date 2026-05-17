import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  onSnapshot,
  increment,
  writeBatch
} from 'firebase/firestore';
import { format, differenceInDays, startOfDay, addDays, parseISO, subDays } from 'date-fns';
import { db, handleFirestoreError } from './firebase';
import { PrayerDay, UserProfile, QazaCounts, OperationType, PrayerKey, CustomPrayer } from '../types';
import { PrayerName } from '../constants';

const PRAYERS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const SalahService = {
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    const path = `users/${userId}`;
    try {
      const docSnap = await getDoc(doc(db, path));
      return docSnap.exists() ? (docSnap.data() as UserProfile) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return null;
  },

  async createUserProfile(user: { uid: string, email: string, displayName: string | null, photoURL: string | null }): Promise<UserProfile> {
    const path = `users/${user.uid}`;
    const profile: UserProfile = {
      ...user,
      createdAt: new Date().toISOString(),
      lastQazaCalculationDate: null,
      currentStreak: 0,
      isAdmin: false
    };
    try {
      await setDoc(doc(db, path), profile);
      // Initialize qaza counts
      await this.initQazaCounts(user.uid);
      return profile;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  },

  async initQazaCounts(userId: string) {
    const path = `users/${userId}/qaza/counts`;
    const initialCounts: QazaCounts = {
      debt: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      fulfilled: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
    };
    try {
      await setDoc(doc(db, path), initialCounts);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async getPrayerDay(userId: string, date: string): Promise<PrayerDay | null> {
    const path = `users/${userId}/prayers/${date}`;
    try {
      const docSnap = await getDoc(doc(db, path));
      return docSnap.exists() ? (docSnap.data() as PrayerDay) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return null;
  },

  async updatePrayer(userId: string, date: string, prayer: PrayerKey, completed: boolean) {
    const path = `users/${userId}/prayers/${date}`;
    try {
      const current = await this.getPrayerDay(userId, date);
      const updatePayload: any = {};
      
      // If marking as done/undone, we explicitly set missed to false
      updatePayload[prayer] = { 
        completed, 
        qazaCompleted: false,
        missed: false
      };

      if (!current) {
        // Initialize full day if it doesn't exist
        const initialDay: any = {};
        PRAYERS.forEach(p => {
          initialDay[p] = { completed: false, qazaCompleted: false, missed: false };
        });
        initialDay[prayer] = { completed, qazaCompleted: false, missed: false };
        await setDoc(doc(db, path), initialDay);
      } else {
        await updateDoc(doc(db, path), {
          [`${prayer}.completed`]: completed,
          [`${prayer}.missed`]: false
        });
      }

      // Re-calculate streak if all prayers are done for the day
      await this.updateStreak(userId);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async markAsMissed(userId: string, date: string, prayer: PrayerKey) {
    const path = `users/${userId}/prayers/${date}`;
    const countsPath = `users/${userId}/qaza/counts`;
    try {
      const current = await this.getPrayerDay(userId, date);
      
      if (current && current[prayer].missed) {
        // Already marked as missed explicitly
        return;
      }

      const batch = writeBatch(db);
      
      if (!current) {
        const initialDay: any = {};
        PRAYERS.forEach(p => {
          initialDay[p] = { completed: false, qazaCompleted: false, missed: false };
        });
        initialDay[prayer] = { completed: false, qazaCompleted: false, missed: true };
        batch.set(doc(db, path), initialDay);
      } else {
        batch.update(doc(db, path), {
          [`${prayer}.completed`]: false,
          [`${prayer}.qazaCompleted`]: false,
          [`${prayer}.missed`]: true
        });
      }

      batch.update(doc(db, countsPath), {
        [`debt.${prayer}`]: increment(1)
      });

      await batch.commit();
      await this.updateStreak(userId);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async unmarkAsMissed(userId: string, date: string, prayer: PrayerKey) {
    const path = `users/${userId}/prayers/${date}`;
    const countsPath = `users/${userId}/qaza/counts`;
    try {
      const current = await this.getPrayerDay(userId, date);
      
      if (!current || !current[prayer].missed) {
        // Not currently explicitly marked as missed
        return;
      }

      const batch = writeBatch(db);
      
      // Reset state (effectively making it "initial" state)
      batch.update(doc(db, path), {
        [`${prayer}.completed`]: false,
        [`${prayer}.qazaCompleted`]: false,
        [`${prayer}.missed`]: false
      });

      batch.update(doc(db, countsPath), {
        [`debt.${prayer}`]: increment(-1)
      });

      await batch.commit();
      await this.updateStreak(userId);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async updateStreak(userId: string) {
    let streak = 0;
    const today = new Date();
    
    // Check backwards from today
    for (let i = 0; i < 30; i++) { // Check last 30 days max for performance
      const checkDate = addDays(today, -i);
      const dateStr = format(checkDate, 'yyyy-MM-dd');
      const day = await this.getPrayerDay(userId, dateStr);
      
      if (day && PRAYERS.every(p => day[p].completed)) {
        streak++;
      } else {
        // If we are checking "today" and it's not complete, don't break yet, check yesterday
        if (i === 0) continue;
        break;
      }
    }

    const path = `users/${userId}`;
    await updateDoc(doc(db, path), { currentStreak: streak });
  },

  async fulfillQaza(userId: string, prayer: PrayerKey) {
    const countsPath = `users/${userId}/qaza/counts`;
    const batch = writeBatch(db);

    try {
      // 1. Find the oldest day with this prayer missed and not qazaCompleted
      const prayersCol = collection(db, `users/${userId}/prayers`);
      const q = query(
        prayersCol, 
        where(`${prayer}.completed`, '==', false), 
        where(`${prayer}.qazaCompleted`, '==', false),
        where(`${prayer}.missed`, '==', true)
      );
      
      const querySnap = await getDocs(q);
      const sortedDocs = querySnap.docs.sort((a, b) => a.id.localeCompare(b.id));
      
      if (sortedDocs.length > 0) {
        const oldestDoc = sortedDocs[0];
        batch.update(oldestDoc.ref, {
          [`${prayer}.qazaCompleted`]: true,
          [`${prayer}.missed`]: false
        });
      }

      // 2. Update summary counts
      batch.update(doc(db, countsPath), {
        [`fulfilled.${prayer}`]: increment(1),
        [`debt.${prayer}`]: increment(-1)
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, countsPath);
    }
  },

  async fulfillSpecificQaza(userId: string, date: string, prayer: PrayerKey) {
    const path = `users/${userId}/prayers/${date}`;
    const countsPath = `users/${userId}/qaza/counts`;
    const batch = writeBatch(db);

    try {
      batch.update(doc(db, path), {
        [`${prayer}.qazaCompleted`]: true,
        [`${prayer}.missed`]: false
      });

      batch.update(doc(db, countsPath), {
        [`fulfilled.${prayer}`]: increment(1),
        [`debt.${prayer}`]: increment(-1)
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async unfulfillSpecificQaza(userId: string, date: string, prayer: PrayerKey) {
    const path = `users/${userId}/prayers/${date}`;
    const countsPath = `users/${userId}/qaza/counts`;
    const batch = writeBatch(db);

    try {
      batch.update(doc(db, path), {
        [`${prayer}.qazaCompleted`]: false,
        [`${prayer}.missed`]: true
      });

      batch.update(doc(db, countsPath), {
        [`fulfilled.${prayer}`]: increment(-1),
        [`debt.${prayer}`]: increment(1)
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async syncQazaStats(userId: string) {
    const profile = await this.getUserProfile(userId);
    if (!profile) return;

    const startDate = profile.lastQazaCalculationDate ? parseISO(profile.lastQazaCalculationDate) : parseISO(profile.createdAt);
    const today = startOfDay(new Date());
    const yesterday = addDays(today, -1);
    
    const daysToCalculate = differenceInDays(yesterday, startDate);
    if (daysToCalculate < 0) return;

    const batch = writeBatch(db);
    let debtIncrements: Record<string, number> = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
    let processedCount = 0;

    // We process up to yesterday to avoid issues with current day's ongoing tracking
    for (let i = 0; i <= daysToCalculate; i++) {
      const currentCalcDate = addDays(startDate, i);
      const dateStr = format(currentCalcDate, 'yyyy-MM-dd');
      const prayerDay = await this.getPrayerDay(userId, dateStr);
      
      if (!prayerDay) {
        const missingDay: any = {};
        PRAYERS.forEach(p => {
          missingDay[p] = { completed: false, qazaCompleted: false, missed: true };
          debtIncrements[p]++;
        });
        batch.set(doc(db, `users/${userId}/prayers/${dateStr}`), missingDay);
        processedCount++;
      }
      
      // Batch limit is 500 operations
      if (processedCount >= 400) break; 
    }

    if (processedCount > 0) {
      const countsPath = `users/${userId}/qaza/counts`;
      batch.update(doc(db, countsPath), {
        'debt.fajr': increment(debtIncrements.fajr),
        'debt.dhuhr': increment(debtIncrements.dhuhr),
        'debt.asr': increment(debtIncrements.asr),
        'debt.maghrib': increment(debtIncrements.maghrib),
        'debt.isha': increment(debtIncrements.isha),
      });

      batch.update(doc(db, `users/${userId}`), {
        lastQazaCalculationDate: format(addDays(startDate, processedCount), 'yyyy-MM-dd')
      });

      await batch.commit();
    }
  },

  async recountAllQaza(userId: string) {
    const countsPath = `users/${userId}/qaza/counts`;
    const prayersCol = collection(db, `users/${userId}/prayers`);
    
    try {
      const querySnap = await getDocs(prayersCol);
      const realDebt: Record<string, number> = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
      const realFulfilled: Record<string, number> = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };

      querySnap.docs.forEach(doc => {
        const data = doc.data() as PrayerDay;
        PRAYERS.forEach(p => {
          if (!data[p].completed) {
            if (data[p].qazaCompleted) {
              realFulfilled[p]++;
            } else if (data[p].missed) {
              realDebt[p]++;
            }
          }
        });
      });

      await updateDoc(doc(db, countsPath), {
        debt: realDebt,
        fulfilled: realFulfilled
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, countsPath);
    }
  },

  async adjustQazaDebt(userId: string, prayer: PrayerKey, delta: number) {
    const path = `users/${userId}/qaza/counts`;
    try {
      await updateDoc(doc(db, path), {
        [`debt.${prayer}`]: increment(delta)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async getMonthData(userId: string, year: number, month: number): Promise<Record<string, PrayerDay>> {
    const prayersCol = collection(db, `users/${userId}/prayers`);
    // date-fn's format 'yyyy-MM' for the current month
    const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;
    // Simple way is to fetch everything and filter, or use >= and <=
    // But since we use date as ID, we can use startAt and endAt if we want to be fancy.
    // Let's use string range:
    const start = `${monthStr}-01`;
    const end = `${monthStr}-31`;
    
    const q = query(
      prayersCol,
      where('__name__', '>=', start),
      where('__name__', '<=', end)
    );

    try {
      const snap = await getDocs(q);
      const data: Record<string, PrayerDay> = {};
      snap.docs.forEach(doc => {
        data[doc.id] = doc.data() as PrayerDay;
      });
      return data;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${userId}/prayers`);
      return {};
    }
  },

  async addCustomPrayer(userId: string, date: string, name: string) {
    const path = `users/${userId}/prayers/${date}`;
    const id = crypto.randomUUID();
    try {
      const current = await this.getPrayerDay(userId, date);
      const newCustom: CustomPrayer = { id, name, completed: false };
      
      if (!current) {
        const initialDay: any = {
          customPrayers: [newCustom]
        };
        PRAYERS.forEach(p => {
          initialDay[p] = { completed: false, qazaCompleted: false, missed: false };
        });
        await setDoc(doc(db, path), initialDay);
      } else {
        const customPrayers = [...(current.customPrayers || []), newCustom];
        await updateDoc(doc(db, path), { customPrayers });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async addGlobalCustomPrayer(userId: string, name: string) {
    const userDocStr = `users/${userId}`;
    try {
      const userDoc = await getDoc(doc(db, userDocStr));
      if (!userDoc.exists()) return;
      const data = userDoc.data() as UserProfile;
      const globalCustomPrayers = [...(data.globalCustomPrayers || []), { id: crypto.randomUUID(), name }];
      await updateDoc(doc(db, userDocStr), { globalCustomPrayers });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userDocStr);
    }
  },

  async removeGlobalCustomPrayer(userId: string, prayerId: string) {
    const userDocStr = `users/${userId}`;
    try {
      const userDoc = await getDoc(doc(db, userDocStr));
      if (!userDoc.exists()) return;
      const data = userDoc.data() as UserProfile;
      const globalCustomPrayers = (data.globalCustomPrayers || []).filter(p => p.id !== prayerId);
      await updateDoc(doc(db, userDocStr), { globalCustomPrayers });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userDocStr);
    }
  },

  async updateTahajjudStreak(userId: string) {
    let streak = 0;
    const today = new Date();
    
    try {
      // Look back up to 365 days
      for (let i = 0; i < 365; i++) {
        const date = subDays(today, i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const dayData = await this.getPrayerDay(userId, dateStr);
        
        // Find Tahajjud in custom prayers
        const tahajjud = dayData?.customPrayers?.find(p => p.name.toLowerCase() === 'tahajjud');
        
        if (tahajjud?.completed) {
          streak++;
        } else if (i > 0) {
          // If we missed a day that isn't today (today hasn't necessarily passed yet)
          // Actually, for streaks, if you haven't prayed today YET but prayed yesterday, the streak holds.
          // But if you missed yesterday, it breaks.
          break;
        } else if (i === 0) {
          // If today isn't done yet, just continue to check yesterday
          continue;
        }
      }

      await updateDoc(doc(db, `users/${userId}`), {
        tahajjudStreak: streak
      });
    } catch (error) {
      console.error("Error updating tahajjud streak:", error);
    }
  },

  async toggleCustomPrayer(userId: string, date: string, prayerId: string) {
    const path = `users/${userId}/prayers/${date}`;
    try {
      const current = await this.getPrayerDay(userId, date);
      if (!current || !current.customPrayers) return;

      const customPrayers = current.customPrayers.map(p => 
        p.id === prayerId ? { ...p, completed: !p.completed } : p
      );
      await updateDoc(doc(db, path), { customPrayers });
      
      // If it was Tahajjud, update Tahajjud streak
      const prayer = current.customPrayers.find(p => p.id === prayerId);
      if (prayer?.name.toLowerCase() === 'tahajjud') {
        await this.updateTahajjudStreak(userId);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async toggleCustomPrayerByName(userId: string, date: string, name: string) {
    const path = `users/${userId}/prayers/${date}`;
    try {
      const current = await this.getPrayerDay(userId, date);
      
      let customPrayers = current?.customPrayers || [];
      const idx = customPrayers.findIndex(p => p.name === name);
      
      if (idx > -1) {
        customPrayers[idx].completed = !customPrayers[idx].completed;
      } else {
        customPrayers.push({ id: crypto.randomUUID(), name, completed: true });
      }

      if (!current) {
        const initialDay: any = { customPrayers };
        PRAYERS.forEach(p => {
          initialDay[p] = { completed: false, qazaCompleted: false, missed: false };
        });
        await setDoc(doc(db, path), initialDay);
      } else {
        await updateDoc(doc(db, path), { customPrayers });
      }
      
      if (name.toLowerCase() === 'tahajjud') {
        await this.updateTahajjudStreak(userId);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async updateUserProfile(userId: string, data: Partial<UserProfile>) {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, path), data);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async updateNotificationSettings(userId: string, settings: UserProfile['notificationSettings']) {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, path), { notificationSettings: settings });
      
      // In a real app, this might trigger a server-side registration or FCM token update
      if (settings?.dailyReminders && 'Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          console.log("Notification permission granted");
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async getMissedDatesAcrossHistory(userId: string, prayer: PrayerKey): Promise<string[]> {
    const prayersCol = collection(db, `users/${userId}/prayers`);
    const q = query(
      prayersCol, 
      where(`${prayer}.completed`, '==', false), 
      where(`${prayer}.qazaCompleted`, '==', false),
      where(`${prayer}.missed`, '==', true)
    );
    try {
      const snap = await getDocs(q);
      return snap.docs.map(doc => doc.id).sort((a, b) => b.localeCompare(a));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${userId}/prayers`);
      return [];
    }
  }
};
