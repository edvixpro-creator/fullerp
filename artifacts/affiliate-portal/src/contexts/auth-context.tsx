import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { getAffToken, setAffToken, clearAffToken } from "@/lib/affiliate-auth";

interface AuthState {
  token: string | null;
  isLoaded: boolean;
  isLoggedIn: boolean;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState>({
  token: null, isLoaded: false, isLoggedIn: false,
  login: () => {}, logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setTokenState(getAffToken());
    setIsLoaded(true);
  }, []);

  function login(t: string) {
    setAffToken(t);
    setTokenState(t);
  }

  function logout() {
    clearAffToken();
    setTokenState(null);
  }

  return (
    <AuthContext.Provider value={{ token, isLoaded, isLoggedIn: !!token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAffiliateAuth() {
  return useContext(AuthContext);
}
