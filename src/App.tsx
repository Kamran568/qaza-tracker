/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginView } from './components/LoginView';
import { BottomNav } from './components/BottomNav';
import { DailyView } from './components/DailyView';
import { QazaView } from './components/QazaView';
import { CalendarView } from './components/CalendarView';
import { ProfileView } from './components/ProfileView';
import { AboutSalahView } from './components/AboutSalahView';
import { LifetimeView } from './components/LifetimeView';

interface MainAppProps {
  // Add any props if needed
}

function MainApp() {
  const { user, profile, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('today');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAbout, setShowAbout] = useState(false);

  // Spiritual Reminders & Notifications Loop
  useEffect(() => {
    if (!profile?.notificationSettings?.dailyReminders) return;

    const checkReminders = () => {
      const now = new Date();
      const currentTimeStr = format(now, "HH:mm");
      const reminderTime = profile.notificationSettings?.reminderTime;

      if (currentTimeStr === reminderTime) {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification("Daily Spiritual Check-in", {
            body: "Don't forget to track your prayers today. Every step brings balance.",
            icon: '/favicon.ico'
          });
        }
      }
    };

    const interval = setInterval(checkReminders, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [profile?.notificationSettings]);

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-stone-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
  };

  const handleNavigateToDate = (date: Date) => {
    setSelectedDate(date);
    setActiveTab('calendar');
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {/* Theme Header */}
      <header className="h-20 bg-white border-b border-stone-200 flex items-center justify-between px-6 md:px-10 sticky top-0 z-40">
        <button 
          onClick={() => setShowAbout(!showAbout)}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">S</div>
          <span className="text-xl font-bold text-stone-900 tracking-tight">Salah Tracker</span>
        </button>
        <div className="text-right hidden sm:block">
          <div className="text-base font-semibold text-stone-900 leading-tight">
            {format(selectedDate, 'EEEE, d MMMM')}
          </div>
          <div className="text-[13px] text-stone-500">Spiritual Balance</div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-10 pb-32">
        {showAbout ? (
          <AboutSalahView onBack={() => setShowAbout(false)} />
        ) : (
          <>
            {activeTab === 'today' && (
              <DailyView 
                selectedDate={selectedDate} 
                setSelectedDate={setSelectedDate} 
              />
            )}
            {activeTab === 'qaza' && (
              <QazaView 
                onSelectDate={handleNavigateToDate}
              />
            )}
            {activeTab === 'calendar' && (
              <CalendarView 
                onSelectDate={handleSelectDate}
                selectedDate={selectedDate}
              />
            )}
            {activeTab === 'lifetime' && (
              <LifetimeView />
            )}
            {activeTab === 'profile' && <ProfileView />}
          </>
        )}
      </main>
      
      <BottomNav 
        activeTab={showAbout ? 'none' : activeTab} 
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setShowAbout(false);
        }} 
        isAdmin={profile?.isAdmin} 
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

