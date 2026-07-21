import { Navigate, Outlet } from "react-router-dom";
import { getStoredToken } from "../../lib/utils";

export default function GuestRoute() {
  const token = getStoredToken();

  if (token) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
