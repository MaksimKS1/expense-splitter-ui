import { describe, expect, it } from "vitest";
import { renderGroupDetailHtml, renderGroupsListHtml } from "../src/views.js";

describe("views: отрисовка списка групп и карточки взаиморасчётов", () => {
  it("показывает сообщение при пустом списке групп", () => {
    const html = renderGroupsListHtml([], null);
    expect(html).toContain("Групп пока нет");
  });

  it("выделяет активную группу и отображает общую сумму", () => {
    const html = renderGroupsListHtml(
      [
        { id: 1, name: "Поездка", members: ["Максим", "Анна"], total_spent: 3000 },
        { id: 2, name: "Ужин", members: ["Иван", "Ольга"], total_spent: 1200 }
      ],
      1
    );

    expect(html).toContain('class="group-tile active"');
    expect(html).toContain("3000.00 ₽");
    expect(html).toContain("Ужин");
  });

  it("отрисовывает балансы, кнопки «Погасить» и историю трат с экранированием", () => {
    const html = renderGroupDetailHtml({
      id: 1,
      name: "<script>Поездка</script>",
      members: ["Максим", "Анна"],
      total_spent: 2000,
      balances: { Максим: 1000, Анна: -1000 },
      transfers: [{ from_member: "Анна", to_member: "Максим", amount: 1000 }],
      expenses: [
        {
          id: 1,
          payer: "Максим",
          amount: 2000,
          description: "Отель",
          participants: ["Максим", "Анна"]
        }
      ],
      settlements: []
    });

    expect(html).toContain("&lt;script&gt;Поездка&lt;/script&gt;");
    expect(html).toContain("+1000.00 ₽");
    expect(html).toContain("-1000.00 ₽");
    expect(html).toContain("settle-transfer-btn");
    expect(html).toContain("Погасить");
    expect(html).toContain("Отель");
  });

  it("показывает сообщение об отсутствии долгов, если все расчёты закрыты", () => {
    const html = renderGroupDetailHtml({
      id: 2,
      name: "Закрытая группа",
      members: ["Максим", "Анна"],
      total_spent: 1000,
      balances: { Максим: 0, Анна: 0 },
      transfers: [],
      expenses: [],
      settlements: [{ id: 1, from_member: "Анна", to_member: "Максим", amount: 500 }]
    });

    expect(html).toContain("Все взаиморасчёты закрыты");
    expect(html).toContain("500.00 ₽");
  });
});
