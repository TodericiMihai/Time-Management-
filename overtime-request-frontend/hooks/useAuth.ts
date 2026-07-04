import { useMsal } from "@azure/msal-react";
import { loginRequest, apiRequest } from "@/lib/authConfig";
import { InteractionRequiredAuthError } from "@azure/msal-browser";

export const useAuth = () => {
  const { instance, accounts } = useMsal();

  const login = async () => {
    await instance.loginPopup(loginRequest);
  };

  const logout = () => {
    instance.logoutPopup();
  };

  const getAccessToken = async () => {
    const account = accounts[0];
    if (!account) return null;

    try {
      const response = await instance.acquireTokenSilent({
        ...apiRequest,
        account,
      });
      return response.accessToken;
    } catch (error) {
      if (error instanceof InteractionRequiredAuthError) {
        const response = await instance.acquireTokenPopup(apiRequest);
        return response.accessToken;
      }
      throw error;
    }
  };

  const getUser = () => {
    return accounts[0] || null;
  };

  return {
    login,
    logout,
    getAccessToken,
    getUser,
    isAuthenticated: accounts.length > 0,
  };
};
