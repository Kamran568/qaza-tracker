import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from 'firebase/auth';
import { onSnapshot, doc } from 'firebase/firestore';
import { auth, signIn, signOut, db } from '../services/firebase';
import { SalahService } from '../services/salahService';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = auth.onAuthStateChanged(async (currentUser) => {
      try {
        if (unsubscribeProfile) unsubscribeProfile();
        setUser(currentUser);
        
        if (currentUser) {
          // Check if profile exists, if not create it
          const p = await SalahService.getUserProfile(currentUser.uid);
          if (!p) {
            await SalahService.createUserProfile({
              uid: currentUser.uid,
              email: currentUser.email!,
              displayName: currentUser.displayName,
              photoURL: currentUser.photoURL,
            });
          }

          // Set up real-time listener for profile
          const profileDoc = doc(db, `users/${currentUser.uid}`);
          unsubscribeProfile = onSnapshot(profileDoc, (snapshot) => {
            if (snapshot.exists()) {
              setProfile(snapshot.data() as UserProfile);
            }
          });

          // Trigger sync in background
          SalahService.syncQazaStats(currentUser.uid).catch(console.error);
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error('Auth check error:', error);
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const login = async () => {
    await signIn();
  };

  const logout = async () => {
    await signOut();
  };

  const refreshProfile = async () => {
    if (user) {
      const p = await SalahService.getUserProfile(user.uid);
      setProfile(p);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
