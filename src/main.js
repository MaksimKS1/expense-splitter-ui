import "./styles.css";
import { createExpenseApi } from "./expenseApi.js";
import {
  parseMembersList,
  validateExpenseInput,
  validateGroupInput,
  validateSettlementInput
} from "./domain.js";
import {
  loadSavedApiUrl,
  persistApiUrl,
  removeSavedApiUrl
} from "./serverConfig.js";
import { renderGroupDetailHtml, renderGroupsListHtml } from "./views.js";

const state = {
  api: null,
  groups: [],
  selectedGroupId: null
};

const connectionForm = document.getElementById("connection-form");
const apiUrlInput = document.getElementById("api-url-input");
const disconnectBtn = document.getElementById("disconnect-btn");
const connectionFeedback = document.getElementById("connection-feedback");
const statusPill = document.getElementById("status-pill");
const docsLink = document.getElementById("docs-link");
const welcomeCard = document.getElementById("welcome-card");
const workspaceEl = document.getElementById("app-workspace");

const createGroupForm = document.getElementById("create-group-form");
const groupNameInput = document.getElementById("group-name-input");
const groupMembersInput = document.getElementById("group-members-input");
const groupFeedback = document.getElementById("group-feedback");
const demoGroupBtn = document.getElementById("demo-group-btn");
const reloadGroupsBtn = document.getElementById("reload-groups-btn");
const groupsContainer = document.getElementById("groups-container");
const groupDetailsContainer = document.getElementById("group-details-container");

function setFeedback(el, text, type = "") {
  el.textContent = text;
  el.className = type ? `feedback ${type}` : "feedback";
}

function updateConnectionUi(mode, label, baseUrl = "") {
  statusPill.textContent = label;
  statusPill.className = `pill pill-${mode}`;

  if (mode === "ok" && baseUrl) {
    docsLink.href = `${baseUrl}/docs`;
    docsLink.classList.remove("hidden");
    welcomeCard.classList.add("hidden");
    workspaceEl.classList.remove("hidden");
  } else {
    docsLink.classList.add("hidden");
    welcomeCard.classList.remove("hidden");
    workspaceEl.classList.add("hidden");
  }
}

function renderEmptyDetails() {
  groupDetailsContainer.innerHTML = `
    <div class="card empty-box">
      <h2>Выберите группу слева</h2>
      <p class="muted">Или создайте новую, чтобы добавлять общие траты, видеть балансы и фиксировать погашение долгов.</p>
    </div>
  `;
}

function renderGroupsSidebar() {
  groupsContainer.innerHTML = renderGroupsListHtml(state.groups, state.selectedGroupId);
  groupsContainer.querySelectorAll(".group-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      openGroup(Number(tile.dataset.groupId));
    });
  });
}

async function refreshGroups() {
  if (!state.api) {
    return;
  }
  state.groups = await state.api.listGroups();
  renderGroupsSidebar();
}

function bindGroupDetailHandlers(group) {
  const addExpenseForm = document.getElementById("add-expense-form");
  if (addExpenseForm) {
    addExpenseForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const feedback = document.getElementById("expense-feedback");
      setFeedback(feedback, "");

      const payer = document.getElementById("expense-payer").value;
      const description = document.getElementById("expense-description").value.trim();
      const amount = parseFloat(document.getElementById("expense-amount").value);
      const participants = Array.from(
        addExpenseForm.querySelectorAll('input[name="expense-participant"]:checked')
      ).map((input) => input.value);

      const error = validateExpenseInput({ payer, description, amount, participants });
      if (error) {
        setFeedback(feedback, error, "error");
        return;
      }

      try {
        const updated = await state.api.addExpense(group.id, {
          payer,
          amount,
          description,
          participants
        });
        await refreshGroups();
        renderGroupView(updated);
      } catch (err) {
        setFeedback(feedback, err.message, "error");
      }
    });
  }

  groupDetailsContainer.querySelectorAll(".settle-transfer-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        const updated = await state.api.addSettlement(group.id, {
          from_member: btn.dataset.from,
          to_member: btn.dataset.to,
          amount: parseFloat(btn.dataset.amount)
        });
        await refreshGroups();
        renderGroupView(updated);
      } catch (err) {
        setFeedback(connectionFeedback, err.message, "error");
      }
    });
  });

  const manualSettlementForm = document.getElementById("manual-settlement-form");
  if (manualSettlementForm) {
    manualSettlementForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const feedback = document.getElementById("settlement-feedback");
      setFeedback(feedback, "");

      const fromMember = document.getElementById("settlement-from").value;
      const toMember = document.getElementById("settlement-to").value;
      const amount = parseFloat(document.getElementById("settlement-amount").value);

      const error = validateSettlementInput({ fromMember, toMember, amount });
      if (error) {
        setFeedback(feedback, error, "error");
        return;
      }

      try {
        const updated = await state.api.addSettlement(group.id, {
          from_member: fromMember,
          to_member: toMember,
          amount
        });
        await refreshGroups();
        renderGroupView(updated);
      } catch (err) {
        setFeedback(feedback, err.message, "error");
      }
    });
  }
}

function renderGroupView(group) {
  groupDetailsContainer.innerHTML = renderGroupDetailHtml(group);
  bindGroupDetailHandlers(group);
}

async function openGroup(groupId) {
  if (!state.api) {
    return;
  }
  state.selectedGroupId = groupId;
  renderGroupsSidebar();
  try {
    const group = await state.api.getGroup(groupId);
    renderGroupView(group);
  } catch (err) {
    setFeedback(connectionFeedback, err.message, "error");
  }
}

async function connect(rawAddress) {
  setFeedback(connectionFeedback, "Проверка подключения к серверу...");

  let normalized;
  try {
    normalized = persistApiUrl(rawAddress);
  } catch (err) {
    updateConnectionUi("err", "Ошибка адреса");
    setFeedback(connectionFeedback, err.message, "error");
    return;
  }

  apiUrlInput.value = normalized;
  const client = createExpenseApi(normalized);

  try {
    const health = await client.healthcheck();
    if (!health || health.status !== "ok") {
      throw new Error("Сервер вернул некорректный ответ на /health");
    }
    state.api = client;
    state.selectedGroupId = null;
    updateConnectionUi("ok", `Подключено: ${normalized}`, normalized);
    setFeedback(
      connectionFeedback,
      `Подключение установлено. Адрес ${normalized} сохранён в localStorage.`,
      "success"
    );
    renderEmptyDetails();
    await refreshGroups();
  } catch (err) {
    state.api = null;
    updateConnectionUi("err", "Сервер недоступен");
    setFeedback(connectionFeedback, err.message, "error");
  }
}

connectionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  await connect(apiUrlInput.value);
});

disconnectBtn.addEventListener("click", () => {
  removeSavedApiUrl();
  state.api = null;
  state.groups = [];
  state.selectedGroupId = null;
  apiUrlInput.value = "";
  updateConnectionUi("idle", "Не подключено");
  setFeedback(connectionFeedback, "Сохранённый адрес удалён из localStorage.");
});

createGroupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setFeedback(groupFeedback, "");

  if (!state.api) {
    setFeedback(groupFeedback, "Сначала подключитесь к серверу", "error");
    return;
  }

  const name = groupNameInput.value.trim();
  const members = parseMembersList(groupMembersInput.value);
  const error = validateGroupInput(name, members);
  if (error) {
    setFeedback(groupFeedback, error, "error");
    return;
  }

  try {
    const created = await state.api.createGroup(name, members);
    createGroupForm.reset();
    setFeedback(groupFeedback, "Группа создана!", "success");
    state.selectedGroupId = created.id;
    await refreshGroups();
    renderGroupView(created);
  } catch (err) {
    setFeedback(groupFeedback, err.message, "error");
  }
});

reloadGroupsBtn.addEventListener("click", async () => {
  try {
    await refreshGroups();
  } catch (err) {
    setFeedback(connectionFeedback, err.message, "error");
  }
});

demoGroupBtn.addEventListener("click", async () => {
  if (!state.api) {
    setFeedback(groupFeedback, "Сначала подключитесь к серверу", "error");
    return;
  }

  try {
    const created = await state.api.createGroup("Поездка на выходные", ["Максим", "Анна", "Пётр"]);
    await state.api.addExpense(created.id, {
      payer: "Максим",
      amount: 3000,
      description: "Бензин и парковка",
      participants: ["Максим", "Анна", "Пётр"]
    });
    const updated = await state.api.addExpense(created.id, {
      payer: "Анна",
      amount: 1200,
      description: "Кофе и перекус",
      participants: ["Анна", "Пётр"]
    });
    state.selectedGroupId = updated.id;
    await refreshGroups();
    renderGroupView(updated);
  } catch (err) {
    setFeedback(groupFeedback, err.message, "error");
  }
});

const saved = loadSavedApiUrl();
if (saved) {
  apiUrlInput.value = saved;
  connect(saved);
}
