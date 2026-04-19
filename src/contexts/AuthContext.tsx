"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

interface User {
  id: string;
  name: string;
  email: string;
  age?: number;
  gender?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (data: { 
    name: string; 
    email: string; 
    password: string; 
    dateOfBirth: string;
    age: number; 
    gender: string;
    heightCm: string;
    weightKg: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [mounted, setMounted] = useState(false);
  const [supabase] = useState(() => {
    try {
      return createClient();
    } catch (error) {
      console.error('Failed to create Supabase client:', error);
      return null;
    }
  });

  const login = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { success: false, error: 'Supabase client not initialized. Please check your configuration.' };
    }
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data.user) {
        // Get user profile from database or create basic user object
        const userData: User = {
          id: data.user.id,
          name: data.user.user_metadata?.name || email.split('@')[0],
          email: data.user.email!,
          age: data.user.user_metadata?.age,
          gender: data.user.user_metadata?.gender,
        };
        setUser(userData);
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: 'An unexpected error occurred' };
    }
  }, [supabase]);

  const signup = useCallback(async (data: { 
    name: string; 
    email: string; 
    password: string; 
    dateOfBirth: string;
    age: number; 
    gender: string;
    heightCm: string;
    weightKg: string;
  }) => {
    if (!supabase) {
      return { success: false, error: 'Supabase client not initialized. Please check your configuration.' };
    }
    
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            name: data.name,
            date_of_birth: data.dateOfBirth,
            age: data.age,
            gender: data.gender,
            height_cm: parseFloat(data.heightCm) || null,
            weight_kg: parseFloat(data.weightKg) || null,
          },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (authData.user) {
        // User is automatically logged in after signup
        const userData: User = {
          id: authData.user.id,
          name: data.name,
          email: data.email,
          age: data.age,
          gender: data.gender,
        };
        setUser(userData);
        return { success: true };
      }

      return { success: false, error: 'Failed to create user' };
    } catch (error) {
      return { success: false, error: 'An unexpected error occurred' };
    }
  }, [supabase]);

  const logout = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) {
      setMounted(true);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const userData: User = {
          id: session.user.id,
          name: session.user.user_metadata?.name || session.user.email!.split('@')[0],
          email: session.user.email!,
          age: session.user.user_metadata?.age,
          gender: session.user.user_metadata?.gender,
        };
        setUser(userData);
      }
      setMounted(true);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const userData: User = {
          id: session.user.id,
          name: session.user.user_metadata?.name || session.user.email!.split('@')[0],
          email: session.user.email!,
          age: session.user.user_metadata?.age,
          gender: session.user.user_metadata?.gender,
        };
        setUser(userData);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  // Always provide the context, even before mounted
  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
