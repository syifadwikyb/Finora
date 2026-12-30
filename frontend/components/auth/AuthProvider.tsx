"use client";
import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { onAuthStateChangedListener, logout, auth } from "@/lib/firebase";
import { User } from "firebase/auth";
import { useRouter } from "next/navigation";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isLocked: boolean;
  unlock: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const IDLE_MS = 5 * 60 * 1000; // 5 minutes

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const router = useRouter();

  // Listen to Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChangedListener(async (firebaseUser) => {
      if (firebaseUser) {
        if (firebaseUser.emailVerified) {
          setUser(firebaseUser);
          setLoading(false);
        }
        // Verifikasi ulang status emailVerified di background tanpa memblokir render awal
        firebaseUser
          .reload()
          .then(async () => {
            const refreshed = auth.currentUser || firebaseUser;
            if (refreshed.emailVerified) {
              setUser(refreshed);
            } else {
              setUser(null);
              await logout();
            }
          })
          .catch((error: unknown) => {
            console.error("Failed to refresh user:", error);
            if (!firebaseUser.emailVerified) setUser(null);
          })
          .finally(() => {
            setLoading(false);
          });
      } else {
        setUser(null);
        setIsLocked(false);
        // Hapus cookie verifikasi pin saat user logout
        document.cookie = "finora_pin_verified=; path=/; max-age=0; SameSite=Lax";
        document.cookie = "finora_pin_enabled=; path=/; max-age=0; SameSite=Lax";
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  // Idle timer & background lock — lock the app if inactive or unopened for 5 min (hanya jika PIN aktif)
  useEffect(() => {
    if (!user) return;

    let timer: ReturnType<typeof setTimeout>;

    const isPinEnabled = () => {
      const pinEnabledCookie = document.cookie
        .split("; ")
        .find((row) => row.startsWith("finora_pin_enabled="))
        ?.split("=")[1];
      const pinMethod = localStorage.getItem(`finora_lock_method_${user.uid}`);
      return pinEnabledCookie === "true" || pinMethod === "pin";
    };

    const lockApp = () => {
      setIsLocked(true);
      document.cookie = "finora_pin_verified=; path=/; max-age=0; SameSite=Lax";
    };

    const updateLastActive = () => {
      localStorage.setItem(`finora_last_active_${user.uid}`, Date.now().toString());
    };

    const checkAndLockIfExpired = () => {
      if (!isPinEnabled()) return false;
      const lastActiveStr = localStorage.getItem(`finora_last_active_${user.uid}`);
      if (lastActiveStr) {
        const elapsed = Date.now() - parseInt(lastActiveStr, 10);
        if (elapsed >= IDLE_MS) {
          lockApp();
          return true;
        }
      }
      return false;
    };

    const resetTimer = () => {
      // Jika saat interaksi ternyata waktu sudah melebihi 5 menit, kunci langsung
      if (checkAndLockIfExpired()) return;

      updateLastActive();
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (isPinEnabled()) {
          lockApp();
        }
      }, IDLE_MS);
    };

    // Cek langsung saat mount/buka kembali aplikasi
    if (!checkAndLockIfExpired()) {
      resetTimer();
    }

    // Event saat user membuka kembali tab/aplikasi dari background / layar mati
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        if (!checkAndLockIfExpired()) {
          resetTimer();
        }
      } else {
        // Saat aplikasi ditinggalkan/ditutup/layar mati, simpan timestamp terakhir
        updateLastActive();
      }
    };

    const events = ["mousemove", "keydown", "click", "touchstart", "scroll"];
    events.forEach((e) => window.addEventListener(e, resetTimer, { passive: true }));
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);

    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, resetTimer));
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [user]);

  const unlock = useCallback(() => {
    setIsLocked(false);
    if (user) {
      localStorage.setItem(`finora_last_active_${user.uid}`, Date.now().toString());
    }
    document.cookie = "finora_pin_verified=true; path=/; SameSite=Lax";
  }, [user]);

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setIsLocked(false);
    document.cookie = "finora_pin_verified=; path=/; max-age=0; SameSite=Lax";
    document.cookie = "finora_pin_enabled=; path=/; max-age=0; SameSite=Lax";
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, loading, isLocked, unlock, logout: handleLogout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
