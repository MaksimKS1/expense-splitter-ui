import { normalizeApiUrl } from "./serverConfig.js";

export function extractApiError(payload, statusCode) {
  if (payload && Array.isArray(payload.detail)) {
    const msgs = payload.detail.map((item) => item?.msg).filter(Boolean);
    if (msgs.length > 0) {
      return msgs.join("; ");
    }
  }
  if (payload && typeof payload.detail === "string" && payload.detail.trim()) {
    return payload.detail;
  }
  return `Ошибка сервера (HTTP ${statusCode})`;
}

export function createExpenseApi(rawBaseUrl, fetchFn = (...args) => fetch(...args)) {
  const baseUrl = normalizeApiUrl(rawBaseUrl);
  if (!baseUrl) {
    throw new Error("Не указан адрес сервера");
  }

  async function request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body !== undefined && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    let response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        ...options,
        headers
      });
    } catch {
      const error = new Error(
        "Не удалось подключиться к серверу. Проверьте, что контейнер запущен и на сервере настроен CORS."
      );
      error.isNetworkError = true;
      throw error;
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const error = new Error(extractApiError(data, response.status));
      error.status = response.status;
      throw error;
    }

    return data;
  }

  return {
    baseUrl,
    healthcheck() {
      return request("/health");
    },
    listGroups() {
      return request("/api/groups");
    },
    getGroup(groupId) {
      return request(`/api/groups/${groupId}`);
    },
    createGroup(name, members) {
      return request("/api/groups", {
        method: "POST",
        body: JSON.stringify({ name, members })
      });
    },
    addExpense(groupId, { payer, amount, description, participants }) {
      return request(`/api/groups/${groupId}/expenses`, {
        method: "POST",
        body: JSON.stringify({ payer, amount, description, participants })
      });
    },
    addSettlement(groupId, { from_member, to_member, amount }) {
      return request(`/api/groups/${groupId}/settlements`, {
        method: "POST",
        body: JSON.stringify({ from_member, to_member, amount })
      });
    }
  };
}
