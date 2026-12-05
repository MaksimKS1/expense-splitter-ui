export const STORAGE_KEY = "expense_splitter_server_url";

/**
 * Нормализует адрес сервера API:
 * - "localhost:8000" -> "http://localhost:8000"
 * - "http://127.0.0.1:8000/" -> "http://127.0.0.1:8000"
 */
export function normalizeApiUrl(rawValue) {
  const cleaned = String(rawValue ?? "").trim();
  if (!cleaned) {
    return "";
  }

  if (/\s/.test(cleaned)) {
    throw new Error("Адрес сервера не должен содержать пробелы");
  }

  const candidate = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : cleaned.includes("://")
      ? cleaned
      : `http://${cleaned}`;

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("Введите корректный адрес сервера (например, 127.0.0.1:8000)");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Допустимы только протоколы http:// и https://");
  }

  if (!parsed.hostname) {
    throw new Error("Не указан хост сервера");
  }

  return parsed.toString().replace(/\/+$/, "");
}

export function loadSavedApiUrl(storage = window.localStorage) {
  try {
    return storage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function persistApiUrl(rawValue, storage = window.localStorage) {
  const normalized = normalizeApiUrl(rawValue);
  if (!normalized) {
    throw new Error("Укажите адрес сервера (например, 127.0.0.1:8000)");
  }
  storage.setItem(STORAGE_KEY, normalized);
  return normalized;
}

export function removeSavedApiUrl(storage = window.localStorage) {
  storage.removeItem(STORAGE_KEY);
}
