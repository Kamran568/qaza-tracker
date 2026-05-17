import { motion } from 'motion/react';
import { Heart, Quote, Info, Shield, Sparkles } from 'lucide-react';

interface AboutSalahViewProps {
  onBack: () => void;
}

export function AboutSalahView({ onBack }: AboutSalahViewProps) {
  return (
    <div className="w-full max-w-lg mx-auto pb-20">
      <div className="flex items-center gap-3 mb-8 px-2">
        <button 
          onClick={onBack}
          className="p-2 -ml-2 text-stone-400 hover:text-emerald-600 transition-colors"
        >
          <Info size={24} />
        </button>
        <h2 className="text-2xl font-bold text-stone-900 tracking-tight">Importance of Salah</h2>
      </div>

      <div className="space-y-6">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl border border-stone-100 shadow-sm"
        >
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
            <Heart size={24} />
          </div>
          <h3 className="text-xl font-bold text-stone-900 mb-4">The First Pillar of Practice</h3>
          <p className="text-stone-600 leading-relaxed text-sm mb-6 font-medium">
            Salah is the second pillar of Islam and the first pillar of practice. It is the connection between the creation and the Creator. On the Day of Judgment, the first thing a believer will be questioned about is their Salah.
          </p>
          <div className="flex gap-2 p-4 bg-stone-50 rounded-2xl border border-stone-100 italic text-stone-500 text-xs">
            <Quote size={16} className="shrink-0 text-emerald-400" />
            "The key to Paradise is Salah, and the key to Salah is Wudu."
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-indigo-600 to-teal-700 p-8 rounded-3xl text-white shadow-lg shadow-indigo-600/20"
        >
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-6">
            <Sparkles size={24} />
          </div>
          <h3 className="text-xl font-bold mb-4">Intention is Everything</h3>
          <p className="text-white/80 leading-relaxed text-sm font-medium">
            Islam prioritizes Niyyah (intention). Actions are judged by their intentions. Salah is not just physical movements; it is a spiritual journey where we stand before the Almighty with a humble heart.
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white p-8 rounded-3xl border border-stone-100 shadow-sm"
        >
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mb-6">
            <Shield size={24} />
          </div>
          <h3 className="text-xl font-bold text-stone-900 mb-4">Discipline & Peace</h3>
          <p className="text-stone-600 leading-relaxed text-sm font-medium">
            Salah brings discipline to our lives. It organizes our time around the remembrance of Allah. It provides five moments of absolute peace in a chaotic world, allowing us to reset and refocus our purpose.
          </p>
        </motion.div>

        <div className="px-6 py-8 text-center border-t border-stone-100 mt-10">
          <p className="text-xs font-black text-stone-300 uppercase tracking-[0.3em]">Spiritual Balance • Al-Mizan</p>
        </div>
      </div>
    </div>
  );
}
