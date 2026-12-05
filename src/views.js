import { escapeHtml, formatBalance, formatCurrency } from "./domain.js";

export function renderGroupsListHtml(groups, selectedGroupId) {
  if (!groups || groups.length === 0) {
    return '<p class="muted">Групп пока нет. Создайте первую выше или нажмите «Демо-группа».</p>';
  }

  return groups
    .map((group) => {
      const isSelected = group.id === selectedGroupId;
      const membersText = group.members.map(escapeHtml).join(", ");
      return `
        <div class="group-tile ${isSelected ? "active" : ""}" data-group-id="${group.id}">
          <div class="group-tile-title">
            <span>${escapeHtml(group.name)}</span>
            <span>${formatCurrency(group.total_spent)}</span>
          </div>
          <div class="muted">${membersText}</div>
        </div>
      `;
    })
    .join("");
}

export function renderGroupDetailHtml(group) {
  const memberOptions = group.members
    .map((member) => `<option value="${escapeHtml(member)}">${escapeHtml(member)}</option>`)
    .join("");

  const secondMember = group.members[1] || group.members[0];
  const recipientOptions = group.members
    .map(
      (member) =>
        `<option value="${escapeHtml(member)}" ${member === secondMember ? "selected" : ""}>${escapeHtml(member)}</option>`
    )
    .join("");

  const participantCheckboxes = group.members
    .map(
      (member) => `
        <label class="checkbox-item">
          <input type="checkbox" name="expense-participant" value="${escapeHtml(member)}" checked />
          <span>${escapeHtml(member)}</span>
        </label>
      `
    )
    .join("");

  const balancesHtml = Object.entries(group.balances || {})
    .map(([member, balance]) => {
      const formatted = formatBalance(balance);
      return `
        <div class="list-row">
          <span>${escapeHtml(member)}</span>
          <span class="${formatted.className}">${formatted.text}</span>
        </div>
      `;
    })
    .join("");

  const transfersHtml =
    group.transfers && group.transfers.length > 0
      ? group.transfers
          .map(
            (transfer) => `
              <div class="list-row">
                <span>
                  <strong>${escapeHtml(transfer.from_member)}</strong> →
                  <strong>${escapeHtml(transfer.to_member)}</strong>:
                  ${formatCurrency(transfer.amount)}
                </span>
                <button
                  type="button"
                  class="btn btn-small btn-primary settle-transfer-btn"
                  data-from="${escapeHtml(transfer.from_member)}"
                  data-to="${escapeHtml(transfer.to_member)}"
                  data-amount="${transfer.amount}"
                >
                  Погасить
                </button>
              </div>
            `
          )
          .join("")
      : '<p class="muted">Все взаиморасчёты закрыты — долгов нет.</p>';

  const expensesHtml =
    group.expenses && group.expenses.length > 0
      ? group.expenses
          .map(
            (expense) => `
              <div class="list-row">
                <div>
                  <div><strong>${escapeHtml(expense.description)}</strong></div>
                  <div class="muted">
                    Платил(а): ${escapeHtml(expense.payer)} · На кого: ${expense.participants.map(escapeHtml).join(", ")}
                  </div>
                </div>
                <strong>${formatCurrency(expense.amount)}</strong>
              </div>
            `
          )
          .join("")
      : '<p class="muted">Расходов пока не добавлено.</p>';

  const settlementsHtml =
    group.settlements && group.settlements.length > 0
      ? group.settlements
          .map(
            (item) => `
              <div class="list-row">
                <span>
                  ${escapeHtml(item.from_member)} → ${escapeHtml(item.to_member)}
                </span>
                <span class="bal-positive">${formatCurrency(item.amount)}</span>
              </div>
            `
          )
          .join("")
      : '<p class="muted">Зафиксированных переводов пока нет.</p>';

  return `
    <section class="card summary-banner">
      <div>
        <h2>${escapeHtml(group.name)}</h2>
        <div class="muted">Участники: ${group.members.map(escapeHtml).join(", ")}</div>
      </div>
      <div class="total-badge">Всего потрачено: ${formatCurrency(group.total_spent)}</div>
    </section>

    <section class="card">
      <h3>Добавить расход</h3>
      <form id="add-expense-form" class="stack-form">
        <div class="form-grid-2">
          <label>
            Кто заплатил *
            <select id="expense-payer">${memberOptions}</select>
          </label>
          <label>
            Сумма, ₽ *
            <input type="number" id="expense-amount" step="0.01" min="0.01" required placeholder="1500" />
          </label>
        </div>
        <label>
          Описание траты *
          <input type="text" id="expense-description" maxlength="200" required placeholder="Например: Ужин в кафе" />
        </label>
        <div>
          <div class="muted" style="margin-bottom: 6px;">На кого делим расход:</div>
          <div class="checkbox-grid">${participantCheckboxes}</div>
        </div>
        <button type="submit" class="btn btn-primary">Добавить расход</button>
        <div id="expense-feedback" class="feedback" aria-live="polite"></div>
      </form>
    </section>

    <div class="two-col-cards">
      <section class="card">
        <h3>Балансы участников</h3>
        ${balancesHtml}
      </section>

      <section class="card">
        <h3>Кому и сколько перевести</h3>
        ${transfersHtml}
      </section>
    </div>

    <section class="card">
      <h3>Зафиксировать перевод вручную</h3>
      <form id="manual-settlement-form" class="stack-form">
        <div class="form-grid-2">
          <label>
            Кто переводит
            <select id="settlement-from">${memberOptions}</select>
          </label>
          <label>
            Кому переводит
            <select id="settlement-to">${recipientOptions}</select>
          </label>
        </div>
        <label>
          Сумма перевода, ₽ *
          <input type="number" id="settlement-amount" step="0.01" min="0.01" required placeholder="500" />
        </label>
        <button type="submit" class="btn btn-neutral">Зафиксировать перевод</button>
        <div id="settlement-feedback" class="feedback" aria-live="polite"></div>
      </form>
    </section>

    <div class="two-col-cards">
      <section class="card">
        <h3>История расходов</h3>
        ${expensesHtml}
      </section>

      <section class="card">
        <h3>История погашений</h3>
        ${settlementsHtml}
      </section>
    </div>
  `;
}
