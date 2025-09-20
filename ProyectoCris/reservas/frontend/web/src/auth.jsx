import { createContext, useContext, useEffect, useState } from "react";
import { me, clearTokens, getAccessToken } from "./api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      if (getAccessToken()) {
        try {
          const u = await me();
          setUser(u);
        } catch {
          clearTokens();
        }
      }
      setLoading(false);
    }
    init();
  }, []);

  const logout = () => {
    clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}