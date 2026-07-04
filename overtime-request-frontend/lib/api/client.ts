import { getMsalInstance } from "../msalInstance";
import { apiRequest } from "../authConfig";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: any
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function getAccessToken(): Promise<string | null> {
  const msalInstance = getMsalInstance();
  const accounts = msalInstance.getAllAccounts();

  if (accounts.length === 0) {
    return null;
  }

  try {
    const response = await msalInstance.acquireTokenSilent({
      ...apiRequest,
      account: accounts[0],
    });
    return response.accessToken;
  } catch {
    return null;
  }
}

async function fetchWithAuth(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await getAccessToken();

  if (!token) {
    throw new ApiError(401, "Not authenticated");
  }

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      response.status,
      errorData.message || `HTTP ${response.status}`,
      errorData
    );
  }

  return response;
}

export const apiClient = {
  get: async <T>(endpoint: string, options?: RequestInit): Promise<T> => {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`, options);
    return response.json();
  },

  post: async <T>(endpoint: string, data: any, options?: RequestInit): Promise<T> => {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      body: JSON.stringify(data),
      ...options,
    });
    if (response.status === 204) {
      return undefined as T;
    }
    return response.json();
  },

  put: async <T>(endpoint: string, data: any, options?: RequestInit): Promise<T> => {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`, {
      method: "PUT",
      body: JSON.stringify(data),
      ...options,
    });
    return response.json();
  },

  delete: async <T>(endpoint: string): Promise<T> => {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`, {
      method: "DELETE",
    });
    if (response.status === 204) {
      return undefined as T;
    }
    return response.json();
  },

  getBlob: async (endpoint: string): Promise<Blob> => {
    const response = await fetchWithAuth(`${API_BASE_URL}${endpoint}`);
    return response.blob();
  },
};
