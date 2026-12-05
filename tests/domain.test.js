import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  formatBalance,
  formatCurrency,
  parseMembersList,
  validateExpenseInput,
  validateGroupInput,
  validateSettlementInput
} from "../src/domain.js";

describe("domain: валидация форм и форматирование сумм", () => {
  it("разбирает строку участников и удаляет дубликаты и пустые элементы", () => {
    expect(parseMembersList(" Максим, Анна, , Максим , Пётр ")).toEqual([
      "Максим",
      "Анна",
      "Пётр"
    ]);
  });

  it("валидирует создание группы (название и минимум 2 участника)", () => {
    expect(validateGroupInput("Поездка", ["Максим", "Анна"])).toBeNull();
    expect(validateGroupInput("   ", ["Максим", "Анна"])).toContain("название");
    expect(validateGroupInput("Поездка", ["Максим"])).toContain("минимум двух");
  });

  it("валидирует добавление расхода", () => {
    expect(
      validateExpenseInput({
        payer: "Максим",
        description: "Отель",
        amount: 3000,
        participants: ["Максим", "Анна"]
      })
    ).toBeNull();

    expect(
      validateExpenseInput({
        payer: "Максим",
        description: "",
        amount: 1000,
        participants: ["Максим"]
      })
    ).toContain("описание");

    expect(
      validateExpenseInput({
        payer: "Максим",
        description: "Кофе",
        amount: 0,
        participants: ["Максим"]
      })
    ).toContain("больше нуля");

    expect(
      validateExpenseInput({
        payer: "Максим",
        description: "Кофе",
        amount: 250,
        participants: []
      })
    ).toContain("хотя бы одного");
  });

  it("валидирует перевод между участниками", () => {
    expect(
      validateSettlementInput({ fromMember: "Анна", toMember: "Максим", amount: 500 })
    ).toBeNull();
    expect(
      validateSettlementInput({ fromMember: "Анна", toMember: "Анна", amount: 500 })
    ).toContain("не могут совпадать");
    expect(
      validateSettlementInput({ fromMember: "Анна", toMember: "Максим", amount: -10 })
    ).toContain("больше нуля");
  });

  it("корректно форматирует валюту, балансы и экранирует HTML", () => {
    expect(formatCurrency(1234.5)).toBe("1234.50 ₽");
    expect(formatBalance(500)).toEqual({ text: "+500.00 ₽", className: "bal-positive" });
    expect(formatBalance(-250.5)).toEqual({ text: "-250.50 ₽", className: "bal-negative" });
    expect(formatBalance(0)).toEqual({ text: "0.00 ₽", className: "bal-zero" });
    expect(escapeHtml("<img src=x>")).toBe("&lt;img src=x&gt;");
  });
});
