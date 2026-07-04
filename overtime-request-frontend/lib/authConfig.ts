import { Configuration, PopupRequest, RedirectRequest } from "@azure/msal-browser";

// MSAL Configuration
export const msalConfig: Configuration = {
  auth: {
    clientId: process.env.NEXT_PUBLIC_AZURE_CLIENT_ID || "",
    authority: `https://login.microsoftonline.com/${process.env.NEXT_PUBLIC_AZURE_TENANT_ID}`,
    redirectUri: process.env.NEXT_PUBLIC_REDIRECT_URI || "http://localhost:3000",
    postLogoutRedirectUri: process.env.NEXT_PUBLIC_POST_LOGOUT_REDIRECT_URI || "http://localhost:3000",
    navigateToLoginRequestUrl: true,
  },
  cache: {
    cacheLocation: "sessionStorage", // Use sessionStorage for security (cleared on tab close)
    storeAuthStateInCookie: false, // Set to true if you have issues on IE11 or Edge
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) return;
        switch (level) {
          case 0: // Error
            console.error(message);
            break;
          case 1: // Warning
            console.warn(message);
            break;
          case 2: // Info
            console.info(message);
            break;
          case 3: // Verbose
            console.debug(message);
            break;
        }
      },
      logLevel: process.env.NODE_ENV === "development" ? 3 : 1, // Verbose in dev, Warning in prod
      piiLoggingEnabled: false,
    },
  },
};

// Scopes for login (OpenID Connect + User.Read)
export const loginRequest: PopupRequest & RedirectRequest = {
  scopes: ["openid", "profile", "email", "User.Read"],
  prompt: "select_account", // Always show account picker
};

// Scopes for calling the backend API
export const apiRequest = {
  scopes: [process.env.NEXT_PUBLIC_API_SCOPE || ""],
};

// Helper to validate configuration
export function validateMsalConfig(): void {
  // Skip validation in dev mode or if running on server (during build)
  if (process.env.NEXT_PUBLIC_DEV_MODE === "true" || typeof window === "undefined") {
    return;
  }

  const errors: string[] = [];

  if (!msalConfig.auth.clientId) {
    errors.push("NEXT_PUBLIC_AZURE_CLIENT_ID is not set");
  }
  if (!msalConfig.auth.authority || msalConfig.auth.authority.includes("undefined")) {
    errors.push("NEXT_PUBLIC_AZURE_TENANT_ID is not set");
  }
  if (!apiRequest.scopes[0]) {
    errors.push("NEXT_PUBLIC_API_SCOPE is not set");
  }

  if (errors.length > 0) {
    throw new Error(`MSAL configuration is invalid:\n${errors.join("\n")}`);
  }
}
