import { beforeEach, describe, expect, it } from "vitest";
import {
  STORAGE_KEY,
  loadSavedApiUrl,
  normalizeApiUrl,
  persistApiUrl,
  removeSavedApiUrl
} from "../src/serverConfig.js";

describe("serverConfig: адрес сервера и localStorage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("добавляет http:// к адресу вида localhost:8000", () => {
    expect(normalizeApiUrl("localhost:8000")).toBe("http://localhost:8000");
    expect(normalizeApiUrl("127.0.0.1:8000/")).toBe("http://127.0.0.1:8000");
  });

  it("сохраняет https и удаляет лишние слэши в конце", () => {
    expect(normalizeApiUrl("  https://demo.example.org/// ")).toBe("https://demo.example.org");
  });

  it("отклоняет пробелы и неподдерживаемые протоколы", () => {
    expect(() => normalizeApiUrl("http://local host:8000")).toThrow("пробелы");
    expect(() => normalizeApiUrl("ftp://127.0.0.1:8000")).toThrow("http://");
  });

  it("сохраняет, загружает и очищает адрес в localStorage", () => {
    expect(loadSavedApiUrl()).toBe("");
    const saved = persistApiUrl("127.0.0.1:8000");
    expect(saved).toBe("http://127.0.0.1:8000");
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe("http://127.0.0.1:8000");
    expect(loadSavedApiUrl()).toBe("http://127.0.0.1:8000");

    removeSavedApiUrl();
    expect(loadSavedApiUrl()).toBe("");
  });

  it("выбрасывает ошибку при сохранении пустого значения", () => {
    expect(() => persistApiUrl("   ")).toThrow("Укажите адрес сервера");
  });
});
