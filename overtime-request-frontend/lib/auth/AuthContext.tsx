"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AuthenticationResult,
  EventType,
  EventMessage,
  InteractionStatus,
} from "@azure/msal-browser";
import { useMsal, useIsAuthenticated } from "@azure/msal-react";
import { apiRequest } from "../authConfig";

interface User {
  id: number;
  entraObjectId: string;
  upn: string;
  displayName: string;
  role: "User" | "PM" | "GM" | "Admin";
  isActive: boolean;
  canAccessStatistics: boolean;
  canFinalApproveOvertime: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { instance, accounts, inProgress } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user profile from backend
  const fetchUserProfile = async (accessToken: string): Promise<User | null> => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch user profile: ${response.status}`);
      }

      const userData = await response.json();
      return userData;
    } catch (err) {
      throw err;
    }
  };

  // Get access token for API calls
  const getAccessToken = async (): Promise<string | null> => {
    if (!isAuthenticated || accounts.length === 0) {
      return null;
    }

    try {
      const response = await instance.acquireTokenSilent({
        ...apiRequest,
        account: accounts[0],
      });
      return response.accessToken;
    } catch {
      // Fallback to interactive authentication
      try {
        const response = await instance.acquireTokenPopup(apiRequest);
        return response.accessToken;
      } catch {
        return null;
      }
    }
  };

  // Login handler
  const login = async () => {
    try {
      setLoading(true);
      setError(null);
      await instance.loginRedirect(apiRequest);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setLoading(false);
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      setUser(null);
      await instance.logoutRedirect({
        account: accounts[0],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logout failed");
    }
  };

  // Initialize user on mount or auth state change
  useEffect(() => {
    const initializeUser = async () => {
      if (inProgress !== InteractionStatus.None) {
        return; // Wait for MSAL interaction to complete
      }

      if (isAuthenticated && accounts.length > 0) {
        try {
          const token = await getAccessToken();
          if (token) {
            const userProfile = await fetchUserProfile(token);
            setUser(userProfile);
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed to load user");
        }
      } else {
        setUser(null);
      }

      setLoading(false);
    };

    initializeUser();
  }, [isAuthenticated, accounts, inProgress]);

  // Listen for login success events
  useEffect(() => {
    const callbackId = instance.addEventCallback((event: EventMessage) => {
      if (event.eventType === EventType.LOGIN_SUCCESS && event.payload) {
        const payload = event.payload as AuthenticationResult;
        instance.setActiveAccount(payload.account);
      }
    });

    return () => {
      if (callbackId) {
        instance.removeEventCallback(callbackId);
      }
    };
  }, [instance]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        login,
        logout,
        getAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
