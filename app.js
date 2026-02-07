// ===== Storage keys =====
const KEY_ENTRIES = "student_points_entries_v1";
const KEY_REDEEMED = "student_points_redeemed_v1";

// ===== Points rules (PDF) =====
function calcPoints(result) {
  if (result === "1st") return 50;
  if (result === "2nd") return 40;
  if (result === "3rd") return 30;
  return 10; // Participation
}

// ===== Helpers =====
function todayISO() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(KEY_ENTRIES)) || [];
  } catch (e) {
    return [];
  }
}

function saveEntries(entries) {
  localStorage.setItem(KEY_ENTRIES, JSON.stringify(entries));
}

function loadRedeemed() {
  const v = localStorage.getItem(KEY_REDEEMED);
  return v ? Number(v) : 0;
}

function saveRedeemed(n) {
  localStorage.setItem(KEY_REDEEMED, String(n));
}

function computeTotal(entries, redeemed) {
  let earned = 0;
  for (let i = 0; i < entries.length; i++) {
    earned += entries[i].points;
  }
  const available = Math.max(0, earned - redeemed);
  return { earned, redeemed, available };
}

// ===== UI refs =====
const totalPointsEl = document.getElementById("totalPoints");
const feeDiscountEl = document.getElementById("feeDiscount");
const entryPointsEl = document.getElementById("entryPoints");
const historyBody = document.getElementById("historyBody");
const countInfo = document.getElementById("countInfo");
const redeemMsg = document.getElementById("redeemMsg");

const studentNameEl = document.getElementById("studentName");
const activityNameEl = document.getElementById("activityName");
const categoryEl = document.getElementById("category");
const resultEl = document.getElementById("result");
const dateEl = document.getElementById("date");

const addBtn = document.getElementById("addBtn");
const redeemBtn = document.getElementById("redeemBtn");
const redeemPointsEl = document.getElementById("redeemPoints");
const resetBtn = document.getElementById("resetBtn");

// default date
dateEl.value = todayISO();

// update entry points preview
function updateEntryPoints() {
  entryPointsEl.textContent = String(calcPoints(resultEl.value));
}
resultEl.addEventListener("change", updateEntryPoints);
updateEntryPoints();

// ===== Render =====
function render() {
  const entries = loadEntries();
  const redeemed = loadRedeemed();
  const totals = computeTotal(entries, redeemed);

  totalPointsEl.textContent = String(totals.available);
  // Optional fee discount: 1 point = ₹1
  feeDiscountEl.textContent = "₹" + String(totals.available);

  countInfo.textContent = `${entries.length} entr${entries.length === 1 ? "y" : "ies"}`;

  // History
  historyBody.innerHTML = "";

  if (entries.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="5" class="muted">No entries yet. Add one above.</td>`;
    historyBody.appendChild(tr);
    return;
  }

  // newest first
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    const tr = document.createElement("tr");

    const title = e.student
      ? `${escapeHtml(e.activity)} <span class="muted small">(${escapeHtml(e.student)})</span>`
      : escapeHtml(e.activity);

    tr.innerHTML = `
      <td>${title}<div class="muted small">${escapeHtml(e.date || "")}</div></td>
      <td><span class="pill">${escapeHtml(e.category)}</span></td>
      <td>${escapeHtml(e.result)}</td>
      <td class="right" style="font-weight:700;">${e.points}</td>
      <td class="right"><button class="btn btn--danger" data-id="${e.id}">Delete</button></td>
    `;
    historyBody.appendChild(tr);
  }

  // delete handlers
  const delButtons = historyBody.querySelectorAll("button[data-id]");
  for (let i = 0; i < delButtons.length; i++) {
    delButtons[i].addEventListener("click", function () {
      const id = this.getAttribute("data-id");
      deleteEntry(id);
    });
  }
}

// Simple HTML escape (avoid weird input breaking UI)
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// ===== Actions =====
function addEntry() {
  const activity = activityNameEl.value.trim();
  if (!activity) {
    alert("Please enter Activity Name.");
    return;
  }

  const entry = {
    id: String(Date.now()) + "_" + Math.floor(Math.random() * 1000),
    student: studentNameEl.value.trim(),
    activity: activity,
    category: categoryEl.value,
    result: resultEl.value,
    points: calcPoints(resultEl.value),
    date: dateEl.value
  };

  const entries = loadEntries();
  entries.push(entry);
  saveEntries(entries);

  // reset some fields
  activityNameEl.value = "";
  resultEl.value = "Participation";
  updateEntryPoints();

  render();
}

function deleteEntry(id) {
  const entries = loadEntries();
  const updated = [];

  for (let i = 0; i < entries.length; i++) {
    if (entries[i].id !== id) updated.push(entries[i]);
  }
  saveEntries(updated);

  // If redeemed becomes > earned, clamp it
  const redeemed = loadRedeemed();
  const totals = computeTotal(updated, redeemed);
  if (redeemed > totals.earned) saveRedeemed(totals.earned);

  render();
}

function redeem() {
  redeemMsg.textContent = "";
  const n = Number(redeemPointsEl.value);

  if (!n || n <= 0) {
    redeemMsg.textContent = "Enter a valid number of points to redeem.";
    return;
  }

  const entries = loadEntries();
  const redeemed = loadRedeemed();
  const totals = computeTotal(entries, redeemed);

  if (n > totals.available) {
    redeemMsg.textContent = `Not enough points. Available: ${totals.available}`;
    return;
  }

  saveRedeemed(redeemed + n);
  redeemPointsEl.value = "";
  redeemMsg.textContent = `Redeemed ${n} points successfully.`;

  render();
}

function resetAll() {
  const ok = confirm("This will clear all saved data. Continue?");
  if (!ok) return;
  localStorage.removeItem(KEY_ENTRIES);
  localStorage.removeItem(KEY_REDEEMED);
  render();
}

// ===== Events =====
addBtn.addEventListener("click", addEntry);
redeemBtn.addEventListener("click", redeem);
resetBtn.addEventListener("click", resetAll);

// initial render
render();
