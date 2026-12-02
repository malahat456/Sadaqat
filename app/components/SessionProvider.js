"use client";

import { createContext, useContext, useState, useEffect } from "react";

const SessionContext = createContext({
  user: null,
  sessionChecked: false,
  login: () => {},
  logout: () => {},
});

export const useSession = () => useContext(SessionContext);

export default function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  // Fetch session once on mount — keeps layout static (no server-side cookies read)
  useEffect(() => {
    fetch("/api/auth/session")
      .then(r => r.json())
      .then(data => { if (data.authenticated && data.user) setUser(data.user); })
      .catch(() => {})
      .finally(() => setSessionChecked(true));
  }, []);

  const login = (userData) => {
    setUser(userData);
    setSessionChecked(true);
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <SessionContext.Provider value={{ user, sessionChecked, login, logout }}>
      {children}
    </SessionContext.Provider>
  );
}
