import { createContext, useContext, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";

// undefined means storage restoration is still in progress; null means signed out.
export const AuthSessionContext = createContext<string | null | undefined>(undefined);

export function signedInDestination(userId: string | null | undefined) {
  return userId ? "/dashboard" as const : null;
}

export function useSignedInRedirect() {
  const userId = useContext(AuthSessionContext);
  const navigate = useNavigate();
  useEffect(() => {
    const destination = signedInDestination(userId);
    if (destination) void navigate({ to: destination, replace: true });
  }, [userId, navigate]);
  return userId;
}