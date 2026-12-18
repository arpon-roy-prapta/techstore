"use client";

// Keeps track of who is logged in, for the whole website.
//
//   const { user, loading, login, logout } = useAuth();
//
// On page load it asks the API "who am I?" (GET /api/auth/me). The login
// cookie itself is httpOnly, so JavaScript never sees the token.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/lib/types";

type RegisterData = { name: string; email: string; password: string; phone?: string };

type AuthContextValue = {
  user: User | null;
  loading: boolean; // true until we know whether someone is logged in
  cartCount: number;
  login: (email: string, password: string) => Promise<User>;
  register: (data: RegisterData) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Asks the API who is logged in; null means "nobody"
async function fetchMe(): Promise<User | null> {
  try {
    const { user } = await api<{ user: User }>("/auth/me");
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

async function fetchCartCount(user: User | null): Promise<number> {
  if (!user || user.role === "ADMIN") return 0;
  try {
    const { count } = await api<{ count: number }>("/cart/count");
    return count;
  } catch {
    return 0; // the badge is not important enough to show an error
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  // Saves the user and loads their cart badge
  const applyUser = useCallback(async (next: User | null) => {
    setUser(next);
    setCartCount(await fetchCartCount(next));
  }, []);

  // Runs once when the website opens
  useEffect(() => {
    fetchMe()
      .catch(() => null)
      .then(applyUser)
      .finally(() => setLoading(false));
  }, [applyUser]);

  const value: AuthContextValue = {
    user,
    loading,
    cartCount,
    async login(email, password) {
      const { user } = await api<{ user: User }>("/auth/login", { method: "POST", body: { email, password } });
      await applyUser(user);
      return user;
    },
    async register(data) {
      const { user } = await api<{ user: User }>("/auth/register", { method: "POST", body: data });
      await applyUser(user);
      return user;
    },
    async logout() {
      await api("/auth/logout", { method: "POST" }).catch(() => undefined);
      await applyUser(null);
    },
    async refreshUser() {
      await applyUser(await fetchMe().catch(() => null));
    },
    async refreshCart() {
      setCartCount(await fetchCartCount(user));
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

// Where each role lands after logging in
export function homeForRole(user: User): string {
  if (user.role === "ADMIN") return "/admin";
  if (user.role === "SELLER") return "/seller";
  return "/";
}
