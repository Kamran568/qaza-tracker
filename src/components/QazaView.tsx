import { useState, useEffect } from 'react';
import { onSnapshot, doc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Minus, CheckCircle2, Loader2, ChevronRight, ArrowLeft, Calendar, RefreshCcw } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { SalahService } from '../services/salahService';
import { QazaCounts, PrayerKey } from '../types';
import { PRAYER_DISPLAY_NAMES } from '../constants';
import { cn } from './BottomNav';

interface QazaViewProps {
  onSelectDate: (date: Date) => void;
}

export function QazaView({ onSelectDate }: QazaViewProps) {
  const { profile } = useAuth();
  const [counts, setCounts] = useState<QazaCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [selectedPrayer, setSelectedPrayer] = useState<PrayerKey | null>(null);
  const [missedDates, setMissedDates] = useState<string[]>([]);
  const [loadingDates, setLoadingDates] = useState(false);

  useEffect(() => {
    if (profile) {
      const unsubscribe = onSnapshot(doc(db, `users/${profile.uid}/qaza/counts`), (doc) => {
        if (doc.exists()) {
          setCounts(doc.data() as QazaCounts);
        }
        setLoading(false);
      });
      return unsubscribe;
    }
  }, [profile]);

  useEffect(() => {
    async function fetchDates() {
      if (profile && selectedPrayer) {
        setLoadingDates(true);
        const dates = await SalahService.getMissedDatesAcrossHistory(profile.uid, selectedPrayer);
        setMissedDates(dates);
        setLoadingDates(false);
      }
    }
    fetchDates();
  }, [profile, selectedPrayer]);

  async function handleRecount() {
    if (!profile) return;
    setSyncing(true);
    try {
      await SalahService.recountAllQaza(profile.uid);
    } finally {
      setSyncing(false);
    }
  }

  async function adjustDebt(prayer: PrayerKey, delta: number) {
    if (!profile) return;
    await SalahService.adjustQazaDebt(profile.uid, prayer, delta);
  }

  async function fulfill(prayer: PrayerKey) {
    if (!profile || !counts || counts.debt[prayer] <= 0) return;
    await SalahService.fulfillQaza(profile.uid, prayer);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-emerald-600" size={32} />
      </div>
    );
  }

  async function handleFulfillDate(dateStr: string) {
    if (!profile || !selectedPrayer) return;
    try {
      await SalahService.fulfillSpecificQaza(profile.uid, dateStr, selectedPrayer);
      // Remove from local list for immediate feedback
      setMissedDates(prev => prev.filter(d => d !== dateStr));
    } catch (error) {
      console.error("Error fulfilling qaza from history:", error);
    }
  }

  const prayers: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  if (selectedPrayer) {
    return (
      <div className="w-full max-w-2xl mx-auto">
        <button 
          onClick={() => setSelectedPrayer(null)}
          className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition-colors mb-6 group"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold uppercase tracking-widest text-[14px]">Back to Summary</span>
        </button>

        <div className="flex items-center justify-between mb-8 px-2">
          <div>
            <h2 className="text-3xl font-black text-stone-900 tracking-tight">
              {PRAYER_DISPLAY_NAMES[selectedPrayer]} Missed
            </h2>
            <p className="text-stone-500 font-medium">History of missed prayers</p>
          </div>
          <div className="bg-rose-100 text-rose-700 px-4 py-2 rounded-xl text-xl font-black">
            {counts?.debt[selectedPrayer] || 0}
          </div>
        </div>

        {loadingDates ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-emerald-600" size={32} />
          </div>
        ) : missedDates.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
            <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-400">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-2">All Cleared!</h3>
            <p className="text-stone-500">You have no missed {PRAYER_DISPLAY_NAMES[selectedPrayer]} prayers recorded.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {missedDates.map((dateStr) => {
              const date = parseISO(dateStr);
              return (
                <motion.div
                  key={dateStr}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full flex items-center justify-between p-5 bg-white rounded-2xl border border-stone-200 group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-stone-100 rounded-xl flex items-center justify-center text-stone-500 transition-colors">
                      <Calendar size={22} />
                    </div>
                    <div className="text-left">
                      <div className="text-lg font-bold text-stone-900">
                        {format(date, 'MMMM do, yyyy')}
                      </div>
                      <div className="text-sm font-medium text-stone-500 uppercase tracking-widest">
                        {format(date, 'EEEE')}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onSelectDate(date)}
                      className="p-2 text-stone-400 hover:text-stone-700 transition-colors"
                      title="View in calendar"
                    >
                      <ChevronRight size={20} />
                    </button>
                    <button
                      onClick={() => handleFulfillDate(dateStr)}
                      className="flex items-center gap-2 bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl font-bold text-sm hover:bg-emerald-600 hover:text-white transition-all active:scale-95 border border-emerald-100"
                    >
                      <CheckCircle2 size={16} />
                      <span>Fulfill</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4 px-2">
        <div className="text-[14px] font-semibold uppercase tracking-[0.05em] text-stone-500">Qaza Summary</div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRecount}
            disabled={syncing}
            className="flex items-center gap-2 text-[12px] font-bold text-emerald-600 hover:text-emerald-700 transition-colors bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100 disabled:opacity-50"
            title="Recount missed prayers from history"
          >
            <RefreshCcw size={14} className={cn(syncing && "animate-spin")} />
            {syncing ? 'Recounting...' : 'Recount'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <div className="text-[14px] text-stone-500 font-semibold uppercase tracking-wider mb-1">Total Debt</div>
            <div className="text-4xl font-bold text-stone-900 leading-none">
              {prayers.reduce((acc, p) => acc + (counts?.debt?.[p] || 0), 0)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[14px] text-stone-500 font-semibold uppercase tracking-wider mb-1">Fulfilled</div>
            <div className="text-4xl font-bold text-emerald-600 leading-none">
              {prayers.reduce((acc, p) => acc + (counts?.fulfilled?.[p] || 0), 0)}
            </div>
          </div>
        </div>

        <div className="mb-8">
          <div className="text-[14px] font-semibold text-stone-500 mb-3 uppercase tracking-wider">Recovery Progress</div>
          {(() => {
            const debt = prayers.reduce((acc, p) => acc + (counts?.debt?.[p] || 0), 0);
            const fulfilled = prayers.reduce((acc, p) => acc + (counts?.fulfilled?.[p] || 0), 0);
            const total = debt + fulfilled;
            const progress = total > 0 ? (fulfilled / total) * 100 : 0;
            return (
              <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className="h-full bg-emerald-600 rounded-full"
                />
              </div>
            );
          })()}
        </div>

        <div className="border-t border-stone-100 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {prayers.map((p) => {
            const debt = counts?.debt?.[p] || 0;

            return (
              <motion.button 
                key={p} 
                onClick={() => setSelectedPrayer(p)}
                whileHover={{ scale: 1.02, translateY: -2 }}
                whileTap={{ scale: 0.98 }}
                className="group flex items-center justify-between p-5 bg-stone-50 rounded-2xl border border-transparent hover:border-emerald-200 hover:bg-emerald-50/50 hover:shadow-md transition-all duration-300"
              >
                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xl font-black text-stone-900 uppercase tracking-tight group-hover:text-emerald-700 transition-colors">
                      {PRAYER_DISPLAY_NAMES[p]}
                    </span>
                    <ChevronRight size={18} className="text-stone-300 group-hover:text-emerald-600 transition-all group-hover:translate-x-1" />
                  </div>
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-[0.1em]">
                    Manage Missed
                  </span>
                </div>
                
                <div className={cn(
                  "flex flex-col items-end",
                  debt > 0 ? "text-rose-600" : "text-emerald-600"
                )}>
                  <span className="text-2xl font-black tabular-nums leading-none">
                    {debt}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest mt-1 opacity-60">
                    Missed
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
