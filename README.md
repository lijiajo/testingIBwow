# IBDP Mission Control

A personal IB Diploma dashboard that runs entirely in your browser — no accounts, no
database, no build step. Track your six subjects, EE / TOK / CAS / IA / IO progress
milestone-by-milestone, manage tasks in a spreadsheet-style table, count down
deadlines, and calculate your predicted diploma total out of 45.

![screenshot](docs/screenshot.png)

## What's inside

| Tab | What it does |
|---|---|
| **Overview** | Predicted /45 ring, tasks due this week, overdue count, syllabus completion, next deadlines, progress bars for every EE/TOK/IA/IO component |
| **Subjects** | One card per subject: predicted + target grade, syllabus topic checklists (add/remove your own topics), and that subject's IA/IO milestones |
| **EE · TOK · IA** | Detailed milestone trackers for the Extended Essay (with RPPF steps), TOK exhibition + essay, CAS, and every subject's IA/IO |
| **Tasks** | Spreadsheet-style table — inline editing, sort by any column, filter by subject/type/status, search, color-coded priority & status, automatic red overdue highlighting |
| **Deadlines** | Task due dates + key dates (exams, IA deadlines) merged into one countdown list, grouped by month |
| **Calculator** | Per-subject component scores × weights → estimated grade (editable boundaries), plus the official EE+TOK core points matrix and diploma total |

Seeded subjects: **Math AA HL · English A Lang & Lit HL · Economics HL ·
Business Management SL · Indonesian A Lang & Lit SL · ESS SL** — with real
syllabus units and official component weightings (all editable).

## How to run it on your computer

You need the three files served over `http://localhost` (any simple server works).

**Option A — Python (already installed on most computers):**

```bash
cd path/to/this/folder
python3 -m http.server 8000
# Windows: py -m http.server 8000
```

Open **http://localhost:8000** in your browser. That's it.

**Option B — Node:**

```bash
cd path/to/this/folder
npx serve .
```

Open the URL it prints (usually **http://localhost:3000**).

**On your phone (same wifi):** find your computer's local IP (e.g. `192.168.1.20`)
and open `http://192.168.1.20:8000` in your phone's browser while the server runs.

> You *can* also just double-click `index.html`, but browsers tie saved data to how
> the page was opened — so pick one way of opening it and stick with it, or your
> data will appear "missing" when you switch.

## How saving works

- Every edit **saves automatically** to your browser's local storage (watch the
  "● saved" indicator in the sidebar). Close the tab, shut down, come back — it's all there.
- Data lives **per browser, per device**. Your phone and laptop each keep their own copy.
- **Back up** anytime with *Export backup (.json)* in the sidebar, and restore or move
  to another device with *Import backup*. *Export tasks (.csv)* opens in Excel/Sheets.
- Don't clear the browser's site data for localhost without exporting first.

## Folder structure

```
index.html   app shell (sidebar, tabs)
styles.css   the whole dark HUD theme
seed.js      first-run data: subjects, syllabus topics, milestones, weightings
app.js       state, autosave, rendering, calculator logic
```

## Making it yours

- Grades, targets, topics, weights, and boundaries are all editable in the UI.
- The starter key dates are placeholders — replace them with your school's real
  IA/EE deadlines in the **Deadlines** tab.
- Want different seed data (e.g. different works for English)? Edit `seed.js`, then
  use *Reset all data* (export a backup first).

## Later upgrades (if you want them)

- **Access from anywhere:** deploy the folder free on Netlify/Vercel/GitHub Pages —
  it's static files, so it just works. Data still stays per-device unless you add a
  cloud store (e.g. Supabase).
- **Cross-device sync:** the export/import JSON is the manual way; a cloud backend
  is the automatic way.
