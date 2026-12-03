import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// State
let state = {
  user: null,
  workspaces: [],
  members: [],
  profiles: [],
  invites: [],
  activeTab: "workspaces",
};

const ROLE_LABELS = {
  lawyer: "Адвокат",
  client: "Клієнт",
  super_admin: "Super Admin",
  unassigned: "Без простору",
};

// DOM refs
const authView = document.getElementById("auth-view");
const appView = document.getElementById("app-view");
const authError = document.getElementById("auth-error");
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginSubmit = document.getElementById("login-submit");

const adminEmailLabel = document.getElementById("admin-email-label");
const refreshBtn = document.getElementById("refresh-btn");
const logoutBtn = document.getElementById("logout-btn");
const statsGrid = document.getElementById("stats-grid");
const workspacesList = document.getElementById("workspaces-list");
const usersTableBody = document.getElementById("users-table-body");

const userSearch = document.getElementById("user-search");
const userRoleFilter = document.getElementById("user-role-filter");
const userStatusFilter = document.getElementById("user-status-filter");

// Modals
const createWsModal = document.getElementById("create-ws-modal");
const createWsForm = document.getElementById("create-ws-form");
const createWsError = document.getElementById("create-ws-error");
const lawyersInputs = document.getElementById("lawyers-inputs");
const addLawyerRowBtn = document.getElementById("add-lawyer-row-btn");
const openCreateWsBtn = document.getElementById("open-create-ws-btn");
const cancelCreateWsBtn = document.getElementById("cancel-create-ws");
const submitCreateWsBtn = document.getElementById("submit-create-ws");

const addLawyerModal = document.getElementById("add-lawyer-modal");
const addLawyerForm = document.getElementById("add-lawyer-form");
const addLawyerError = document.getElementById("add-lawyer-error");
const addLawyerWsId = document.getElementById("add-lawyer-ws-id");
const addLawyerEmail = document.getElementById("add-lawyer-email");
const addLawyerName = document.getElementById("add-lawyer-name");
const addLawyerTitle = document.getElementById("add-lawyer-modal-title");
const cancelAddLawyerBtn = document.getElementById("cancel-add-lawyer");
const submitAddLawyerBtn = document.getElementById("submit-add-lawyer");

const toastEl = document.getElementById("toast");

let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 4000);
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showAuthError(msg) {
  authError.textContent = msg;
  authError.classList.remove("hidden");
}

function hideAuthError() {
  authError.classList.add("hidden");
}

async function checkSession() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    return;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, is_super_admin, is_active")
    .eq("id", session.user.id)
    .maybeSingle();

  if (error || !profile || !profile.is_super_admin || !profile.is_active) {
    await supabase.auth.signOut();
    showAuthError("Доступ дозволено лише активному Super Admin.");
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    return;
  }

  state.user = profile;
  adminEmailLabel.textContent = profile.email;
  authView.classList.add("hidden");
  appView.classList.remove("hidden");
  await loadData();
}

async function loadData() {
  refreshBtn.disabled = true;
  try {
    const [wsRes, memRes, profRes, invRes] = await Promise.all([
      supabase
        .from("workspaces")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("workspace_members").select("*"),
      supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("workspace_invites")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    state.workspaces = wsRes.data ?? [];
    state.members = memRes.data ?? [];
    state.profiles = profRes.data ?? [];
    state.invites = invRes.data ?? [];

    renderStats();
    renderWorkspaces();
    renderUsers();
  } catch (err) {
    showToast(`Помилка завантаження: ${err.message}`);
  } finally {
    refreshBtn.disabled = false;
  }
}

function renderStats() {
  const totalWs = state.workspaces.length;
  const activeWs = state.workspaces.filter((w) => w.is_active).length;
  const lawyerMembers = state.members.filter((m) => m.role === "lawyer");
  const pendingLawyers = lawyerMembers.filter(
    (m) => m.onboarding_status === "pending"
  ).length;
  const approvedLawyers = lawyerMembers.filter(
    (m) => m.onboarding_status !== "pending"
  ).length;
  const clientMembers = state.members.filter((m) => m.role === "client");

  statsGrid.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Воркспейси</div>
      <div class="stat-value">${activeWs} / ${totalWs}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Адвокати (Approved)</div>
      <div class="stat-value">${approvedLawyers}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Очікують входу (Pending)</div>
      <div class="stat-value">${pendingLawyers}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Клієнти</div>
      <div class="stat-value">${clientMembers.length}</div>
    </div>
  `;
}

function renderWorkspaces() {
  if (state.workspaces.length === 0) {
    workspacesList.innerHTML = `
      <div class="workspace-card muted-text" style="text-align:center">
        Воркспейсів поки немає. Натисніть «+ Створити воркспейс», щоб додати перший кабінет адвоката.
      </div>
    `;
    return;
  }

  const profileById = new Map(state.profiles.map((p) => [p.id, p]));

  workspacesList.innerHTML = state.workspaces
    .map((ws) => {
      const wsMembers = state.members.filter((m) => m.workspace_id === ws.id);
      const lawyers = wsMembers.filter((m) => m.role === "lawyer");
      const clientsCount = wsMembers.filter((m) => m.role === "client").length;

      const lawyersHtml =
        lawyers.length === 0
          ? `<div class="member-row muted-text">Немає прив'язаних адвокатів</div>`
          : lawyers
              .map((m) => {
                const p = profileById.get(m.user_id);
                const status = m.onboarding_status ?? "approved";
                const statusBadge =
                  status === "pending"
                    ? `<span class="badge badge-pending">Pending</span>`
                    : `<span class="badge badge-approved">Approved</span>`;

                return `
                  <div class="member-row">
                    <div>
                      <strong>${escapeHtml(p?.full_name ?? "Адвокат")}</strong>
                      <span class="muted-text" style="margin-left:8px">${escapeHtml(p?.email ?? "")}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px">
                      ${statusBadge}
                      ${
                        status === "pending" && p?.email
                          ? `<button class="btn btn-secondary btn-sm" data-resend-ws="${ws.id}" data-resend-email="${escapeHtml(p.email)}">Надіслати OTP</button>`
                          : ""
                      }
                    </div>
                  </div>
                `;
              })
              .join("");

      return `
        <div class="workspace-card">
          <div class="workspace-header">
            <div>
              <div class="workspace-title">
                <span>${escapeHtml(ws.title)}</span>
                <span class="badge ${ws.is_active ? "badge-active" : "badge-suspended"}">
                  ${ws.is_active ? "Активний" : "Призупинено"}
                </span>
              </div>
              <div class="workspace-meta">
                ID: ${ws.id} · Адвокатів: ${lawyers.length} · Клієнтів: ${clientsCount}
              </div>
            </div>
            <div class="workspace-actions">
              <button class="btn btn-secondary btn-sm" data-add-lawyer-ws="${ws.id}" data-add-lawyer-title="${escapeHtml(ws.title)}">
                + Додати адвоката
              </button>
              <button class="btn ${ws.is_active ? "btn-danger" : "btn-success"} btn-sm" data-toggle-ws="${ws.id}" data-toggle-action="${ws.is_active ? "suspend" : "restore"}">
                ${ws.is_active ? "Призупинити" : "Відновити"}
              </button>
            </div>
          </div>
          <div class="member-chips">${lawyersHtml}</div>
        </div>
      `;
    })
    .join("");
}

function renderUsers() {
  const query = userSearch.value.trim().toLowerCase();
  const roleVal = userRoleFilter.value;
  const statusVal = userStatusFilter.value;

  const wsById = new Map(state.workspaces.map((w) => [w.id, w]));
  const rows = [];

  for (const p of state.profiles) {
    const memberships = state.members.filter((m) => m.user_id === p.id);
    if (memberships.length === 0) {
      rows.push({
        profile: p,
        role: p.is_super_admin ? "super_admin" : "unassigned",
        workspaceTitle: "—",
        onboardingStatus: p.needs_password_setup ? "pending" : "approved",
      });
    } else {
      for (const m of memberships) {
        rows.push({
          profile: p,
          role: m.role,
          workspaceTitle: wsById.get(m.workspace_id)?.title ?? m.workspace_id,
          onboardingStatus: m.onboarding_status ?? "approved",
        });
      }
    }
  }

  const filtered = rows.filter((r) => {
    if (
      query &&
      !r.profile.email.toLowerCase().includes(query) &&
      !r.profile.full_name.toLowerCase().includes(query)
    ) {
      return false;
    }
    if (roleVal !== "all" && r.role !== roleVal) return false;
    if (statusVal !== "all" && r.onboardingStatus !== statusVal) return false;
    return true;
  });

  if (filtered.length === 0) {
    usersTableBody.innerHTML = `
      <tr><td colspan="5" class="muted-text" style="text-align:center">Нічого не знайдено</td></tr>
    `;
    return;
  }

  usersTableBody.innerHTML = filtered
    .map(
      (r) => `
    <tr>
      <td>
        <strong>${escapeHtml(r.profile.full_name)}</strong><br/>
        <span class="muted-text">${escapeHtml(r.profile.email)}</span>
      </td>
      <td><span class="badge badge-role">${escapeHtml(ROLE_LABELS[r.role] ?? r.role)}</span></td>
      <td>${escapeHtml(r.workspaceTitle)}</td>
      <td>
        <span class="badge ${r.onboardingStatus === "pending" ? "badge-pending" : "badge-approved"}">
          ${r.onboardingStatus === "pending" ? "Pending" : "Approved"}
        </span>
      </td>
      <td>
        <span class="badge ${r.profile.is_active ? "badge-active" : "badge-inactive"}">
          ${r.profile.is_active ? "Активний" : "Деактивовано"}
        </span>
      </td>
    </tr>
  `
    )
    .join("");
}

// --- Dynamic Lawyer Rows in Create Workspace Modal ---
function addLawyerInputRow(email = "", name = "") {
  const row = document.createElement("div");
  row.className = "lawyer-row-input";
  row.innerHTML = `
    <input class="input lawyer-email-field" type="email" required placeholder="lawyer@example.com" value="${escapeHtml(email)}" />
    <input class="input lawyer-name-field" type="text" placeholder="ПІБ (необов'язково)" value="${escapeHtml(name)}" />
    <button type="button" class="btn btn-danger btn-sm remove-row-btn">✕</button>
  `;
  row.querySelector(".remove-row-btn").addEventListener("click", () => {
    if (lawyersInputs.children.length > 1) {
      row.remove();
    }
  });
  lawyersInputs.appendChild(row);
}

// --- Event Listeners ---
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAuthError();
  loginSubmit.disabled = true;

  const { error } = await supabase.auth.signInWithPassword({
    email: loginEmail.value.trim().toLowerCase(),
    password: loginPassword.value,
  });

  loginSubmit.disabled = false;
  if (error) {
    showAuthError(error.message);
    return;
  }
  await checkSession();
});

logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
  await checkSession();
});

refreshBtn.addEventListener("click", () => loadData());

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.activeTab = btn.dataset.tab;
    document
      .getElementById("tab-workspaces")
      .classList.toggle("hidden", state.activeTab !== "workspaces");
    document
      .getElementById("tab-users")
      .classList.toggle("hidden", state.activeTab !== "users");
  });
});

userSearch.addEventListener("input", renderUsers);
userRoleFilter.addEventListener("change", renderUsers);
userStatusFilter.addEventListener("change", renderUsers);

// Open Create Workspace Modal
openCreateWsBtn.addEventListener("click", () => {
  createWsForm.reset();
  createWsError.classList.add("hidden");
  lawyersInputs.innerHTML = "";
  addLawyerInputRow();
  createWsModal.classList.remove("hidden");
});

cancelCreateWsBtn.addEventListener("click", () => {
  createWsModal.classList.add("hidden");
});

addLawyerRowBtn.addEventListener("click", () => addLawyerInputRow());

createWsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  createWsError.classList.add("hidden");

  const title = document.getElementById("ws-title").value.trim();
  const lawyers = Array.from(lawyersInputs.children)
    .map((row) => ({
      email: row.querySelector(".lawyer-email-field").value.trim(),
      full_name:
        row.querySelector(".lawyer-name-field").value.trim() || undefined,
    }))
    .filter((l) => l.email);

  if (!title || lawyers.length === 0) {
    createWsError.textContent =
      "Вкажіть назву та щонайменше один email адвоката.";
    createWsError.classList.remove("hidden");
    return;
  }

  submitCreateWsBtn.disabled = true;
  const { data, error } = await supabase.functions.invoke(
    "admin-create-workspace",
    {
      body: {
        workspace_title: title,
        lawyers,
      },
    }
  );
  submitCreateWsBtn.disabled = false;

  if (error || data?.error) {
    createWsError.textContent = data?.error || error.message;
    createWsError.classList.remove("hidden");
    return;
  }

  createWsModal.classList.add("hidden");
  const sentCount = (data?.lawyers ?? []).filter((l) => l.otp_sent).length;
  showToast(
    `Воркспейс «${title}» створено! OTP надіслано: ${sentCount}/${lawyers.length}.`
  );
  await loadData();
});

// Workspace card actions (delegated)
workspacesList.addEventListener("click", async (e) => {
  const toggleBtn = e.target.closest("[data-toggle-ws]");
  if (toggleBtn) {
    toggleBtn.disabled = true;
    const { data, error } = await supabase.functions.invoke(
      "admin-manage-workspace",
      {
        body: {
          workspace_id: toggleBtn.dataset.toggleWs,
          action: toggleBtn.dataset.toggleAction,
        },
      }
    );
    toggleBtn.disabled = false;
    if (error || data?.error) {
      showToast(`Помилка: ${data?.error || error.message}`);
    } else {
      showToast("Статус воркспейсу оновлено.");
      await loadData();
    }
    return;
  }

  const addBtn = e.target.closest("[data-add-lawyer-ws]");
  if (addBtn) {
    addLawyerForm.reset();
    addLawyerError.classList.add("hidden");
    addLawyerWsId.value = addBtn.dataset.addLawyerWs;
    addLawyerTitle.textContent = `Додати адвоката до «${addBtn.dataset.addLawyerTitle}»`;
    addLawyerModal.classList.remove("hidden");
    return;
  }

  const resendBtn = e.target.closest("[data-resend-ws]");
  if (resendBtn) {
    resendBtn.disabled = true;
    const { data, error } = await supabase.functions.invoke("admin-add-lawyer", {
      body: {
        workspace_id: resendBtn.dataset.resendWs,
        email: resendBtn.dataset.resendEmail,
        resend_only: true,
      },
    });
    resendBtn.disabled = false;
    if (error || data?.error || !data?.otp_sent) {
      showToast(
        `Не вдалося надіслати OTP: ${data?.otp_error || data?.error || error?.message}`
      );
    } else {
      showToast(`OTP повторно надіслано на ${resendBtn.dataset.resendEmail}`);
    }
  }
});

cancelAddLawyerBtn.addEventListener("click", () => {
  addLawyerModal.classList.add("hidden");
});

addLawyerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  addLawyerError.classList.add("hidden");
  submitAddLawyerBtn.disabled = true;

  const { data, error } = await supabase.functions.invoke("admin-add-lawyer", {
    body: {
      workspace_id: addLawyerWsId.value,
      email: addLawyerEmail.value.trim(),
      full_name: addLawyerName.value.trim() || undefined,
    },
  });

  submitAddLawyerBtn.disabled = false;
  if (error || data?.error) {
    addLawyerError.textContent = data?.error || error.message;
    addLawyerError.classList.remove("hidden");
    return;
  }

  addLawyerModal.classList.add("hidden");
  showToast(
    data?.otp_sent
      ? `Адвоката додано, OTP надіслано на ${addLawyerEmail.value.trim()}`
      : `Адвоката додано, але OTP не надіслано: ${data?.otp_error ?? "перевірте SMTP"}`
  );
  await loadData();
});

// Boot
checkSession();
