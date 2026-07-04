"use client";

import { MsalProvider } from "@azure/msal-react";
import { getMsalInstance } from "@/lib/msalInstance";
import { AuthProvider } from "@/lib/auth/AuthContext";
import { ThemeProvider } from "@/lib/theme/ThemeContext";
import { ReactNode } from 'react';

export default function ClientProviders({
  children,
}: {
  children: ReactNode;
}) {
  const msalInstance = getMsalInstance();

  return (
    <MsalProvider instance={msalInstance}>
      <AuthProvider>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </AuthProvider>
    </MsalProvider>
  );
}
