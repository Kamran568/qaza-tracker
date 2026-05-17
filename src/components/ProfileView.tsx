import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { LogOut, Mail, Calendar, ShieldCheck, Bell, Clock, User, Camera, Cake, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SalahService } from '../services/salahService';
import { format, parseISO } from 'date-fns';

export function ProfileView() {
  const { profile, logout } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [birthday, setBirthday] = useState(profile?.birthday || '');
  const [updating, setUpdating] = useState(false);

  if (!profile) return null;

  async function handleUpdateProfile(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setUpdating(true);
    try {
      await SalahService.updateUserProfile(profile.uid, {
        displayName: displayName.trim() || null,
        photoURL: photoURL.trim() || null,
        birthday: birthday || undefined
      });
      setIsEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  }

  async function toggleSetting(key: 'dailyReminders' | 'qazaReminders') {
    if (!profile) return;
    const current = profile.notificationSettings || {
      dailyReminders: false,
      qazaReminders: false,
      reminderTime: "08:00"
    };
    await SalahService.updateNotificationSettings(profile.uid, {
      ...current,
      [key]: !current[key]
    });
  }

  async function updateTime(time: string) {
    if (!profile) return;
    const current = profile.notificationSettings || {
      dailyReminders: false,
      qazaReminders: false,
      reminderTime: "08:00"
    };
    await SalahService.updateNotificationSettings(profile.uid, {
      ...current,
      reminderTime: time
    });
  }

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="text-[14px] font-semibold uppercase tracking-[0.05em] text-stone-500 mb-4 px-2">Account Profile</div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl border border-stone-200 p-8 shadow-sm mb-6"
      >
        {isEditing ? (
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">Display Name</label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input 
                  type="text" 
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm font-bold focus:border-emerald-500 outline-none transition-all"
                  placeholder="Your Name"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">Photo URL</label>
              <div className="relative">
                <Camera size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input 
                  type="url" 
                  value={photoURL}
                  onChange={(e) => setPhotoURL(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm font-bold focus:border-emerald-500 outline-none transition-all"
                  placeholder="https://image-url..."
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">Birthday (Age 7 Calc)</label>
              <div className="relative">
                <Cake size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input 
                  type="date" 
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm font-bold focus:border-emerald-500 outline-none transition-all"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button 
                type="submit"
                disabled={updating}
                className="flex-1 bg-emerald-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
              >
                {updating ? 'Saving...' : (
                  <>
                    <Check size={16} />
                    Save Changes
                  </>
                )}
              </button>
              <button 
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-6 bg-stone-100 text-stone-500 font-black text-xs uppercase tracking-widest py-3 rounded-xl hover:bg-stone-200 transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center">
            <div className="relative w-24 h-24 mx-auto mb-6 group">
              <div className="w-full h-full rounded-2xl overflow-hidden border-2 border-stone-100 ring-4 ring-emerald-50 bg-stone-50 transition-all group-hover:ring-emerald-100">
                {profile.photoURL ? (
                  <img src={profile.photoURL} alt={profile.displayName || 'User'} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stone-300 font-bold text-3xl">
                    {profile.displayName?.charAt(0) || 'U'}
                  </div>
                )}
              </div>
              {profile.isAdmin && (
                <div className="absolute -bottom-2 -right-2 bg-emerald-600 text-white p-1.5 rounded-lg border-4 border-white">
                  <ShieldCheck size={16} />
                </div>
              )}
            </div>
            
            <h2 className="text-2xl font-bold text-stone-900 mb-1 tracking-tight">{profile.displayName || 'User'}</h2>
            <div className="flex items-center justify-center gap-2 text-stone-400 text-sm font-medium mb-6">
              <Mail size={14} />
              {profile.email}
            </div>

            <div className="space-y-3">
              <div className="bg-stone-50 p-4 rounded-xl flex items-center gap-4 text-left border border-stone-100">
                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-stone-400 border border-stone-100 shadow-sm">
                  <Calendar size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Account Created</p>
                  <p className="text-sm font-bold text-stone-900">{format(parseISO(profile.createdAt), 'MMMM d, yyyy')}</p>
                </div>
              </div>

              {profile.birthday && (
                <div className="bg-stone-50 p-4 rounded-xl flex items-center gap-4 text-left border border-stone-100">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-amber-500 border border-stone-100 shadow-sm">
                    <Cake size={18} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Birthday</p>
                    <p className="text-sm font-bold text-stone-900">{format(parseISO(profile.birthday), 'MMMM d, yyyy')}</p>
                  </div>
                </div>
              )}

              <button 
                onClick={() => setIsEditing(true)}
                className="w-full py-3 bg-white border border-stone-200 rounded-xl text-xs font-black uppercase tracking-widest text-stone-600 hover:bg-stone-50 transition-all active:scale-[0.98]"
              >
                Edit Profile Information
              </button>
            </div>
          </div>
        )}
      </motion.div>

      <div className="text-[14px] font-semibold uppercase tracking-[0.05em] text-stone-500 mb-4 px-2">Reminders & Notifications</div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden mb-8">
        <div className="p-6 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <Bell size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-900">Daily Salah Reminders</p>
              <p className="text-xs text-stone-400 font-medium tracking-tight">Gentle nudge for spiritual punctuality</p>
            </div>
          </div>
          <button 
            onClick={() => toggleSetting('dailyReminders')}
            className={`w-12 h-6 rounded-full transition-colors relative ${profile.notificationSettings?.dailyReminders ? 'bg-emerald-600' : 'bg-stone-200'}`}
          >
            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${profile.notificationSettings?.dailyReminders ? 'left-7' : 'left-1'}`} />
          </button>
        </div>

        <div className="p-6 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-900">Qaza Debt Notifications</p>
              <p className="text-xs text-stone-400 font-medium tracking-tight">Stay aware of prayers to fulfill</p>
            </div>
          </div>
          <button 
            onClick={() => toggleSetting('qazaReminders')}
            className={`w-12 h-6 rounded-full transition-colors relative ${profile.notificationSettings?.qazaReminders ? 'bg-emerald-600' : 'bg-stone-200'}`}
          >
            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${profile.notificationSettings?.qazaReminders ? 'left-7' : 'left-1'}`} />
          </button>
        </div>

        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-stone-50 text-stone-600 rounded-xl flex items-center justify-center">
              <Clock size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-900">Main Reminder Time</p>
              <p className="text-xs text-stone-400 font-medium tracking-tight">Preferred daily check-in time</p>
            </div>
          </div>
          <input 
            type="time" 
            value={profile.notificationSettings?.reminderTime || "08:00"}
            onChange={(e) => updateTime(e.target.value)}
            className="bg-stone-50 border-none rounded-lg px-2 py-1 text-sm font-bold text-stone-700 outline-none focus:ring-2 ring-emerald-500/20"
          />
        </div>
      </div>

      <button
        onClick={logout}
        className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-bold text-rose-600 bg-rose-50/30 hover:bg-rose-50 transition-all duration-200 border border-rose-100/30 mb-8"
      >
        <LogOut size={20} />
        Logout Account
      </button>

      <div className="px-6 text-center">
        <p className="text-xs font-semibold text-stone-300 uppercase tracking-widest leading-loose">
          Al-Mizan v1.1.0<br/>Balanced Spiritual Journey
        </p>
      </div>
    </div>
  );
}
