// Authentication state and the signed-in user's profile.

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "firebase/auth";
import {
  DEFAULT_YEARLY_GOAL,
  listenToAuthChanges,
  listenToUserProfile,
  loginUser,
  logoutUser,
  registerUser,
  resetUserPassword,
  updateUserProfileDoc,
  type UserProfileData,
} from "../services/firebase/authService";

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  profile: UserProfileData | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<UserProfileData>) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfileData | null>(null);

  useEffect(() => {
    const unsubAuth = listenToAuthChanges((currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);

      if (!currentUser) {
        setProfile(null);
      }
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    if (!user?.uid) return;

    const unsubUser = listenToUserProfile(user.uid, (data) => {
      if (data) {
        setProfile({
          name: data.name || user.displayName || "Reader",
          email: data.email || user.email || "",
          yearlyGoal: Number(data.yearlyGoal) || DEFAULT_YEARLY_GOAL,
        });
      } else {
        setProfile({
          name: user.displayName || "Reader",
          email: user.email || "",
          yearlyGoal: DEFAULT_YEARLY_GOAL,
        });
      }
    });

    return () => unsubUser();
  }, [user?.uid, user?.displayName, user?.email]);

  const login = async (email: string, password: string) => {
    await loginUser(email, password);
  };

  const register = async (name: string, email: string, password: string) => {
    await registerUser(name, email, password);
  };

  const resetPassword = async (email: string) => {
    await resetUserPassword(email);
  };

  const logout = async () => {
    await logoutUser();
  };

  const updateUserProfile = async (updates: Partial<UserProfileData>) => {
    if (!user?.uid) return;
    await updateUserProfileDoc(user.uid, updates);
  };

  const value = useMemo(
    () => ({
      user,
      authLoading,
      profile,
      login,
      register,
      resetPassword,
      logout,
      updateUserProfile,
    }),
    [user, authLoading, profile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
