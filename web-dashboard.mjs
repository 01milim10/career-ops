#!/usr/bin/env node
/**
 * Career-Ops Web Dashboard
 * Run: node web-dashboard.mjs
 * Opens: http://localhost:3000
 */

import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());

// ── Parsers ───────────────────────────────────────────────────────────────────

function parseApplications() {
  const file = path.join(ROOT, 'data/applications.md');
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const rows = [];
  for (const line of lines) {
    if (!line.startsWith('|')) continue;
    if (/^\|[\s-]+\|/.test(line)) continue;
    const cols = line.split('|').slice(1, -1).map(c => c.trim());
    if (cols[0] === '#' || cols.length < 8) continue;
    const reportMatch = cols[7]?.match(/\[(\d+)\]\(([^)]+)\)/);
    rows.push({
      num:        cols[0],
      date:       cols[1],
      company:    cols[2],
      role:       cols[3],
      score:      cols[4],
      status:     cols[5],
      pdf:        cols[6],
      reportNum:  reportMatch ? reportMatch[1] : null,
      reportPath: reportMatch ? reportMatch[2] : null,
      notes:      cols[8] || '',
      track:      cols[9] || '',
    });
  }
  return rows;
}

function computeStats(apps) {
  const total = apps.length;
  const byStatus = {};
  const byTrack = {};
  let scoreSum = 0, scoreCount = 0;
  for (const a of apps) {
    byStatus[a.status] = (byStatus[a.status] || 0) + 1;
    const t = a.track || 'Untagged';
    byTrack[t] = (byTrack[t] || 0) + 1;
    const s = parseFloat(a.score);
    if (!isNaN(s)) { scoreSum += s; scoreCount++; }
  }
  const avgScore = scoreCount ? (scoreSum / scoreCount).toFixed(1) : '—';
  const interviews = (byStatus['Interview'] || 0) + (byStatus['Responded'] || 0);
  const offers = byStatus['Offer'] || 0;
  return { total, byStatus, byTrack, avgScore, interviews, offers };
}

// ── Write helpers ─────────────────────────────────────────────────────────────

function patchColumn(num, colIndex, newValue) {
  const file = path.join(ROOT, 'data/applications.md');
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  let updated = false;
  const newLines = lines.map(line => {
    if (!line.startsWith('|')) return line;
    const cols = line.split('|').slice(1, -1).map(c => c.trim());
    if (cols[0] !== num) return line;
    const parts = line.split('|');
    // parts[0]='' parts[1]=# parts[2]=date ... parts[colIndex+1]=target col
    parts[colIndex + 1] = ` ${newValue} `;
    updated = true;
    return parts.join('|');
  });
  if (!updated) return false;
  fs.writeFileSync(file, newLines.join('\n'));
  return true;
}

// ── API routes ────────────────────────────────────────────────────────────────

const VALID_STATUSES = ['Evaluated','Applied','Responded','Interview','Offer','Rejected','Discarded','SKIP'];
const VALID_TRACKS   = ['JFSD','MERN','BA',''];

app.patch('/api/apps/:num/status', (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  // Status is column index 5 (cols[5]) → parts index 6
  const ok = patchColumn(req.params.num, 5, status);
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

app.patch('/api/apps/:num/track', (req, res) => {
  const { track } = req.body;
  if (!VALID_TRACKS.includes(track)) return res.status(400).json({ error: 'Invalid track' });
  // Track is column index 9 (cols[9]) → parts index 10
  const ok = patchColumn(req.params.num, 9, track);
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

app.get('/api/apps', (_, res) => {
  const apps = parseApplications();
  const stats = computeStats(apps);
  res.json({ apps, stats });
});

app.get('/api/report', (req, res) => {
  const rel = req.query.path;
  if (!rel) return res.status(400).json({ error: 'Missing path' });
  const abs = path.resolve(ROOT, rel);
  if (!abs.startsWith(ROOT)) return res.status(403).json({ error: 'Forbidden' });
  if (!fs.existsSync(abs)) return res.status(404).json({ error: 'Not found' });
  res.type('text/plain').send(fs.readFileSync(abs, 'utf8'));
});

// ── HTML ──────────────────────────────────────────────────────────────────────

const HTML = `<!DOCTYPE html>
<html lang="en" class="h-full">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Career-Ops Dashboard</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
  <style>
    body { background: #0f172a; color: #e2e8f0; font-family: 'Inter', system-ui, sans-serif; }
    .prose-report h1 { font-size: 1.4rem; font-weight: 700; margin-bottom: .75rem; color: #f1f5f9; border-bottom: 1px solid #334155; padding-bottom: .5rem; }
    .prose-report h2 { font-size: 1.1rem; font-weight: 600; margin: 1.25rem 0 .5rem; color: #94a3b8; text-transform: uppercase; letter-spacing: .05em; font-size: .8rem; }
    .prose-report p { margin-bottom: .75rem; line-height: 1.6; color: #cbd5e1; }
    .prose-report table { width: 100%; border-collapse: collapse; margin-bottom: 1rem; font-size: .85rem; }
    .prose-report th { background: #1e293b; padding: .4rem .75rem; text-align: left; color: #94a3b8; font-weight: 600; font-size: .75rem; text-transform: uppercase; letter-spacing: .05em; border-bottom: 1px solid #334155; }
    .prose-report td { padding: .4rem .75rem; border-bottom: 1px solid #1e293b; color: #cbd5e1; vertical-align: top; }
    .prose-report tr:last-child td { border-bottom: none; }
    .prose-report ul { margin-bottom: .75rem; padding-left: 1.25rem; }
    .prose-report li { margin-bottom: .25rem; color: #cbd5e1; list-style: disc; }
    .prose-report strong { color: #f1f5f9; font-weight: 600; }
    .prose-report blockquote { border-left: 3px solid #4f46e5; padding-left: 1rem; color: #94a3b8; font-style: italic; margin: .75rem 0; }
    .prose-report code { background: #1e293b; padding: .15rem .4rem; border-radius: .25rem; font-size: .85em; color: #a78bfa; }
    .prose-report hr { border-color: #334155; margin: 1rem 0; }
    .score-chip { display: inline-flex; align-items: center; padding: .15rem .5rem; border-radius: .375rem; font-size: .75rem; font-weight: 700; font-variant-numeric: tabular-nums; }
    .status-badge { display: inline-flex; align-items: center; padding: .15rem .6rem; border-radius: 9999px; font-size: .7rem; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; }
    tr.app-row:hover td { background: #1e293b; cursor: pointer; }
    .track-tab { padding: .35rem .9rem; border-radius: .5rem; font-size: .8rem; font-weight: 600; cursor: pointer; transition: all .15s; border: 1px solid transparent; white-space: nowrap; }
    .track-tab.active { background: #4f46e5; color: #fff; border-color: #6366f1; }
    .track-tab:not(.active) { background: #1e293b; color: #94a3b8; border-color: #334155; }
    .track-tab:not(.active):hover { background: #334155; color: #e2e8f0; }
    .panel-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.6); backdrop-filter: blur(2px); z-index: 40; display: none; }
    .panel-overlay.open { display: block; }
    .report-panel { position: fixed; top: 0; right: 0; width: min(820px, 100vw); height: 100vh; background: #0f172a; border-left: 1px solid #334155; z-index: 50; transform: translateX(100%); transition: transform .25s ease; overflow-y: auto; }
    .report-panel.open { transform: translateX(0); }
    .track-pill { display: inline-flex; align-items: center; padding: .1rem .45rem; border-radius: 9999px; font-size: .65rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; }
  </style>
</head>
<body class="min-h-full">

<!-- Header -->
<div class="border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 bg-slate-900/90 backdrop-blur z-30">
  <div class="flex items-center gap-3">
    <svg class="w-6 h-6 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
    <span class="font-semibold text-slate-100 text-lg">Career-Ops</span>
    <span class="text-slate-500 text-sm hidden sm:inline">Job Search Dashboard</span>
  </div>
  <div class="flex items-center gap-3">
    <span id="last-refresh" class="text-xs text-slate-500 hidden sm:inline"></span>
    <button onclick="loadData()" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-md border border-slate-700 transition-colors">Refresh</button>
  </div>
</div>

<!-- Stats -->
<div class="px-6 py-5 grid grid-cols-2 md:grid-cols-4 gap-4 border-b border-slate-800">
  <div class="bg-slate-800/60 rounded-xl p-4 border border-slate-700">
    <div class="text-xs text-slate-400 uppercase tracking-wider mb-1">Total Applications</div>
    <div id="stat-total" class="text-3xl font-bold text-slate-100">—</div>
  </div>
  <div class="bg-slate-800/60 rounded-xl p-4 border border-slate-700">
    <div class="text-xs text-slate-400 uppercase tracking-wider mb-1">Avg Score</div>
    <div id="stat-score" class="text-3xl font-bold text-slate-100">—</div>
  </div>
  <div class="bg-slate-800/60 rounded-xl p-4 border border-slate-700">
    <div class="text-xs text-slate-400 uppercase tracking-wider mb-1">Interviews / Responses</div>
    <div id="stat-interviews" class="text-3xl font-bold text-emerald-400">—</div>
  </div>
  <div class="bg-slate-800/60 rounded-xl p-4 border border-slate-700">
    <div class="text-xs text-slate-400 uppercase tracking-wider mb-1">Offers</div>
    <div id="stat-offers" class="text-3xl font-bold text-yellow-400">—</div>
  </div>
</div>

<!-- Status breakdown -->
<div id="status-breakdown" class="px-6 py-3 flex flex-wrap gap-2 border-b border-slate-800 text-xs"></div>

<!-- Track tabs -->
<div class="px-6 py-3 border-b border-slate-800 bg-slate-900/60">
  <div class="flex items-center gap-2 flex-wrap">
    <span class="text-xs text-slate-500 mr-1 uppercase tracking-wider">Track</span>
    <button id="tab-all" class="track-tab active" onclick="setTrack('')">All</button>
    <button id="tab-JFSD" class="track-tab" onclick="setTrack('JFSD')">
      ☕ JFSD <span id="count-JFSD" class="ml-1.5 opacity-60 text-xs"></span>
    </button>
    <button id="tab-MERN" class="track-tab" onclick="setTrack('MERN')">
      🟩 MERN <span id="count-MERN" class="ml-1.5 opacity-60 text-xs"></span>
    </button>
    <button id="tab-BA" class="track-tab" onclick="setTrack('BA')">
      📊 Business Analyst <span id="count-BA" class="ml-1.5 opacity-60 text-xs"></span>
    </button>
    <div class="ml-auto flex items-center gap-2">
      <span id="track-stats" class="text-xs text-slate-500"></span>
    </div>
  </div>
</div>

<!-- Filter bar -->
<div class="px-6 py-3 flex flex-wrap items-center gap-3 border-b border-slate-800 bg-slate-900/40 sticky top-[61px] z-20">
  <input id="filter-text" oninput="renderTable()" type="text" placeholder="Search company, role, notes…"
    class="bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-500 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64" />
  <select id="filter-status" onchange="renderTable()"
    class="bg-slate-800 border border-slate-700 text-slate-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
    <option value="">All statuses</option>
    <option>Applied</option><option>Evaluated</option><option>Responded</option>
    <option>Interview</option><option>Offer</option><option>Rejected</option>
    <option>Discarded</option><option>SKIP</option>
  </select>
  <select id="filter-score" onchange="renderTable()"
    class="bg-slate-800 border border-slate-700 text-slate-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
    <option value="">All scores</option>
    <option value="high">High (≥ 3.5)</option>
    <option value="mid">Mid (2.5–3.4)</option>
    <option value="low">Low (< 2.5)</option>
  </select>
  <span id="filter-count" class="text-xs text-slate-500 ml-auto"></span>
</div>

<!-- Table -->
<div class="px-6 py-4 overflow-x-auto">
  <table class="w-full text-sm">
    <thead>
      <tr class="text-left text-xs text-slate-500 uppercase tracking-wider">
        <th class="pb-3 pr-4 w-10">#</th>
        <th class="pb-3 pr-4">Date</th>
        <th class="pb-3 pr-4">Company</th>
        <th class="pb-3 pr-4">Role</th>
        <th class="pb-3 pr-4 w-20 text-center">Score</th>
        <th class="pb-3 pr-4 w-28">Status</th>
        <th class="pb-3 pr-4 w-28">Track</th>
        <th class="pb-3">Notes</th>
      </tr>
    </thead>
    <tbody id="app-table"></tbody>
  </table>
  <div id="empty-state" class="hidden py-16 text-center text-slate-500">No applications match your filters.</div>
</div>

<!-- Report panel overlay -->
<div id="panel-overlay" class="panel-overlay" onclick="closePanel()"></div>
<div id="report-panel" class="report-panel">
  <div class="sticky top-0 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-6 py-4 flex items-center justify-between">
    <span id="panel-title" class="font-semibold text-slate-100 text-sm truncate pr-4"></span>
    <button onclick="closePanel()" class="text-slate-400 hover:text-slate-100 flex-shrink-0">
      <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
    </button>
  </div>
  <div id="panel-content" class="px-6 py-5 prose-report text-sm"></div>
</div>

<script>
const STATUS_COLORS = {
  Applied:   'bg-blue-900/60 text-blue-300 border border-blue-700',
  Evaluated: 'bg-slate-700/60 text-slate-300 border border-slate-600',
  Responded: 'bg-cyan-900/60 text-cyan-300 border border-cyan-700',
  Interview: 'bg-purple-900/60 text-purple-300 border border-purple-700',
  Offer:     'bg-emerald-900/60 text-emerald-300 border border-emerald-700',
  Rejected:  'bg-red-900/60 text-red-400 border border-red-700',
  Discarded: 'bg-slate-700/40 text-slate-500 border border-slate-600',
  SKIP:      'bg-orange-900/60 text-orange-400 border border-orange-700',
};

const TRACK_COLORS = {
  JFSD: 'bg-indigo-900/70 text-indigo-300 border border-indigo-700',
  MERN: 'bg-emerald-900/70 text-emerald-300 border border-emerald-700',
  BA:   'bg-amber-900/70 text-amber-300 border border-amber-700',
  '':   'bg-slate-800 text-slate-500 border border-slate-700',
};

const VALID_STATUSES = ['Evaluated','Applied','Responded','Interview','Offer','Rejected','Discarded','SKIP'];
const VALID_TRACKS   = ['JFSD','MERN','BA',''];

let allApps = [];
let activeTrack = '';

async function loadData() {
  const res = await fetch('/api/apps');
  const { apps, stats } = await res.json();
  allApps = apps;

  document.getElementById('stat-total').textContent = stats.total;
  document.getElementById('stat-score').textContent = stats.avgScore;
  document.getElementById('stat-interviews').textContent = stats.interviews;
  document.getElementById('stat-offers').textContent = stats.offers;
  document.getElementById('last-refresh').textContent = 'Updated ' + new Date().toLocaleTimeString();

  // Status breakdown
  const breakdown = document.getElementById('status-breakdown');
  breakdown.innerHTML = Object.entries(stats.byStatus)
    .sort((a,b) => b[1]-a[1])
    .map(([s,n]) => \`<span class="status-badge \${STATUS_COLORS[s]||'bg-slate-700 text-slate-300'}">\${s} <span class="ml-1.5 opacity-70">\${n}</span></span>\`)
    .join('');

  // Track tab counts
  for (const t of ['JFSD','MERN','BA']) {
    const el = document.getElementById('count-' + t);
    if (el) el.textContent = stats.byTrack[t] || 0;
  }

  // Track stats line
  const trackParts = Object.entries(stats.byTrack).map(([t,n]) => \`\${t}: \${n}\`);
  document.getElementById('track-stats').textContent = trackParts.join(' · ');

  renderTable();
}

function setTrack(track) {
  activeTrack = track;
  document.querySelectorAll('.track-tab').forEach(el => el.classList.remove('active'));
  const tabId = track === '' ? 'tab-all' : 'tab-' + track;
  document.getElementById(tabId)?.classList.add('active');
  renderTable();
}

function scoreColor(raw) {
  const s = parseFloat(raw);
  if (isNaN(s)) return 'bg-slate-700 text-slate-400';
  if (s >= 3.5) return 'bg-emerald-900/60 text-emerald-300';
  if (s >= 2.5) return 'bg-yellow-900/60 text-yellow-300';
  return 'bg-red-900/60 text-red-400';
}

function renderTable() {
  const q = document.getElementById('filter-text').value.toLowerCase();
  const statusFilter = document.getElementById('filter-status').value;
  const scoreFilter = document.getElementById('filter-score').value;

  const filtered = allApps.filter(a => {
    if (activeTrack && a.track !== activeTrack) return false;
    if (q && !(\`\${a.company} \${a.role} \${a.notes} \${a.track}\`).toLowerCase().includes(q)) return false;
    if (statusFilter && a.status !== statusFilter) return false;
    if (scoreFilter) {
      const s = parseFloat(a.score);
      if (scoreFilter === 'high' && s < 3.5) return false;
      if (scoreFilter === 'mid' && (s < 2.5 || s >= 3.5)) return false;
      if (scoreFilter === 'low' && s >= 2.5) return false;
    }
    return true;
  });

  document.getElementById('filter-count').textContent = filtered.length + ' of ' + allApps.length;
  document.getElementById('empty-state').classList.toggle('hidden', filtered.length > 0);

  const tbody = document.getElementById('app-table');
  tbody.innerHTML = filtered.map(a => {
    const badgeClass = STATUS_COLORS[a.status] || 'bg-slate-700 text-slate-300';
    const trackClass = TRACK_COLORS[a.track] || TRACK_COLORS[''];
    const hasReport = !!a.reportPath;
    const statusOptions = VALID_STATUSES.map(s =>
      \`<option value="\${s}" \${s === a.status ? 'selected' : ''}>\${s}</option>\`
    ).join('');
    const trackOptions = [
      \`<option value="" \${!a.track ? 'selected' : ''}>— unset —</option>\`,
      ...VALID_TRACKS.filter(t => t).map(t =>
        \`<option value="\${t}" \${t === a.track ? 'selected' : ''}>\${t}</option>\`
      )
    ].join('');

    return \`<tr class="app-row border-t border-slate-800/50 transition-colors"
        data-report="\${a.reportPath||''}" data-company="\${a.company}" data-role="\${a.role}" data-num="\${a.num}">
      <td class="py-3 pr-4 text-slate-500 text-xs font-mono">\${a.num}</td>
      <td class="py-3 pr-4 text-slate-400 text-xs whitespace-nowrap">\${a.date}</td>
      <td class="py-3 pr-4">
        <div class="font-medium text-slate-200">\${a.company}</div>
        \${hasReport ? '<div class="text-xs text-indigo-400 mt-0.5">Report ↗</div>' : ''}
      </td>
      <td class="py-3 pr-4 text-slate-300 max-w-xs">\${a.role}</td>
      <td class="py-3 pr-4 text-center">
        <span class="score-chip \${scoreColor(a.score)}">\${a.score}</span>
      </td>
      <td class="py-3 pr-4" onclick="event.stopPropagation()">
        <select onchange="updateStatus('\${a.num}', this.value)"
          class="bg-transparent border-0 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded px-1 py-0.5 cursor-pointer"
          style="appearance:auto; color:inherit">
          \${statusOptions}
        </select>
      </td>
      <td class="py-3 pr-4" onclick="event.stopPropagation()">
        <select onchange="updateTrack('\${a.num}', this.value)"
          class="bg-transparent border-0 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded px-1 py-0.5 cursor-pointer \${trackClass}"
          style="appearance:auto; color:inherit">
          \${trackOptions}
        </select>
      </td>
      <td class="py-3 text-slate-500 text-xs max-w-xs truncate">\${a.notes}</td>
    </tr>\`;
  }).join('');

  tbody.querySelectorAll('tr.app-row').forEach(row => {
    row.addEventListener('click', () => {
      const rp = row.dataset.report;
      if (rp) openReport(rp, row.dataset.company + ' — ' + row.dataset.role);
    });
  });
}

async function updateStatus(num, newStatus) {
  await fetch(\`/api/apps/\${num}/status\`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: newStatus }),
  });
  await loadData();
}

async function updateTrack(num, newTrack) {
  await fetch(\`/api/apps/\${num}/track\`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ track: newTrack }),
  });
  await loadData();
}

async function openReport(reportPath, title) {
  document.getElementById('panel-title').textContent = title;
  document.getElementById('panel-content').innerHTML = '<div class="text-slate-500 text-xs py-8 text-center">Loading…</div>';
  document.getElementById('panel-overlay').classList.add('open');
  document.getElementById('report-panel').classList.add('open');
  document.body.style.overflow = 'hidden';

  try {
    const res = await fetch('/api/report?path=' + encodeURIComponent(reportPath));
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      document.getElementById('panel-content').innerHTML =
        \`<div class="text-red-400 text-sm py-8 text-center">Could not load report: \${err.error || res.statusText}<br/><span class="text-slate-500 text-xs mt-2 block">\${reportPath}</span></div>\`;
      return;
    }
    const md = await res.text();
    document.getElementById('panel-content').innerHTML = marked.parse(md);
  } catch (e) {
    document.getElementById('panel-content').innerHTML =
      \`<div class="text-red-400 text-sm py-8 text-center">Network error: \${e.message}</div>\`;
  }
}

function closePanel() {
  document.getElementById('panel-overlay').classList.remove('open');
  document.getElementById('report-panel').classList.remove('open');
  document.body.style.overflow = '';
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });

loadData();
</script>
</body>
</html>`;

app.get('/', (_, res) => res.type('html').send(HTML));

// ── Start ─────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\n  Career-Ops Dashboard running at ${url}\n`);
  import('child_process').then(({ exec }) => exec(`open ${url}`));
});
