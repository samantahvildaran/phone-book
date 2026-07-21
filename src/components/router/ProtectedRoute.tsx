import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getStoredToken } from "../../lib/utils";

export default function ProtectedRoute() {
  const location = useLocation();
  const token = getStoredToken();

  if (!token) {
    return <Navigate to="/auth/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
