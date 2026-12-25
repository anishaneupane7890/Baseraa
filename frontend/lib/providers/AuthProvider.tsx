"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ApiError, setStoredSessionToken } from "../api/client";
import { authApi, wishlistsApi } from "../api/endpoints";
import type { SessionPublic, UserPublic } from "../types";

interface AuthContextValue {
  user: UserPublic | null;
  session: SessionPublic | null;
  loading: boolean;
  wishlistCount: number;
  refreshAuth: () => Promise<void>;
  refreshWishlistCount: () => Promise<void>;
  login: (email: string, password: string) => Promise<UserPublic>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    whatsappNumber?: string | null;
  }) => Promise<UserPublic>;
  logout: () => Promise<void>;
  toggleWishlist: (propertyId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [session, setSession] = useState<SessionPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [wishlistCount, setWishlistCount] = useState(0);

  const refreshWishlistCount = useCallback(async () => {
    try {
      const res = await wishlistsApi.list({ page: 1, pageSize: 1 });
      setWishlistCount(res.total);
    } catch {
      setWishlistCount(0);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(data.user);
      setSession(data.session);
      await refreshWishlistCount();
    } catch (err) {
      if (err instanceof ApiError && err.isUnauthorized) {
        setStoredSessionToken(null);
      }
      setUser(null);
      setSession(null);
      setWishlistCount(0);
    } finally {
      setLoading(false);
    }
  }, [refreshWishlistCount]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await authApi.me();
        if (!active) return;
        setUser(data.user);
        setSession(data.session);
        const wl = await wishlistsApi
          .list({ page: 1, pageSize: 1 })
          .catch(() => null);
        if (active) setWishlistCount(wl?.total ?? 0);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.isUnauthorized) {
          setStoredSessionToken(null);
        }
        setUser(null);
        setSession(null);
        setWishlistCount(0);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password });
      setStoredSessionToken(res.sessionToken);
      setUser(res.user);
      setSession(res.session);
      await refreshWishlistCount();
      return res.user;
    },
    [refreshWishlistCount],
  );

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      password: string;
      whatsappNumber?: string | null;
    }) => {
      const res = await authApi.register({ ...payload, createSession: true });
      if (res.sessionToken) setStoredSessionToken(res.sessionToken);
      setUser(res.user);
      setSession(res.session);
      await refreshWishlistCount();
      return res.user;
    },
    [refreshWishlistCount],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setStoredSessionToken(null);
      setUser(null);
      setSession(null);
      setWishlistCount(0);
    }
  }, []);

  const toggleWishlist = useCallback(
    async (propertyId: string) => {
      const res = await wishlistsApi.toggle(propertyId);
      setWishlistCount((prev) => (res.saved ? prev + 1 : Math.max(0, prev - 1)));
      return res.saved;
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        wishlistCount,
        refreshAuth,
        refreshWishlistCount,
        login,
        register,
        logout,
        toggleWishlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
