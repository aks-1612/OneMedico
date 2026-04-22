import React, { createContext, useContext, useEffect, useState } from "react";
import { User, Hospital } from "@workspace/api-client-react/src/generated/api.schemas";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface AuthState {
  user: User | null;
  hospital: Hospital | null;
  hospitals: Hospital[];
  setAuth: (user: User, hospital: Hospital, hospitals: Hospital[]) => void;
  clearAuth: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const queryClient = useQueryClient();

  const { data: meData, isLoading } = useGetMe({
    query: {
      retry: false,
    },
  });

  useEffect(() => {
    if (meData) {
      setUser(meData.user);
      setHospitals(meData.hospitals);
      
      const savedHospitalId = localStorage.getItem("activeHospitalId");
      if (savedHospitalId) {
        const h = meData.hospitals.find(h => h.id === savedHospitalId);
        if (h) setHospital(h);
        else if (meData.hospitals.length > 0) setHospital(meData.hospitals[0]);
      } else if (meData.hospitals.length > 0) {
        setHospital(meData.hospitals[0]);
      }
    } else if (!isLoading) {
      setUser(null);
      setHospital(null);
      setHospitals([]);
    }
  }, [meData, isLoading]);

  const setAuth = (u: User, h: Hospital, hs: Hospital[]) => {
    setUser(u);
    setHospital(h);
    setHospitals(hs);
    localStorage.setItem("activeHospitalId", h.id);
    queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
  };

  const clearAuth = () => {
    setUser(null);
    setHospital(null);
    setHospitals([]);
    localStorage.removeItem("activeHospitalId");
    queryClient.clear();
  };

  return (
    <AuthContext.Provider value={{ user, hospital, hospitals, setAuth, clearAuth, isLoading }}>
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
