import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  role?: 'admin' | 'user';
  completedAutobiography?: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, name?: string, role?: 'admin' | 'user') => Promise<boolean>;
  signup: (name: string, email: string, password: string) => Promise<boolean>;
  logout: (reason?: string) => void;
  clearAuthCache: () => void;
  isLoading: boolean;
  updateUser: (patch: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  // Initialize user state immediately from localStorage to avoid loading flicker
  const [user, setUser] = useState<User | null>(() => {
    try {
      const storedUser = localStorage.getItem("user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch (error) {
      localStorage.removeItem("user");
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(false);

  // On mount, if a pending name exists (from signup or API), merge it into existing user
  useEffect(() => {
    try {
      const pendingName = localStorage.getItem('pending_user_name');
      const pendingEmail = localStorage.getItem('pending_user_email');
      if (pendingName && pendingName.trim()) {
        const storedUserRaw = localStorage.getItem('user');
        if (storedUserRaw) {
          const storedUser: User = JSON.parse(storedUserRaw);
          const emailMatches = pendingEmail ? storedUser.email === pendingEmail : true;
          if (emailMatches && (!storedUser.name || storedUser.name !== pendingName)) {
            const merged: User = { ...storedUser, name: pendingName.trim() };
            localStorage.setItem('user', JSON.stringify(merged));
            setUser(merged);
          }
        }
      }
    } catch {}
  }, []);

  const login = async (email: string, password: string, providedName?: string, role?: 'admin' | 'user'): Promise<boolean> => {
    console.log('AuthContext.login called with:', { email, password: '***', providedName, role });
    setIsLoading(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 100));

      let selectedName: string | null = null;

      // If a name was explicitly provided during sign-in (e.g. biometric/full-name flows), prefer it
      try {
        if (providedName && String(providedName).trim()) {
          selectedName = String(providedName).trim();
        } else {
          const pendingName = localStorage.getItem('pending_user_name');
          const pendingEmail = localStorage.getItem('pending_user_email');
          if (pendingName && pendingName.trim() && (!pendingEmail || pendingEmail === email)) {
            selectedName = pendingName.trim();
          } else {
            const existingRaw = localStorage.getItem('user');
            if (existingRaw) {
              const existing = JSON.parse(existingRaw);
              if (existing?.email === email && existing?.name) {
                selectedName = existing.name;
              }
            }
          }
        }
      } catch {}

      const name = selectedName && selectedName.trim() ? selectedName : "";

      const normalizedRole = (role?.toLowerCase() || 'user') as 'admin' | 'user';

      const userData: User = {
        id: Math.random().toString(36).substr(2, 9),
        email,
        name,
        role: normalizedRole,
        completedAutobiography: true,
      };

      localStorage.setItem("user", JSON.stringify(userData));
      // If we used a providedName, prefer keeping the user 'name' and clear pending only if it matched
      try {
        localStorage.removeItem('pending_user_name');
        localStorage.removeItem('pending_user_email');
      } catch {}

      setUser(userData);
      setIsLoading(false);
      return true;
    } catch (error) {
      console.error('AuthContext.login: Error:', error);
      setIsLoading(false);
      return false;
    }
  };

  const signup = async (name: string, email: string, password: string): Promise<boolean> => {
    console.log('AuthContext.signup called with:', { name, email, password: '***' });
    setIsLoading(true);

    try {
      // Minimal delay for UI feedback
      await new Promise(resolve => setTimeout(resolve, 100));

      const userData: User = {
        id: Math.random().toString(36).substr(2, 9),
        email,
        name,
        completedAutobiography: true,
      };

      console.log('AuthContext.signup: Setting user data:', userData);
      localStorage.setItem("user", JSON.stringify(userData));
      setUser(userData);
      setIsLoading(false);
      console.log('AuthContext.signup: Success');
      return true;
    } catch (error) {
      console.error('AuthContext.signup: Error:', error);
      setIsLoading(false);
      return false;
    }
  };

  const logout = (reason?: string) => {
    localStorage.removeItem("user");
    localStorage.removeItem("biometric_registered");
    localStorage.removeItem("auth_token");
    localStorage.removeItem("pending_user_name");
    localStorage.removeItem("pending_user_email");

    // Clear active interview session
    localStorage.removeItem("active_interview_session_id");

    // Clear all interview-related question timestamps
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith("interview_question_served_at_")) {
        localStorage.removeItem(key);
      }
    });

    // Store logout reason if provided (e.g., "inactivity")
    if (reason) {
      localStorage.setItem("logoutReason", reason);
    }

    // Notify SignalR hook that token has been removed (connection should close)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('authTokenUpdated'));

      // Dispatch a logout event with reason so UI components can show notifications
      const logoutEvent = new CustomEvent('userLogout', {
        detail: { reason: reason || 'logout' }
      });
      window.dispatchEvent(logoutEvent);
    }
    setUser(null);
  };

  // Session expiry logic: logout after 5 minutes of inactivity
  useEffect(() => {
    if (!user) return;

    let inactivityTimer: NodeJS.Timeout;
    const INACTIVITY_LIMIT = 5 * 60 * 1000; // 5 minutes

    const resetTimer = () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        console.log("Session expired due to inactivity");
        logout("inactivity");
      }, INACTIVITY_LIMIT);
    };

    // Events that count as activity to prevent premature logout
    const activityEvents = [
      'mousedown',
      'mousemove',
      'pointermove',
      'keydown',
      'scroll',
      'wheel',
      'touchstart',
      'click'
    ];

    // Initialize timer
    resetTimer();

    // Add event listeners
    activityEvents.forEach(event => {
      window.addEventListener(event, resetTimer);
    });

    return () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      activityEvents.forEach(event => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [user]);

  // Clear all cached authentication data
  const clearAuthCache = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("biometric_registered");
    localStorage.removeItem("auth_token");
    localStorage.removeItem("pending_user_name");
    localStorage.removeItem("pending_user_email");
    sessionStorage.clear();
    setUser(null);
  };

  const updateUser = (patch: Partial<User>) => {
    setUser(prev => {
      const next = { ...(prev as User), ...patch } as User;
      try {
        localStorage.setItem('user', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Sync auth state across tabs and handle global logout events
  useEffect(() => {
    const handleSync = () => {
      const storedUser = localStorage.getItem("user");
      const reason = localStorage.getItem("logoutReason");

      if (!storedUser && user) {
        console.log("Logout detected in another tab or session expired. Reason:", reason);
        setUser(null);
      } else if (storedUser && !user) {
        try {
          setUser(JSON.parse(storedUser));
        } catch {}
      }
    };

    window.addEventListener('storage', handleSync);
    window.addEventListener('authTokenUpdated', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('authTokenUpdated', handleSync);
    };
  }, [user]);

  const authValue: AuthContextType = {
    user,
    login,
    signup,
    logout,
    clearAuthCache,
    isLoading,
    updateUser,
  };

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
};
