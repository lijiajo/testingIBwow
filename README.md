# IBDP Mission Control

Your personal IB Diploma dashboard. It runs in your web browser, looks like a
clean paper planner, and remembers everything you type — no account, no
internet needed once it's running.

![screenshot](docs/screenshot.png)

## What each tab does

- **Overview** — your predicted total out of 45, tasks due this week, what's
  overdue, and your next deadlines. Your daily starting point.
- **Subjects** — one card per subject. Set your predicted and target grade,
  and tick off syllabus topics as you learn them.
- **EE · TOK · IA** — step-by-step checklists for the Extended Essay, TOK,
  CAS, and every IA and IO. Tick a step, watch the progress bar move.
- **Tasks** — your to-do list, laid out like a spreadsheet. Click any cell to
  edit it. Overdue tasks turn red on their own.
- **Deadlines** — everything with a date, in order, with a countdown.
- **Calculator** — type in your test scores and it estimates your grade per
  subject and your diploma total.

Your six subjects are already loaded: Math AA HL, English A Lang & Lit HL,
Economics HL, Business Management SL, Indonesian A SL, and ESS SL.

## How to run it (step by step, no experience needed)

Think of this folder as a tiny website that lives on your computer. To open
it, you start a little "server" with one command, then visit it in Chrome.
It sounds technical but it's genuinely two steps once you've done it once.

### First time setup

**Step 1 — Get the folder onto your computer.**
On the GitHub page for this project, click the green **Code** button, then
**Download ZIP**. Unzip it somewhere easy to find, like your Desktop.

**Step 2 — Open a terminal.** (A terminal is just a window where you type
commands.)
- **Windows:** press the Start button, type `powershell`, press Enter.
- **Mac:** press `Cmd + Space`, type `terminal`, press Enter.

**Step 3 — Point the terminal at the folder.**
Type `cd ` (that's cd and a space), then **drag the unzipped folder from
your Desktop onto the terminal window** — the path fills itself in.
Press Enter.

**Step 4 — Start the dashboard.** Copy-paste one of these and press Enter:

- Windows: `py -m http.server 8000`
- Mac: `python3 -m http.server 8000`

If it prints something like `Serving HTTP on ... port 8000` — it's working.
(If Windows says Python isn't installed, a Microsoft Store window usually
pops up — install it from there, it's free, then run the command again.)

**Step 5 — Open your browser** and go to:

```
http://localhost:8000
```

That's your dashboard. **Bookmark it.**

### Every time after that

1. Open the terminal
2. `cd` into the folder (Step 3 above)
3. Run the Step 4 command
4. Open your bookmark

To stop it, just close the terminal window. Your data is already saved.

### Common questions

- **"I closed the terminal and the page won't load!"** — The terminal window
  has to stay open while you use the dashboard. Minimize it, don't close it.
- **"Can I open it on my phone?"** — Yes, if your phone is on the same wifi.
  Ask your computer for its local IP address (Windows: type `ipconfig` in the
  terminal; Mac: System Settings → Wi-Fi → Details) and visit
  `http://THAT-ADDRESS:8000` on your phone. Note: your phone keeps its *own*
  copy of the data.
- **"Do I need internet?"** — Only for the nice font. Everything else works
  offline.

## How saving works (important!)

- Everything you type **saves by itself, instantly**. You'll see "● saved" in
  the sidebar flash whenever it does. Close everything, come back next week —
  it's all still there.
- Your data lives inside **your browser on your computer**. So always open
  the dashboard the same way (the localhost bookmark), and don't use
  "Clear browsing data" on it without backing up first.
- **Backing up:** click **Export backup (.json)** in the sidebar — it
  downloads one file containing everything. Keep it in Google Drive or
  wherever. **Import backup** loads it back (or moves your data to another
  computer). **Export tasks (.csv)** gives you a file that opens in Excel
  or Google Sheets.

## The files (in case you're curious)

```
index.html   the page itself
styles.css   the design (serif minimalist theme)
seed.js      the starter data — subjects, topics, checklists
app.js       the brains — saving, calculating, rendering
```

The starter key dates in the Deadlines tab are guesses — replace them with
your school's real IA and EE deadlines.
