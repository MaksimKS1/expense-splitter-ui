import { describe, expect, it, vi } from "vitest";
import { createExpenseApi, extractApiError } from "../src/expenseApi.js";

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body)
  };
}

describe("expenseApi: HTTP-клиент для сервера Expense Splitter", () => {
  it("проверяет /health и запрашивает список групп", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { status: "ok" }))
      .mockResolvedValueOnce(jsonResponse(200, [{ id: 1, name: "Поездка" }]));

    const api = createExpenseApi("127.0.0.1:8000/", fetchMock);
    expect(await api.healthcheck()).toEqual({ status: "ok" });
    expect(await api.listGroups()).toEqual([{ id: 1, name: "Поездка" }]);

    expect(fetchMock.mock.calls[0][0]).toBe("http://127.0.0.1:8000/health");
    expect(fetchMock.mock.calls[1][0]).toBe("http://127.0.0.1:8000/api/groups");
  });

  it("создаёт группу, добавляет трату и фиксирует погашение", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(201, { id: 1, name: "Обед" }))
      .mockResolvedValueOnce(jsonResponse(201, { id: 1, total_spent: 1000 }))
      .mockResolvedValueOnce(jsonResponse(201, { id: 1, transfers: [] }));

    const api = createExpenseApi("http://127.0.0.1:8000", fetchMock);

    const group = await api.createGroup("Обед", ["Алиса", "Боб"]);
    expect(group.id).toBe(1);
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");

    const withExpense = await api.addExpense(1, {
      payer: "Алиса",
      amount: 1000,
      description: "Пицца",
      participants: ["Алиса", "Боб"]
    });
    expect(withExpense.total_spent).toBe(1000);
    expect(fetchMock.mock.calls[1][0]).toBe("http://127.0.0.1:8000/api/groups/1/expenses");

    const settled = await api.addSettlement(1, {
      from_member: "Боб",
      to_member: "Алиса",
      amount: 500
    });
    expect(settled.transfers).toEqual([]);
    expect(fetchMock.mock.calls[2][0]).toBe("http://127.0.0.1:8000/api/groups/1/settlements");
  });

  it("корректно обрабатывает ошибки 400, 404, 422 и сетевой сбой", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(404, { detail: "Группа 99 не найдена" }))
      .mockResolvedValueOnce(jsonResponse(422, { detail: [{ msg: "Минимум 2 участника" }] }))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const api = createExpenseApi("http://127.0.0.1:8000", fetchMock);

    await expect(api.getGroup(99)).rejects.toMatchObject({
      message: "Группа 99 не найдена",
      status: 404
    });

    await expect(api.createGroup("Один", ["А"])).rejects.toMatchObject({
      message: "Минимум 2 участника",
      status: 422
    });

    await expect(api.listGroups()).rejects.toMatchObject({
      isNetworkError: true
    });

    expect(extractApiError(null, 500)).toBe("Ошибка сервера (HTTP 500)");
  });
});
