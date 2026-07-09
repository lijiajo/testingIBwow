/* ============================================================
   IBDP Mission Control — app logic
   Plain JS, no build step. State autosaves to localStorage on
   every change; export/import for backups.
   ============================================================ */

"use strict";

const STORE_KEY = "ibdp-dashboard-v1";

/* ---------- state & persistence ---------- */

function clone(o) { return JSON.parse(JSON.stringify(o)); }

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.subjects)) return null;
    return data;
  } catch { return null; }
}

let state = loadState() || clone(SEED);

let saveTimer = null;
function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
  const el = document.getElementById("save-state");
  if (el) {
    el.textContent = "● saved " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { el.textContent = "● saved locally"; }, 2500);
  }
}

/* UI-only state (not persisted) */
const ui = {
  tab: "overview",
  open: new Set(),
  sort: { key: "due", dir: 1 },
  filters: { subject: "", type: "", status: "", q: "" },
};

/* ---------- helpers ---------- */

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function uid() { return "id" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function todayMid() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }

function daysUntil(iso) {
  if (!iso) return null;
  const d = new Date(iso + "T00:00:00");
  return Math.round((d - todayMid()) / 86400000);
}

function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString([], { day: "2-digit", month: "short", year: "numeric" });
}

function fmtDaysChip(days) {
  if (days === null) return "";
  if (days < 0) return `<span class="chip overdue"><span class="dot"></span>${-days}d overdue</span>`;
  if (days === 0) return `<span class="chip overdue"><span class="dot"></span>today</span>`;
  if (days <= 7) return `<span class="chip soon"><span class="dot"></span>${days}d left</span>`;
  return `<span class="chip"><span class="dot"></span>${days}d</span>`;
}

function pctDone(items) {
  if (!items || !items.length) return 0;
  return Math.round((items.filter((i) => i.done).length / items.length) * 100);
}

function subjColor(subj) { return `var(--s${subj.slot})`; }

function subjById(id) { return state.subjects.find((s) => s.id === id) || null; }

/* ---------- derived values ---------- */

function weightedScore(subj) {
  let wSum = 0, total = 0;
  for (const c of subj.components) {
    const sc = parseFloat(c.score);
    const w = parseFloat(c.weight);
    if (!isNaN(sc) && !isNaN(w) && w > 0) { wSum += w; total += w * sc; }
  }
  if (wSum === 0) return null;
  return total / wSum;
}

function gradeFromPct(subj, pct) {
  if (pct === null || pct === undefined) return null;
  for (const g of [7, 6, 5, 4, 3, 2, 1]) {
    const b = parseFloat(subj.boundaries[g]);
    if (!isNaN(b) && pct >= b) return g;
  }
  return 1;
}

function corePoints() {
  const e = state.core.ee.grade, t = state.core.tok.grade;
  if (!e || !t) return null;
  if (e === "E" || t === "E") return "FAIL";
  const row = EE_TOK_MATRIX[e];
  return row ? row[t] ?? null : null;
}

function predictedTotal() {
  let pts = 0, n = 0;
  for (const s of state.subjects) {
    if (s.predicted) { pts += Number(s.predicted); n++; }
  }
  const core = corePoints();
  const coreNum = typeof core === "number" ? core : 0;
  return { pts: pts + coreNum, subjectsCounted: n, core };
}

function targetTotal() {
  return state.subjects.reduce((a, s) => a + (Number(s.target) || 0), 0) + 3;
}

function allAssessments() {
  const list = [
    { key: "core:ee", label: "Extended Essay", tag: "EE · CORE", items: state.core.ee.milestones, color: "var(--accent)" },
    { key: "core:tok", label: "Theory of Knowledge", tag: "TOK · CORE", items: state.core.tok.milestones, color: "var(--accent)" },
    { key: "core:cas", label: "CAS", tag: "CORE", items: state.core.cas.milestones, color: "var(--accent)" },
  ];
  for (const s of state.subjects) {
    for (const a of s.assessments) {
      list.push({ key: `sa:${s.id}:${a.id}`, label: a.name, tag: `${s.name} ${s.level}`, items: a.milestones, color: subjColor(s) });
    }
  }
  return list;
}

function upcomingDeadlines() {
  const items = [];
  for (const t of state.tasks) {
    if (t.due && t.status !== "Done") {
      items.push({ date: t.due, label: t.title, sub: taskSubjectName(t) + " · " + t.type, kind: "task" });
    }
  }
  for (const k of state.keyDates) {
    if (k.date) items.push({ date: k.date, label: k.label, sub: "Key date", kind: "key", id: k.id });
  }
  items.sort((a, b) => a.date.localeCompare(b.date));
  return items;
}

function taskSubjectName(t) {
  const s = subjById(t.subjectId);
  return s ? `${s.name} ${s.level}` : "General / Core";
}

function overallCompletion() {
  let done = 0, total = 0;
  for (const s of state.subjects) {
    done += s.topics.filter((t) => t.done).length;
    total += s.topics.length;
  }
  return total ? Math.round((done / total) * 100) : 0;
}

/* ---------- rendering ---------- */

const view = document.getElementById("view");

function render() {
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.tab === ui.tab));
  const views = {
    overview: renderOverview,
    subjects: renderSubjects,
    assessments: renderAssessments,
    tasks: renderTasks,
    deadlines: renderDeadlines,
    calculator: renderCalculator,
  };
  view.innerHTML = (views[ui.tab] || renderOverview)();
}

/* ----- shared partials ----- */

function checklistHTML(items, pathPrefix, { deletable = false } = {}) {
  if (!items.length) return `<div class="empty">Nothing here yet.</div>`;
  return items.map((it, i) => `
    <div class="check-row">
      <input type="checkbox" id="${pathPrefix}-${i}" data-check="${pathPrefix}:${i}" ${it.done ? "checked" : ""} />
      <label for="${pathPrefix}-${i}">${esc(it.t)}</label>
      ${deletable ? `<button class="icon-btn" data-del-item="${pathPrefix}:${i}" title="Remove">✕</button>` : ""}
    </div>`).join("");
}

function gradeSelect(attr, val, opts) {
  const options = opts.map((o) => `<option value="${o}" ${String(val) === String(o) ? "selected" : ""}>${o === "" ? "—" : o}</option>`).join("");
  return `<select ${attr}>${options}</select>`;
}

/* ----- overview ----- */

function renderOverview() {
  const { pts, subjectsCounted, core } = predictedTotal();
  const target = targetTotal();
  const completion = overallCompletion();
  const active = state.tasks.filter((t) => t.status !== "Done");
  const dueWeek = active.filter((t) => { const d = daysUntil(t.due); return d !== null && d >= 0 && d <= 7; }).length;
  const overdue = active.filter((t) => { const d = daysUntil(t.due); return d !== null && d < 0; }).length;

  const R = 62, C = 2 * Math.PI * R;
  const frac = Math.max(0, Math.min(1, pts / 45));

  const deadlines = upcomingDeadlines().filter((d) => daysUntil(d.date) >= -30).slice(0, 6);

  const assessRows = allAssessments().map((a) => {
    const p = pctDone(a.items);
    return `<div class="prog-row">
      <span class="p-label" title="${esc(a.tag)}">${esc(a.label)} <span class="dl-tag">· ${esc(a.tag)}</span></span>
      <div class="bar"><div class="bar-fill" style="width:${p}%; background:${a.color}; box-shadow:0 0 8px ${a.color}55"></div></div>
      <span class="p-pct num">${p}%</span>
    </div>`;
  }).join("");

  const subjCards = state.subjects.map((s) => {
    const p = pctDone(s.topics);
    return `<div class="panel ss-card" style="--sc:${subjColor(s)}">
      <div class="ss-name">${esc(s.name)}</div>
      <div class="ss-level">${s.level} · SYLLABUS ${p}%</div>
      <div class="ss-grades">
        <span class="ss-pred" style="color:${subjColor(s)}">${s.predicted || "—"}</span>
        <span class="ss-target">/ target ${s.target}</span>
      </div>
      <div class="bar"><div class="bar-fill" style="width:${p}%; background:${subjColor(s)}; box-shadow:none"></div></div>
    </div>`;
  }).join("");

  return `
  <div class="page-head">
    <h1 class="page-title">Overview</h1>
    <span class="page-note num">${new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
  </div>

  <div class="ov-top">
    <div class="panel bracketed hero">
      <div class="hero-ring">
        <svg width="148" height="148" viewBox="0 0 148 148" role="img" aria-label="Predicted ${pts} of 45 points">
          <circle cx="74" cy="74" r="${R}" fill="none" stroke="rgba(147,183,235,0.10)" stroke-width="9"/>
          <circle cx="74" cy="74" r="${R}" fill="none" stroke="var(--accent)" stroke-width="9"
            stroke-linecap="round" stroke-dasharray="${(frac * C).toFixed(1)} ${C.toFixed(1)}"
            transform="rotate(-90 74 74)" style="filter: drop-shadow(0 0 6px var(--accent-glow))"/>
        </svg>
        <div class="ring-center">
          <span class="ring-value">${pts}</span>
          <span class="ring-max">/ 45 PTS</span>
        </div>
      </div>
      <div class="hero-meta">
        <div class="hero-line"><span class="micro">Predicted total</span><span class="num">${pts} pts${subjectsCounted < 6 ? ` · ${6 - subjectsCounted} subject${6 - subjectsCounted > 1 ? "s" : ""} unset` : ""}</span></div>
        <div class="hero-line"><span class="micro">Target total</span><span class="num">${target} pts</span></div>
        <div class="hero-line"><span class="micro">Core (EE + TOK)</span><span class="num" style="${core === "FAIL" ? "color:var(--critical)" : ""}">${core === null ? "not set" : core === "FAIL" ? "FAILING CONDITION" : core + " pts"}</span></div>
      </div>
    </div>

    <div class="tiles">
      <div class="panel tile">
        <span class="micro">Due this week</span>
        <span class="tile-value num">${dueWeek}</span>
        <span class="tile-sub">open tasks, next 7 days</span>
      </div>
      <div class="panel tile">
        <span class="micro">Overdue</span>
        <span class="tile-value num ${overdue ? "alert" : ""}">${overdue}</span>
        <span class="tile-sub">${overdue ? "needs attention" : "all clear"}</span>
      </div>
      <div class="panel tile">
        <span class="micro">Syllabus</span>
        <span class="tile-value num">${completion}<span class="unit">%</span></span>
        <span class="tile-sub">topics complete, all subjects</span>
      </div>
    </div>
  </div>

  <div class="ov-mid">
    <div class="panel">
      <div class="micro" style="margin-bottom:10px">Next deadlines</div>
      ${deadlines.length ? deadlines.map((d) => {
        const days = daysUntil(d.date);
        return `<div class="dl-row">
          <span class="dl-date">${fmtDate(d.date)}</span>
          <span class="dl-label">${esc(d.label)}<br><span class="dl-tag">${esc(d.sub)}</span></span>
          ${fmtDaysChip(days)}
        </div>`;
      }).join("") : `<div class="empty">No upcoming deadlines. Add tasks or key dates.</div>`}
    </div>

    <div class="panel">
      <div class="micro" style="margin-bottom:10px">Assessment progress — EE · TOK · IA · IO</div>
      ${assessRows}
    </div>
  </div>

  <div class="micro" style="margin: 4px 0 10px">Subjects</div>
  <div class="subject-strip">${subjCards}</div>`;
}

/* ----- subjects ----- */

function renderSubjects() {
  const cards = state.subjects.map((s) => {
    const p = pctDone(s.topics);
    const topicsKey = `topics-open:${s.id}`;
    const gradeOpts = ["", 1, 2, 3, 4, 5, 6, 7];
    const assessBlocks = s.assessments.map((a) => {
      const key = `assess-open:${a.id}`;
      const ap = pctDone(a.milestones);
      return `<div class="expander ${ui.open.has(key) ? "open" : ""}">
        <button class="expander-toggle" data-toggle="${key}">
          <span>${esc(a.name)} — ${ap}%</span><span class="arrow">▶</span>
        </button>
        <div class="expander-body">${checklistHTML(a.milestones, `sa:${s.id}:${a.id}`)}</div>
      </div>`;
    }).join("");

    return `<div class="panel subj-card" style="--sc:${subjColor(s)}">
      <div class="subj-head">
        <div>
          <div class="subj-name">${esc(s.name)}</div>
          <div class="subj-level">${s.level} · ${s.topics.filter((t) => t.done).length}/${s.topics.length} TOPICS</div>
        </div>
      </div>

      <div class="grade-pair">
        <div class="grade-box">
          <span class="micro">Predicted</span>
          ${gradeSelect(`data-subj-grade="predicted:${s.id}"`, s.predicted ?? "", gradeOpts)}
        </div>
        <div class="grade-box">
          <span class="micro">Target</span>
          ${gradeSelect(`data-subj-grade="target:${s.id}"`, s.target ?? "", gradeOpts)}
        </div>
      </div>

      <div class="subj-progress">
        <div class="bar"><div class="bar-fill" style="width:${p}%; background:${subjColor(s)}"></div></div>
        <span class="num">${p}%</span>
      </div>

      <div class="expander ${ui.open.has(topicsKey) ? "open" : ""}">
        <button class="expander-toggle" data-toggle="${topicsKey}">
          <span>Topics & units</span><span class="arrow">▶</span>
        </button>
        <div class="expander-body">
          ${checklistHTML(s.topics, `topics:${s.id}`, { deletable: true })}
          <div class="add-row">
            <input class="field" placeholder="Add a topic…" data-add-topic="${s.id}" />
          </div>
        </div>
      </div>

      ${assessBlocks}
    </div>`;
  }).join("");

  return `
  <div class="page-head">
    <h1 class="page-title">Subjects</h1>
    <span class="page-note">Tick topics as you master them — progress feeds the overview.</span>
  </div>
  <div class="subj-grid">${cards}</div>`;
}

/* ----- assessments (EE / TOK / CAS / IA / IO) ----- */

function renderAssessments() {
  const ee = state.core.ee, tok = state.core.tok, cas = state.core.cas;
  const letterOpts = ["", "A", "B", "C", "D", "E"];

  const eePct = pctDone(ee.milestones), tokPct = pctDone(tok.milestones), casPct = pctDone(cas.milestones);

  const subjBlocks = state.subjects.map((s) =>
    s.assessments.map((a) => {
      const p = pctDone(a.milestones);
      return `<div class="panel subj-card" style="--sc:${subjColor(s)}">
        <div class="assess-head">
          <div>
            <div class="assess-title">${esc(a.name)}</div>
            <div class="assess-weight">${esc(s.name)} ${s.level} · ${esc(a.weight)}</div>
          </div>
        </div>
        <div class="assess-meter">
          <div class="bar"><div class="bar-fill" style="width:${p}%; background:${subjColor(s)}"></div></div>
          <span class="assess-pct" style="color:${subjColor(s)}">${p}%</span>
        </div>
        ${checklistHTML(a.milestones, `sa:${s.id}:${a.id}`)}
      </div>`;
    }).join("")
  ).join("");

  return `
  <div class="page-head">
    <h1 class="page-title">EE · TOK · IA</h1>
    <span class="page-note">Every internally assessed component, milestone by milestone.</span>
  </div>

  <div class="section-label">Diploma core</div>
  <div class="assess-grid">
    <div class="panel bracketed">
      <div class="assess-head">
        <div>
          <div class="assess-title">Extended Essay</div>
          <div class="assess-weight">4,000 WORDS · GRADED A–E</div>
        </div>
        <div class="core-grade">
          <span class="micro">Grade</span>
          ${gradeSelect(`class="field" data-core-grade="ee"`, ee.grade, letterOpts)}
        </div>
      </div>
      <div class="ee-meta">
        <input class="field" placeholder="EE subject (e.g. Economics)" value="${esc(ee.subject)}" data-ee-field="subject" />
        <input class="field" placeholder="Working title / research question" value="${esc(ee.title)}" data-ee-field="title" />
      </div>
      <div class="assess-meter">
        <div class="bar"><div class="bar-fill" style="width:${eePct}%"></div></div>
        <span class="assess-pct">${eePct}%</span>
      </div>
      ${checklistHTML(ee.milestones, "core:ee")}
    </div>

    <div class="panel bracketed">
      <div class="assess-head">
        <div>
          <div class="assess-title">Theory of Knowledge</div>
          <div class="assess-weight">EXHIBITION ⅓ · ESSAY ⅔ · GRADED A–E</div>
        </div>
        <div class="core-grade">
          <span class="micro">Grade</span>
          ${gradeSelect(`class="field" data-core-grade="tok"`, tok.grade, letterOpts)}
        </div>
      </div>
      <div class="assess-meter">
        <div class="bar"><div class="bar-fill" style="width:${tokPct}%"></div></div>
        <span class="assess-pct">${tokPct}%</span>
      </div>
      ${checklistHTML(tok.milestones, "core:tok")}
    </div>

    <div class="panel bracketed">
      <div class="assess-head">
        <div>
          <div class="assess-title">CAS</div>
          <div class="assess-weight">CREATIVITY · ACTIVITY · SERVICE — REQUIRED FOR THE DIPLOMA</div>
        </div>
      </div>
      <div class="assess-meter">
        <div class="bar"><div class="bar-fill" style="width:${casPct}%"></div></div>
        <span class="assess-pct">${casPct}%</span>
      </div>
      ${checklistHTML(cas.milestones, "core:cas")}
    </div>
  </div>

  <div class="section-label">Subject IA &amp; IO</div>
  <div class="assess-grid">${subjBlocks}</div>`;
}

/* ----- tasks ----- */

function filteredSortedTasks() {
  const f = ui.filters;
  let list = state.tasks.filter((t) => {
    // "__none__" filters for tasks with no subject (General / Core)
    if (f.subject === "__none__") { if (t.subjectId) return false; }
    else if (f.subject && t.subjectId !== f.subject) return false;
    if (f.type && t.type !== f.type) return false;
    if (f.status && t.status !== f.status) return false;
    if (f.q) {
      const q = f.q.toLowerCase();
      if (!(t.title + " " + t.notes + " " + taskSubjectName(t)).toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const prioRank = { High: 0, Med: 1, Low: 2 };
  const statusRank = { "Not started": 0, "In progress": 1, Done: 2 };
  const { key, dir } = ui.sort;

  list.sort((a, b) => {
    let va, vb;
    switch (key) {
      case "title": va = a.title.toLowerCase(); vb = b.title.toLowerCase(); break;
      case "subject": va = taskSubjectName(a); vb = taskSubjectName(b); break;
      case "type": va = a.type; vb = b.type; break;
      case "due": va = a.due || "9999"; vb = b.due || "9999"; break;
      case "priority": va = prioRank[a.priority] ?? 9; vb = prioRank[b.priority] ?? 9; break;
      case "status": va = statusRank[a.status] ?? 9; vb = statusRank[b.status] ?? 9; break;
      default: va = 0; vb = 0;
    }
    return (va < vb ? -1 : va > vb ? 1 : 0) * dir;
  });
  return list;
}

function taskRowHTML(t) {
  const days = daysUntil(t.due);
  const isOverdue = days !== null && days < 0 && t.status !== "Done";
  const subjOpts = [`<option value="">General / Core</option>`]
    .concat(state.subjects.map((s) => `<option value="${s.id}" ${t.subjectId === s.id ? "selected" : ""}>${esc(s.name)} ${s.level}</option>`)).join("");
  const typeOpts = TASK_TYPES.map((x) => `<option ${t.type === x ? "selected" : ""}>${x}</option>`).join("");
  const prioOpts = TASK_PRIORITIES.map((x) => `<option ${t.priority === x ? "selected" : ""}>${x}</option>`).join("");
  const statOpts = TASK_STATUSES.map((x) => `<option ${t.status === x ? "selected" : ""}>${x}</option>`).join("");
  const prioCls = t.priority === "High" ? "pr-high" : t.priority === "Med" ? "pr-med" : "pr-low";
  const statCls = t.status === "Done" ? "st-done" : t.status === "In progress" ? "st-progress" : "st-notstarted";

  return `<tr class="${isOverdue ? "overdue" : ""} ${t.status === "Done" ? "done-row" : ""}" data-row="${t.id}">
    <td style="min-width:200px"><input class="cell-input" value="${esc(t.title)}" data-task-field="title" data-id="${t.id}" placeholder="Task…" /></td>
    <td><select class="cell-input" data-task-field="subjectId" data-id="${t.id}">${subjOpts}</select></td>
    <td><select class="cell-input" data-task-field="type" data-id="${t.id}">${typeOpts}</select></td>
    <td><div class="due-cell"><input type="date" class="cell-input" value="${t.due || ""}" data-task-field="due" data-id="${t.id}" />${t.status !== "Done" ? fmtDaysChip(days) : ""}</div></td>
    <td><div class="dot-cell ${prioCls}"><span class="dot"></span><select class="cell-input" data-task-field="priority" data-id="${t.id}">${prioOpts}</select></div></td>
    <td><div class="dot-cell ${statCls}"><span class="dot"></span><select class="cell-input" data-task-field="status" data-id="${t.id}">${statOpts}</select></div></td>
    <td style="min-width:150px"><input class="cell-input" value="${esc(t.notes)}" data-task-field="notes" data-id="${t.id}" placeholder="—" /></td>
    <td><button class="icon-btn" data-del-task="${t.id}" title="Delete task">✕</button></td>
  </tr>`;
}

function taskTbodyHTML() {
  const list = filteredSortedTasks();
  if (!list.length) return `<tr><td colspan="8"><div class="empty">No tasks match. Add one below.</div></td></tr>`;
  return list.map(taskRowHTML).join("");
}

function renderTasks() {
  const f = ui.filters;
  const subjOpts = [`<option value="">All subjects</option>`, `<option value="__none__" ${f.subject === "__none__" ? "selected" : ""}>General / Core</option>`]
    .concat(state.subjects.map((s) => `<option value="${s.id}" ${f.subject === s.id ? "selected" : ""}>${esc(s.name)} ${s.level}</option>`)).join("");
  const typeOpts = [`<option value="">All types</option>`].concat(TASK_TYPES.map((x) => `<option ${f.type === x ? "selected" : ""}>${x}</option>`)).join("");
  const statOpts = [`<option value="">All statuses</option>`].concat(TASK_STATUSES.map((x) => `<option ${f.status === x ? "selected" : ""}>${x}</option>`)).join("");

  const th = (key, label) => {
    const ind = ui.sort.key === key ? `<span class="sort-ind">${ui.sort.dir === 1 ? "▲" : "▼"}</span>` : "";
    return `<th data-sort="${key}">${label}${ind}</th>`;
  };

  const open = state.tasks.filter((t) => t.status !== "Done").length;

  return `
  <div class="page-head">
    <h1 class="page-title">Tasks</h1>
    <span class="page-note">Click any cell to edit — everything saves instantly.</span>
  </div>

  <div class="task-toolbar">
    <input class="field search" placeholder="Search tasks…" value="${esc(f.q)}" id="task-search" />
    <select class="field" data-filter="subject">${subjOpts}</select>
    <select class="field" data-filter="type">${typeOpts}</select>
    <select class="field" data-filter="status">${statOpts}</select>
  </div>

  <div class="table-wrap">
    <table class="task-table">
      <thead><tr>
        ${th("title", "Task")}${th("subject", "Subject")}${th("type", "Type")}${th("due", "Due")}${th("priority", "Priority")}${th("status", "Status")}<th>Notes</th><th></th>
      </tr></thead>
      <tbody id="task-tbody">${taskTbodyHTML()}</tbody>
    </table>
  </div>

  <div class="tasks-foot">
    <button class="btn primary" data-action="add-task">+ New task</button>
    <span class="tasks-count num">${state.tasks.length} tasks · ${open} open</span>
  </div>`;
}

/* ----- deadlines ----- */

function renderDeadlines() {
  const items = upcomingDeadlines();
  let html = "";
  let lastMonth = "";
  for (const d of items) {
    const days = daysUntil(d.date);
    if (days < -60) continue; // hide long-past items
    const month = new Date(d.date + "T00:00:00").toLocaleDateString([], { month: "long", year: "numeric" }).toUpperCase();
    if (month !== lastMonth) { html += `<div class="month-label">${month}</div>`; lastMonth = month; }
    const cls = days < 0 ? "overdue" : days <= 14 ? "soon" : "";
    const daysLabel = days < 0 ? `${-days}d over` : days === 0 ? "TODAY" : `T-${days}d`;
    html += `<div class="panel dead-row">
      <span class="dead-days num ${cls}">${daysLabel}</span>
      <div class="dead-body">
        <div class="dead-title">${esc(d.label)}</div>
        <div class="dead-sub">${esc(d.sub)}</div>
      </div>
      <span class="dead-date">${fmtDate(d.date)}</span>
      ${d.kind === "key" ? `<button class="icon-btn" data-del-key="${d.id}" title="Remove key date">✕</button>` : ""}
    </div>`;
  }
  if (!html) html = `<div class="empty">Nothing scheduled. Add a key date below or set due dates on tasks.</div>`;

  return `
  <div class="page-head">
    <h1 class="page-title">Deadlines</h1>
    <span class="page-note">Task due dates and key dates, merged and counted down.</span>
  </div>
  ${html}
  <div class="panel" style="margin-top:20px">
    <div class="micro" style="margin-bottom:10px">Add key date (exam, IA deadline, mock…)</div>
    <div class="keydate-form">
      <input class="field" id="keydate-label" placeholder="e.g. Mock exams begin" />
      <input class="field" type="date" id="keydate-date" />
      <button class="btn primary" data-action="add-keydate">Add</button>
    </div>
  </div>`;
}

/* ----- calculator ----- */

function renderCalculator() {
  const cards = state.subjects.map((s) => {
    const rows = s.components.map((c, i) => `
      <tr>
        <td class="comp-name">${esc(c.name)}</td>
        <td><input class="cell-input" value="${c.weight ?? ""}" data-comp="${s.id}:${i}:weight" inputmode="decimal" /></td>
        <td><input class="cell-input" value="${c.score ?? ""}" data-comp="${s.id}:${i}:score" inputmode="decimal" placeholder="—" /></td>
      </tr>`).join("");

    const pct = weightedScore(s);
    const est = gradeFromPct(s, pct);
    const bounds = [7, 6, 5, 4, 3, 2].map((g) => `
      <span class="b-cell"><span class="b-grade">${g}</span><input value="${s.boundaries[g]}" data-bound="${s.id}:${g}" inputmode="decimal" /></span>`).join("");

    return `<div class="panel subj-card" style="--sc:${subjColor(s)}">
      <div class="subj-head">
        <div>
          <div class="subj-name">${esc(s.name)}</div>
          <div class="subj-level">${s.level}</div>
        </div>
      </div>
      <table class="comp-table">
        <thead><tr><th>Component</th><th style="text-align:right">Weight %</th><th style="text-align:right">Score %</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="calc-result">
        <div>
          <div class="calc-pct-lbl">Weighted: <span class="num">${pct === null ? "—" : pct.toFixed(1) + "%"}</span></div>
          <div class="micro" style="margin-top:2px">Estimated grade</div>
        </div>
        <span class="calc-est" style="color:${subjColor(s)}">${est ?? "—"}</span>
        <button class="btn small" data-apply-grade="${s.id}" ${est === null ? "disabled" : ""}>Set as predicted</button>
      </div>
      <div class="bounds"><span class="micro" style="margin-right:6px">Boundaries ≥</span>${bounds}</div>
    </div>`;
  }).join("");

  const core = corePoints();
  const { pts } = predictedTotal();
  const letterOpts = ["", "A", "B", "C", "D", "E"];

  return `
  <div class="page-head">
    <h1 class="page-title">Grade Calculator</h1>
    <span class="page-note">Enter component scores as %. Boundaries are editable — match your school's.</span>
  </div>

  <div class="panel bracketed core-calc" style="margin-bottom:14px">
    <div class="micro" style="margin-bottom:12px">Diploma core — EE + TOK matrix</div>
    <div class="core-selects">
      <div class="grade-box">
        <span class="micro">EE grade</span>
        ${gradeSelect(`data-core-grade="ee"`, state.core.ee.grade, letterOpts)}
      </div>
      <div class="grade-box">
        <span class="micro">TOK grade</span>
        ${gradeSelect(`data-core-grade="tok"`, state.core.tok.grade, letterOpts)}
      </div>
      <div class="grade-box">
        <span class="micro">Core points</span>
        <div class="calc-est num" style="${core === "FAIL" ? "color:var(--critical); font-size:15px" : ""}">${core === null ? "—" : core === "FAIL" ? "FAIL" : core}</div>
      </div>
      <div class="grade-box" style="border-color: rgba(57,135,229,0.4)">
        <span class="micro">Predicted diploma total</span>
        <div class="calc-est num" style="color:var(--accent)">${pts} / 45</div>
      </div>
    </div>
    <div class="matrix-note">Official matrix: A+A→3 … D+D→0. An E in either EE or TOK is a failing condition. Pass needs ≥24 points.</div>
  </div>

  <div class="calc-grid">${cards}</div>`;
}

/* ---------- mutations via delegated events ---------- */

/* resolve a checklist path like "topics:math:3", "sa:math:math-ia:2", "core:ee:5" */
function itemsForPath(path) {
  const parts = path.split(":");
  if (parts[0] === "topics") return subjById(parts[1])?.topics;
  if (parts[0] === "core") return state.core[parts[1]]?.milestones;
  if (parts[0] === "sa") {
    const s = subjById(parts[1]);
    return s?.assessments.find((a) => a.id === parts[2])?.milestones;
  }
  return null;
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab],[data-toggle],[data-action],[data-del-item],[data-del-task],[data-del-key],[data-sort],[data-apply-grade]");
  if (!t) return;

  if (t.dataset.tab) { ui.tab = t.dataset.tab; render(); return; }

  if (t.dataset.toggle) {
    const k = t.dataset.toggle;
    ui.open.has(k) ? ui.open.delete(k) : ui.open.add(k);
    render(); return;
  }

  if (t.dataset.sort) {
    const key = t.dataset.sort;
    if (ui.sort.key === key) ui.sort.dir *= -1; else ui.sort = { key, dir: 1 };
    render(); return;
  }

  if (t.dataset.delItem) {
    const [prefix, idxStr] = [t.dataset.delItem.slice(0, t.dataset.delItem.lastIndexOf(":")), t.dataset.delItem.slice(t.dataset.delItem.lastIndexOf(":") + 1)];
    const items = itemsForPath(prefix);
    if (items) { items.splice(Number(idxStr), 1); save(); render(); }
    return;
  }

  if (t.dataset.delTask) {
    state.tasks = state.tasks.filter((x) => x.id !== t.dataset.delTask);
    save(); render(); return;
  }

  if (t.dataset.delKey) {
    state.keyDates = state.keyDates.filter((x) => x.id !== t.dataset.delKey);
    save(); render(); return;
  }

  if (t.dataset.applyGrade) {
    const s = subjById(t.dataset.applyGrade);
    if (s) {
      const est = gradeFromPct(s, weightedScore(s));
      if (est !== null) { s.predicted = est; save(); render(); }
    }
    return;
  }

  switch (t.dataset.action) {
    case "add-task": {
      state.tasks.unshift({ id: uid(), title: "", subjectId: "", type: "Homework", due: "", priority: "Med", status: "Not started", notes: "" });
      save(); render();
      const first = document.querySelector('#task-tbody input[data-task-field="title"]');
      if (first) first.focus();
      break;
    }
    case "add-keydate": {
      const label = document.getElementById("keydate-label")?.value.trim();
      const date = document.getElementById("keydate-date")?.value;
      if (label && date) {
        state.keyDates.push({ id: uid(), label, date });
        save(); render();
      }
      break;
    }
    case "export-json": exportJSON(); break;
    case "export-csv": exportCSV(); break;
    case "import-json": document.getElementById("import-file").click(); break;
    case "reset-all": {
      if (confirm("Reset ALL data back to the starter template? Export a backup first if you want to keep anything.")) {
        state = clone(SEED); save(); render();
      }
      break;
    }
  }
});

document.addEventListener("change", (e) => {
  const el = e.target;

  if (el.dataset.check) {
    const path = el.dataset.check;
    const prefix = path.slice(0, path.lastIndexOf(":"));
    const idx = Number(path.slice(path.lastIndexOf(":") + 1));
    const items = itemsForPath(prefix);
    if (items && items[idx]) { items[idx].done = el.checked; save(); render(); }
    return;
  }

  if (el.dataset.subjGrade) {
    const [field, id] = el.dataset.subjGrade.split(":");
    const s = subjById(id);
    if (s) { s[field] = el.value === "" ? null : Number(el.value); save(); render(); }
    return;
  }

  if (el.dataset.coreGrade) {
    state.core[el.dataset.coreGrade].grade = el.value;
    save(); render(); return;
  }

  if (el.dataset.eeField) {
    state.core.ee[el.dataset.eeField] = el.value;
    save(); return;
  }

  if (el.dataset.taskField) {
    const task = state.tasks.find((x) => x.id === el.dataset.id);
    if (task) {
      task[el.dataset.taskField] = el.value;
      save();
      // re-render for chips/colors, unless user is mid-typing in a text cell
      if (el.tagName === "SELECT" || el.type === "date") render();
      else document.getElementById("task-tbody").innerHTML = taskTbodyHTML();
    }
    return;
  }

  if (el.dataset.filter) {
    ui.filters[el.dataset.filter] = el.value;
    render(); return;
  }

  if (el.dataset.comp) {
    const [id, idx, field] = el.dataset.comp.split(":");
    const s = subjById(id);
    if (s && s.components[idx]) {
      s.components[idx][field] = el.value === "" ? null : parseFloat(el.value);
      save(); render();
    }
    return;
  }

  if (el.dataset.bound) {
    const [id, g] = el.dataset.bound.split(":");
    const s = subjById(id);
    if (s) { s.boundaries[g] = parseFloat(el.value) || 0; save(); render(); }
    return;
  }

  if (el.id === "session-input") {
    state.meta.session = el.value; save(); return;
  }
});

/* live search without losing focus */
document.addEventListener("input", (e) => {
  if (e.target.id === "task-search") {
    ui.filters.q = e.target.value;
    const tbody = document.getElementById("task-tbody");
    if (tbody) tbody.innerHTML = taskTbodyHTML();
  }
});

/* add topic on Enter */
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.dataset && e.target.dataset.addTopic) {
    const s = subjById(e.target.dataset.addTopic);
    const v = e.target.value.trim();
    if (s && v) {
      s.topics.push({ t: v, done: false });
      ui.open.add(`topics-open:${s.id}`);
      save(); render();
      const box = document.querySelector(`[data-add-topic="${s.id}"]`);
      if (box) box.focus();
    }
  }
});

/* ---------- export / import ---------- */

function download(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function stamp() { return new Date().toISOString().slice(0, 10); }

function exportJSON() {
  download(`ibdp-backup-${stamp()}.json`, JSON.stringify(state, null, 2), "application/json");
}

function csvEsc(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportCSV() {
  const head = "Task,Subject,Type,Due,Priority,Status,Notes";
  const rows = state.tasks.map((t) =>
    [t.title, taskSubjectName(t), t.type, t.due, t.priority, t.status, t.notes].map(csvEsc).join(",")
  );
  download(`ibdp-tasks-${stamp()}.csv`, [head, ...rows].join("\n"), "text/csv");
}

document.getElementById("import-file").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !Array.isArray(data.subjects)) throw new Error("bad shape");
      state = data;
      save(); render();
      alert("Backup imported.");
    } catch {
      alert("That file doesn't look like a valid backup (.json exported from this app).");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

/* ---------- init ---------- */

document.getElementById("session-input").value = state.meta?.session ?? "";
render();
