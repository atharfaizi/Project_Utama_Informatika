import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";

const TITLE = {
  "/dashboard": { title: "Dashboard", hint: "Ringkasan performa & aktivitas hari ini" },
  "/menu": { title: "Menu", hint: "Kelola produk & harga dengan cepat" },
  "/orders": { title: "Orders", hint: "Pantau pesanan masuk dan statusnya" },
  "/reports": { title: "Reports", hint: "Laporan penjualan & rekap transaksi" },
};

export default function AdminLayout() {
  const nav = useNavigate();
  const loc = useLocation();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const meta = TITLE[loc.pathname] || { title: "K1 Coffee Admin", hint: "Panel Admin" };

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    nav("/login", { replace: true });
  }

  return (
    <div className="adminShell">
      <aside className="sidebar">
        <div className="sidebarCard">
          <div className="brand">
            <div className="logoMark">K1</div>
            <div>
              <div className="brandTitle">K1 Coffee</div>
              <div className="brandSub">POS • Admin Panel</div>
            </div>
          </div>

          <div className="sidebarDivider" />

          <nav className="nav">
            <NavLink to="/dashboard" className={({ isActive }) => `navItem ${isActive ? "active" : ""}`}>
              <i className="fa-solid fa-chart-line" />
              <span>Dashboard</span>
            </NavLink>

            <NavLink to="/menu" className={({ isActive }) => `navItem ${isActive ? "active" : ""}`}>
              <i className="fa-solid fa-mug-hot" />
              <span>Menu</span>
            </NavLink>

            <NavLink to="/orders" className={({ isActive }) => `navItem ${isActive ? "active" : ""}`}>
              <i className="fa-solid fa-receipt" />
              <span>Orders</span>
            </NavLink>

            <NavLink to="/reports" className={({ isActive }) => `navItem ${isActive ? "active" : ""}`}>
              <i className="fa-solid fa-file-invoice-dollar" />
              <span>Reports</span>
            </NavLink>
          </nav>

          <div className="sideFooter">
            <div className="userChip">
              <div className="userMeta">
                <b>{user.email || "admin@k1coffee.com"}</b>
                <span>{user.role || "admin"}</span>
              </div>
              <div className="pill" title="Status">
                <i className="fa-solid fa-circle" style={{ fontSize: 10 }} />{" "}
                <span style={{ marginLeft: 6, fontSize: 12, color: "var(--muted)" }}>Online</span>
              </div>
            </div>

            <button className="logoutBtn" onClick={logout}>
              <i className="fa-solid fa-right-from-bracket" /> Logout
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <div className="mainCard">
          <header className="topbar">
            <div>
              <h1 className="pageTitle">{meta.title}</h1>
              <p className="pageHint">{meta.hint}</p>
            </div>

            <div className="topActions">
              <div className="search">
                <i className="fa-solid fa-magnifying-glass" style={{ color: "var(--muted)" }} />
                <input placeholder="Cari menu / order..." />
              </div>
              <div className="pill" title="Notifikasi">
                <i className="fa-regular fa-bell" />
              </div>
            </div>
          </header>

          <section className="content">
            <Outlet />
          </section>
        </div>
      </main>
    </div>
  );
}
