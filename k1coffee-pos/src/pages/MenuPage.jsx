import { useEffect, useMemo, useState } from "react";
import { menuApi } from "../services/api";

const emptyForm = {
  name: "",
  category: "coffee",
  price: "",
  description: "",
  imageUrl: "",
  isActive: true,
};

function rupiah(n) {
  return Number(n || 0).toLocaleString("id-ID");
}

function getId(it) {
  return it?._id || it?.id;
}
function getActive(it) {
  return it?.isActive ?? it?.isAvailable ?? it?.active ?? true;
}

export default function Menu() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");

  const [mode, setMode] = useState("create");
  const [form, setForm] = useState(emptyForm);
  const [selectedId, setSelectedId] = useState(null);

  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    setErr("");
    setMsg("");
    setLoading(true);
    try {
      const data = await menuApi.list();
      const list = Array.isArray(data) ? data : data?.data || data?.items || [];
      setItems(list);
    } catch (e) {
      setErr(e?.message || "Gagal memuat menu");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const key = q.trim().toLowerCase();
    return items.filter((it) => {
      const name = String(it.name || it.title || "").toLowerCase();
      const category = String(it.category || "").toLowerCase();
      const okQ = !key || name.includes(key) || category.includes(key);
      const okCat = cat === "all" ? true : category === cat;
      return okQ && okCat;
    });
  }, [items, q, cat]);

  function resetForm() {
    setMode("create");
    setSelectedId(null);
    setForm(emptyForm);
    setMsg("");
    setErr("");
  }

  function pickEdit(it) {
    setMode("edit");
    setSelectedId(getId(it));
    setForm({
      name: it.name ?? it.title ?? "",
      category: (it.category || "coffee").toLowerCase(),
      price: String(it.price ?? ""),
      description: it.description ?? "",
      imageUrl: it.imageUrl ?? it.image ?? "",
      isActive: getActive(it),
    });
    setMsg("");
    setErr("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    setMsg("");

    const name = form.name.trim();
    const price = Number(String(form.price).replace(/[^\d]/g, ""));
    if (!name) return setErr("Nama menu wajib diisi");
    if (!price || price <= 0) return setErr("Harga wajib diisi (angka > 0)");

    const payload = {
      name,
      category: form.category,
      price,
      description: form.description?.trim() || "",
      imageUrl: form.imageUrl?.trim() || "",
      isActive: !!form.isActive,
    };

    try {
      if (mode === "create") {
        await menuApi.create(payload);
        setMsg("✅ Menu berhasil ditambahkan");
      } else {
        await menuApi.update(selectedId, payload);
        setMsg("✅ Menu berhasil diupdate");
      }
      resetForm();
      await load();
    } catch (e2) {
      setErr(e2?.message || "Gagal menyimpan menu");
    }
  }

  async function onDelete(it) {
    const id = getId(it);
    const ok = confirm(`Hapus menu: ${it.name || it.title}?`);
    if (!ok) return;

    setErr("");
    setMsg("");
    try {
      await menuApi.remove(id);
      setMsg("✅ Menu berhasil dihapus");
      await load();
    } catch (e2) {
      setErr(e2?.message || "Gagal menghapus menu");
    }
  }

  async function onToggleActive(it) {
    const id = getId(it);
    const current = getActive(it);
    const next = !current;

    // optimistic
    setItems((prev) => prev.map((x) => (getId(x) === id ? { ...x, isActive: next } : x)));
    setErr("");
    setMsg("");

    try {
      const updated = await menuApi.setAvailability(id, next);
      const doc = updated?.data || updated;
      setItems((prev) => prev.map((x) => (getId(x) === id ? { ...x, ...doc } : x)));
      setMsg(next ? "✅ Menu READY" : "✅ Menu SOLD OUT");
    } catch (e) {
      // rollback
      setItems((prev) => prev.map((x) => (getId(x) === id ? { ...x, isActive: current } : x)));
      setErr(e?.message || "Gagal ubah status menu");
    }
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {/* FORM */}
      <div style={cardWrap}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{mode === "create" ? "Tambah Menu" : "Edit Menu"}</div>
            <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12 }}>Simpan data menu lewat API backend</div>
          </div>
          {mode === "edit" && (
            <button onClick={resetForm} style={btnGhost}>
              Batal Edit
            </button>
          )}
        </div>

        <div style={{ height: 10 }} />

        {err && <div style={alertErr}>{err}</div>}
        {msg && <div style={alertOk}>{msg}</div>}

        <form onSubmit={onSubmit} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div style={{ display: "grid", gap: 6 }}>
            <label>Nama Menu</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} style={inputStyle} />
          </div>

          <div style={{ display: "grid", gap: 6 }}>
            <label>Kategori</label>
            <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} style={inputStyle}>
              <option value="coffee">coffee</option>
              <option value="milkbased">milkbased</option>
              <option value="mocktail">mocktail</option>
              <option value="tea">tea</option>
              <option value="snack">snack</option>
            </select>
          </div>

          <div style={{ display: "grid", gap: 6 }}>
            <label>Harga (Rp)</label>
            <input value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} style={inputStyle} />
          </div>

          <div style={{ display: "grid", gap: 6 }}>
            <label>Image URL</label>
            <input value={form.imageUrl} onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))} style={inputStyle} />
          </div>

          <div style={{ display: "grid", gap: 6, gridColumn: "1 / -1" }}>
            <label>Deskripsi</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              style={{ ...inputStyle, minHeight: 70, resize: "vertical" }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <input type="checkbox" checked={!!form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} />
            <span style={{ color: "rgba(232,232,234,.75)" }}>Aktif (READY)</span>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" onClick={resetForm} style={btnGhost}>
              Reset
            </button>
            <button type="submit" style={btnPrimary}>
              {mode === "create" ? "Simpan" : "Update"}
            </button>
          </div>
        </form>
      </div>

      {/* LIST */}
      <div style={cardWrap}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Daftar Menu</div>
            <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12 }}>Total: {filtered.length} item</div>
          </div>
          <button onClick={load} style={btnGhost}>
            Refresh
          </button>
        </div>

        <div style={{ height: 12 }} />

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari..." style={{ ...inputStyle, maxWidth: 260 }} />
          <select value={cat} onChange={(e) => setCat(e.target.value)} style={{ ...inputStyle, maxWidth: 200 }}>
            <option value="all">Semua kategori</option>
            <option value="coffee">coffee</option>
            <option value="milkbased">milkbased</option>
            <option value="mocktail">mocktail</option>
            <option value="tea">tea</option>
            <option value="snack">snack</option>
          </select>
        </div>

        <div style={{ height: 12 }} />

        {loading ? (
          <div style={{ color: "rgba(232,232,234,.65)" }}>Memuat...</div>
        ) : filtered.length === 0 ? (
          <div style={{ color: "rgba(232,232,234,.65)" }}>Belum ada menu.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
                  <th style={th}>Nama</th>
                  <th style={th}>Kategori</th>
                  <th style={th}>Harga</th>
                  <th style={th}>Status</th>
                  <th style={th}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((it) => {
                  const active = getActive(it);
                  return (
                    <tr key={getId(it)} style={{ borderBottom: "1px solid rgba(255,255,255,.06)" }}>
                      <td style={td}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ fontWeight: 600 }}>{it.name || it.title}</div>
                          <span
                            style={{
                              fontSize: 11,
                              padding: "4px 10px",
                              borderRadius: 999,
                              background: active ? "rgba(34,197,94,.15)" : "rgba(148,163,184,.12)",
                              border: "1px solid rgba(255,255,255,.10)",
                              color: active ? "rgba(187,247,208,1)" : "rgba(226,232,240,1)",
                              fontWeight: 800,
                            }}
                          >
                            {active ? "READY" : "SOLD"}
                          </span>
                        </div>
                        {it.description ? <div style={{ color: "rgba(232,232,234,.6)", fontSize: 12 }}>{it.description}</div> : null}
                      </td>
                      <td style={td}>{it.category || "-"}</td>
                      <td style={td}>Rp {rupiah(it.price)}</td>
                      <td style={td}>{active ? "Aktif" : "Nonaktif"}</td>
                      <td style={td}>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button onClick={() => pickEdit(it)} style={btnSmall}>Edit</button>

                          {/* ✅ Toggle di sebelah Hapus */}
                          <button
                            onClick={() => onToggleActive(it)}
                            style={{
                              ...btnSmall,
                              border: active ? "1px solid rgba(234,179,8,.25)" : "1px solid rgba(34,197,94,.25)",
                              background: active ? "rgba(234,179,8,.12)" : "rgba(34,197,94,.12)",
                            }}
                            title={active ? "Klik untuk SOLD" : "Klik untuk READY"}
                          >
                            {active ? "Sold" : "Ready"}
                          </button>

                          <button onClick={() => onDelete(it)} style={btnSmallDanger}>Hapus</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12 }}>
        Mobile: jika <b>isActive=false</b> (SOLD), menu akan abu-abu dan menampilkan pesan "Menu belum tersedia".
      </div>
    </div>
  );
}

const cardWrap = {
  border: "1px solid rgba(255,255,255,.08)",
  background: "rgba(255,255,255,.03)",
  borderRadius: 18,
  padding: 14,
};

const inputStyle = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  color: "#e8e8ea",
  outline: "none",
};

const th = { padding: "10px 8px", color: "rgba(232,232,234,.65)", fontWeight: 600, fontSize: 12 };
const td = { padding: "12px 8px", verticalAlign: "top" };

const btnPrimary = {
  padding: "10px 14px",
  borderRadius: 12,
  border: "1px solid rgba(202,165,122,.25)",
  background: "linear-gradient(135deg, rgba(139,94,60,.45), rgba(202,165,122,.16))",
  color: "#e8e8ea",
  cursor: "pointer",
};

const btnGhost = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  color: "#e8e8ea",
  cursor: "pointer",
};

const btnSmall = {
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  color: "#e8e8ea",
  cursor: "pointer",
  fontSize: 12,
};

const btnSmallDanger = {
  ...btnSmall,
  border: "1px solid rgba(239,68,68,.25)",
  background: "rgba(239,68,68,.12)",
};

const alertErr = {
  background: "#fee2e2",
  color: "#991b1b",
  padding: 10,
  borderRadius: 12,
  marginBottom: 10,
};

const alertOk = {
  background: "rgba(34,197,94,.16)",
  color: "rgba(187,247,208,1)",
  padding: 10,
  borderRadius: 12,
  marginBottom: 10,
  border: "1px solid rgba(34,197,94,.25)",
};
