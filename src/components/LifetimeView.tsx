import { useMemo } from 'react';
import { motion } from 'motion/react';
import { differenceInDays, addYears, format, startOfDay, isAfter, parseISO } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { History, Target, ShieldCheck, Zap } from 'lucide-react';

export function LifetimeView() {
  const { profile } = useAuth();

  const stats = useMemo(() => {
    if (!profile?.birthday) return null;

    const birthday = parseISO(profile.birthday);
    const startTrackingDate = addYears(birthday, 7);
    const today = startOfDay(new Date());

    if (isAfter(startTrackingDate, today)) return { totalDays: 0, totalPrayersPerType: 0 };

    const totalDays = differenceInDays(today, startTrackingDate);
    return {
      totalDays,
      totalPrayersPerType: totalDays
    };
  }, [profile?.birthday]);

  if (!profile?.birthday) {
    return (
      <div className="w-full max-w-lg mx-auto py-20 text-center">
        <div className="w-20 h-20 bg-stone-100 text-stone-300 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <History size={40} />
        </div>
        <h2 className="text-2xl font-bold text-stone-900 mb-2">Lifetime Statistics</h2>
        <p className="text-stone-500 text-sm mb-10 max-w-xs mx-auto">
          Please set your birthday in the Profile section to calculate your lifetime prayer obligations.
        </p>
      </div>
    );
  }

  const PRAYERS = [
    { name: 'Fajr', icon: 'Sunrise' },
    { name: 'Dhuhr', icon: 'Sun' },
    { name: 'Asr', icon: 'Clarity' },
    { name: 'Maghrib', icon: 'Sunset' },
    { name: 'Isha', icon: 'Moon' }
  ];

  return (
    <div className="w-full max-w-lg mx-auto pb-20">
      <div className="mb-8 px-2">
        <h2 className="text-2xl font-bold text-stone-900 tracking-tight">Lifetime Obligations</h2>
        <p className="text-stone-400 text-xs font-semibold uppercase tracking-widest mt-1">
          Calculated since age 7
        </p>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gradient-to-br from-emerald-600 to-teal-700 p-8 rounded-[2rem] text-white shadow-xl shadow-emerald-500/20 mb-8 overflow-hidden relative"
      >
        <div className="relative z-10">
          <div className="text-emerald-100 text-[10px] font-black uppercase tracking-widest mb-1 italic">Approx. Total Obligatory</div>
          <div className="text-5xl font-black mb-6 tracking-tighter">
            {((stats?.totalPrayersPerType || 0) * 5).toLocaleString()}
          </div>
          <div className="flex items-center gap-2 text-emerald-100/80 text-xs font-bold bg-white/10 px-4 py-2 rounded-xl w-fit">
            <Zap size={14} className="text-yellow-300 fill-yellow-300" />
            {stats?.totalDays.toLocaleString()} days since turning 7
          </div>
        </div>
        <div className="absolute top-[-20%] right-[-10%] w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
      </motion.div>

      <div className="grid grid-cols-1 gap-4 mb-10">
        {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((name, i) => (
          <motion.div 
            key={name}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-white p-5 rounded-2xl border border-stone-100 shadow-sm flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-stone-50 rounded-xl flex items-center justify-center text-stone-400 font-black text-xs">
                {name[0]}
              </div>
              <span className="text-base font-bold text-stone-700">{name}</span>
            </div>
            <div className="text-right">
              <div className="text-xl font-bold text-stone-900">{stats?.totalPrayersPerType.toLocaleString()}</div>
              <div className="text-[10px] font-bold text-stone-300 uppercase tracking-widest">Lifetime Salahs</div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100 flex gap-4">
        <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center shrink-0">
          <ShieldCheck size={20} />
        </div>
        <div>
          <h4 className="text-sm font-bold text-amber-900 mb-1">Knowledge is Power</h4>
          <p className="text-xs text-amber-700/80 leading-relaxed font-medium">
            This calculation helps you realize the magnitude of the spiritual debt if prayers were missed. Use the Qaza tracker to systematically fulfill any obligations. 
          </p>
        </div>
      </div>
    </div>
  );
}
