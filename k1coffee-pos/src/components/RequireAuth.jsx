import { Navigate, useLocation } from "react-router-dom";

export default function RequireAuth({ children }) {
  const loc = useLocation();
  const token = localStorage.getItem("token");

  // kalau belum login -> paksa ke /login
  if (!token) {
    return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  }

  return children;
}
