import { useState, useEffect, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { format, addDays, isAfter, isBefore, startOfDay, subDays, parseISO } from 'date-fns';
import { Check, X, Loader2, ChevronLeft, ChevronRight, Flame, Trophy, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SalahService } from '../services/salahService';
import { PrayerDay, PrayerKey } from '../types';
import { PRAYER_DISPLAY_NAMES } from '../constants';
import { cn } from './BottomNav';

interface DailyViewProps {
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
  hideDateSelector?: boolean;
}

export function DailyView({ selectedDate, setSelectedDate, hideDateSelector = false }: DailyViewProps) {
  const { profile } = useAuth();
  const [data, setData] = useState<PrayerDay | null>(null);
  const [loading, setLoading] = useState(true);
  const [newCustomName, setNewCustomName] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  const isToday = selectedDateStr === todayStr;
  const isFuture = isAfter(startOfDay(selectedDate), startOfDay(new Date()));

  // Defined Custom Prayers (Global + Tahajjud)
  const allCustomDefinitions = [
    { id: 'tahajjud-fixed', name: 'Tahajjud' },
    ...(profile?.globalCustomPrayers || [])
  ];

  async function handleAddCustom(e: FormEvent) {
    e.preventDefault();
    if (!newCustomName.trim() || !profile) return;
    
    await SalahService.addGlobalCustomPrayer(profile.uid, newCustomName.trim());
    setNewCustomName('');
    setIsAddingCustom(false);
  }

  async function handleToggleCustom(id: string, name: string) {
    if (!profile || isFuture) return;
    
    const currentCustoms = data?.customPrayers || [];
    const isCompleted = currentCustoms.find(cp => cp.name === name)?.completed;
    
    const newCustomEntry = { id: crypto.randomUUID(), name, completed: !isCompleted };
    
    // Update locally
    const newData = data ? { ...data } : getEmptyDay();
    const existingIdx = currentCustoms.findIndex(cp => cp.name === name);
    
    if (existingIdx > -1) {
      newData.customPrayers![existingIdx].completed = !isCompleted;
    } else {
      newData.customPrayers = [...(newData.customPrayers || []), newCustomEntry];
    }
    setData(newData);

    // Save to Firestore (reusing toggleCustomPrayer logic)
    // We need to pass an ID. If it's a new entry, we need to create it in the doc first.
    // Let's refine toggleCustomPrayer to handle name-based matching or just use a specialized method.
    await SalahService.toggleCustomPrayerByName(profile.uid, selectedDateStr, name);
  }

  async function handleRemoveGlobal(prayerId: string) {
    if (!profile) return;
    if (prayerId === 'tahajjud-fixed') return; // Cannot remove Tahajjud
    await SalahService.removeGlobalCustomPrayer(profile.uid, prayerId);
  }

  useEffect(() => {
    if (profile) {
      loadData();
    }
  }, [profile, selectedDateStr]);

  async function loadData() {
    setLoading(true);
    try {
      const result = await SalahService.getPrayerDay(profile!.uid, selectedDateStr);
      setData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function toggleDone(prayer: PrayerKey) {
    if (!profile || isFuture) return;
    
    const isCurrentlyDone = data?.[prayer].completed;
    const isCompleted = !isCurrentlyDone;
    
    const newData = data ? { ...data } : getEmptyDay();
    newData[prayer].completed = isCompleted;
    newData[prayer].qazaCompleted = false;
    newData[prayer].missed = false;
    setData(newData);

    await SalahService.updatePrayer(profile.uid, selectedDateStr, prayer, isCompleted);
  }

  async function markAsMissed(prayer: PrayerKey) {
    if (!profile || isFuture) return;

    const prayerData = data?.[prayer];
    const isCurrentlyMissed = !!prayerData?.missed;
    
    if (isCurrentlyMissed) {
      const newData = data ? { ...data } : getEmptyDay();
      newData[prayer].completed = false;
      newData[prayer].qazaCompleted = false;
      newData[prayer].missed = false;
      setData(newData);
      
      await SalahService.unmarkAsMissed(profile.uid, selectedDateStr, prayer);
      return;
    }

    const newData = data ? { ...data } : getEmptyDay();
    newData[prayer].completed = false;
    newData[prayer].qazaCompleted = false;
    newData[prayer].missed = true;
    setData(newData);

    await SalahService.markAsMissed(profile.uid, selectedDateStr, prayer);
  }

  async function unfulfillQaza(prayer: PrayerKey) {
    if (!profile || isFuture) return;

    const newData = data ? { ...data } : getEmptyDay();
    newData[prayer].completed = false;
    newData[prayer].qazaCompleted = false;
    setData(newData);

    await SalahService.unfulfillSpecificQaza(profile.uid, selectedDateStr, prayer);
  }

  function getEmptyDay(): PrayerDay {
    return {
      fajr: { completed: false, qazaCompleted: false },
      dhuhr: { completed: false, qazaCompleted: false },
      asr: { completed: false, qazaCompleted: false },
      maghrib: { completed: false, qazaCompleted: false },
      isha: { completed: false, qazaCompleted: false },
      customPrayers: []
    };
  }

  function changeDate(days: number) {
    const newDate = addDays(selectedDate, days);
    if (isAfter(startOfDay(newDate), startOfDay(new Date()))) return;
    setSelectedDate(newDate);
  }

  const prayers: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  return (
    <div className={cn("w-full", !hideDateSelector && "max-w-2xl mx-auto")}>
      {/* Date Selector */}
      {!hideDateSelector && (
        <div className="flex items-center justify-between mb-8 bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
          <button 
            onClick={() => changeDate(-1)}
            className="p-2 hover:bg-stone-50 rounded-xl transition-colors text-stone-600"
          >
            <Check size={24} className="hidden" /> {/* Dummy to match icons count if needed */}
            <ChevronLeft size={24} />
          </button>
          
          <div className="text-center">
            <div className="text-lg font-bold text-stone-900 leading-tight">
              {isToday ? 'Today' : format(selectedDate, 'EEEE, d MMM')}
            </div>
            <div className="text-xs font-semibold text-emerald-600 uppercase tracking-widest mt-0.5">
              {format(selectedDate, 'yyyy')}
            </div>
          </div>

          <button 
            onClick={() => changeDate(1)}
            disabled={isFuture || isToday}
            className="p-2 hover:bg-stone-50 disabled:opacity-30 rounded-xl transition-colors text-stone-600"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      )}

      {/* Streak Counters */}
      {!hideDateSelector && (
        <div className="grid grid-cols-2 gap-3 mb-8">
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="p-4 bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl text-white shadow-lg shadow-emerald-600/20 flex items-center gap-3"
          >
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm shrink-0">
              <Flame size={20} className={cn(profile?.currentStreak && profile.currentStreak > 0 ? "text-orange-400 fill-orange-400" : "text-white/60")} />
            </div>
            <div>
              <div className="text-[10px] font-black text-white/60 uppercase tracking-widest">Salah Streak</div>
              <div className="text-xl font-bold flex items-baseline gap-1">
                {profile?.currentStreak || 0}
                <span className="text-[10px] font-normal text-white/70">days</span>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="p-4 bg-gradient-to-br from-indigo-600 to-violet-700 rounded-2xl text-white shadow-lg shadow-indigo-600/20 flex items-center gap-3"
          >
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm shrink-0">
              <Trophy size={20} className={cn(profile?.tahajjudStreak && profile.tahajjudStreak > 0 ? "text-yellow-300 fill-yellow-300" : "text-white/60")} />
            </div>
            <div>
              <div className="text-[10px] font-black text-white/60 uppercase tracking-widest">Tahajjud</div>
              <div className="text-xl font-bold flex items-baseline gap-1">
                {profile?.tahajjudStreak || 0}
                <span className="text-[10px] font-normal text-white/70">days</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="p-4 bg-white rounded-2xl shadow-sm border border-stone-100 flex items-center gap-3">
            <Loader2 className="animate-spin text-emerald-600" size={20} />
            <span className="text-sm font-bold text-stone-900">Loading your salah records...</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {prayers.map((p, idx) => {
            const prayerData = data?.[p];
            const isDone = prayerData?.completed;
            const isFulfilled = prayerData?.qazaCompleted;
            const isMissed = prayerData?.missed;

            return (
              <motion.div
                key={p}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={cn(
                  "flex flex-col sm:flex-row sm:items-center p-5 bg-white rounded-2xl border transition-all duration-300",
                  isDone ? "border-emerald-200 bg-emerald-50/10" : isMissed ? "border-rose-200 bg-rose-50/10" : "border-stone-200 shadow-sm"
                )}
              >
                <div className="flex-1 mb-4 sm:mb-0">
                  <div className="flex items-center gap-2">
                    <div className="text-xl font-bold text-stone-900 tracking-tight">{PRAYER_DISPLAY_NAMES[p]}</div>
                    {isFulfilled && (
                      <span className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-black rounded-lg uppercase tracking-tighter">Fulfilled Qaza</span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-stone-400 uppercase tracking-widest mt-0.5">Obligatory Prayer</div>
                </div>
                
                <div className="flex items-center gap-2">
                  {/* FULFILLED View */}
                  {isFulfilled ? (
                    <button
                      onClick={() => unfulfillQaza(p)}
                      className="flex items-center gap-2 text-emerald-600 font-bold bg-emerald-100 px-5 py-3 rounded-xl shadow-sm hover:bg-emerald-200 transition-colors active:scale-95"
                    >
                      <CheckCircle2 size={20} />
                      Completed
                    </button>
                  ) : (
                    <>
                      {/* 
                        Logic Recap (Updated): 
                        - Initial state: Show DONE and QAZA buttons.
                        - Click DONE: Show PRAYED (Green). Click PRAYED back to initial.
                        - Click QAZA: Show QAZA (Red) + Incr. Click QAZA back to initial.
                      */}
                      
                      {/* Initial Done Button OR Prayed State */}
                      {(!isMissed || isDone) && (
                        <button
                          onClick={() => toggleDone(p)}
                          className={cn(
                            "flex-1 sm:flex-initial flex items-center justify-center gap-3 px-6 py-3.5 rounded-xl text-sm font-black transition-all duration-200 border",
                            isDone 
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-600/10 active:scale-95" 
                              : "bg-white text-stone-600 border-stone-200 hover:border-emerald-600 hover:text-emerald-600 hover:bg-emerald-50/50"
                          )}
                        >
                          <Check size={18} strokeWidth={3} />
                          {isDone ? 'Prayed' : 'Done'}
                        </button>
                      )}

                      {/* Initial Qaza Button OR Qaza State */}
                      {(!isDone || isMissed) && (
                        <button
                          onClick={() => markAsMissed(p)}
                          className={cn(
                            "flex-1 sm:flex-initial flex items-center justify-center gap-3 px-6 py-3.5 rounded-xl text-sm font-black transition-all duration-200 border",
                            isMissed
                              ? "bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/20 active:scale-95"
                              : "bg-white text-stone-600 border-stone-200 hover:border-rose-600 hover:text-rose-600 hover:bg-rose-50/50"
                          )}
                        >
                          <X size={18} strokeWidth={3} />
                          {isMissed ? 'Qaza' : 'Qaza'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}

          {/* Custom Prayers Section */}
          <div className="mt-8 flex items-center justify-between px-2">
            <h4 className="text-[10px] font-black text-stone-400 uppercase tracking-[0.2em]">Sunnah & Dedicated</h4>
            <button 
              onClick={() => setIsAddingCustom(true)}
              className="text-[10px] font-black text-emerald-600 hover:text-emerald-700 uppercase tracking-widest bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100 transition-all active:scale-95"
            >
              + Add Prayer
            </button>
          </div>

          <AnimatePresence>
            {isAddingCustom && (
              <motion.form
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onSubmit={handleAddCustom}
                className="bg-stone-50 p-4 rounded-2xl border border-stone-200 border-dashed flex gap-2"
              >
                <input
                  autoFocus
                  type="text"
                  placeholder="e.g. Tahajjud, Ishraq..."
                  value={newCustomName}
                  onChange={(e) => setNewCustomName(e.target.value)}
                  className="flex-1 bg-white border border-stone-200 rounded-xl px-4 py-2 text-sm focus:border-emerald-600 outline-none font-bold"
                />
                <button 
                  type="submit"
                  className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-emerald-700 shadow-md shadow-emerald-600/20"
                >
                  Add
                </button>
                <button 
                  type="button"
                  onClick={() => setIsAddingCustom(false)}
                  className="text-stone-400 hover:text-stone-600 px-2"
                >
                  <X size={18} />
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {allCustomDefinitions.map((def) => {
            const cpData = data?.customPrayers?.find(cp => cp.name === def.name);
            const isCompleted = !!cpData?.completed;
            
            return (
              <motion.div
                key={def.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={cn(
                  "flex items-center justify-between p-5 bg-white rounded-2xl border transition-all duration-300",
                  isCompleted ? "border-stone-200 bg-stone-50 shadow-none" : "border-stone-200 shadow-sm"
                )}
              >
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handleToggleCustom(def.id, def.name)}
                    className={cn(
                      "w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all",
                      isCompleted 
                        ? "bg-stone-600 border-stone-600 text-white" 
                        : "border-stone-200 hover:border-emerald-600"
                    )}
                  >
                    {isCompleted && <Check size={16} strokeWidth={4} />}
                  </button>
                  <div>
                    <span className={cn("text-base font-bold", isCompleted ? "text-stone-400 line-through" : "text-stone-800")}>
                      {def.name}
                    </span>
                    {def.id === 'tahajjud-fixed' && (
                      <div className="text-[9px] font-black text-indigo-500 uppercase tracking-widest mt-0.5">Special Dedication</div>
                    )}
                  </div>
                </div>
                
                {def.id !== 'tahajjud-fixed' && (
                  <button 
                    onClick={() => handleRemoveGlobal(def.id)}
                    className="text-stone-300 hover:text-rose-500 p-2 transition-colors"
                    title="Remove from daily list"
                  >
                    <X size={18} />
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Progress Footer */}
      {!loading && (
        <div className="mt-10 p-8 bg-white rounded-3xl border border-stone-200 shadow-xl shadow-stone-200/40">
          <div className="flex justify-between items-center mb-6">
             <div>
               <div className="text-[13px] font-black text-stone-400 uppercase tracking-widest mb-1">Salah Progress</div>
               <div className="text-xl font-bold text-stone-900">Today's Journey</div>
             </div>
             <div className="text-right">
               <div className="text-2xl font-black text-emerald-600">
                 {prayers.filter(p => data?.[p]?.completed || data?.[p]?.qazaCompleted).length}
                 <span className="text-sm font-bold text-stone-400 ml-1">/ 5</span>
               </div>
             </div>
          </div>
          <div className="h-4 bg-stone-100 rounded-full overflow-hidden p-1 shadow-inner">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(prayers.filter(p => data?.[p]?.completed || data?.[p]?.qazaCompleted).length / 5) * 100}%` }}
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full shadow-sm"
            />
          </div>
          <p className="mt-6 text-sm text-stone-500 font-medium leading-relaxed">
            Strengthen your spiritual discipline by tracking every prayer. Each prayer completed adds to your balance.
          </p>
        </div>
      )}
    </div>
  );
}
