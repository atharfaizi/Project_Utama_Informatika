import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../services/api";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@k1coffee.com");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // ✅ kalau sudah ada token, langsung ke dashboard
  useEffect(() => {
    const t = localStorage.getItem("token");
    if (t) nav("/dashboard", { replace: true });
  }, [nav]);

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const res = await authApi.login({ email, password });
      localStorage.setItem("token", res.token);
      localStorage.setItem("user", JSON.stringify(res.user || {}));
      nav("/dashboard", { replace: true });
    } catch (e2) {
      setErr(e2.message || "Login gagal");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <form onSubmit={onSubmit} style={{ width: 360, padding: 20, border: "1px solid #ddd", borderRadius: 12 }}>
        <h2 style={{ margin: 0, marginBottom: 6 }}>Admin Login</h2>
        <p style={{ marginTop: 0, color: "#666" }}>K1 Coffee • Web Admin</p>

        <label>Email</label>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: 10, marginTop: 6, marginBottom: 12 }}
          placeholder="admin@k1coffee.com"
          autoComplete="username"
        />

        <label>Password</label>
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: 10, marginTop: 6, marginBottom: 12 }}
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
        />

        {err && (
          <div style={{ background: "#fee2e2", color: "#991b1b", padding: 10, borderRadius: 8, marginBottom: 12 }}>
            {err}
          </div>
        )}

        <button
          disabled={loading}
          style={{ width: "100%", padding: 12, borderRadius: 10, border: 0, cursor: "pointer" }}
          type="submit"
        >
          {loading ? "Memproses..." : "Login"}
        </button>

        <div style={{ marginTop: 10, fontSize: 12, color: "#888" }}>
          Gunakan akun admin untuk mengakses dashboard & pengelolaan data.
        </div>
      </form>
    </div>
  );
}
