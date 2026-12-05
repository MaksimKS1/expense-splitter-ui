export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatCurrency(amount) {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) {
    return "0.00 ₽";
  }
  return `${num.toFixed(2)} ₽`;
}

export function formatBalance(amount) {
  const num = Number(amount ?? 0);
  if (num > 0.005) {
    return { text: `+${num.toFixed(2)} ₽`, className: "bal-positive" };
  }
  if (num < -0.005) {
    return { text: `${num.toFixed(2)} ₽`, className: "bal-negative" };
  }
  return { text: "0.00 ₽", className: "bal-zero" };
}

export function parseMembersList(rawText) {
  const items = String(rawText ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return Array.from(new Set(items));
}

export function validateGroupInput(name, members) {
  const cleanedName = String(name ?? "").trim();
  if (!cleanedName) {
    return "Введите название группы";
  }
  if (cleanedName.length > 100) {
    return "Название группы не должно превышать 100 символов";
  }
  if (!Array.isArray(members) || members.length < 2) {
    return "Укажите минимум двух уникальных участников через запятую";
  }
  return null;
}

export function validateExpenseInput({ payer, description, amount, participants }) {
  if (!String(payer ?? "").trim()) {
    return "Выберите плательщика";
  }
  const cleanedDesc = String(description ?? "").trim();
  if (!cleanedDesc) {
    return "Введите описание расхода";
  }
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return "Сумма расхода должна быть больше нуля";
  }
  if (!Array.isArray(participants) || participants.length === 0) {
    return "Выберите хотя бы одного участника, на которого делится трата";
  }
  return null;
}

export function validateSettlementInput({ fromMember, toMember, amount }) {
  if (!fromMember || !toMember) {
    return "Выберите отправителя и получателя перевода";
  }
  if (fromMember === toMember) {
    return "Отправитель и получатель не могут совпадать";
  }
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return "Сумма перевода должна быть больше нуля";
  }
  return null;
}
