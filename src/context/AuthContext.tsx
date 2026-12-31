import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { User, UserRole, School, NotificationItem, AcademicSession } from '../types';
import { auth } from '../lib/firebase';
import { api, invalidateApiCache } from '../services/api';
import { firestoreSync } from '../services/firestoreService';
import { checkUserPermission } from '../utils/rbac';

interface AuthContextType {
  currentUser: User | null;
  role: UserRole;
  activeSchool: School | null;
  setActiveSchool: (school: School) => void;
  updateSchoolProfile: (data: Partial<School>) => Promise<School>;
  updateUserProfile: (data: Partial<User>) => Promise<User>;
  changePassword: (newPassword: string, oldPassword?: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<string>;
  schools: School[];
  academicSessions: AcademicSession[];
  activeSession: AcademicSession | null;
  setActiveSession: (session: AcademicSession) => void;
  switchActiveSession: (sessionId: string) => Promise<void>;
  refreshAcademicSessions: () => Promise<void>;
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  loading: boolean;
  activeModule: string;
  setActiveModule: (module: string) => void;
  login: (username?: string, password?: string) => Promise<void>;
  switchRole: (role: UserRole, username?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [activeSchool, setActiveSchool] = useState<School | null>(null);
  const [academicSessions, setAcademicSessions] = useState<AcademicSession[]>([]);
  const [activeSession, setActiveSession] = useState<AcademicSession | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeModule, setActiveModule] = useState<string>('dashboard');

  const refreshAcademicSessions = async () => {
    try {
      const sessList = await api.getAcademicSessions().catch(() => []);
      setAcademicSessions(sessList);
      const current = sessList.find((s) => s.isCurrent) || sessList[0] || null;
      setActiveSession(current);
    } catch (e) {
      console.error('Failed to load academic sessions', e);
    }
  };

  const switchActiveSession = async (sessionId: string) => {
    const updated = await api.setCurrentAcademicSession(sessionId, activeSchool?.id || 'sch-01');
    await refreshAcademicSessions();
    setActiveSession(updated);
  };

  const refreshNotifications = async () => {
    try {
      if (currentUser) {
        const notifs = await api.getNotifications(currentUser.id);
        setNotifications(notifs);
      }
    } catch (e) {
      console.error('Failed to load notifications', e);
    }
  };

  const loadSchoolContext = async (user: User | null) => {
    const [schoolList, sessList] = await Promise.all([
      api.getSchools().catch(() => []),
      api.getAcademicSessions().catch(() => [])
    ]);
    setSchools(schoolList);
    setAcademicSessions(sessList);
    const curSchool = schoolList.find((s) => s.id === (user?.schoolId || 'sch-01')) || schoolList[0] || null;
    setActiveSchool(curSchool);
    const curSession = sessList.find((s) => s.isCurrent) || sessList[0] || null;
    setActiveSession(curSession);
    if (user?.id) {
      api.getNotifications(user.id).then(setNotifications).catch(() => {});
    } else {
      setNotifications([]);
    }
  };

  const refreshUser = async () => {
    try {
      if (!auth.currentUser) {
        api.setCurrentUserProfile(null);
        setCurrentUser(null);
        await loadSchoolContext(null);
        return;
      }
      const me = await api.getMe();
      api.setCurrentUserProfile(me.user);
      setCurrentUser(me.user);
      await loadSchoolContext(me.user);
    } catch (e) {
      console.error('Failed to restore user session', e);
      api.setCurrentUserProfile(null);
      setCurrentUser(null);
      await loadSchoolContext(null);
    } finally {
      setLoading(false);
    }
  };

  const updateSchoolProfile = async (data: Partial<School>): Promise<School> => {
    if (!activeSchool) throw new Error('No active school found');
    const updated = await api.saveSchool({ ...activeSchool, ...data });
    setActiveSchool(updated);
    setSchools((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    return updated;
  };

  const updateUserProfile = async (data: Partial<User>): Promise<User> => {
    if (!currentUser) throw new Error('No user is currently authenticated');
    const updated = await api.updateUser(currentUser.id, data);
    api.setCurrentUserProfile(updated);
    setCurrentUser(updated);
    return updated;
  };

  const changePassword = async (newPassword: string, oldPassword?: string): Promise<boolean> => {
    if (!currentUser) throw new Error('No user is currently authenticated');
    const res = await api.changeUserPassword(currentUser.id, { newPassword, oldPassword });
    return res.success;
  };

  const sendPasswordReset = async (email: string): Promise<string> => {
    const res = await api.sendPasswordReset(email);
    return res.message;
  };

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      try {
        if (!fbUser) {
          api.setCurrentUserProfile(null);
          setCurrentUser(null);
          await loadSchoolContext(null);
        } else {
          const me = await api.getMe();
          api.setCurrentUserProfile(me.user);
          setCurrentUser(me.user);
          await loadSchoolContext(me.user);
        }
      } catch (err) {
        console.error('Auth state sync error:', err);
        api.setCurrentUserProfile(null);
        setCurrentUser(null);
        await loadSchoolContext(null);
      } finally {
        setLoading(false);
      }
    });

    const unsubProfile = firestoreSync.subscribeSchoolProfile((liveProfile) => {
      setActiveSchool((prev) => {
        if (!prev) return liveProfile as School;
        return { ...prev, ...liveProfile, id: prev.id } as School;
      });
    });

    return () => {
      unsubAuth();
      unsubProfile();
    };
  }, []);

  const login = async (username: string = '', password?: string) => {
    setLoading(true);
    try {
      const res = await api.login(username, password);
      api.setCurrentUserProfile(res.user);
      setCurrentUser(res.user);
      await loadSchoolContext(res.user);
      setActiveModule('dashboard');
    } finally {
      setLoading(false);
    }
  };

  const switchRole = async (role: UserRole, username?: string) => {
    await api.switchDemo(role, username);
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch (e) {
      console.error('Sign out error:', e);
    }
    invalidateApiCache();
    setCurrentUser(null);
    setNotifications([]);
    setActiveModule('dashboard');
  };

  const hasPermission = (permission: string): boolean => {
    if (!currentUser) return false;
    return checkUserPermission(currentUser, permission);
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role: currentUser?.role || 'student',
        activeSchool,
        setActiveSchool,
        updateSchoolProfile,
        updateUserProfile,
        changePassword,
        sendPasswordReset,
        schools,
        academicSessions,
        activeSession,
        setActiveSession,
        switchActiveSession,
        refreshAcademicSessions,
        notifications,
        unreadNotificationsCount,
        loading,
        activeModule,
        setActiveModule,
        login,
        switchRole,
        logout,
        refreshUser,
        refreshNotifications,
        hasPermission
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
