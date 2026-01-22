import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import OrdersPage from "./pages/OrdersPage";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import MenuPage from "./pages/MenuPage";
import ReportsPage from "./pages/ReportsPage";

import RequireAuth from "./components/RequireAuth";
import AdminLayout from "./layouts/AdminLayout";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          element={
            <RequireAuth>
              <AdminLayout />
            </RequireAuth>
          }
        >
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/reports" element={<ReportsPage />} />
        </Route>

        {/* ✅ kalau path salah, arahkan ke "/" (nanti RequireAuth yang jaga) */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
