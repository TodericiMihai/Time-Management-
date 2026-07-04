"use client";

import { PublicClientApplication } from "@azure/msal-browser";
import { msalConfig, validateMsalConfig } from "./authConfig";

let msalInstance: PublicClientApplication | null = null;
let initPromise: Promise<void> | null = null;

/**
 * Gets the singleton MSAL instance
 * Creates it on first call
 */
export function getMsalInstance(): PublicClientApplication {
  if (!msalInstance) {
    // Validate config before creating instance
    validateMsalConfig();

    msalInstance = new PublicClientApplication(msalConfig);

    // Initialize MSAL instance and handle redirect promise
    initPromise = msalInstance.initialize().then(async () => {
      // Handle redirect promise to process authentication responses
      try {
        const response = await msalInstance!.handleRedirectPromise();
        if (response) {
          // Set the active account after successful login
          msalInstance!.setActiveAccount(response.account);
        }
      } catch {
        // Error handling redirect - user may need to re-authenticate
      }
    }).catch(() => {
      // MSAL initialization failed - will be handled by auth flow
    });
  }

  return msalInstance;
}

/**
 * Wait for MSAL to be fully initialized
 */
export async function waitForMsalInit(): Promise<void> {
  if (initPromise) {
    await initPromise;
  }
}
