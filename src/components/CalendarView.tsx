import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { collection, query, getDocs, limit } from 'firebase/firestore';
import { 
  format, 
  parseISO, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths, 
  isAfter, 
  startOfDay 
} from 'date-fns';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Loader2, Info } from 'lucide-react';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { PrayerDay, PrayerKey } from '../types';
import { SalahService } from '../services/salahService';
import { PRAYER_DISPLAY_NAMES } from '../constants';
import { cn } from './BottomNav';

import { DailyView } from './DailyView';

interface HistoryViewProps {
  onSelectDate: (date: Date) => void;
  selectedDate: Date;
}

export function CalendarView({ onSelectDate, selectedDate }: HistoryViewProps) {
  const { profile } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [monthData, setMonthData] = useState<Record<string, PrayerDay>>({});
  const [loading, setLoading] = useState(true);

  const currentYear = currentMonth.getFullYear();
  const currentMonthIdx = currentMonth.getMonth();

  useEffect(() => {
    if (profile) {
      loadMonthData();
    }
  }, [profile, currentMonth]);

  async function loadMonthData() {
    setLoading(true);
    try {
      const data = await SalahService.getMonthData(profile!.uid, currentYear, currentMonthIdx);
      setMonthData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const changeYear = (delta: number) => {
    setCurrentMonth(new Date(currentYear + delta, currentMonthIdx, 1));
  };

  const changeMonth = (delta: number) => {
    setCurrentMonth(addMonths(currentMonth, delta));
  };

  const years = Array.from({ length: 11 }, (_, i) => currentYear - 5 + i);

  const renderHeader = () => {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4 px-1">
        <div>
          <h2 className="text-2xl font-black text-stone-900 tracking-tight">Journal</h2>
          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-[0.2em] mt-1">Navigate your prayers</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white rounded-2xl border border-stone-200 p-1 shadow-sm">
            <button 
              onClick={() => changeMonth(-1)}
              className="p-2 hover:bg-stone-50 rounded-xl transition-colors text-stone-600"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="px-3 min-w-[100px] text-center font-bold text-stone-900 text-sm">
              {format(currentMonth, 'MMMM')}
            </div>
            <button 
              onClick={() => changeMonth(1)}
              disabled={isSameMonth(currentMonth, new Date())}
              className="p-2 hover:bg-stone-50 disabled:opacity-20 rounded-xl transition-colors text-stone-600"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="flex items-center bg-white rounded-2xl border border-stone-200 p-1 shadow-sm">
            <button 
              onClick={() => changeYear(-1)}
              className="p-2 hover:bg-stone-50 rounded-xl transition-colors text-stone-600"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="px-3 min-w-[60px] text-center font-bold text-stone-900 text-sm">
              {currentYear}
            </div>
            <button 
              onClick={() => changeYear(1)}
              disabled={currentYear >= new Date().getFullYear()}
              className="p-2 hover:bg-stone-50 disabled:opacity-20 rounded-xl transition-colors text-stone-600"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderDays = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return (
      <div className="grid grid-cols-7 mb-2">
        {days.map(day => (
          <div key={day} className="text-center text-[10px] font-black text-stone-300 uppercase tracking-widest py-2">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const calendarDays = eachDayOfInterval({
      start: startDate,
      end: endDate,
    });

    const rows = [];
    let days = [];

    calendarDays.forEach((day, i) => {
      const isSelected = isSameDay(day, selectedDate);
      const isCurrentMonth = isSameMonth(day, monthStart);
      const isFuture = isAfter(startOfDay(day), startOfDay(new Date()));
      const dateStr = format(day, 'yyyy-MM-dd');
      
      const dayData = monthData[dateStr];
      const pKeys: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
      
      const hasUpdates = dayData && pKeys.some(p => dayData[p]?.completed || dayData[p]?.missed);
      const isPerfectEntry = dayData && pKeys.every(p => dayData[p]?.completed);
      const hasMissedEntry = dayData && pKeys.some(p => dayData[p]?.missed);
      const isUntouched = !dayData || pKeys.every(p => !dayData[p]?.completed && !dayData[p]?.missed && !dayData[p]?.qazaCompleted);

      days.push(
        <button
          key={day.toString()}
          disabled={isFuture}
          onClick={() => onSelectDate(day)}
          className={cn(
            "relative h-14 sm:h-16 flex flex-col items-center justify-center rounded-2xl transition-all duration-300 border-2",
            !isCurrentMonth ? "opacity-20 pointer-events-none" : "opacity-100",
            isSelected 
              ? "bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-600/20 z-10 scale-105" 
              : isFuture
                ? "bg-stone-50 border-stone-100 text-stone-300 cursor-not-allowed"
                : isPerfectEntry
                  ? "bg-sky-50 border-sky-200 text-stone-900" 
                  : hasUpdates
                    ? "bg-emerald-50/30 border-emerald-400 text-stone-900"
                    : "bg-white border-stone-100 text-stone-600 hover:border-emerald-200",
          )}
        >
          <span className={cn("text-sm font-black", isSelected ? "text-white" : "text-stone-900")}>
            {format(day, 'd')}
          </span>
          
          {/* Blue Dot: Untouched */}
          {isUntouched && !isFuture && !isSelected && (
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
          )}

          {/* Red Dot: Has Missed */}
          {hasMissedEntry && !isSelected && (
            <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse" />
          )}
          
          {isSelected && (
            <motion.div 
              layoutId="active-date-dot"
              className="absolute -bottom-1 w-1 h-1 bg-white rounded-full" 
            />
          )}
        </button>
      );

      if ((i + 1) % 7 === 0) {
        rows.push(
          <div className="grid grid-cols-7 gap-2 mb-2" key={day.toString()}>
            {days}
          </div>
        );
        days = [];
      }
    });

    return <div>{rows}</div>;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="animate-spin text-emerald-600" size={32} />
        <p className="text-sm font-bold text-stone-500 uppercase tracking-widest animate-pulse">Retrieving your history...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-stone-100/50 rounded-[2.5rem] p-4 sm:p-8 border border-stone-200 mb-10 shadow-sm">
        {renderHeader()}
        <div className="bg-white p-4 rounded-3xl shadow-inner border border-stone-200">
          {renderDays()}
          {renderCells()}
        </div>
        
        {/* Legend */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 px-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full" />
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Untouched</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border-2 border-emerald-400 bg-emerald-50 rounded" />
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Partial</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-sky-100 border-2 border-sky-200 rounded" />
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-rose-500 rounded-full" />
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Missed</span>
          </div>
        </div>
      </div>

      <div className="mb-12">
        <div className="flex items-center justify-between mb-8 px-4">
          <div className="flex items-center gap-3">
            <div className="w-2 h-8 bg-black rounded-full" />
            <h3 className="text-2xl font-black text-stone-900 tracking-tight">
              {isSameDay(selectedDate, new Date()) ? 'Today' : format(selectedDate, 'MMMM do')}
            </h3>
          </div>
          <div className="px-4 py-2 bg-stone-100 rounded-2xl text-[10px] font-bold text-stone-500 uppercase tracking-widest">
            {format(selectedDate, 'EEEE')}
          </div>
        </div>
        
        <DailyView 
          selectedDate={selectedDate} 
          setSelectedDate={onSelectDate} 
          hideDateSelector={true} 
        />
      </div>
    </div>
  );
}
