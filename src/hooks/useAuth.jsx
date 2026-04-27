import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient";
import { upsertUserProfile } from "../services/supabaseService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Restore existing session when the app boots.
    const initializeAuth = async () => {
      try {
        // Prevent infinite loading if Supabase request hangs in the browser.
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error("Auth initialization timed out.")), 10000);
        });

        const { data, error } = await Promise.race([supabase.auth.getSession(), timeoutPromise]);

        if (error) {
          throw error;
        }

        if (!mounted) {
          return;
        }

        setSession(data?.session ?? null);
        setUser(data?.session?.user ?? null);

        if (data?.session?.user) {
          // Do not block app load on profile upsert.
          upsertUserProfile(data.session.user).catch((profileErr) => {
            console.error("Profile upsert failed during init:", profileErr);
          });
        }
      } catch (err) {
        console.error("Auth initialization failed:", err);
        if (!mounted) {
          return;
        }
        setSession(null);
        setUser(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // React to login/logout across tabs and callbacks.
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        upsertUserProfile(nextSession.user).catch((profileErr) => {
          console.error("Profile upsert failed after auth state change:", profileErr);
        });
      }

      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin
      }
    });

    if (error) {
      throw error;
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw error;
    }
  };

  const value = useMemo(
    () => ({
      session,
      user,
      loading,
      signInWithGoogle,
      signOut
    }),
    [session, user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
