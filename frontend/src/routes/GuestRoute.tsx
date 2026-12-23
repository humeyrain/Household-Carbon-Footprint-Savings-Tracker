import {
  Navigate,
  Outlet,
} from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { SessionStatus } from "../components/SessionStatus";

export function GuestRoute() {
  const { status } = useAuth();

  if (status === "loading" || status === "error") {
    return <SessionStatus />;
  }

  if (status === "authenticated") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
