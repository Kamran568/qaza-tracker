import { useState } from 'react';
import { motion } from 'motion/react';
import { LogIn, Loader2, AlertCircle, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginView() {
  const { login } = useAuth();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setError(null);
    try {
      await login();
    } catch (err: any) {
      console.error(err);
      setError('Failed to sign in. Please ensure popups are allowed or try opening in a new tab.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-stone-100 p-6 text-center">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-10 border border-stone-200"
      >
        <div className="w-16 h-16 bg-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-8 text-white font-bold text-2xl shadow-lg shadow-emerald-600/20">
          M
        </div>
        <h1 className="text-2xl font-bold text-stone-900 mb-2 tracking-tight">Al-Mizan Salah</h1>
        <p className="text-stone-500 mb-10 text-sm font-medium uppercase tracking-widest">Spiritual Balance</p>
        
        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-600 text-xs flex items-start gap-3 text-left leading-relaxed">
            <AlertCircle size={16} className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={isLoggingIn}
          className="w-full bg-emerald-600 hover:bg-emerald-700 active:transform active:scale-[0.98] disabled:opacity-50 text-white font-semibold py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all duration-200 shadow-md"
        >
          {isLoggingIn ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <LogIn size={20} />
          )}
          {isLoggingIn ? 'Connecting...' : 'Sign in with Google'}
        </button>
        
        <div className="mt-8 pt-8 border-t border-stone-100">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-4">
            Trouble logging in?
          </p>
          <a 
            href={window.location.href} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-emerald-600 text-sm font-bold hover:underline"
          >
            Open App in New Tab
            <ExternalLink size={14} />
          </a>
        </div>
      </motion.div>
    </div>
  );
}
