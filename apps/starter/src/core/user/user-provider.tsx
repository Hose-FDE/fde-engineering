"use client";

import { createContext, useCallback, useContext } from "react";
import type { ReactNode } from "react";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import {
  DEFAULT_USER_PROFILE,
  USER_PROFILE_STORAGE_KEY,
  USER_SESSION_STORAGE_KEY,
  parseUserProfile,
  parseUserSession,
  userProfileSchema,
} from "./user-profile";
import type { UserProfile } from "./user-profile";

type UserContextValue = {
  profile: UserProfile;
  updateProfile: (next: UserProfile) => UserProfile;
  signedIn: boolean;
  signIn: (email?: string) => void;
  signOut: () => void;
};

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useStoredValue<UserProfile>(
    USER_PROFILE_STORAGE_KEY,
    DEFAULT_USER_PROFILE,
    parseUserProfile,
  );
  const [signedIn, setSignedIn] = useStoredValue<boolean>(
    USER_SESSION_STORAGE_KEY,
    true,
    parseUserSession,
  );

  const updateProfile = useCallback(
    (next: UserProfile) => {
      const parsed = userProfileSchema.parse(next);
      setProfile(parsed);
      return parsed;
    },
    [setProfile],
  );

  const signIn = useCallback(
    (email?: string) => {
      const trimmed = email?.trim();
      if (trimmed && trimmed !== profile.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        setProfile((previous) => ({ ...previous, email: trimmed }));
      }
      setSignedIn(true);
    },
    [profile.email, setProfile, setSignedIn],
  );

  const signOut = useCallback(() => {
    setSignedIn(false);
  }, [setSignedIn]);

  return (
    <UserContext.Provider value={{ profile, updateProfile, signedIn, signIn, signOut }}>
      {children}
    </UserContext.Provider>
  );
}

export function useCurrentUser(): UserContextValue {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useCurrentUser 必须在 UserProvider 内部使用。");
  }
  return context;
}
