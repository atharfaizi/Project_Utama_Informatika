// src/services/api.js

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

function token() {
  return localStorage.getItem("token") || "";
}

export async function apiFetch(path, { method = "GET", body, headers } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...(headers || {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : await res.text();

  if (res.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
    return;
  }

  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }

  return data;
}

export const authApi = {
  login: (payload) => apiFetch("/admin/login", { method: "POST", body: payload }),
};

export const menuApi = {
  list: () => apiFetch("/menu", { method: "GET" }),
  create: (payload) =>
    apiFetch("/menu", {
      method: "POST",
      body: {
        ...payload,
        // ✅ pastikan konsisten isAvailable
        isAvailable:
          payload?.isAvailable ?? payload?.isActive ?? payload?.active ?? true,
      },
    }),
  update: (id, payload) =>
    apiFetch(`/menu/${id}`, {
      method: "PUT",
      body: {
        ...payload,
        // ✅ pastikan konsisten isAvailable
        isAvailable:
          payload?.isAvailable ?? payload?.isActive ?? payload?.active ?? true,
      },
    }),
  remove: (id) => apiFetch(`/menu/${id}`, { method: "DELETE" }),

  // ✅ toggle READY/SOLD (schema kamu: isAvailable)
  setAvailability: (id, isAvailable) =>
    apiFetch(`/menu/${id}/availability`, {
      method: "PATCH",
      body: { isAvailable: !!isAvailable },
    }),
};

export const ordersApi = {
  list: (params = "") => apiFetch(`/orders${params}`, { method: "GET" }),
  detail: (id) => apiFetch(`/orders/${id}`, { method: "GET" }),
  updateStatus: (id, status) =>
    apiFetch(`/orders/${id}/status`, { method: "PATCH", body: { status } }),
  cancel: (id) => apiFetch(`/orders/${id}/cancel`, { method: "PATCH" }),
  voidOrder: (id, reason) =>
    apiFetch(`/orders/${id}/void`, { method: "PATCH", body: { reason } }),
};

export const reportsApi = {
  summary: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/reports/summary${qs ? `?${qs}` : ""}`, { method: "GET" });
  },
  cancelList: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/reports/cancel${qs ? `?${qs}` : ""}`, { method: "GET" });
  },
};
