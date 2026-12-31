/* Mein Dashboard – app.js
 *
 * DATENSCHUTZ
 * - Dieser Code verschickt keine Daten. Er enthält kein fetch, kein XMLHttpRequest, keinen WebSocket
 *   und kein sendBeacon. Zusätzlich verbietet die Content-Security-Policy in index.html dem Browser
 *   jede Verbindung (connect-src 'none') und das Laden fremder Dateien.
 * - Alle Daten liegen im localStorage dieses Browsers auf diesem Gerät.
 * - Mit PIN werden sie mit AES-GCM (256 Bit) verschlüsselt; der Schlüssel wird mit PBKDF2-SHA-256
 *   aus der PIN abgeleitet und nur im Arbeitsspeicher gehalten.
 * - Der Code enthält keine persönlichen Inhalte. Ziele, Aufgaben usw. gibst du in der App ein.
 */
(() => {
'use strict';

const APP = 'mein-dashboard';
const VERSION = '1.3.0';
const PREVIEW = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

/* ---------- Hilfsfunktionen ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => { const a = new Uint8Array(8); crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); };
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const diffDays = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 864e5);
const tsDay = ts => ymd(new Date(ts));
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fmtNum = (x, d = 1) => x == null || !isFinite(x) ? '–' : Number(x).toLocaleString('de-DE', { maximumFractionDigits: d });
const fmtDur = m => { if (m == null || !isFinite(m)) return '–'; m = Math.round(m); return `${Math.floor(m / 60)}:${pad(m % 60)} h`; };
const fmtClock = m => { if (m == null || !isFinite(m)) return '–'; m = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
const clockMin = s => { if (!s) return null; const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const WD = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
const MO = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
function fmtDate(s, withWd = true) {
  if (!s) return '';
  const d = parseYmd(s);
  const y = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
  return `${withWd ? WD[d.getDay()] + ' ' : ''}${d.getDate()}. ${MO[d.getMonth()]}${y}`;
}
function relDate(s) {
  const n = diffDays(today(), s);
  if (n === 0) return 'Heute';
  if (n === 1) return 'Morgen';
  if (n === -1) return 'Gestern';
  return fmtDate(s);
}
const short = s => { const d = parseYmd(s); return `${d.getDate()}.${d.getMonth() + 1}.`; };
const weekStart = s => { const d = parseYmd(s); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return ymd(d); };
function isoWeek(s) {
  const d = parseYmd(s); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const w1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7);
}
const ICON = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  cal: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/></svg>',
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  subadd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4v7a3 3 0 0 0 3 3h6"/><path d="m11 11 3 3-3 3"/><path d="M19 4v6M16 7h6"/></svg>',
  grip: '<svg viewBox="0 0 24 24" class="grip" aria-hidden="true"><circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
};

/* ---------- Speicher ---------- */
const KEY = 'mdash.data.v1', KEY_ENC = 'mdash.enc.v1', KEY_UI = 'mdash.ui.v1';
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* nichts */ } },
};
const isDate = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const safeParse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
const blank = () => ({ v: 1, todoCats: [], projCats: [], todos: [], projects: [], goals: [], sports: [], entries: {}, settings: { pin: false, lockMin: 5, lastBackup: null } });
function normalize(d) {
  const b = blank();
  if (!d || typeof d !== 'object') return b;
  for (const k of Object.keys(b)) {
    if (d[k] == null || typeof d[k] !== typeof b[k] || Array.isArray(d[k]) !== Array.isArray(b[k])) d[k] = b[k];
  }
  d.settings = Object.assign(b.settings, d.settings);
  for (const p of d.projects) {
    if (!Array.isArray(p.steps)) p.steps = [];
    if (!['planned', 'active', 'done'].includes(p.status)) p.status = p.done ? 'done' : 'active';
    const m = /^P-(\d{1,3})$/i.exec(p.number || ''); if (m) p.number = m[1].padStart(3, '0');
    p.done = p.status === 'done';
  }
  const fixSubs = list => { for (const x of list) { if (!Array.isArray(x.subs)) x.subs = []; fixSubs(x.subs); } };
  for (const t of d.todos) { if (!Array.isArray(t.subs)) t.subs = []; fixSubs(t.subs); }
  for (const s of d.sports) if (!Array.isArray(s.fields)) s.fields = [];
  for (const g of d.goals) { if (!Array.isArray(g.options)) g.options = []; if (g.type === 'group' && !Array.isArray(g.crits)) g.crits = []; }
  // Absicherung gegen beschädigte oder manipulierte Sicherungsdateien: nur gültige Formate zulassen
  const fixDate = x => isDate(x) ? x : '';
  const fixNum = x => typeof x === 'number' && isFinite(x) ? x : null;
  const fixCol = x => Number.isInteger(x) && x >= 0 && x < 32 ? x : 0;
  for (const c of [...d.todoCats, ...d.projCats, ...d.sports]) c.color = fixCol(c.color);
  for (const t of d.todos) t.date = fixDate(t.date);
  for (const p of d.projects) {
    p.start = fixDate(p.start); p.end = fixDate(p.end); p.workDays = fixNum(p.workDays); p.workHours = fixNum(p.workHours);
    for (const st of p.steps) st.date = fixDate(st.date);
  }
  for (const g of [...d.goals, ...d.goals.flatMap(x => x.crits || [])]) { g.target = fixNum(g.target); g.max = g.max === 10 ? 10 : 5; }
  for (const k of Object.keys(d.entries)) if (!isDate(k) || !d.entries[k] || typeof d.entries[k] !== 'object') delete d.entries[k];
  if (d.settings.lastBackup && !isDate(d.settings.lastBackup)) d.settings.lastBackup = null;
  return d;
}

let state = null;        // alle Daten (nur im Arbeitsspeicher, solange entsperrt)
let sess = null;         // {key, salt, iter} wenn PIN aktiv
let viewOnly = false;    // Ansichtsmodus für importierte Sicherungen
let viewInfo = '';
const ui = Object.assign({ todoFilter: 'all', showDone: false, projStatus: 'active', projCat: 'all', range: '30', from: '', to: '', todoPane: 0, collapsed: [], overFold: false, projCompact: false }, safeParse(ls.get(KEY_UI)) || {});
ui.overFold = ui.overFold === true; ui.projCompact = ui.projCompact === true;
if (!Array.isArray(ui.collapsed)) ui.collapsed = [];
if (!isDate(ui.from)) ui.from = ''; if (!isDate(ui.to)) ui.to = '';
ui.range = String(ui.range); ui.todoPane = ui.todoPane === 1 ? 1 : 0; ui.calDay = null; ui.calMonth = null;
ui.goalDay = null;
const saveUi = () => ls.set(KEY_UI, JSON.stringify({ todoFilter: ui.todoFilter, showDone: ui.showDone, projStatus: ui.projStatus, projCat: ui.projCat, range: ui.range, from: ui.from, to: ui.to, todoPane: ui.todoPane, overFold: ui.overFold, projCompact: ui.projCompact, collapsed: state ? ui.collapsed.filter(id => state.todos.some(t => t.id === id || findSub(t.subs, id))) : ui.collapsed }));

/* ---------- Verschlüsselung (Web Crypto, im Browser eingebaut) ---------- */
const te = new TextEncoder(), td = new TextDecoder();
const ITER = 600000; // PBKDF2-Durchläufe für neue PINs und Exporte
function b64(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
function unb64(s) { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
async function deriveKey(pass, salt, iter) {
  const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key, salt, iter, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(text));
  return { enc: 'AES-256-GCM', kdf: 'PBKDF2-SHA-256', iter, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}
async function unseal(blob, pass) {
  if (!blob || !Number.isInteger(blob.iter) || blob.iter < 100000 || blob.iter > 5000000) throw new Error('ungültige Datei');
  const salt = unb64(blob.salt);
  const key = await deriveKey(pass, salt, blob.iter);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, key, unb64(blob.ct));
  return { text: td.decode(pt), key, salt, iter: blob.iter };
}
async function newSession(pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { key: await deriveKey(pass, salt, ITER), salt, iter: ITER };
}

/* ---------- Speichern ---------- */
let saveTimer = null, saveChain = Promise.resolve();
function save() { if (viewOnly) return; clearTimeout(saveTimer); saveTimer = setTimeout(flush, 300); }
let lastSaved = { text: null, pin: null, sess: null }; // unveränderte Daten nicht erneut verschlüsseln und schreiben
function flush() {
  clearTimeout(saveTimer); saveTimer = null;
  if (viewOnly || !state) return saveChain;
  const text = JSON.stringify(state), pin = state.settings.pin, s = sess;
  if (text === lastSaved.text && pin === lastSaved.pin && s === lastSaved.sess) return saveChain;
  saveChain = saveChain.then(async () => {
    let ok;
    if (pin) {
      if (!s) { toast('Nicht gespeichert: Sitzung gesperrt'); return; } // niemals unverschlüsselt speichern, wenn PIN aktiv
      const blob = await seal(s.key, s.salt, s.iter, text);
      ok = ls.set(KEY_ENC, JSON.stringify(blob));
      if (ok) ls.del(KEY);
    } else {
      ok = ls.set(KEY, text);
      if (ok) ls.del(KEY_ENC);
    }
    if (!ok) toast('Speichern fehlgeschlagen – Speicher voll oder blockiert');
    else lastSaved = { text, pin, sess: s };
  }).catch(() => toast('Speichern fehlgeschlagen'));
  return saveChain;
}

/* ---------- Oberfläche: Toast, Dialog, Sheet ---------- */
let toastT;
function toast(msg, actLabel, act, ms = 3800) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${actLabel ? `<button type="button">${esc(actLabel)}</button>` : ''}`;
  if (actLabel) t.querySelector('button').onclick = () => { t.classList.remove('show'); act(); };
  t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
}
function ask(text, opt = {}) {
  const { ok = 'OK', cancel = 'Abbrechen', danger = false, extra = '', typeToConfirm = null } = opt;
  return new Promise(res => {
    const w = $('#dialogWrap'), okB = $('#dialogOk'), cB = $('#dialogCancel'), ex = $('#dialogExtra');
    $('#dialogText').textContent = text;
    ex.innerHTML = extra;
    okB.textContent = ok; okB.className = 'btn ' + (danger ? 'danger' : 'primary'); okB.disabled = false;
    cB.hidden = cancel === null; cB.textContent = cancel || '';
    let inp = ex.querySelector('input');
    if (typeToConfirm) {
      ex.innerHTML = `<label class="f"><span>Zum Bestätigen „${esc(typeToConfirm)}“ eintippen</span><input type="text" id="dlgType" autocomplete="off"></label>`;
      inp = $('#dlgType'); okB.disabled = true;
      inp.oninput = () => { okB.disabled = inp.value.trim().toUpperCase() !== typeToConfirm; };
    }
    w.hidden = false;
    const done = v => { w.hidden = true; okB.onclick = cB.onclick = null; if (inp) inp.onkeydown = null; res(v); };
    okB.onclick = () => done(true); cB.onclick = () => done(false);
    if (inp) inp.onkeydown = e => { if (e.key === 'Enter' && !okB.disabled) { e.preventDefault(); done(true); } };
    setTimeout(() => (inp || okB).focus(), 30);
  });
}
let sheetPushed = false;
let popIgnore = 0; // Anzahl eigener history.back()-Aufrufe, deren popstate wir ignorieren
function openSheet(title, html, mount) {
  $('#sheetTitle').textContent = title;
  const b = $('#sheetBody'); b.innerHTML = html;
  $('#sheetWrap').hidden = false;
  document.body.style.overflow = 'hidden';
  if (!sheetPushed) { try { history.pushState({ sheet: 1 }, ''); sheetPushed = true; } catch (e) { /* Vorschau */ } }
  if (mount) mount(b);
  // Speichern/Löschen-Leiste fest unten anzeigen (bleibt beim Scrollen sichtbar)
  const sf = $('#sheetFoot'), f = b.querySelector(':scope > .sheet-foot');
  sf.innerHTML = ''; sf.hidden = !f; if (f) sf.append(f);
  $('.sheet').classList.toggle('hasfoot', !!f);
  // immer ganz oben beginnen
  b.scrollTop = 0; requestAnimationFrame(() => { b.scrollTop = 0; });
}
function hideSheet() { closeColorMenu(); $('#sheetWrap').hidden = true; document.body.style.overflow = ''; $('#sheetBody').innerHTML = ''; $('#sheetFoot').innerHTML = ''; $('#sheetFoot').hidden = true; }
function closeSheet() { hideSheet(); if (sheetPushed) { sheetPushed = false; try { popIgnore++; history.back(); } catch (e) { popIgnore = Math.max(0, popIgnore - 1); } } }
window.addEventListener('popstate', () => {
  if (popIgnore > 0) { popIgnore--; return; } // stammt von closeSheet – nicht ein neu geöffnetes Fenster schließen
  if (sheetPushed) { sheetPushed = false; hideSheet(); }
});
$('#sheetClose').onclick = closeSheet;
$('#backdrop').onclick = closeSheet;
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('#dialogWrap').hidden) $('#dialogCancel').click();
  else if (!$('#sheetWrap').hidden) closeSheet();
});

const COLORS = Array.from({ length: 32 }, (_, i) => i);
// Anzeige-Reihenfolge im Farbmenü: Spalten = Farbtöne (Rot … Pink), Zeilen = hell → dunkel
const COLOR_ORDER = [16, 19, 20, 22, 25, 27, 14, 30, 7, 1, 3, 23, 2, 0, 6, 4, 17, 12, 21, 5, 8, 11, 28, 13, 18, 9, 10, 24, 26, 15, 29, 31];
const COLOR_DEFAULTS = [7, 1, 3, 23, 2, 0, 6, 4];
const defaultColor = n => COLOR_DEFAULTS[n % COLOR_DEFAULTS.length];
/* Farbwahl: ein Farbpunkt, der beim Antippen ein Menü mit allen Farben öffnet */
let cmLast = null, cmLastAt = 0;
function openColorMenu(anchor, cur, onPick) {
  if (anchor === cmLast && Date.now() - cmLastAt < 400) return; // zweites Antippen schließt nur
  closeColorMenu();
  const m = document.createElement('div');
  m.className = 'cmenu'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Farbe wählen');
  m.innerHTML = COLOR_ORDER.map(c => `<button type="button" data-c="${c}" class="${c === cur ? 'on' : ''}" style="background:var(--c${c})" aria-label="Farbe ${c + 1}"></button>`).join('');
  document.body.append(m);
  const r = anchor.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  const x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left - 8));
  let y = r.bottom + 6; if (y + h > window.innerHeight - 8) y = Math.max(8, r.top - h - 6);
  m.style.left = x + 'px'; m.style.top = y + 'px';
  m.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; closeColorMenu(); onPick(+b.dataset.c); };
  setTimeout(() => document.addEventListener('pointerdown', colorOutside, true), 0);
}
function colorOutside(e) { if (!e.target.closest('.cmenu')) { cmLast = e.target.closest('.cdot, [data-a=color]'); cmLastAt = Date.now(); closeColorMenu(); } }
function closeColorMenu() { const m = document.querySelector('.cmenu'); if (m) m.remove(); document.removeEventListener('pointerdown', colorOutside, true); }
const colorPicker = (name, cur) => `<button type="button" class="cdot" data-colors="${name}" data-c="${cur}" style="background:var(--c${cur})" aria-label="Farbe wählen"></button>`;
function bindColors(root, name, onPick) {
  const btn = root.querySelector(`[data-colors="${name}"]`);
  btn.onclick = () => openColorMenu(btn, +btn.dataset.c, c => { btn.dataset.c = c; btn.style.background = `var(--c${c})`; onPick(c); });
}
const catById = (list, id) => list.find(c => c.id === id) || null;
const catSelect = (id, list, val) => `<select id="${id}"><option value="">Keine</option>${list.map(c => `<option value="${esc(c.id)}"${c.id === val ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="__new">+ Neue Kategorie …</option></select>`;
const newCatBlock = p => `<div id="${p}New" hidden class="card" style="margin:-6px 0 14px"><span class="f-l">Neue Kategorie: Farbe und Name</span><div class="row" style="flex-wrap:nowrap">${colorPicker(p + 'NewC', 0)}<input type="text" id="${p}NewName" maxlength="40" placeholder="Name"></div></div>`;
function bindNewCat(root, p) {
  const sel = $('#' + p + 'Cat', root), box = $('#' + p + 'New', root);
  let color = 0;
  sel.onchange = () => { box.hidden = sel.value !== '__new'; if (!box.hidden) $('#' + p + 'NewName', root).focus(); };
  bindColors(root, p + 'NewC', c => { color = c; });
  return list => {
    if (sel.value !== '__new') return sel.value;
    const name = $('#' + p + 'NewName', root).value.trim();
    if (!name) return '';
    const c = { id: uid(), name, color };
    list.push(c);
    return c.id;
  };
}

/* ---------- Navigation ---------- */
const PAGES = {
  aufgaben: { title: 'Aufgaben', render: renderTodos, fab: () => editTodo(null, ui.todoPane === 1 ? ui.calDay : '') },
  projekte: { title: 'Projekte', render: renderProjects, fab: () => editProject() },
  ziele: { title: 'Ziele', render: renderGoals },
  auswertung: { title: 'Auswertung', render: renderStats },
  einstellungen: { title: 'Einstellungen', render: renderSettings },
};
let cur = 'aufgaben';
function route() {
  const n = location.hash.slice(1);
  cur = PAGES[n] ? n : 'aufgaben';
  if (state) render(true);
}
function render(top) {
  const p = PAGES[cur];
  $('#pageTitle').textContent = p.title;
  const tf = $('#titleFold'); tf.hidden = cur !== 'projekte';
  if (cur === 'projekte') { tf.innerHTML = ui.projCompact ? ICON.right : ICON.down; tf.setAttribute('aria-label', ui.projCompact ? 'Projekte ausklappen' : 'Projekte einklappen'); tf.setAttribute('aria-expanded', String(!ui.projCompact)); }
  $$('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === cur));
  $('#fab').hidden = !p.fab;
  $('#dots').hidden = cur !== 'aufgaben';
  setHeadBtn();
  renderBanner();
  const y = window.scrollY;
  p.render($('#view'));
  window.scrollTo(0, top ? 0 : y);
}
$('#fab').onclick = () => PAGES[cur].fab && PAGES[cur].fab();
$('#titleFold').onclick = () => { ui.projCompact = !ui.projCompact; saveUi(); render(); };
/* Knopf oben rechts: je Seite nur die passenden Einstellungen, alles andere unter Auswertung */
const GEAR = $('#btnSettings').innerHTML;
const SLIDERS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg>';
const HEAD_BTN = {
  aufgaben: ['Aufgaben-Kategorien', SLIDERS, () => manageCats('todoCats')],
  projekte: ['Projekt-Kategorien', SLIDERS, () => manageCats('projCats')],
  ziele: ['Ziele und Sportarten', SLIDERS, () => goalsMenu()],
  auswertung: ['Einstellungen', GEAR, () => { location.hash = 'einstellungen'; }],
  einstellungen: ['Zurück zur Auswertung', ICON.left, () => { location.hash = 'auswertung'; }],
};
function setHeadBtn() { const b = $('#btnSettings'), h = HEAD_BTN[cur]; b.innerHTML = h[1]; b.setAttribute('aria-label', h[0]); b.title = h[0]; }
$('#btnSettings').onclick = () => HEAD_BTN[cur][2]();
function goalsMenu() {
  openSheet('Ziele & Sportarten', `<button class="btn wide" data-a="g" style="margin-bottom:10px">Ziele verwalten (${activeGoals().length})</button><button class="btn wide" data-a="s">Sportarten verwalten (${state.sports.length})</button>`, root => {
    root.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'g') manageGoals(); else manageSports(); };
  });
}
window.addEventListener('hashchange', route);

let backupHidden = false;
function renderBanner() {
  const b = $('#banner');
  if (viewOnly) {
    b.innerHTML = `<div class="banner warn"><span><b>Ansichtsmodus:</b> ${esc(viewInfo)} – Änderungen werden nicht gespeichert.</span><button class="btn small" data-act="exitView">Beenden</button></div>`;
  } else if (PREVIEW) {
    b.innerHTML = `<div class="banner warn"><span><b>Vorschau:</b> Bitte nur Testdaten eingeben. Export und Offline-Modus funktionieren erst in der installierten App.</span>${isEmpty() ? '<button class="btn small" data-act="demo">Beispieldaten</button>' : ''}</div>`;
  } else if (!backupHidden && cur === 'aufgaben' && !isEmpty() && (!state.settings.lastBackup || diffDays(state.settings.lastBackup, today()) > 14)) {
    const s = state.settings.lastBackup ? `Letzte Sicherung vor ${diffDays(state.settings.lastBackup, today())} Tagen.` : 'Du hast noch keine Sicherung erstellt.';
    b.innerHTML = `<div class="banner warn"><span>${s} Ohne Sicherung gehen Daten verloren, wenn Browserdaten gelöscht werden.</span><span class="row"><button class="btn small primary" data-act="export">Sichern</button><button class="btn small" data-act="hideBackup">Später</button></span></div>`;
  } else b.innerHTML = '';
}
const isEmpty = () => !state.todos.length && !state.projects.length && !state.goals.length;
$('#banner').onclick = e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'exitView') location.reload();
  if (a.dataset.act === 'demo') loadDemo();
  if (a.dataset.act === 'export') exportSheet();
  if (a.dataset.act === 'hideBackup') { backupHidden = true; renderBanner(); }
};

/* Klicks in der Hauptansicht – ein zentraler Handler */
const ACT = {};
$('#view').addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (!a || !$('#view').contains(a)) return;
  const f = ACT[a.dataset.act];
  if (f) f(a, e);
});

/* =====================================================================
   AUFGABEN
   ===================================================================== */
function allItems() {
  const out = [];
  for (const t of state.todos) out.push({ kind: 'todo', id: t.id, title: t.title, date: t.date || null, done: !!t.done, doneAt: t.doneAt, cat: t.cat, ref: t });
  for (const p of state.projects) for (const s of p.steps) if (s.date) out.push({ kind: 'step', id: s.id, pid: p.id, title: s.title, date: s.date, done: !!s.done, doneAt: s.doneAt, ref: s, proj: p });
  return out;
}
function itemsFiltered() {
  let items = allItems();
  const f = ui.todoFilter;
  if (f === '_proj') items = items.filter(i => i.kind === 'step');
  else if (f === '_none') items = items.filter(i => i.kind === 'todo' && !catById(state.todoCats, i.cat));
  else if (f !== 'all') items = items.filter(i => i.kind === 'todo' && i.cat === f);
  return items;
}
function itemColor(i) {
  if (i.kind === 'step') { const c = catById(state.projCats, i.proj.cat); return `var(--c${c ? c.color : 0})`; }
  const c = catById(state.todoCats, i.cat); return c ? `var(--c${c.color})` : 'var(--muted)';
}
function renderTodos(v) {
  if (!['all', '_proj', '_none'].includes(ui.todoFilter) && !catById(state.todoCats, ui.todoFilter)) ui.todoFilter = 'all';
  const items = itemsFiltered();
  const opts = [['all', 'Alle Kategorien']].concat(state.todoCats.map(c => [c.id, c.name]), [['_none', 'Ohne Kategorie']], state.projects.some(p => p.steps.some(s => s.date)) ? [['_proj', 'Nur Projektschritte']] : []);
  v.innerHTML = `<div class="filters"><select data-ch="todoCat" aria-label="Kategorie">${opts.map(([k, l]) => `<option value="${esc(k)}"${k === ui.todoFilter ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select><button class="chip${ui.showDone ? ' on' : ''}" data-act="showDone">${ICON.check.replace('<svg', '<svg width="16" height="16"')}Erledigte</button></div>
    <div class="pager" id="pager"><section class="pane" id="pane0" aria-label="Liste">${listPane(items)}</section><section class="pane" id="pane1" aria-label="Kalender">${calPane(items)}</section></div>`;
  const pg = $('#pager');
  pg.scrollLeft = ui.todoPane * pg.clientWidth;
  fitPager();
  let t;
  setDots(ui.todoPane);
  pg.onscroll = () => {
    const p = Math.min(1, Math.max(0, pg.scrollLeft / pg.clientWidth));
    setDots(p);                       // Punkte bewegen sich direkt mit dem Finger
    ui.todoPane = Math.round(p);
    clearTimeout(t);
    t = setTimeout(() => { saveUi(); fitPager(); }, 90);
  };
  let tx = 0, ty = 0, grown = false;
  pg.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; grown = false; }, { passive: true });
  pg.addEventListener('touchmove', e => {
    if (grown) return;
    const dx = Math.abs(e.touches[0].clientX - tx), dy = Math.abs(e.touches[0].clientY - ty);
    if (dx > 8 && dx > dy) { grown = true; growPager(); }
  }, { passive: true });
  pg.addEventListener('touchend', () => { if (grown) setTimeout(fitPager, 500); }, { passive: true });
}
// Die Wisch-Fläche reicht immer mindestens bis zur unteren Leiste, auch wenn wenig Inhalt da ist
function pagerMin(pg) { return Math.max(0, window.innerHeight - pg.getBoundingClientRect().top - $('.tabs').offsetHeight); }
function growPager() { const pg = $('#pager'); if (pg) pg.style.height = Math.max($('#pane0').offsetHeight, $('#pane1').offsetHeight, pagerMin(pg)) + 'px'; }
function fitPager() { const pg = $('#pager'), p = $('#pane' + ui.todoPane); if (pg && p) pg.style.height = Math.max(p.offsetHeight, pagerMin(pg)) + 'px'; }
function setDots(p) { const d = $('#dots'); if (d) d.style.setProperty('--p', p.toFixed(3)); }
function setSeg() { setDots(ui.todoPane); }
ACT.pane = a => {
  ui.todoPane = +a.dataset.n; saveUi(); setSeg(); growPager();
  const pg = $('#pager'); pg.scrollTo({ left: ui.todoPane * pg.clientWidth, behavior: 'smooth' });
  setTimeout(fitPager, 450);
};
function listPane(items) {
  const t0 = today();
  const open = items.filter(i => !i.done);
  const done = items.filter(i => i.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 40);
  const G = [['over', 'Überfällig'], ['today', 'Heute'], ['tom', 'Morgen'], ['week', 'Nächste 7 Tage'], ['later', 'Später'], ['none', 'Ohne Datum']];
  const bucket = d => { if (!d) return 'none'; const n = diffDays(t0, d); return n < 0 ? 'over' : n === 0 ? 'today' : n === 1 ? 'tom' : n <= 7 ? 'week' : 'later'; };
  const groups = {};
  for (const i of open) (groups[bucket(i.date)] ||= []).push(i);
  let h = '';
  if (!open.length && !(ui.showDone && done.length)) h += `<div class="empty"><h3>${items.length ? 'Alles erledigt' : 'Noch keine Aufgaben'}</h3><p>Tippe auf <b>+</b>, um eine Aufgabe anzulegen.</p></div>`;
  for (const [k, label] of G) {
    const list = groups[k]; if (!list) continue;
    list.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.ref.created || 0) - (b.ref.created || 0));
    if (k === 'over') {
      // Überfällige Aufgaben lassen sich mit dem Pfeil ein- und ausklappen
      h += `<div class="sec-h over"><button class="fold-h" data-act="overFold" aria-expanded="${!ui.overFold}">${ui.overFold ? ICON.right : ICON.down}${label}</button><span>${list.length}</span></div>` + (ui.overFold ? '' : list.map(taskHTML).join(''));
      continue;
    }
    h += `<div class="sec-h"><span>${label}</span><span>${list.length}</span></div>` + list.map(taskHTML).join('');
  }
  if (ui.showDone && done.length) h += `<div class="sec-h"><span>Erledigt</span><span>${done.length}</span></div>` + done.map(taskHTML).join('');
  return h + '<p class="swipe-hint">Nach links wischen für den Kalender</p>';
}
function calPane(items) {
  const t0 = today();
  if (!ui.calDay) ui.calDay = t0;
  if (!ui.calMonth) ui.calMonth = ui.calDay.slice(0, 7);
  const [Y, M] = ui.calMonth.split('-').map(Number);
  const first = new Date(Y, M - 1, 1), lead = (first.getDay() + 6) % 7, dim = new Date(Y, M, 0).getDate();
  const vis = items.filter(i => i.date); // im Kalender immer auch erledigte Aufgaben
  const byDay = new Map();
  for (const i of vis) { if (!byDay.has(i.date)) byDay.set(i.date, []); byDay.get(i.date).push(i); }
  let cells = '', d = addDays(ymd(first), -lead);
  for (let k = 0, N = Math.ceil((lead + dim) / 7) * 7; k < N; k++) {
    const list = (byDay.get(d) || []).sort((a, b) => a.done - b.done);
    const evs = list.slice(0, 4).map(i => `<span class="ev${i.done ? ' done' : ''}" style="background:${itemColor(i)}">${esc(i.title)}</span>`).join('');
    const openN = list.filter(i => !i.done).length;
    const mark = !list.length ? '' : openN ? `<span class="cnt">${openN}</span>` : `<span class="cnt">${ICON.check}</span>`;
    const lbl = !list.length ? 'keine Aufgaben' : openN ? `${openN} von ${list.length} Aufgaben offen` : 'alle Aufgaben erledigt';
    cells += `<button data-act="calDay" data-d="${d}" class="${d.slice(0, 7) !== ui.calMonth ? 'out ' : ''}${d === t0 ? 'today ' : ''}${d === ui.calDay ? 'sel' : ''}" aria-label="${esc(fmtDate(d))}: ${lbl}"><span class="n">${parseYmd(d).getDate()}</span><span class="evs">${evs}</span>${list.length > 4 ? `<span class="more">+${list.length - 4}</span>` : ''}${mark}</button>`;
    d = addDays(d, 1);
  }
  const sel = vis.filter(i => i.date === ui.calDay).sort((a, b) => a.done - b.done);
  const undated = items.filter(i => !i.date && !i.done).length;
  const rel = relDate(ui.calDay), dayLabel = rel === fmtDate(ui.calDay) ? rel : `${rel} · ${fmtDate(ui.calDay)}`;
  return `<div class="cal-head"><button class="icon-btn" data-act="calMove" data-n="-1" aria-label="Vorheriger Monat">${ICON.left}</button><b>${esc(first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }))}</b><button class="icon-btn" data-act="calMove" data-n="1" aria-label="Nächster Monat">${ICON.right}</button><button class="btn small" data-act="calToday">Heute</button></div>
    <div class="cal">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(w => `<div class="wd">${w}</div>`).join('')}${cells}</div>
    <div class="sec-h"><span>${esc(dayLabel)}</span><span>${sel.length}</span></div>
    ${sel.length ? sel.map(taskHTML).join('') : '<p class="muted small" style="margin:0 0 8px">Keine Aufgaben an diesem Tag.</p>'}
    <button class="btn small" data-act="calAdd" style="margin-top:10px">+ Aufgabe an diesem Tag</button>
    ${undated ? `<p class="muted small">${undated} offene Aufgabe${undated === 1 ? '' : 'n'} ohne Datum ${undated === 1 ? 'steht' : 'stehen'} in der Liste.</p>` : ''}`;
}
ACT.calDay = a => { ui.calDay = a.dataset.d; ui.calMonth = a.dataset.d.slice(0, 7); render(); };
ACT.calMove = a => { const [Y, M] = ui.calMonth.split('-').map(Number); ui.calMonth = ymd(new Date(Y, M - 1 + +a.dataset.n, 1)).slice(0, 7); render(); };
ACT.calToday = () => { ui.calDay = today(); ui.calMonth = ui.calDay.slice(0, 7); render(); };
ACT.calAdd = () => editTodo(null, ui.calDay);

/* Unteraufgaben können verschachtelt sein (bis zu 3 Ebenen) */
const subsFlat = (subs, depth = 0, out = []) => { for (const s of subs || []) { out.push([s, depth]); subsFlat(s.subs, depth + 1, out); } return out; };
const findSub = (subs, id) => { for (const s of subs || []) { if (s.id === id) return s; const r = findSub(s.subs, id); if (r) return r; } return null; };
const setDeep = (s, v) => { s.done = v; (s.subs || []).forEach(c => setDeep(c, v)); };
const cleanSubs = list => (list || []).filter(s => s.title.trim()).map(s => ({ ...s, title: s.title.trim(), subs: cleanSubs(s.subs) }));
function taskHTML(it) {
  const over = !it.done && it.date && it.date < today();
  const cat = it.kind === 'todo' ? catById(state.todoCats, it.cat) : null;
  let meta = '', subs = '', note = '';
  if (it.kind === 'step') meta += `<span class="badge proj">${esc(it.proj.number ? it.proj.number + ' · ' : '')}${esc(it.proj.name)}</span>`;
  if (cat) meta += `<span class="badge"><i class="dot" style="background:var(--c${cat.color})"></i>${esc(cat.name)}</span>`;
  if (it.date) meta += `<span class="badge${over ? ' over' : ''}">${ICON.cal}${esc(relDate(it.date))}</span>`;
  if (it.kind === 'todo' && it.ref.subs.length) {
    const flat = subsFlat(it.ref.subs), n = flat.filter(([s]) => s.done).length;
    const shut = ui.collapsed.includes(it.id);
    meta += it.done ? `<span class="badge">${n}/${flat.length} Unteraufgaben</span>` : `<button class="badge subtog" data-act="subsFold" data-id="${esc(it.id)}" aria-expanded="${!shut}">${shut ? ICON.right : ICON.down}${n}/${flat.length} Unteraufgaben ${shut ? 'einblenden' : 'ausblenden'}</button>`;
    const rows = (list, dp) => list.map(s => {
      const kids = s.subs && s.subs.length, fold = kids && ui.collapsed.includes(s.id);
      const name = kids ? `<button class="subname" data-act="subFold" data-id="${esc(s.id)}" aria-expanded="${!fold}">${esc(s.title)}<span class="subcount">${fold ? ICON.right : ICON.down}${subsFlat(s.subs).filter(([x]) => x.done).length}/${subsFlat(s.subs).length}</span></button>` : `<span>${esc(s.title)}</span>`;
      return `<div class="sub d${Math.min(dp, 2)}${s.done ? ' done' : ''}"><button class="check sm${s.done ? ' on' : ''}" data-act="subToggle" data-id="${esc(it.id)}" data-sid="${esc(s.id)}" aria-label="Unteraufgabe abhaken">${ICON.check}</button>${name}</div>` + (fold ? '' : rows(s.subs || [], dp + 1));
    }).join('');
    if (!it.done && !shut) subs = `<div class="subs">${rows(it.ref.subs, 0)}</div>`;
  }
  if (it.kind === 'step' && it.ref.note) note = `<div class="task-note">${esc(it.ref.note)}</div>`;
  const da = `data-kind="${it.kind}" data-id="${esc(it.id)}" data-pid="${esc(it.pid || '')}"`;
  return `<div class="task${it.done ? ' done' : ''}"><button class="check${it.done ? ' on' : ''}" data-act="toggle" ${da} aria-label="${it.done ? 'Als offen markieren' : 'Erledigt'}">${ICON.check}</button><div class="task-main" data-act="openTask" ${da}><div class="task-title">${esc(it.title)}</div><div class="task-meta">${meta}</div>${note}${subs}</div></div>`;
}
function findItem(a) {
  if (a.dataset.kind === 'step') {
    const p = state.projects.find(x => x.id === a.dataset.pid);
    return p && p.steps.find(s => s.id === a.dataset.id);
  }
  return state.todos.find(t => t.id === a.dataset.id);
}
// einzelne Unteraufgabe auf-/zuklappen
ACT.subFold = a => {
  const id = a.dataset.id, i = ui.collapsed.indexOf(id);
  if (i >= 0) ui.collapsed.splice(i, 1); else ui.collapsed.push(id);
  saveUi(); render();
};
// Knopf an der Aufgabe: klappt alle Ebenen gemeinsam auf bzw. zu
ACT.subsFold = a => {
  const t = state.todos.find(x => x.id === a.dataset.id); if (!t) return;
  const ids = [t.id, ...subsFlat(t.subs).filter(([s]) => s.subs && s.subs.length).map(([s]) => s.id)];
  const open = !ui.collapsed.includes(t.id);
  ui.collapsed = ui.collapsed.filter(x => !ids.includes(x));
  if (open) ui.collapsed.push(...ids);
  saveUi(); render();
};
ACT.overFold = () => { ui.overFold = !ui.overFold; saveUi(); render(); fitPager(); };
ACT.showDone = () => { ui.showDone = !ui.showDone; saveUi(); render(); };
ACT.toggle = a => {
  const o = findItem(a); if (!o) return;
  o.done = !o.done; o.doneAt = o.done ? Date.now() : null;
  save(); render();
  if (o.done) toast('Erledigt', 'Rückgängig', () => { o.done = false; o.doneAt = null; save(); render(); });
};
ACT.subToggle = a => {
  const t = state.todos.find(x => x.id === a.dataset.id); if (!t) return;
  const s = findSub(t.subs, a.dataset.sid); if (!s) return;
  setDeep(s, !s.done); save(); render();
};
ACT.openTask = a => { if (a.dataset.kind === 'step') editProject(a.dataset.pid); else editTodo(a.dataset.id); };

function editTodo(id, presetDate) {
  const orig = id ? state.todos.find(t => t.id === id) : null;
  const d = orig ? clone(orig) : { id: uid(), title: '', cat: !['all', '_proj', '_none'].includes(ui.todoFilter) ? ui.todoFilter : '', date: presetDate || '', subs: [], note: '', done: false, created: Date.now() };
  const t0 = today();
  openSheet(orig ? 'Aufgabe bearbeiten' : 'Neue Aufgabe', `
    <label class="f"><span>Aufgabe</span><input type="text" id="tTitle" maxlength="200" value="${esc(d.title)}" placeholder="Was steht an?"></label>
    <label class="f"><span>Kategorie</span>${catSelect('tCat', state.todoCats, d.cat)}</label>
    ${newCatBlock('t')}
    <label class="f"><span>Datum</span><input type="date" id="tDate" value="${esc(d.date || '')}"></label>
    <div class="row" style="margin:-6px 0 16px">
      <button type="button" class="chip" data-d="${t0}">Heute</button>
      <button type="button" class="chip" data-d="${addDays(t0, 1)}">Morgen</button>
      <button type="button" class="chip" data-d="${addDays(t0, 7)}">In 1 Woche</button>
      <button type="button" class="chip" data-d="">Kein Datum</button>
    </div>
    <div class="f-l">Unteraufgaben</div>
    <p class="hint" style="margin:0 0 8px">Mit ${ICON.subadd.replace('<svg', '<svg width="16" height="16" style="vertical-align:-3px"')} legst du unter einer Unteraufgabe weitere an.</p>
    <div class="list-edit" id="tSubs"></div>
    <button type="button" class="btn small" id="tAddSub">+ Unteraufgabe</button>
    <label class="f" style="margin-top:16px"><span>Notiz</span><textarea id="tNote" maxlength="2000">${esc(d.note || '')}</textarea></label>
    <div class="sheet-foot">${orig ? '<button type="button" class="btn danger" id="tDel">Löschen</button>' : '<span></span>'}<button type="button" class="btn primary" id="tSave">Speichern</button></div>`,
  root => {
    const getCat = bindNewCat(root, 't');
    $$('[data-d]', root).forEach(b => b.onclick = () => { $('#tDate', root).value = b.dataset.d; });
    const box = $('#tSubs', root);
    const P = s => s.split('.').map(Number);
    const at = path => { let list = d.subs, node = null; for (const i of path) { node = list[i]; list = node.subs || (node.subs = []); } return node; };
    const parentList = path => path.length === 1 ? d.subs : at(path.slice(0, -1)).subs;
    const rows = (list, depth, path) => list.map((s, i) => {
      const p = [...path, i], ps = p.join('.');
      return `<div class="li d${depth}"><button type="button" class="check sm${s.done ? ' on' : ''}" data-p="${ps}" data-a="tog" aria-label="Abhaken">${ICON.check}</button><input type="text" data-p="${ps}" value="${esc(s.title)}" placeholder="${depth ? 'Unter-Unteraufgabe' : 'Unteraufgabe'}" maxlength="200" enterkeyhint="next"><input class="nextcatch" data-next="${ps}" aria-hidden="true" autocomplete="off">${depth < 2 ? `<button type="button" class="icon-btn" data-p="${ps}" data-a="add" aria-label="Unteraufgabe darunter anlegen">${ICON.subadd}</button>` : '<span style="width:38px;flex:none"></span>'}<button type="button" class="icon-btn" data-p="${ps}" data-a="del" aria-label="Entfernen">${ICON.x}</button></div>` + rows(s.subs || [], depth + 1, p);
    }).join('');
    const draw = focus => {
      box.innerHTML = rows(d.subs, 0, []);
      if (focus) { const el = box.querySelector(`input[data-p="${focus}"]`); if (el) el.focus(); }
    };
    const newSub = () => ({ id: uid(), title: '', done: false, subs: [] });
    draw();
    box.oninput = e => { if (e.target.dataset.p) at(P(e.target.dataset.p)).title = e.target.value; };
    // „Weiter“/Enter: direkt eine neue Unteraufgabe auf derselben Ebene anlegen
    const nextSub = ps => {
      const p = P(ps), i = p[p.length - 1];
      if (!at(p).title.trim()) { document.activeElement && document.activeElement.blur(); return; }
      parentList(p).splice(i + 1, 0, newSub());
      draw([...p.slice(0, -1), i + 1].join('.'));
    };
    box.onkeydown = e => {
      if ((e.key !== 'Enter' && e.keyCode !== 13) || !e.target.dataset.p || e.target.tagName !== 'INPUT') return;
      e.preventDefault(); nextSub(e.target.dataset.p);
    };
    // Die Android-Taste „Weiter“ springt ins nächste Feld – direkt dahinter liegt ein unsichtbarer Fänger
    box.addEventListener('focusin', e => {
      const ps = e.target.dataset.next; if (ps == null) return;
      const own = box.querySelector(`input[data-p="${ps}"]`);
      if (e.relatedTarget === own) nextSub(ps); else if (own) own.focus();
    });
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const p = P(b.dataset.p), node = at(p);
      if (b.dataset.a === 'del') { parentList(p).splice(p[p.length - 1], 1); draw(); }
      else if (b.dataset.a === 'add') { node.subs.push(newSub()); draw([...p, node.subs.length - 1].join('.')); }
      else { setDeep(node, !node.done); draw(); }
    };
    $('#tAddSub', root).onclick = () => { d.subs.push(newSub()); draw(String(d.subs.length - 1)); };
    if (!orig) setTimeout(() => $('#tTitle', root).focus(), 60);
    $('#tSave', root).onclick = () => {
      d.title = $('#tTitle', root).value.trim();
      if (!d.title) { toast('Bitte einen Titel eingeben'); $('#tTitle', root).focus(); return; }
      d.cat = getCat(state.todoCats);
      d.date = $('#tDate', root).value || '';
      d.note = $('#tNote', root).value.trim();
      d.subs = cleanSubs(d.subs);
      if (orig) Object.assign(orig, d); else state.todos.push(d);
      save(); closeSheet(); render();
    };
    if (orig) $('#tDel', root).onclick = async () => {
      if (!await ask(`Aufgabe „${d.title}“ löschen?`, { ok: 'Löschen', danger: true })) return;
      state.todos = state.todos.filter(t => t.id !== orig.id);
      save(); closeSheet(); render();
      toast('Aufgabe gelöscht', 'Rückgängig', () => { state.todos.push(orig); save(); render(); });
    };
  });
}

/* =====================================================================
   PROJEKTE
   ===================================================================== */
const PSTAT = { planned: 'Geplant', active: 'Aktiv', done: 'Abgeschlossen' };
function projStatus(p) {
  const t0 = today();
  if (p.status === 'done') return { txt: 'Abgeschlossen', cls: '' };
  if (p.status === 'planned') return { txt: p.start && p.start > t0 ? `Geplant · Start in ${diffDays(t0, p.start)} Tagen` : 'Geplant', cls: '' };
  if (p.start && p.start > t0) return { txt: `Startet in ${diffDays(t0, p.start)} Tagen`, cls: '' };
  if (p.end && p.end < t0) return { txt: `Ende seit ${diffDays(p.end, t0)} Tagen überschritten`, cls: 'over' };
  if (p.end) { const n = diffDays(t0, p.end); return { txt: n === 0 ? 'Endet heute' : `Noch ${n} Tage`, cls: '' }; }
  return { txt: 'Läuft', cls: '' };
}
const range = (a, b) => a && b ? `${fmtDate(a, false)} – ${fmtDate(b, false)}` : a ? `ab ${fmtDate(a, false)}` : b ? `bis ${fmtDate(b, false)}` : 'ohne Zeitraum';
function workTxt(p) {
  const parts = [];
  if (p.workDays) parts.push(`${fmtNum(p.workDays)} ${p.workDays === 1 ? 'Tag' : 'Tage'}`);
  if (p.workHours) parts.push(`${fmtNum(p.workHours, 2)} Std.`);
  return parts.join(' · ');
}
function renderProjects(v) {
  if (!['all', '_none'].includes(ui.projCat) && !catById(state.projCats, ui.projCat)) ui.projCat = 'all';
  const f = ui.projStatus, c = ui.projCat;
  let list = state.projects.filter(p => (f === 'all' || p.status === f) && (c === 'all' || (c === '_none' ? !catById(state.projCats, p.cat) : p.cat === c)));
  list.sort((a, b) => {
    const o = { planned: 1, active: 0, done: 2 };
    if (o[a.status] !== o[b.status]) return o[a.status] - o[b.status];
    if (a.status === 'done') return (b.end || '').localeCompare(a.end || '');
    if (a.status === 'planned') return (a.start || '9999').localeCompare(b.start || '9999');
    return (a.end || '9999').localeCompare(b.end || '9999');
  });
  const count = s => state.projects.filter(p => s === 'all' || p.status === s).length;
  const statusOpts = [['planned', 'Geplant'], ['active', 'Aktiv'], ['done', 'Abgeschlossen'], ['all', 'Status']];
  const catOpts = [['all', 'Alle Kategorien']].concat(state.projCats.map(x => [x.id, x.name]), [['_none', 'Ohne Kategorie']]);
  let h = `<div class="filters">
    <select data-ch="projCat" aria-label="Kategorie">${catOpts.map(([k, l]) => `<option value="${esc(k)}"${k === c ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <select data-ch="projStatus" aria-label="Status">${statusOpts.map(([k, l]) => `<option value="${k}"${k === f ? ' selected' : ''}>${k === 'all' ? l : `${l} (${count(k)})`}</option>`).join('')}</select></div>`;
  if (!list.length) h += `<div class="empty"><h3>${state.projects.length ? 'Keine Projekte in dieser Auswahl' : 'Noch keine Projekte'}</h3><p>Tippe auf <b>+</b>, um ein Projekt anzulegen.</p></div>`;
  if (ui.projCompact) {
    h += list.map(p => {
      const cat = catById(state.projCats, p.cat);
      return `<button class="proj-row" data-act="openProj" data-id="${esc(p.id)}"><span class="num">${esc(p.number || '–')}</span><span class="nm">${esc(p.name)}</span>${cat ? `<span class="badge"><i class="dot" style="background:var(--c${cat.color})"></i>${esc(cat.name)}</span>` : ''}</button>`;
    }).join('');
    v.innerHTML = h; return;
  }
  h += list.map(p => {
    const cat = catById(state.projCats, p.cat);
    const n = p.steps.length, dn = p.steps.filter(s => s.done).length;
    const pct = n ? Math.round(dn / n * 100) : (p.status === 'done' ? 100 : 0);
    const st = projStatus(p);
    const next = p.status === 'done' ? null : p.steps.filter(s => !s.done).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))[0];
    const w = workTxt(p);
    return `<button class="card proj" data-act="openProj" data-id="${esc(p.id)}">
      <div class="row" style="justify-content:space-between"><span class="num">${esc(p.number || '')}</span>${cat ? `<span class="badge"><i class="dot" style="background:var(--c${cat.color})"></i>${esc(cat.name)}</span>` : ''}</div>
      <h3>${esc(p.name)}</h3>
      <span class="badge">${ICON.cal}${esc(range(p.start, p.end))}</span>
      <div class="bar" role="img" aria-label="${pct} Prozent"><i style="width:${pct}%;background:var(--c${cat ? cat.color : 0})"></i></div>
      <div class="proj-foot"><span>${n ? `${dn}/${n} Schritte · ${pct} %` : 'Keine Arbeitsschritte'}</span><span class="badge ${st.cls}">${esc(st.txt)}</span></div>
      ${next ? `<div class="proj-foot" style="margin-top:4px"><span>Nächster Schritt: ${esc(next.title)}${next.date ? ' · ' + esc(relDate(next.date)) : ''}</span></div>` : ''}
      ${w ? `<div class="proj-foot" style="margin-top:4px"><span>Arbeitszeit: ${esc(w)}</span></div>` : ''}
    </button>`;
  }).join('');
  v.innerHTML = h;
}
ACT.openProj = a => editProject(a.dataset.id);
function nextProjNumber() {
  let max = 0;
  for (const p of state.projects) { const m = /(\d+)\s*$/.exec(p.number || ''); if (m) max = Math.max(max, +m[1]); }
  return String(Math.min(999, max + 1)).padStart(3, '0');
}
function editProject(id) {
  const orig = id ? state.projects.find(p => p.id === id) : null;
  const d = orig ? clone(orig) : { id: uid(), name: '', number: nextProjNumber(), cat: ['all', '_none'].includes(ui.projCat) ? '' : ui.projCat, start: today(), end: '', steps: [], workDays: null, workHours: null, note: '', status: ui.projStatus === 'planned' ? 'planned' : 'active', done: false, created: Date.now() };
  openSheet(orig ? 'Projekt bearbeiten' : 'Neues Projekt', `
    <label class="f"><span>Name</span><input type="text" id="pName" maxlength="120" value="${esc(d.name)}" placeholder="Projektname"></label>
    <div class="two">
      <label class="f"><span>Projektnummer</span><input type="text" id="pNum" inputmode="numeric" maxlength="3" pattern="[0-9]*" value="${esc(d.number || '')}" placeholder="z. B. 007"></label>
      <label class="f"><span>Kategorie</span>${catSelect('pCat', state.projCats, d.cat)}</label>
    </div>
    ${newCatBlock('p')}
    <div class="two">
      <label class="f"><span>Start</span><input type="date" id="pStart" value="${esc(d.start || '')}"></label>
      <label class="f"><span>Ende</span><input type="date" id="pEnd" value="${esc(d.end || '')}"></label>
    </div>
    <div class="f-l">Status</div>
    <div class="seg" id="pStat" style="margin-bottom:16px">${Object.entries(PSTAT).map(([k, l]) => `<button type="button" data-v="${k}" class="${d.status === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="f-l">Arbeitsschritte</div>
    <p class="hint" style="margin:0 0 8px">Schritte mit Datum erscheinen auch bei den Aufgaben und im Kalender.</p>
    <div class="list-edit" id="pSteps"></div>
    <button type="button" class="btn small" id="pAddStep">+ Arbeitsschritt</button>
    <div class="f-l" style="margin-top:18px">Gearbeitete Zeit</div>
    <div class="two">
      <label class="f"><span>Tage</span><input type="number" id="pDays" inputmode="decimal" min="0" step="any" value="${esc(d.workDays ?? '')}"></label>
      <label class="f"><span>Stunden</span><input type="number" id="pHours" inputmode="decimal" min="0" step="any" value="${esc(d.workHours ?? '')}"></label>
    </div>
    <label class="f"><span>Notiz zum Projekt</span><textarea id="pNote" maxlength="4000">${esc(d.note || '')}</textarea></label>
    <div class="sheet-foot">${orig ? '<button type="button" class="btn danger" id="pDel">Löschen</button>' : '<span></span>'}<button type="button" class="btn primary" id="pSave">Speichern</button></div>`,
  root => {
    const getCat = bindNewCat(root, 'p');
    const box = $('#pSteps', root);
    const draw = focusLast => {
      box.innerHTML = d.steps.map((s, i) => `<div class="card" style="padding:8px 10px">
        <div class="li"><button type="button" class="check sm${s.done ? ' on' : ''}" data-i="${i}" data-a="tog" aria-label="Abhaken">${ICON.check}</button><input type="text" data-i="${i}" data-k="title" value="${esc(s.title)}" placeholder="Arbeitsschritt" maxlength="200" enterkeyhint="next"><input class="nextcatch" data-nexti="${i}" aria-hidden="true" autocomplete="off"><button type="button" class="icon-btn" data-i="${i}" data-a="del" aria-label="Entfernen">${ICON.x}</button></div>
        <div class="li" style="margin-top:6px;padding-left:30px"><span class="small muted" style="width:44px;flex:none">Datum</span><input type="date" data-i="${i}" data-k="date" value="${esc(s.date || '')}" style="flex:1;width:auto"></div>
        <div class="li" style="margin-top:6px;padding-left:30px"><textarea class="step-note" data-i="${i}" data-k="note" rows="1" placeholder="Notiz (optional)" maxlength="1000">${esc(s.note || '')}</textarea></div></div>`).join('');
      if (focusLast) { const l = $$('input[data-k=title]', box).pop(); l && l.focus(); }
    };
    draw();
    box.oninput = e => { const i = e.target.dataset.i; if (i != null && e.target.dataset.k) d.steps[i][e.target.dataset.k] = e.target.value; };
    const nextStep = i => {
      if (!d.steps[i] || !d.steps[i].title.trim()) { document.activeElement && document.activeElement.blur(); return; }
      d.steps.splice(i + 1, 0, { id: uid(), title: '', date: '', note: '', done: false }); draw();
      const el = box.querySelector(`input[data-k=title][data-i="${i + 1}"]`); if (el) el.focus();
    };
    box.onkeydown = e => { if ((e.key === 'Enter' || e.keyCode === 13) && e.target.dataset.k === 'title') { e.preventDefault(); nextStep(+e.target.dataset.i); } };
    box.addEventListener('focusin', e => {
      const i = e.target.dataset.nexti; if (i == null) return;
      const own = box.querySelector(`input[data-k=title][data-i="${i}"]`);
      if (e.relatedTarget === own) nextStep(+i); else if (own) own.focus();
    });
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const i = +b.dataset.i;
      if (b.dataset.a === 'del') d.steps.splice(i, 1);
      else { d.steps[i].done = !d.steps[i].done; d.steps[i].doneAt = d.steps[i].done ? Date.now() : null; }
      draw();
    };
    $('#pAddStep', root).onclick = () => { d.steps.push({ id: uid(), title: '', date: '', note: '', done: false }); draw(true); };
    $('#pStat', root).onclick = e => { const b = e.target.closest('button'); if (!b) return; d.status = b.dataset.v; $$('#pStat button', root).forEach(x => x.classList.toggle('on', x === b)); };
    if (!orig) setTimeout(() => $('#pName', root).focus(), 60);
    $('#pSave', root).onclick = () => {
      d.name = $('#pName', root).value.trim();
      if (!d.name) { toast('Bitte einen Namen eingeben'); $('#pName', root).focus(); return; }
      d.start = $('#pStart', root).value || ''; d.end = $('#pEnd', root).value || '';
      if (d.start && d.end && d.end < d.start) { toast('Das Ende liegt vor dem Start'); return; }
      const nr = $('#pNum', root).value.trim();
      if (nr && !/^\d{1,3}$/.test(nr)) { toast('Die Projektnummer besteht aus bis zu 3 Ziffern'); $('#pNum', root).focus(); return; }
      d.number = nr ? nr.padStart(3, '0') : nextProjNumber();
      if (state.projects.some(p => p.id !== d.id && p.number === d.number)) { toast(`Die Nummer ${d.number} ist schon vergeben`); $('#pNum', root).focus(); return; }
      d.cat = getCat(state.projCats);
      d.workDays = num($('#pDays', root).value); d.workHours = num($('#pHours', root).value);
      d.note = $('#pNote', root).value.trim();
      d.steps = d.steps.filter(s => s.title.trim()).map(s => ({ ...s, title: s.title.trim(), note: (s.note || '').trim() }));
      d.done = d.status === 'done';
      d.doneAt = d.done ? (d.doneAt || Date.now()) : null;
      if (orig) Object.assign(orig, d); else state.projects.push(d);
      save(); closeSheet(); render();
    };
    if (orig) $('#pDel', root).onclick = async () => {
      if (!await ask(`Projekt „${d.name}“ mit allen Arbeitsschritten löschen?`, { ok: 'Löschen', danger: true })) return;
      state.projects = state.projects.filter(p => p.id !== orig.id);
      save(); closeSheet(); render();
      toast('Projekt gelöscht', 'Rückgängig', () => { state.projects.push(orig); save(); render(); });
    };
  });
}

/* =====================================================================
   ZIELE
   ===================================================================== */
const GTYPES = {
  check: 'Ja / Nein', number: 'Zahl', duration: 'Dauer', time: 'Uhrzeit', scale: 'Skala', select: 'Auswahl (eine)', multi: 'Auswahl (mehrere)', text: 'Freitext', sport: 'Sport', group: 'Mehrere Kriterien',
};
// Auswertungsarten je Antwortart (wählbar im Ziel-Editor)
const VIZ = {
  check: { auto: 'Automatisch (Quote, Serien, Kalender)', grid: 'Nur Kalender-Raster', streak: 'Nur Quote und Serien', rate: 'Quote pro Tag/Woche/Monat (Balken)' },
  number: { auto: 'Automatisch (Verlauf)', bars: 'Tageswerte als Balken', sum: 'Summe pro Tag/Woche/Monat', avg: 'Durchschnitt pro Tag/Woche/Monat' },
  duration: { auto: 'Automatisch (Verlauf)', bars: 'Tageswerte als Balken', sum: 'Summe pro Tag/Woche/Monat', avg: 'Durchschnitt pro Tag/Woche/Monat' },
  scale: { auto: 'Automatisch (Verlauf)', avg: 'Durchschnitt pro Tag/Woche/Monat', dist: 'Verteilung (wie oft welcher Wert)' },
  time: { auto: 'Automatisch (Verlauf)', avg: 'Durchschnitt pro Tag/Woche/Monat' },
  select: { auto: 'Automatisch (wie oft welche Antwort)' },
  multi: { auto: 'Automatisch (wie oft welche Antwort)' },
  text: { auto: 'Automatisch (letzte Einträge)' },
  sport: { auto: 'Automatisch (Einheiten und Werte)' },
  group: {},
};
const vizOptions = (type, cur) => Object.entries({ ...(VIZ[type] || {}), none: 'Nicht auswerten' }).map(([k, l]) => `<option value="${k}"${k === (cur || 'auto') ? ' selected' : ''}>${l}</option>`).join('');
const validViz = (type, v) => v === 'none' || (VIZ[type] && VIZ[type][v]) ? v : 'auto';
// Arten, die ein einzelnes Kriterium innerhalb eines Ziels haben kann
const CTYPES = Object.fromEntries(Object.entries(GTYPES).filter(([k]) => k !== 'sport' && k !== 'group'));
const FTYPES = { number: 'Zahl', duration: 'Dauer', time: 'Uhrzeit', select: 'Auswahl', text: 'Text' };
const activeGoals = () => state.goals.filter(g => !g.archived).sort((a, b) => (a.order || 0) - (b.order || 0));
const defaultDay = () => { const n = new Date(); return n.getHours() < 4 ? addDays(today(), -1) : today(); };
const entryOf = d => state.entries[d] || {};
const hasVal = v => v !== undefined && v !== null && v !== '';
function goalHit(g, v) {
  if (v == null) return false;
  if (g.type === 'check') return v === true;
  if (g.target == null || !['number', 'duration', 'scale'].includes(g.type)) return false;
  return g.dir === 'max' ? v <= g.target : v >= g.target;
}
// Ein Schlüssel ist entweder eine Ziel-ID oder „Ziel-ID|Kriterium-ID“ (Ziele mit mehreren Kriterien)
function getDef(key) {
  const [gid, cid] = key.split('|');
  const g = getGoal(gid); if (!g || !cid) return g;
  const c = (g.crits || []).find(x => x.id === cid);
  return c ? { ...c, id: key } : null;
}
function curVal(key, day = ui.goalDay) {
  const [gid, cid] = key.split('|'), v = entryOf(day)[gid];
  return cid ? (v && typeof v === 'object' && !Array.isArray(v) ? v[cid] : undefined) : v;
}
function setVal(key, v, day = ui.goalDay) {
  const [gid, cid] = key.split('|');
  const e = state.entries[day] || (state.entries[day] = {});
  const empty = v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length && getDef(key)?.type !== 'sport');
  if (cid) {
    const o = e[gid] && typeof e[gid] === 'object' && !Array.isArray(e[gid]) ? e[gid] : (e[gid] = {});
    if (empty) delete o[cid]; else o[cid] = v;
    if (!Object.keys(o).length) delete e[gid];
  } else if (empty) delete e[gid]; else e[gid] = v;
  if (!Object.keys(e).length) delete state.entries[day];
  save();
}
const getGoal = id => state.goals.find(g => g.id === id);
const getSport = id => state.sports.find(s => s.id === id);

function renderGoals(v) {
  if (!ui.goalDay) ui.goalDay = defaultDay();
  const day = ui.goalDay, t0 = today(), goals = activeGoals(), e = entryOf(day);
  const filled = goals.filter(g => hasVal(e[g.id])).length;
  let h = todayTasksCard(day) + `<div class="daynav">
    <button class="icon-btn" data-act="day" data-n="-1" aria-label="Vorheriger Tag">${ICON.left}</button>
    <label class="day" style="position:relative">${esc(day === t0 ? 'Heute' : day === addDays(t0, -1) ? 'Gestern' : parseYmd(day).toLocaleDateString('de-DE', { weekday: 'long' }))}<small>${esc(fmtDate(day, false))}</small>
      <input type="date" id="dayPick" max="${t0}" value="${day}" aria-label="Datum wählen" style="position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer"></label>
    <button class="icon-btn" data-act="day" data-n="1" aria-label="Nächster Tag" ${day >= t0 ? 'disabled style="opacity:.3"' : ''}>${ICON.right}</button>
  </div>`;
  if (!goals.length) {
    h += `<div class="empty"><h3>Noch keine Ziele</h3><p>Lege fest, was du jeden Abend eintragen willst, zum Beispiel ja/nein, eine Zahl, eine Uhrzeit oder Sport.</p><button class="btn primary" data-act="newGoal">Erstes Ziel anlegen</button></div>`;
    v.innerHTML = h; bindDayPick(); return;
  }
  h += `<p class="muted small" id="goalCount" style="text-align:center;margin:0 0 12px">${filled} von ${goals.length} ausgefüllt</p>`;
  h += goals.map(g => goalCard(g, e[g.id])).join('');
  v.innerHTML = h;
  bindDayPick();
}
function todayTasksCard(day) {
  const items = allItems(), due = items.filter(i => i.date === day), dn = due.filter(i => i.done).length;
  const over = day === today() ? items.filter(i => !i.done && i.date && i.date < day).length : 0;
  const pct = due.length ? Math.round(dn / due.length * 100) : 0;
  const lbl = day === today() ? 'heute' : day === addDays(today(), -1) ? 'gestern' : 'am ' + fmtDate(day, false);
  return `<button class="card daytasks" data-act="toTasks">
    <span class="row" style="justify-content:space-between"><span class="small muted" style="font-weight:700">Aufgaben ${esc(lbl)}</span><span class="small muted">${due.length ? pct + ' %' : ''}</span></span>
    <b>${due.length ? `${dn} von ${due.length} erledigt` : 'Keine Aufgaben fällig'}</b>
    ${due.length ? `<span class="bar"><i style="width:${pct}%;background:var(--ok)"></i></span>` : ''}
    ${over ? `<span class="small" style="color:var(--warn)">${over} überfällig</span>` : ''}
  </button>`;
}
ACT.toTasks = () => { ui.todoPane = 0; saveUi(); location.hash = 'aufgaben'; };
function bindDayPick() {
  const p = $('#dayPick'); if (!p) return;
  p.onchange = () => { if (p.value) { ui.goalDay = p.value > today() ? today() : p.value; render(); } };
}
ACT.day = a => { const n = addDays(ui.goalDay, +a.dataset.n); if (n > today()) return; ui.goalDay = n; render(); };
ACT.newGoal = () => editGoal();
ACT.manageGoals = () => manageGoals();
ACT.manageSports = () => manageSports();

const hitHTML = (g, v) => goalHit(g, v) ? '✓ Ziel erreicht' : '';
function targetHint(g) {
  if (g.target == null || !['number', 'duration', 'scale'].includes(g.type)) return '';
  const t = g.type === 'duration' ? fmtDur(g.target) : fmtNum(g.target, 2) + (g.unit ? ' ' + g.unit : '');
  return `<span class="small muted">Ziel: ${g.dir === 'max' ? 'höchstens' : 'mindestens'} ${esc(t)}</span>`;
}
function goalCard(g, v) {
  if (g.type === 'group') {
    const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    const body = (g.crits || []).map(c => {
      const def = { ...c, id: g.id + '|' + c.id };
      return `<div class="crit"><div class="crit-h"><span>${esc(c.name)}</span><span class="hit" data-hit="${esc(def.id)}">${hitHTML(def, o[c.id])}</span></div>${inputFor(def, o[c.id])}</div>`;
    }).join('');
    return `<div class="goal"><div class="goal-h"><h3>${esc(g.name)}</h3></div>${body}</div>`;
  }
  const body = g.type === 'sport' ? sportBody(g, v) : inputFor(g, v);
  return `<div class="goal"><div class="goal-h"><h3>${esc(g.name)}</h3><span class="hit" data-hit="${esc(g.id)}">${hitHTML(g, v)}</span></div>${body}</div>`;
}
function inputFor(g, v) {
  let body = '';
  const id = esc(g.id);
  switch (g.type) {
    case 'check':
      body = `<div class="seg"><button data-act="gset" data-g="${id}" data-v="1" class="${v === true ? 'on' : ''}">Ja</button><button data-act="gset" data-g="${id}" data-v="0" class="${v === false ? 'on no' : ''}">Nein</button></div>`; break;
    case 'number':
      body = `<div class="inp-unit"><input type="number" inputmode="decimal" step="any" data-gin="${id}" value="${esc(v ?? '')}" aria-label="${esc(g.name)}"><span>${esc(g.unit || '')}</span></div>${targetHint(g)}`; break;
    case 'duration':
      body = `<div class="inp-unit" data-gdur="${id}">${durField(v)}<span>h</span></div>${targetHint(g)}`; break;
    case 'time':
      body = `<input type="time" data-gin="${id}" value="${esc(v || '')}" aria-label="${esc(g.name)}">`; break;
    case 'scale': {
      const max = g.max || 5;
      body = `<div class="seg">${Array.from({ length: max }, (_, i) => `<button data-act="gset" data-g="${id}" data-v="${i + 1}" class="${v === i + 1 ? 'on' : ''}">${i + 1}</button>`).join('')}</div>${targetHint(g)}`; break;
    }
    case 'select':
      body = `<div class="seg">${g.options.map((o, i) => `<button data-act="gset" data-g="${id}" data-i="${i}" class="${v === o ? 'on' : ''}">${esc(o)}</button>`).join('')}</div>`; break;
    case 'multi':
      body = `<div class="seg">${g.options.map((o, i) => `<button data-act="gset" data-g="${id}" data-i="${i}" class="${Array.isArray(v) && v.includes(o) ? 'on' : ''}">${esc(o)}</button>`).join('')}</div>`; break;
    case 'text':
      body = `<textarea data-gin="${id}" maxlength="4000" placeholder="Notiz …" aria-label="${esc(g.name)}">${esc(v || '')}</textarea>`; break;
  }
  return body;
}
function sportBody(g, v) {
  const id = esc(g.id);
  if (!state.sports.length) return `<p class="muted small" style="margin-top:0">Lege zuerst deine Sportarten an, mit den Daten, die du dazu erfassen willst.</p><button class="btn small" data-act="manageSports">Sportarten anlegen</button>`;
  let h = '';
  if (Array.isArray(v) && v.length) {
    h += v.map(s => {
      const sp = getSport(s.sport);
      const fields = sp ? sp.fields.map(f => sportField(g.id, s, f)).join('') : '<span class="muted small">Sportart wurde gelöscht</span>';
      return `<div class="session"><div class="session-h"><span class="row" style="gap:8px"><i class="dot" style="background:var(--c${sp ? sp.color : 0})"></i>${esc(sp ? sp.name : '?')}</span><button class="icon-btn" data-act="sesDel" data-g="${id}" data-s="${esc(s.id)}" aria-label="Einheit entfernen" style="width:36px;height:36px">${ICON.x}</button></div><div class="fields">${fields}</div></div>`;
    }).join('');
  } else if (Array.isArray(v)) h += `<p class="muted small" style="margin:0 0 8px">Kein Sport an diesem Tag.</p>`;
  h += `<div class="f-l" style="margin-top:10px">${Array.isArray(v) && v.length ? 'Weitere Einheit' : 'Einheit hinzufügen'}</div><div class="filters" style="margin:0"><select data-ch="sesAdd" data-g="${id}" aria-label="Sportart hinzufügen"><option value="">Sportart wählen …</option>${state.sports.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select>${v === undefined ? `<button class="chip" data-act="sesNone" data-g="${id}">Kein Sport</button>` : ''}</div>`;
  return h;
}
function sportField(gid, s, f) {
  const val = s.f ? s.f[f.id] : undefined;
  const k = `${esc(gid)}|${esc(s.id)}|${esc(f.id)}`;
  let inp;
  if (f.type === 'number') inp = `<div class="inp-unit"><input type="number" inputmode="decimal" step="any" data-sin="${k}" value="${esc(val ?? '')}"><span class="small">${esc(f.unit || '')}</span></div>`;
  else if (f.type === 'duration') inp = `<div class="inp-unit" data-sdur="${k}">${durField(val)}<span class="small">h</span></div>`;
  else if (f.type === 'time') inp = `<input type="time" data-sin="${k}" value="${esc(val || '')}">`;
  else if (f.type === 'select') inp = `<select data-sin="${k}"><option value=""></option>${(f.options || []).map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  else inp = `<input type="text" data-sin="${k}" value="${esc(val || '')}" maxlength="300">`;
  return `<label class="${f.type === 'text' ? 'wide' : ''}" style="display:block"><span class="f-l" style="font-size:13px;margin-bottom:3px">${esc(f.name)}</span>${inp}</label>`;
}
function refreshGoalMeta(key) {
  const g = getDef(key), e = entryOf(ui.goalDay);
  const h = document.querySelector(`[data-hit="${CSS.escape(key)}"]`); if (h && g) h.textContent = hitHTML(g, curVal(key));
  const c = $('#goalCount'); if (c) { const goals = activeGoals(); c.textContent = `${goals.filter(x => hasVal(e[x.id])).length} von ${goals.length} ausgefüllt`; }
}
ACT.gset = a => {
  const g = getDef(a.dataset.g); if (!g) return;
  const curV = curVal(g.id);
  let v;
  if (g.type === 'check') { v = a.dataset.v === '1'; if (curV === v) v = null; }
  else if (g.type === 'scale') { v = +a.dataset.v; if (curV === v) v = null; }
  else if (g.type === 'select') { v = g.options[+a.dataset.i]; if (curV === v) v = null; }
  else if (g.type === 'multi') { const o = g.options[+a.dataset.i]; const arr = Array.isArray(curV) ? curV.slice() : []; const i = arr.indexOf(o); if (i >= 0) arr.splice(i, 1); else arr.push(o); v = arr; }
  setVal(g.id, v); render();
};
ACT.sesAdd = a => {
  const g = getGoal(a.dataset.g); const curV = entryOf(ui.goalDay)[g.id];
  const arr = Array.isArray(curV) ? curV.slice() : [];
  arr.push({ id: uid(), sport: a.dataset.sport, f: {} });
  setVal(g.id, arr); render();
};
ACT.sesNone = a => { setVal(a.dataset.g, []); render(); };
ACT.sesDel = a => {
  const curV = entryOf(ui.goalDay)[a.dataset.g]; if (!Array.isArray(curV)) return;
  const arr = curV.filter(s => s.id !== a.dataset.s);
  setVal(a.dataset.g, arr.length ? arr : null); render();
};
$('#view').addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.gin) {
    const g = getDef(el.dataset.gin); if (!g) return;
    let v = el.value;
    if (g.type === 'number') v = num(v);
    setVal(g.id, v === '' ? null : v); refreshGoalMeta(g.id);
  } else if (el.dataset.part && el.closest('[data-gdur]')) {
    const box = el.closest('[data-gdur]'); const gid = box.dataset.gdur;
    setVal(gid, durFrom(box)); refreshGoalMeta(gid);
  } else if (el.dataset.sin || (el.dataset.part && el.closest('[data-sdur]'))) {
    const dur = el.closest('[data-sdur]');
    const [gid, sid, fid] = (dur ? dur.dataset.sdur : el.dataset.sin).split('|');
    const arr = entryOf(ui.goalDay)[gid]; if (!Array.isArray(arr)) return;
    const s = arr.find(x => x.id === sid); if (!s) return;
    const f = getSport(s.sport)?.fields.find(x => x.id === fid); if (!f) return;
    let v = dur ? durFrom(dur) : f.type === 'number' ? num(el.value) : el.value;
    s.f = s.f || {};
    if (v === null || v === '') delete s.f[fid]; else s.f[fid] = v;
    save();
  }
});
/* Dauer als ein Feld „Std:Min“ */
function durField(v) {
  const h = v != null ? Math.floor(v / 60) : '', m = v != null ? pad(v % 60) : '';
  return `<span class="dur"><input type="text" inputmode="numeric" maxlength="3" data-part="h" value="${h}" placeholder="0" aria-label="Stunden"><b>:</b><input type="text" inputmode="numeric" maxlength="2" data-part="m" value="${m}" placeholder="00" aria-label="Minuten"></span>`;
}
$('#view').addEventListener('keydown', e => {
  const el = e.target;
  if (el.dataset.part === 'h' && (e.key === ':' || e.key === '.' || e.key === ',')) { e.preventDefault(); el.parentNode.querySelector('[data-part=m]').focus(); }
  if (el.dataset.part === 'm' && e.key === 'Backspace' && !el.value) { e.preventDefault(); const hh = el.parentNode.querySelector('[data-part=h]'); hh.focus(); hh.setSelectionRange(hh.value.length, hh.value.length); }
});
$('#view').addEventListener('input', e => {
  const el = e.target; if (!el.dataset.part || !el.closest('.dur')) return;
  const clean = el.value.replace(/\D/g, ''); if (clean !== el.value) el.value = clean;
  if (el.dataset.part === 'h' && clean.length >= 2) el.parentNode.querySelector('[data-part=m]').focus();
}, true);
$('#view').addEventListener('focusin', e => { const el = e.target; if (el.dataset.part && el.closest('.dur')) setTimeout(() => { try { el.select(); } catch (x) { /* */ } }, 0); });
$('#view').addEventListener('focusout', e => {
  const el = e.target; if (el.dataset.part === 'm' && el.value.length === 1) el.value = '0' + el.value;
});
function durFrom(box) {
  const h = num($('[data-part=h]', box).value), m = num($('[data-part=m]', box).value);
  if (h == null && m == null) return null;
  return Math.max(0, Math.round((h || 0) * 60 + (m || 0)));
}

/* Ziele verwalten */
function manageGoals() {
  const draw = () => {
    const act = activeGoals(), arch = state.goals.filter(g => g.archived);
    return `${act.length ? `${act.length > 1 ? '<p class="hint" style="margin:0 0 6px">Gedrückt halten und ziehen, um die Reihenfolge zu ändern.</p>' : ''}<div id="gSort">${act.map(g => `<div class="mgr sortable" data-id="${esc(g.id)}">${ICON.grip}<span class="grow"><b>${esc(g.name)}</b><br><span class="small muted">${GTYPES[g.type]}</span></span>
      <button class="icon-btn" data-a="edit" data-id="${esc(g.id)}" aria-label="Bearbeiten">${ICON.edit}</button></div>`).join('')}</div>` : '<p class="muted">Noch keine Ziele.</p>'}
      <button class="btn primary wide" data-a="new" style="margin-top:14px">+ Neues Ziel</button>
      ${arch.length ? `<div class="sec-h" style="margin-top:22px">Archiviert</div>${arch.map(g => `<div class="mgr"><span class="grow">${esc(g.name)} <span class="small muted">· ${GTYPES[g.type]}</span></span><button class="btn small" data-a="restore" data-id="${esc(g.id)}">Zurückholen</button></div>`).join('')}` : ''}
`;
  };
  openSheet('Ziele verwalten', draw(), root => {
    const sortable = () => { const l = $('#gSort', root); if (l) makeSortable(l, ids => { ids.forEach((id, k) => { const g = getGoal(id); if (g) g.order = k; }); save(); render(); }); };
    sortable();
    root.onclick = e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const g = getGoal(b.dataset.id);
      if (b.dataset.a === 'new') return editGoal();
      if (b.dataset.a === 'sports') return manageSports();
      if (b.dataset.a === 'edit') return editGoal(g.id);
      if (b.dataset.a === 'restore') { g.archived = false; g.order = Date.now(); }
      save(); root.innerHTML = draw(); sortable(); render();
    };
  });
}
function editGoal(id) {
  const orig = id ? getGoal(id) : null;
  const d = orig ? clone(orig) : { id: uid(), name: '', type: 'check', unit: '', target: null, dir: 'min', options: [], max: 5, archived: false, order: Date.now(), created: Date.now() };
  if (d.type === 'group') d.crits.forEach(c => { c._fixed = true; });
  const newCrit = () => ({ id: uid(), name: '', type: 'number', unit: '', target: null, dir: 'min', options: [], max: 5 });
  openSheet(orig ? 'Ziel bearbeiten' : 'Neues Ziel', `
    <label class="f"><span>Name</span><input type="text" id="gName" maxlength="80" value="${esc(d.name)}" placeholder="z. B. Lesen"></label>
    <label class="f"><span>Art der Antwort</span><select id="gType" ${orig ? 'disabled' : ''}>${Object.entries(GTYPES).map(([k, l]) => `<option value="${k}"${k === d.type ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    ${orig ? '<p class="hint">Die Art kann nachträglich nicht geändert werden, damit vorhandene Einträge gültig bleiben.</p>' : ''}
    <div id="gCfg"></div>
    <div class="sheet-foot">${orig ? '<span class="row"><button type="button" class="btn" id="gArch">Archivieren</button><button type="button" class="btn danger" id="gDel">Löschen</button></span>' : '<span></span>'}<button type="button" class="btn primary" id="gSave">Speichern</button></div>`,
  root => {
    const cfg = $('#gCfg', root);
    const drawCfg = () => {
      const t = d.type; let h = '';
      const desc = { check: 'Du tippst jeden Abend auf Ja oder Nein. „Ja“ zählt als erreicht.', number: 'Eine Zahl mit Einheit, z. B. Seiten, Liter, Schritte.', duration: 'Stunden und Minuten, z. B. Lernzeit.', time: 'Eine Uhrzeit, z. B. wann du ins Bett gegangen bist.', scale: 'Eine Bewertung, z. B. Stimmung von 1 bis 5.', select: 'Du wählst eine Antwort aus einer Liste.', multi: 'Du wählst eine oder mehrere Antworten aus einer Liste.', text: 'Freier Text, z. B. ein Tagebuch-Satz.', sport: 'Du wählst eine Sportart und trägst die Daten ein, die du für diese Sportart festgelegt hast.', group: 'Lege beliebig viele Kriterien fest, jedes mit eigener Antwortart, z. B. eine Zahl, eine Dauer und eine Skala.' }[t];
      h += `<p class="hint" style="margin-top:-4px">${desc}</p>`;
      if (t === 'number') h += `<label class="f"><span>Einheit</span><input type="text" id="gUnit" maxlength="20" value="${esc(d.unit || '')}" placeholder="z. B. Seiten"></label>`;
      if (t === 'scale') h += `<label class="f"><span>Skala</span><select id="gMax"><option value="5"${d.max === 5 ? ' selected' : ''}>1 bis 5</option><option value="10"${d.max === 10 ? ' selected' : ''}>1 bis 10</option></select></label>`;
      if (['number', 'duration', 'scale'].includes(t)) {
        const tv = d.target == null ? '' : t === 'duration' ? +(d.target / 60).toFixed(2) : d.target;
        h += `<div class="two"><label class="f"><span>Zielwert (optional)${t === 'duration' ? ' in Stunden' : ''}</span><input type="number" inputmode="decimal" step="any" id="gTarget" value="${tv}"></label><label class="f"><span>Richtung</span><select id="gDir"><option value="min"${d.dir !== 'max' ? ' selected' : ''}>mindestens</option><option value="max"${d.dir === 'max' ? ' selected' : ''}>höchstens</option></select></label></div>`;
      }
      if (t === 'select' || t === 'multi') {
        h += `<div class="f-l">Antwortmöglichkeiten</div><div class="list-edit" id="gOpts">${d.options.map((o, i) => `<div class="li"><input type="text" data-i="${i}" value="${esc(o)}" maxlength="60"><button type="button" class="icon-btn" data-i="${i}" aria-label="Entfernen">${ICON.x}</button></div>`).join('')}</div><button type="button" class="btn small" id="gAddOpt" style="margin-bottom:16px">+ Antwort</button>`;
      }
      if (t === 'sport') h += `<button type="button" class="btn small" id="gSports" style="margin-bottom:16px">Sportarten verwalten (${state.sports.length})</button>`;
      if (t !== 'group') { d.viz = validViz(t, d.viz); h += `<label class="f"><span>Auswertung</span><select id="gViz">${vizOptions(t, d.viz)}</select></label>`; }
      if (t === 'group') h += `<div class="f-l">Kriterien</div><div class="list-edit" id="gCrits"></div><button type="button" class="btn small" id="gAddCrit" style="margin-bottom:16px">+ Kriterium</button>`;
      else if (t !== 'sport') h += `<button type="button" class="btn small" id="gToGroup" style="margin-bottom:6px">+ Weiteres Kriterium</button><p class="hint" style="margin:0 0 16px">Damit bekommt das Ziel mehrere Kriterien mit jeweils eigener Antwortart.${orig ? ' Bisherige Einträge bleiben im ersten Kriterium erhalten.' : ''}</p>`;
      cfg.innerHTML = h;
      const cb = $('#gCrits', cfg);
      if (cb) {
        const tgt = (c, i) => `<div class="two" style="margin-top:8px"><input type="number" inputmode="decimal" step="any" data-i="${i}" data-k="${c.type === 'duration' ? 'targetH' : 'target'}" value="${c.target == null ? '' : c.type === 'duration' ? +(c.target / 60).toFixed(2) : c.target}" placeholder="Zielwert${c.type === 'duration' ? ' (Std.)' : ''} optional"><select data-i="${i}" data-k="dir"><option value="min"${c.dir !== 'max' ? ' selected' : ''}>mindestens</option><option value="max"${c.dir === 'max' ? ' selected' : ''}>höchstens</option></select></div>`;
        const drawCrits = focusLast => {
          cb.innerHTML = d.crits.map((c, i) => `<div class="card" style="padding:10px">
            <div class="li"><input type="text" data-i="${i}" data-k="name" value="${esc(c.name)}" placeholder="Kriterium, z. B. Dauer" maxlength="60"><button type="button" class="icon-btn" data-i="${i}" data-a="del" aria-label="Kriterium entfernen">${ICON.x}</button></div>
            <div class="two" style="margin-top:8px"><select data-i="${i}" data-k="type" ${c._fixed ? 'disabled' : ''} aria-label="Antwortart">${Object.entries(CTYPES).map(([k, l]) => `<option value="${k}"${k === c.type ? ' selected' : ''}>${l}</option>`).join('')}</select>${c.type === 'number' ? `<input type="text" data-i="${i}" data-k="unit" value="${esc(c.unit || '')}" placeholder="Einheit" maxlength="20">` : c.type === 'scale' ? `<select data-i="${i}" data-k="max"><option value="5"${c.max !== 10 ? ' selected' : ''}>1 bis 5</option><option value="10"${c.max === 10 ? ' selected' : ''}>1 bis 10</option></select>` : '<span></span>'}</div>
            ${['number', 'duration', 'scale'].includes(c.type) ? tgt(c, i) : ''}
            ${c.type === 'select' || c.type === 'multi' ? `<input type="text" data-i="${i}" data-k="opts" value="${esc((c.options || []).join(', '))}" placeholder="Antworten, mit Komma getrennt" maxlength="400" style="margin-top:8px">` : ''}
            <label style="display:block;margin-top:8px"><span class="f-l" style="font-size:13px;margin-bottom:3px">Auswertung</span><select data-i="${i}" data-k="viz">${vizOptions(c.type, (c.viz = validViz(c.type, c.viz)))}</select></label>
          </div>`).join('');
          if (focusLast) { const l = $$('input[data-k=name]', cb).pop(); l && l.focus(); }
        };
        drawCrits();
        cb.oninput = e => {
          const el = e.target, k = el.dataset.k, c = d.crits[+el.dataset.i]; if (!c || !k) return;
          if (k === 'type') { c.type = el.value; drawCrits(); }
          else if (k === 'max') c.max = +el.value;
          else if (k === 'target') c.target = num(el.value);
          else if (k === 'targetH') { const n = num(el.value); c.target = n == null ? null : Math.round(n * 60); }
          else if (k === 'opts') c.options = el.value.split(',').map(x => x.trim()).filter(Boolean);
          else c[k] = el.value;
        };
        cb.onclick = e => { const b = e.target.closest('[data-a=del]'); if (!b) return; d.crits.splice(+b.dataset.i, 1); drawCrits(); };
        $('#gAddCrit', cfg).onclick = () => { d.crits.push(newCrit()); drawCrits(true); };
      }
      const tg = $('#gToGroup', cfg);
      if (tg) tg.onclick = () => {
        readCfg();
        const first = { id: uid(), name: d.name || 'Wert', type: d.type, unit: d.unit || '', target: d.target ?? null, dir: d.dir || 'min', options: (d.options || []).filter(Boolean), max: d.max || 5, _fixed: !!orig, _from: true };
        d.crits = [first, newCrit()]; d.type = 'group'; $('#gType', root).value = 'group';
        drawCfg(); const l = $$('#gCrits input[data-k=name]', cfg).pop(); if (l) l.focus();
      };
      const opts = $('#gOpts', cfg);
      if (opts) {
        opts.oninput = e => { d.options[+e.target.dataset.i] = e.target.value; };
        opts.onclick = e => { const b = e.target.closest('button'); if (!b) return; d.options.splice(+b.dataset.i, 1); drawCfg(); };
        $('#gAddOpt', cfg).onclick = () => { d.options.push(''); drawCfg(); $$('#gOpts input', cfg).pop().focus(); };
      }
      const sb = $('#gSports', cfg); if (sb) sb.onclick = () => { readCfg(); manageSports(() => editGoalResume(d, orig)); };
    };
    const readCfg = () => {
      d.name = $('#gName', root).value.trim();
      const g = id => $('#' + id, cfg);
      if (g('gUnit')) d.unit = g('gUnit').value.trim();
      if (g('gMax')) d.max = +g('gMax').value;
      if (g('gViz')) d.viz = g('gViz').value;
      if (g('gTarget')) { const tv = num(g('gTarget').value); d.target = tv == null ? null : d.type === 'duration' ? Math.round(tv * 60) : tv; d.dir = g('gDir').value; }
    };
    drawCfg();
    $('#gType', root).onchange = e => { readCfg(); d.type = e.target.value; if ((d.type === 'select' || d.type === 'multi') && !d.options.length) d.options = ['', '']; if (d.type === 'group' && !(d.crits && d.crits.length)) d.crits = [newCrit()]; drawCfg(); };
    if (!orig) setTimeout(() => $('#gName', root).focus(), 60);
    $('#gSave', root).onclick = () => {
      readCfg();
      if (!d.name) { toast('Bitte einen Namen eingeben'); $('#gName', root).focus(); return; }
      d.options = [...new Set(d.options.map(o => o.trim()).filter(Boolean))];
      if ((d.type === 'select' || d.type === 'multi') && d.options.length < 2) { toast('Bitte mindestens zwei Antworten angeben'); return; }
      if (d.type === 'group') {
        d.crits = d.crits.map(c => ({ ...c, name: (c.name || '').trim(), options: [...new Set((c.options || []).map(o => o.trim()).filter(Boolean))] })).filter(c => c.name);
        if (!d.crits.length) { toast('Bitte mindestens ein Kriterium mit Namen angeben'); return; }
        const bad = d.crits.find(c => (c.type === 'select' || c.type === 'multi') && c.options.length < 2);
        if (bad) { toast(`„${bad.name}“: bitte mindestens zwei Antworten angeben`); return; }
        if (orig && orig.type !== 'group') {
          // Umwandlung eines einfachen Ziels: bisherige Einträge wandern ins erste Kriterium
          const from = d.crits.find(c => c._from);
          for (const k of Object.keys(state.entries)) {
            const e = state.entries[k]; if (e[orig.id] === undefined) continue;
            if (from) e[orig.id] = { [from.id]: e[orig.id] }; else delete e[orig.id];
            if (!Object.keys(e).length) delete state.entries[k];
          }
        }
        d.crits.forEach(c => { delete c._fixed; delete c._from; });
      } else delete d.crits;
      if (orig) Object.assign(orig, d); else state.goals.push(d);
      save(); render(); manageGoals();
    };
    if (orig) {
      $('#gArch', root).onclick = () => { orig.archived = true; save(); render(); manageGoals(); toast('Ziel archiviert – Einträge bleiben erhalten'); };
      $('#gDel', root).onclick = async () => {
        if (!await ask(`Ziel „${orig.name}“ und alle seine Einträge endgültig löschen?`, { ok: 'Endgültig löschen', danger: true })) return;
        state.goals = state.goals.filter(g => g.id !== orig.id);
        for (const k of Object.keys(state.entries)) { delete state.entries[k][orig.id]; if (!Object.keys(state.entries[k]).length) delete state.entries[k]; }
        save(); render(); manageGoals();
      };
    }
  });
}
function editGoalResume(d, orig) {
  // nach „Sportarten verwalten“ zurück zum Ziel-Editor (ungespeicherte Eingaben bleiben erhalten)
  if (orig) { const keep = clone(d); editGoal(orig.id); $('#gName').value = keep.name; }
  else { editGoal(); $('#gName').value = d.name; const t = $('#gType'); t.value = d.type; t.dispatchEvent(new Event('change')); }
}

/* Sportarten verwalten */
function manageSports(back) {
  const draw = () => `${state.sports.length > 1 ? '<p class="hint" style="margin:0 0 6px">Gedrückt halten und ziehen, um die Reihenfolge zu ändern.</p>' : ''}${state.sports.length ? '<div id="sSort">' + state.sports.map(s => `<div class="mgr sortable" data-id="${esc(s.id)}">${ICON.grip}<i class="dot" style="background:var(--c${s.color})"></i><span class="grow"><b>${esc(s.name)}</b><br><span class="small muted">${s.fields.length ? s.fields.map(f => esc(f.name)).join(', ') : 'keine Daten festgelegt'}</span></span><button class="icon-btn" data-a="edit" data-id="${esc(s.id)}" aria-label="Bearbeiten">${ICON.edit}</button></div>`).join('') + '</div>' : '<p class="muted">Noch keine Sportarten. Lege für jede Sportart fest, welche Daten du erfassen willst, zum Beispiel Distanz, Dauer oder Puls.</p>'}
    <button class="btn primary wide" data-a="new" style="margin-top:14px">+ Neue Sportart</button>
    ${back ? '<button class="btn wide" data-a="back" style="margin-top:10px">Zurück zum Ziel</button>' : ''}`;
  openSheet('Sportarten', draw(), root => {
    const l = $('#sSort', root);
    if (l) makeSortable(l, ids => { state.sports.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); save(); render(); });
    root.onclick = e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'new') editSport(null, back);
      if (b.dataset.a === 'edit') editSport(b.dataset.id, back);
      if (b.dataset.a === 'back') back();
    };
  });
}
/* Gedrückt halten und ziehen zum Sortieren (Finger und Maus) */
function makeSortable(list, onEnd) {
  let timer = null, drag = null, sx = 0, sy = 0;
  const rows = () => $$('.sortable', list);
  list.addEventListener('contextmenu', e => { if (e.target.closest('.sortable')) e.preventDefault(); });
  list.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  list.addEventListener('pointerdown', e => {
    const row = e.target.closest('.sortable');
    if (!row || e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    sx = e.clientX; sy = e.clientY;
    const y = e.clientY, pid = e.pointerId;
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      drag = { row, grab: y - row.getBoundingClientRect().top };
      row.classList.add('dragging');
      try { row.setPointerCapture(pid); } catch (x) { /* */ }
      try { navigator.vibrate && navigator.vibrate(12); } catch (x) { /* */ }
    }, e.pointerType === 'mouse' ? 180 : 380);
  });
  list.addEventListener('pointermove', e => {
    if (timer && (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8)) { clearTimeout(timer); timer = null; }
    if (!drag) return;
    const row = drag.row, want = e.clientY - drag.grab;
    row.style.transform = '';
    const nat = row.getBoundingClientRect().top, mid = want + row.offsetHeight / 2;
    const sibs = rows().filter(o => o !== row);
    let target = null, after = false;
    for (const o of sibs) { const b = o.getBoundingClientRect(); if (b.top < nat && mid < b.top + b.height / 2) { target = o; break; } }
    if (!target) for (const o of sibs.slice().reverse()) { const b = o.getBoundingClientRect(); if (b.top > nat && mid > b.top + b.height / 2) { target = o; after = true; break; } }
    if (target) { if (after) target.after(row); else target.before(row); }
    row.style.transform = `translateY(${want - row.getBoundingClientRect().top}px)`;
  });
  const end = () => {
    clearTimeout(timer); timer = null;
    if (!drag) return;
    const row = drag.row; drag = null;
    row.classList.remove('dragging'); row.style.transform = '';
    onEnd(rows().map(r => r.dataset.id));
  };
  list.addEventListener('pointerup', end);
  list.addEventListener('pointercancel', end);
}
const FIELD_PRESETS = [['Distanz', 'number', 'km'], ['Dauer', 'duration', ''], ['Ø Puls', 'number', 'bpm'], ['Höhenmeter', 'number', 'm'], ['Kalorien', 'number', 'kcal'], ['Bahnen', 'number', ''], ['Max. Tiefe', 'number', 'm'], ['Anstrengung', 'select', '', ['leicht', 'mittel', 'hart']], ['Notiz', 'text', '']];
function editSport(id, back) {
  const orig = id ? getSport(id) : null;
  const d = orig ? clone(orig) : { id: uid(), name: '', color: defaultColor(state.sports.length), fields: [] };
  openSheet(orig ? 'Sportart bearbeiten' : 'Neue Sportart', `
    <label class="f"><span>Name</span><input type="text" id="sName" maxlength="40" value="${esc(d.name)}" placeholder="z. B. Laufen"></label>
    <div class="f-l">Farbe</div><div style="margin-bottom:4px">${colorPicker('sCol', d.color)}</div>
    <div class="f-l" style="margin-top:16px">Daten, die du erfassen willst</div>
    <div id="sFields" class="list-edit"></div>
    <div class="f-l" style="margin-top:6px">Schnell hinzufügen</div>
    <div class="row" id="sPresets" style="margin-bottom:10px">${FIELD_PRESETS.map((p, i) => `<button type="button" class="chip" data-p="${i}">+ ${esc(p[0])}</button>`).join('')}</div>
    <button type="button" class="btn small" id="sAdd">+ Eigenes Feld</button>
    <div class="sheet-foot" style="margin-top:18px">${orig ? '<button type="button" class="btn danger" id="sDel">Löschen</button>' : '<span></span>'}<button type="button" class="btn primary" id="sSave">Speichern</button></div>`,
  root => {
    bindColors(root, 'sCol', c => { d.color = c; });
    const box = $('#sFields', root);
    const draw = () => {
      box.innerHTML = d.fields.length ? d.fields.map((f, i) => `<div class="card" style="padding:10px">
        <div class="li"><input type="text" data-i="${i}" data-k="name" value="${esc(f.name)}" placeholder="Name, z. B. Distanz" maxlength="40"><button type="button" class="icon-btn" data-i="${i}" data-a="del" aria-label="Entfernen">${ICON.x}</button></div>
        <div class="two" style="margin-top:8px"><select data-i="${i}" data-k="type">${Object.entries(FTYPES).map(([k, l]) => `<option value="${k}"${k === f.type ? ' selected' : ''}>${l}</option>`).join('')}</select>
        ${f.type === 'number' ? `<input type="text" data-i="${i}" data-k="unit" value="${esc(f.unit || '')}" placeholder="Einheit" maxlength="12">` : f.type === 'select' ? `<input type="text" data-i="${i}" data-k="opts" value="${esc((f.options || []).join(', '))}" placeholder="Antworten mit Komma" maxlength="300">` : '<span></span>'}</div></div>`).join('') : '<p class="muted small" style="margin:0">Noch keine Felder.</p>';
    };
    draw();
    box.oninput = e => {
      const i = e.target.dataset.i, k = e.target.dataset.k; if (i == null || !k) return;
      const f = d.fields[+i];
      if (k === 'opts') f.options = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
      else f[k] = e.target.value;
      if (k === 'type') draw();
    };
    box.onclick = e => { const b = e.target.closest('[data-a=del]'); if (!b) return; d.fields.splice(+b.dataset.i, 1); draw(); };
    $('#sPresets', root).onclick = e => {
      const b = e.target.closest('[data-p]'); if (!b) return;
      const p = FIELD_PRESETS[+b.dataset.p];
      d.fields.push({ id: uid(), name: p[0], type: p[1], unit: p[2], options: p[3] ? p[3].slice() : [] }); draw();
    };
    $('#sAdd', root).onclick = () => { d.fields.push({ id: uid(), name: '', type: 'number', unit: '', options: [] }); draw(); $$('input[data-k=name]', box).pop().focus(); };
    if (!orig) setTimeout(() => $('#sName', root).focus(), 60);
    $('#sSave', root).onclick = () => {
      d.name = $('#sName', root).value.trim();
      if (!d.name) { toast('Bitte einen Namen eingeben'); return; }
      d.fields = d.fields.filter(f => f.name.trim()).map(f => ({ ...f, name: f.name.trim() }));
      if (orig) Object.assign(orig, d); else state.sports.push(d);
      save(); render(); manageSports(back);
    };
    if (orig) $('#sDel', root).onclick = async () => {
      if (!await ask(`Sportart „${orig.name}“ löschen? Bereits eingetragene Einheiten bleiben gespeichert, werden aber ohne Sportart angezeigt.`, { ok: 'Löschen', danger: true })) return;
      state.sports = state.sports.filter(s => s.id !== orig.id);
      save(); render(); manageSports(back);
    };
  });
}

/* =====================================================================
   AUSWERTUNG – Diagramme als SVG, ohne externe Bibliotheken
   ===================================================================== */
const charts = new Map(); let chartSeq = 0, chartRO = null;
function chartSlot(spec) { const id = 'ch' + (++chartSeq); charts.set(id, spec); return `<div class="chart" id="${id}" style="height:${spec.h || 180}px"></div>`; }
let chartIO = null;
function mountCharts() {
  if (chartRO) chartRO.disconnect();
  if (chartIO) chartIO.disconnect();
  chartRO = new ResizeObserver(list => { for (const en of list) drawChart(en.target); });
  chartIO = new IntersectionObserver(list => {
    for (const en of list) if (en.isIntersecting) { chartIO.unobserve(en.target); chartRO.observe(en.target); }
  }, { rootMargin: '400px 0px' });
  for (const id of charts.keys()) { const el = document.getElementById(id); if (el) chartIO.observe(el); }
}
function niceStep(x) { if (!(x > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(x))); const f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
function drawChart(el) {
  const sp = charts.get(el.id); if (!sp) return;
  const W = el.clientWidth, H = el.clientHeight; if (W < 60) return;
  const n = sp.labels.length;
  const yF = sp.yFmt || (v => fmtNum(v, 1));
  let vals = sp.kind === 'bar' ? sp.values.slice() : sp.series.flatMap(s => s.values).filter(v => v != null);
  if (sp.target != null) vals.push(sp.target);
  let lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 1;
  const zero = sp.kind === 'bar' || (lo >= 0 && lo <= hi * 0.5 && !sp.noZero);
  if (zero) lo = 0;
  if (hi === lo) { hi = hi + (Math.abs(hi) || 1) * 0.5; if (!zero) lo = lo - (Math.abs(lo) || 1) * 0.5; }
  const step = sp.step || niceStep((hi - lo) / 4);
  lo = Math.floor(lo / step + 1e-9) * step; hi = Math.ceil(hi / step - 1e-9) * step;
  const L = Math.max(30, Math.max(yF(lo).length, yF(hi).length) * 6.4 + 10), R = 10, T = 10, B = 24;
  const pw = W - L - R, ph = H - T - B;
  const y = v => T + ph - (v - lo) / (hi - lo) * ph;
  const x = i => sp.kind === 'bar' ? L + (i + 0.5) * pw / n : (n === 1 ? L + pw / 2 : L + i * pw / (n - 1));
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(sp.aria || '')}">`;
  for (let k = 0; lo + k * step <= hi + step * 1e-6; k++) {
    const v = lo + k * step, yy = y(v).toFixed(1);
    s += `<line class="${k === 0 ? 'base' : 'grid'}" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 6}" y="${(+yy + 4).toFixed(1)}" text-anchor="end">${esc(yF(v))}</text>`;
  }
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(pw / 58))));
  for (let i = 0; i < n; i += every) {
    const xx = x(i), anchor = sp.kind !== 'bar' && i === 0 && n > 1 ? 'start' : 'middle';
    s += `<text x="${xx.toFixed(1)}" y="${H - 6}" text-anchor="${anchor}">${esc(sp.labels[i])}</text>`;
  }
  if (sp.target != null) {
    const yy = y(sp.target).toFixed(1);
    s += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" style="stroke:var(--hi);stroke-width:1.5;stroke-dasharray:5 4"/><text x="${W - R}" y="${(+yy - 5).toFixed(1)}" text-anchor="end" style="fill:var(--hi)">Ziel</text>`;
  }
  if (sp.kind === 'bar') {
    const bw = Math.max(2, Math.min(30, pw / n * 0.72)), base = y(lo);
    sp.values.forEach((v, i) => {
      if (!v) return;
      const x0 = x(i) - bw / 2, yy = y(v), r = Math.min(4, bw / 2, base - yy);
      s += `<path d="M${x0.toFixed(1)},${base.toFixed(1)}V${(yy + r).toFixed(1)}Q${x0.toFixed(1)},${yy.toFixed(1)} ${(x0 + r).toFixed(1)},${yy.toFixed(1)}H${(x0 + bw - r).toFixed(1)}Q${(x0 + bw).toFixed(1)},${yy.toFixed(1)} ${(x0 + bw).toFixed(1)},${(yy + r).toFixed(1)}V${base.toFixed(1)}Z" style="fill:${sp.color || 'var(--c0)'};stroke:none"/>`;
    });
  } else {
    const dots = n <= 45;
    for (const se of sp.series) {
      let d = '', pen = false;
      se.values.forEach((v, i) => {
        if (v == null) { pen = false; return; }
        d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true;
      });
      s += `<path d="${d}" style="stroke:${se.color};stroke-width:2;fill:none"/>`;
      se.values.forEach((v, i) => {
        if (v == null) return;
        const lone = (se.values[i - 1] == null) && (se.values[i + 1] == null);
        if (dots || lone) s += `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" style="fill:${se.color};stroke:var(--card);stroke-width:2"/>`;
      });
    }
  }
  s += `<line class="hl" id="${el.id}hl" x1="0" x2="0" y1="${T}" y2="${T + ph}" style="opacity:0"/></svg>`;
  el.innerHTML = s;
  const hl = document.getElementById(el.id + 'hl');
  const tip = $('#tip');
  const show = e => {
    const r = el.getBoundingClientRect(); const px = e.clientX - r.left;
    let i = sp.kind === 'bar' ? Math.floor((px - L) / (pw / n)) : Math.round((px - L) / (pw / Math.max(1, n - 1)));
    i = Math.max(0, Math.min(n - 1, i));
    const xx = x(i).toFixed(1); hl.setAttribute('x1', xx); hl.setAttribute('x2', xx); hl.style.opacity = 1;
    tip.innerHTML = sp.tip(i);
    tip.classList.add('show');
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let tx = r.left + +xx - tw / 2; tx = Math.max(8, Math.min(window.innerWidth - tw - 8, tx));
    let ty = r.top + T - th - 8; if (ty < 8) ty = r.top + T + 8;
    tip.style.left = tx + 'px'; tip.style.top = ty + 'px';
  };
  const hide = () => { hl.style.opacity = 0; tip.classList.remove('show'); };
  el.onpointermove = show; el.onpointerdown = show; el.onpointerleave = hide;
  el.onpointerup = e => { if (e.pointerType !== 'mouse') setTimeout(hide, 1800); };
}
function durStep(vs) { const span = Math.max(...vs) - Math.min(0, ...vs); const m = span / 4; const c = [5, 10, 15, 30, 60, 120, 180, 240, 360, 720]; return c.find(x => x >= m) || Math.ceil(m / 60) * 60; }
function hbars(items, fmt = v => fmtNum(v, 1)) {
  if (!items.length) return '<p class="muted small" style="margin:0">Keine Daten im Zeitraum.</p>';
  const max = Math.max(...items.map(i => i.value), 1e-9);
  return `<div class="hbars">${items.map(i => `<div class="hb"><span class="l" title="${esc(i.label)}">${esc(i.label)}</span><span class="t"><i style="width:${(i.value / max * 100).toFixed(1)}%;background:${i.color || 'var(--c0)'}"></i></span><span class="v">${esc(i.txt ?? fmt(i.value))}</span></div>`).join('')}</div>`;
}
const kpi = (val, label, cls = '') => `<div class="kpi ${cls}"><b>${esc(val)}</b><span>${esc(label)}</span></div>`;
const stat = (val, label) => `<div><b>${esc(val)}</b><span>${esc(label)}</span></div>`;

function earliest() {
  let e = today();
  for (const k of Object.keys(state.entries)) if (k < e) e = k;
  for (const t of state.todos) { if (t.created && tsDay(t.created) < e) e = tsDay(t.created); }
  for (const p of state.projects) if (p.start && p.start < e) e = p.start;
  return e;
}
function periodBounds() {
  const t0 = today(), r = ui.range;
  if (r === 'today') return [t0, t0];
  if (r === 'all') return [earliest(), t0];
  if (r === 'custom') { let a = ui.from || addDays(t0, -29), b = ui.to || t0; if (b < a) [a, b] = [b, a]; return [a, b]; }
  return [addDays(t0, -((+r || 30) - 1)), t0];
}
function periodDays() {
  let [a, b] = periodBounds();
  if (diffDays(a, b) > 3660) a = addDays(b, -3660);
  const out = []; let d = a;
  while (d <= b) { out.push(d); d = addDays(d, 1); }
  return out;
}
function makeBuckets(days) {
  const n = days.length, mode = n <= 31 ? 'day' : n <= 126 ? 'week' : 'month';
  const key = d => mode === 'day' ? d : mode === 'week' ? weekStart(d) : d.slice(0, 7);
  const map = new Map(), list = [];
  for (const d of days) {
    const k = key(d);
    if (!map.has(k)) { const b = { key: k, label: mode === 'day' ? short(d) : mode === 'week' ? 'KW ' + isoWeek(d) : MO[+k.slice(5, 7) - 1] + (k.slice(0, 4) !== String(new Date().getFullYear()) ? ' ' + k.slice(2, 4) : ''), days: [] }; map.set(k, b); list.push(b); }
    map.get(k).days.push(d);
  }
  const name = { day: 'Tag', week: 'Woche', month: 'Monat' }[mode];
  return { mode, name, list, idx: d => { const b = map.get(key(d)); return b ? list.indexOf(b) : -1; } };
}

function renderStats(v) {
  charts.clear(); chartSeq = 0;
  const days = periodDays(), first = days[0], last = days[days.length - 1], t0 = today(), B = makeBuckets(days), inR = d => d >= first && d <= last;
  const ranges = [['today', 'Heute'], ['7', '7 Tage'], ['30', '30 Tage'], ['90', '90 Tage'], ['365', '1 Jahr'], ['all', 'Alles'], ['custom', 'Benutzerdefiniert']];
  let h = `<div class="filters"><select data-ch="range" aria-label="Zeitraum">${ranges.map(([k, l]) => `<option value="${k}"${ui.range === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`;
  if (ui.range === 'custom') h += `<div class="custom-range"><label><span>Von</span><input type="date" data-ch="from" value="${esc(first)}" max="${t0}"></label><label><span>Bis</span><input type="date" data-ch="to" value="${esc(last)}" max="${t0}"></label></div>`;
  h += `<p class="muted small" style="margin:0 0 10px">${first === last ? esc(fmtDate(first)) : `${esc(fmtDate(first))} – ${esc(fmtDate(last))}`} · ${days.length} ${days.length === 1 ? 'Tag' : 'Tage'}</p>`;

  /* Aufgaben */
  const items = allItems();
  const doneIn = items.filter(i => i.done && i.doneAt && inR(tsDay(i.doneAt)));
  const open = items.filter(i => !i.done);
  const over = open.filter(i => i.date && i.date < t0);
  const goals = activeGoals();
  const daysWithEntry = days.filter(d => state.entries[d] && goals.some(g => hasVal(state.entries[d][g.id]))).length;
  h += `<div class="kpis">${kpi(doneIn.length, 'Aufgaben erledigt')}${kpi(open.length, 'Aufgaben offen')}${kpi(over.length, 'überfällig', over.length ? 'over' : '')}${kpi(state.projects.filter(p => p.status === 'active').length, 'aktive Projekte')}${goals.length ? kpi(Math.round(daysWithEntry / days.length * 100) + ' %', 'Tage mit Ziel-Eintrag') : ''}</div>`;

  h += `<h2 class="sec-h" style="font-size:15px;margin-top:24px;color:var(--ink)">Aufgaben</h2><div class="grid2">`;
  const perB = B.list.map(() => 0); for (const i of doneIn) { const k = B.idx(tsDay(i.doneAt)); if (k >= 0) perB[k]++; }
  h += `<div class="viz"><h3>Erledigt pro ${B.name}</h3><p class="sub-h">Aufgaben und Projektschritte</p>${chartSlot({ kind: 'bar', labels: B.list.map(b => b.label), values: perB, color: 'var(--c0)', step: Math.max(1, Math.ceil(niceStep(Math.max(...perB, 1) / 4))), yFmt: v => String(Math.round(v)), tip: i => `${esc(B.list[i].label)}<br><b>${perB[i]}</b> erledigt`, aria: 'Erledigte Aufgaben pro ' + B.name })}</div>`;
  const catCount = (list) => {
    const m = new Map();
    for (const i of list) {
      const key = i.kind === 'step' ? '_proj' : (i.cat && catById(state.todoCats, i.cat) ? i.cat : '_none');
      m.set(key, (m.get(key) || 0) + 1);
    }
    return [...m.entries()].map(([k, n]) => {
      const c = catById(state.todoCats, k);
      return { label: c ? c.name : k === '_proj' ? 'Projektschritte' : 'Ohne Kategorie', value: n, color: c ? `var(--c${c.color})` : k === '_proj' ? 'var(--s2)' : 'var(--muted)', txt: String(n) };
    }).sort((a, b) => b.value - a.value);
  };
  h += `<div class="viz"><h3>Offen nach Kategorie</h3><p class="sub-h">${open.length} offene Aufgaben</p>${hbars(catCount(open))}<h3 style="margin-top:16px">Erledigt nach Kategorie</h3><p class="sub-h">im Zeitraum</p>${hbars(catCount(doneIn))}</div></div>`;

  /* Projekte */
  if (state.projects.length) {
    h += `<h2 class="sec-h" style="font-size:15px;margin-top:24px;color:var(--ink)">Projekte</h2><div class="grid2">`;
    const ps = state.projects.slice().sort((a, b) => (a.start || '').localeCompare(b.start || ''));
    const color = p => { const c = catById(state.projCats, p.cat); return `var(--c${c ? c.color : 0})`; };
    h += `<div class="viz"><h3>Fortschritt</h3><p class="sub-h">Erledigte Arbeitsschritte</p>${hbars(ps.filter(p => p.status !== 'done' || ui.range === 'all').map(p => { const n = p.steps.length, dn = p.steps.filter(s => s.done).length, pct = n ? dn / n * 100 : (p.done ? 100 : 0); return { label: p.name, value: pct, color: color(p), txt: `${Math.round(pct)} %` }; }))}</div>`;
    const worked = ps.filter(p => p.workHours || p.workDays);
    h += `<div class="viz"><h3>Arbeitszeit</h3><p class="sub-h">Stunden pro Projekt (gesamt)</p>${worked.length ? hbars(worked.map(p => ({ label: p.name, value: p.workHours || 0, color: color(p), txt: workTxt(p) }))) : '<p class="muted small" style="margin:0">Noch keine Arbeitszeit eingetragen.</p>'}${worked.length ? `<div class="stats" style="margin-top:12px">${stat(fmtNum(worked.reduce((a, p) => a + (p.workHours || 0), 0), 1) + ' Std.', 'gesamt')}${stat(fmtNum(worked.reduce((a, p) => a + (p.workDays || 0), 0), 1), 'Tage gesamt')}</div>` : ''}</div>`;
    const dated = ps.filter(p => p.start && p.end);
    if (dated.length) {
      const a = dated.reduce((m, p) => p.start < m ? p.start : m, dated[0].start), b = dated.reduce((m, p) => p.end > m ? p.end : m, dated[0].end);
      const span = Math.max(1, diffDays(a, b) + 1), tpos = diffDays(a, t0) / span * 100;
      h += `<div class="viz" style="grid-column:1/-1"><h3>Zeitplan</h3><p class="sub-h">${esc(fmtDate(a, false))} – ${esc(fmtDate(b, false))} · Linie = heute</p><div class="gantt">${dated.map(p => `<div class="gr"><span class="l" title="${esc(p.name)}">${esc(p.name)}</span><span class="t"><i style="left:${(diffDays(a, p.start) / span * 100).toFixed(2)}%;width:${((diffDays(p.start, p.end) + 1) / span * 100).toFixed(2)}%;background:${color(p)};opacity:${p.status === 'done' ? .4 : p.status === 'planned' ? .6 : 1}"></i>${tpos >= 0 && tpos <= 100 ? `<b style="left:${tpos.toFixed(2)}%"></b>` : ''}</span></div>`).join('')}</div></div>`;
    }
    h += `</div>`;
  }

  /* Ziele */
  if (goals.length) {
    h += `<h2 class="sec-h" style="font-size:15px;margin-top:24px;color:var(--ink)">Ziele</h2><div class="grid2">`;
    for (const g of goals) {
      if (g.type !== 'group') { h += goalViz(g, days, B); continue; }
      for (const c of g.crits || []) h += goalViz({ ...c, id: g.id + '|' + c.id, name: `${g.name} · ${c.name}` }, days, B, d => curVal(g.id + '|' + c.id, d));
    }
    h += `</div>`;
  } else h += `<div class="viz"><h3>Ziele</h3><p class="muted small" style="margin:0">Sobald du Ziele anlegst und einträgst, erscheinen hier ihre Diagramme.</p></div>`;
  v.innerHTML = h;
  mountCharts();
}
const CHANGE = {
  todoCat: el => { ui.todoFilter = el.value; saveUi(); render(); },
  projStatus: el => { ui.projStatus = el.value; saveUi(); render(); },
  projCat: el => { ui.projCat = el.value; saveUi(); render(); },
  range: el => { ui.range = el.value; if (el.value === 'custom' && !ui.from) { ui.to = today(); ui.from = addDays(ui.to, -29); } saveUi(); render(); },
  from: el => { if (el.value) { ui.from = el.value; if (!ui.to) ui.to = today(); saveUi(); render(); } },
  to: el => { if (el.value) { ui.to = el.value; if (!ui.from) ui.from = addDays(el.value, -29); saveUi(); render(); } },
};
$('#view').addEventListener('change', e => { const k = e.target.dataset.ch; if (k && CHANGE[k]) CHANGE[k](e.target); });
CHANGE.sesAdd = el => {
  if (!el.value) return;
  const g = getGoal(el.dataset.g); if (!g) return;
  const curV = entryOf(ui.goalDay)[g.id];
  const arr = Array.isArray(curV) ? curV.slice() : [];
  arr.push({ id: uid(), sport: el.value, f: {} });
  setVal(g.id, arr); render();
};

function goalViz(g, days, B, getV = d => (state.entries[d] || {})[g.id]) {
  const vals = days.map(getV);
  const got = vals.filter(v => v !== undefined && v !== null);
  const head = (sub) => `<div class="viz"><h3>${esc(g.name)}</h3><p class="sub-h">${esc(sub)}</p>`;
  const labels = days.map(short);
  const mode = validViz(g.type, g.viz);
  if (mode === 'none') return '';
  if (!got.length) return head(GTYPES[g.type]) + '<p class="muted small" style="margin:0">Noch keine Einträge im Zeitraum.</p></div>';
  const col = 'var(--c0)';
  const modeTxt = mode === 'auto' ? '' : ' · ' + (VIZ[g.type][mode] || '').replace('Tag/Woche/Monat', B.name);
  const idx = new Map(days.map((d, i) => [d, i]));
  const perB = fn => B.list.map(b => { const xs = b.days.map(d => vals[idx.get(d)]).filter(v => v != null); return xs.length ? fn(xs) : null; });
  const bucketBar = (values, yFmt, tipFmt, extra = {}) => chartSlot({ kind: 'bar', labels: B.list.map(b => b.label), values: values.map(v => v ?? 0), color: col, yFmt, tip: i => `${esc(B.list[i].label)}<br><b>${values[i] != null ? esc(tipFmt(values[i])) : 'kein Eintrag'}</b>`, aria: g.name, ...extra });
  switch (g.type) {
    case 'check': {
      const yes = got.filter(v => v === true).length, no = got.filter(v => v === false).length;
      let cur = 0; for (let i = days.length - 1; i >= 0; i--) { if (vals[i] === true) cur++; else if (i === days.length - 1 && vals[i] == null) continue; else break; }
      let best = 0, run = 0; for (const v of vals) { if (v === true) { run++; best = Math.max(best, run); } else run = 0; }
      const lead = (parseYmd(days[0]).getDay() + 6) % 7;
      const cells = Array.from({ length: lead }, () => '<i class="x"></i>').join('') + days.map((d, i) => `<i class="${vals[i] === true ? 'y' : vals[i] === false ? 'n' : ''}" title="${esc(fmtDate(d))}: ${vals[i] === true ? 'Ja' : vals[i] === false ? 'Nein' : 'kein Eintrag'}"></i>`).join('');
      const statsH = `<div class="stats">${stat(Math.round(yes / got.length * 100) + ' %', 'Quote (Ja)')}${stat(yes + '×', 'Ja')}${stat(no + '×', 'Nein')}${stat(cur, 'aktuelle Serie')}${stat(best, 'längste Serie')}</div>`;
      const gridH = `<div class="heat">${cells}</div><div class="legend"><span><i style="background:var(--s3)"></i>Ja</span><span><i style="background:var(--muted);opacity:.4"></i>Nein</span><span><i style="background:var(--card2)"></i>kein Eintrag</span></div>`;
      if (mode === 'grid') return head('Ja / Nein' + modeTxt) + gridH + '</div>';
      if (mode === 'streak') return head('Ja / Nein' + modeTxt) + statsH + '</div>';
      if (mode === 'rate') { const r = perB(xs => xs.filter(v => v === true).length / xs.length * 100); return head('Ja / Nein' + modeTxt) + statsH + bucketBar(r, v => Math.round(v) + ' %', v => Math.round(v) + ' % Ja', { step: 25 }) + '</div>'; }
      return head('Ja / Nein') + statsH + gridH + '</div>';
    }
    case 'number': case 'duration': case 'scale': {
      const f = g.type === 'duration' ? fmtDur : v => fmtNum(v, 1) + (g.unit ? ' ' + g.unit : '');
      const yf = g.type === 'duration' ? (v => `${Math.round(v / 60 * 10) / 10}h`.replace('.', ',')) : (v => fmtNum(v, 1));
      const avg = got.reduce((a, v) => a + v, 0) / got.length;
      const hits = g.target != null ? got.filter(v => goalHit(g, v)).length : null;
      const series = [{ name: g.name, color: col, values: vals.map(v => v ?? null) }];
      const statsH = `<div class="stats">${stat(f(avg), 'Durchschnitt')}${stat(f(Math.min(...got)), 'Minimum')}${stat(f(Math.max(...got)), 'Maximum')}${g.type !== 'scale' ? stat(f(got.reduce((a, v) => a + v, 0)), 'Summe') : ''}${hits != null ? stat(Math.round(hits / got.length * 100) + ' %', 'Ziel erreicht') : ''}</div>`;
      const sub = GTYPES[g.type] + (g.unit ? ' · ' + g.unit : '') + modeTxt;
      const dstep = arr => g.type === 'duration' ? durStep(arr.filter(v => v != null).concat(g.target ?? [])) : g.type === 'scale' ? 1 : undefined;
      if (mode === 'sum' || mode === 'avg') {
        const r = perB(xs => mode === 'sum' ? xs.reduce((a, v) => a + v, 0) : xs.reduce((a, v) => a + v, 0) / xs.length);
        return head(sub) + statsH + bucketBar(r, yf, f, { target: mode === 'avg' ? g.target : null, step: dstep(r) }) + '</div>';
      }
      if (mode === 'bars') {
        const r = vals.map(v => v ?? null);
        return head(sub) + statsH + chartSlot({ kind: 'bar', labels, values: r.map(v => v ?? 0), color: col, target: g.target, yFmt: yf, step: dstep(r), tip: i => `${esc(fmtDate(days[i]))}<br><b>${r[i] != null ? esc(f(r[i])) : 'kein Eintrag'}</b>`, aria: g.name }) + '</div>';
      }
      if (mode === 'dist') {
        const max = g.max || 5, cnt = Array.from({ length: max }, (_, i) => got.filter(v => v === i + 1).length);
        return head(sub) + statsH + hbars(cnt.map((n, i) => ({ label: String(i + 1), value: n, color: col, txt: `${n}×` }))) + '</div>';
      }
      return head(GTYPES[g.type] + (g.unit ? ' · ' + g.unit : '')) + `<div class="stats">${stat(f(avg), 'Durchschnitt')}${stat(f(Math.min(...got)), 'Minimum')}${stat(f(Math.max(...got)), 'Maximum')}${g.type !== 'scale' ? stat(f(got.reduce((a, v) => a + v, 0)), 'Summe') : ''}${hits != null ? stat(Math.round(hits / got.length * 100) + ' %', 'Ziel erreicht') : ''}</div>${chartSlot({ kind: 'line', labels, series, target: g.target, yFmt: yf, step: g.type === 'scale' ? 1 : g.type === 'duration' ? durStep(got.concat(g.target ?? [])) : undefined, noZero: g.type === 'scale', tip: i => `${esc(fmtDate(days[i]))}<br><b>${vals[i] != null ? esc(f(vals[i])) : 'kein Eintrag'}</b>`, aria: g.name })}</div>`;
    }
    case 'time': {
      let m = vals.map(v => v ? clockMin(v) : null);
      const real = m.filter(x => x != null);
      const night = real.some(x => x >= 18 * 60) && real.some(x => x < 6 * 60);
      if (night) m = m.map(x => x != null && x < 12 * 60 ? x + 1440 : x);
      const r2 = m.filter(x => x != null), avg = r2.reduce((a, x) => a + x, 0) / r2.length;
      if (mode === 'avg') {
        const mi = new Map(days.map((d, i) => [d, m[i]]));
        const r = B.list.map(b => { const xs = b.days.map(d => mi.get(d)).filter(x => x != null); return xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : null; });
        return head('Uhrzeit' + modeTxt) + `<div class="stats">${stat(fmtClock(avg), 'Durchschnitt')}${stat(fmtClock(Math.min(...r2)), 'früheste')}${stat(fmtClock(Math.max(...r2)), 'späteste')}${stat(r2.length, 'Einträge')}</div>${chartSlot({ kind: 'line', labels: B.list.map(b => b.label), series: [{ name: g.name, color: col, values: r }], noZero: true, step: 60, yFmt: v => fmtClock(v), tip: i => `${esc(B.list[i].label)}<br><b>${r[i] != null ? 'Ø ' + fmtClock(r[i]) : 'kein Eintrag'}</b>`, aria: g.name })}</div>`;
      }
      return head('Uhrzeit') + `<div class="stats">${stat(fmtClock(avg), 'Durchschnitt')}${stat(fmtClock(Math.min(...r2)), 'früheste')}${stat(fmtClock(Math.max(...r2)), 'späteste')}${stat(r2.length, 'Einträge')}</div>${chartSlot({ kind: 'line', labels, series: [{ name: g.name, color: col, values: m }], noZero: true, step: 60, yFmt: v => fmtClock(v), tip: i => `${esc(fmtDate(days[i]))}<br><b>${vals[i] ? esc(vals[i]) : 'kein Eintrag'}</b>`, aria: g.name })}</div>`;
    }
    case 'select': case 'multi': {
      const cnt = new Map(g.options.map(o => [o, 0]));
      for (const v of got) for (const o of (Array.isArray(v) ? v : [v])) cnt.set(o, (cnt.get(o) || 0) + 1);
      const items = [...cnt.entries()].map(([o, n], i) => ({ label: o, value: n, color: `var(--c${i % 8})`, txt: `${n}×` }));
      return head(GTYPES[g.type] + ` · ${got.length} Einträge`) + hbars(items) + '</div>';
    }
    case 'text': {
      const list = days.map((d, i) => [d, vals[i]]).filter(x => x[1]).reverse().slice(0, 5);
      return head(`Freitext · ${got.length} Einträge`) + `<ul class="texts">${list.map(([d, t]) => `<li><small>${esc(fmtDate(d))}</small>${esc(t)}</li>`).join('')}</ul></div>`;
    }
    case 'sport': return sportViz(g, days, vals, B, head);
  }
  return '';
}
function sportViz(g, days, vals, B, head) {
  const ses = []; days.forEach((d, i) => { if (Array.isArray(vals[i])) for (const s of vals[i]) ses.push({ day: d, ...s }); });
  const sportDays = days.filter((d, i) => Array.isArray(vals[i]) && vals[i].length).length;
  const weeks = Math.max(1, days.length / 7);
  let h = head(`${ses.length} Einheiten an ${sportDays} Tagen`) + `<div class="stats">${stat(ses.length, 'Einheiten')}${stat(sportDays, 'Tage mit Sport')}${stat(fmtNum(ses.length / weeks, 1), 'Ø pro Woche')}</div>`;
  if (!ses.length) return h + '</div>';
  const by = new Map(); for (const s of ses) by.set(s.sport, (by.get(s.sport) || 0) + 1);
  h += hbars([...by.entries()].map(([id, n]) => { const sp = getSport(id); return { label: sp ? sp.name : 'Gelöschte Sportart', value: n, color: `var(--c${sp ? sp.color : 0})`, txt: `${n}×` }; }).sort((a, b) => b.value - a.value));
  const perB = B.list.map(() => 0); for (const s of ses) { const k = B.idx(s.day); if (k >= 0) perB[k]++; }
  h += `<h3 style="margin-top:16px">Einheiten pro ${B.name}</h3>${chartSlot({ kind: 'bar', labels: B.list.map(b => b.label), values: perB, color: 'var(--c2)', step: Math.max(1, Math.ceil(niceStep(Math.max(...perB, 1) / 4))), yFmt: v => String(Math.round(v)), tip: i => `${esc(B.list[i].label)}<br><b>${perB[i]}</b> Einheiten`, aria: 'Sporteinheiten', h: 150 })}`;
  h += '</div>';
  // je Sportart: Zahlen- und Dauerfelder
  for (const [id] of by) {
    const sp = getSport(id); if (!sp) continue;
    const mine = ses.filter(s => s.sport === id);
    for (const f of sp.fields.filter(f => f.type === 'number' || f.type === 'duration')) {
      const perDay = days.map(d => { const xs = mine.filter(s => s.day === d && s.f && s.f[f.id] != null).map(s => s.f[f.id]); return xs.length ? xs.reduce((a, b) => a + b, 0) : null; });
      const got = perDay.filter(x => x != null); if (!got.length) continue;
      const fm = f.type === 'duration' ? fmtDur : v => fmtNum(v, 1) + (f.unit ? ' ' + f.unit : '');
      const sum = got.reduce((a, b) => a + b, 0);
      h += `<div class="viz"><h3>${esc(sp.name)} · ${esc(f.name)}</h3><p class="sub-h">${got.length} Einheiten mit Wert</p><div class="stats">${stat(fm(sum), 'Summe')}${stat(fm(sum / got.length), 'Durchschnitt')}${stat(fm(Math.max(...got)), 'Bestwert')}</div>${chartSlot({ kind: 'line', labels: days.map(short), series: [{ name: f.name, color: `var(--c${sp.color})`, values: perDay }], step: f.type === 'duration' ? durStep(got) : undefined, yFmt: f.type === 'duration' ? (v => fmtDur(v).replace(' h', '')) : (v => fmtNum(v, 1)), tip: i => `${esc(fmtDate(days[i]))}<br><b>${perDay[i] != null ? esc(fm(perDay[i])) : '–'}</b>`, aria: sp.name + ' ' + f.name, h: 150 })}</div>`;
    }
  }
  return h;
}

/* =====================================================================
   EINSTELLUNGEN, PIN, SICHERUNG
   ===================================================================== */
function renderSettings(v) {
  const s = state.settings;
  const lb = s.lastBackup ? `${fmtDate(s.lastBackup)} (vor ${diffDays(s.lastBackup, today())} Tagen)` : 'noch nie';
  v.innerHTML = `
  <div class="set-sec"><h2>Datenschutz</h2><div class="card">
    <p>Alle Daten bleiben auf diesem Gerät, im Speicher dieses Browsers. Die App baut keine Internetverbindungen auf: Das verbietet eine Sicherheitsregel, die der Browser selbst durchsetzt.</p>
    <p class="small muted" style="margin-bottom:0">Selbst prüfen: Öffne die App am Laptop in Chrome, drücke F12 und sieh dir den Reiter „Netzwerk“ an, während du die App benutzt.</p>
  </div></div>
  <div class="set-sec"><h2>PIN-Sperre</h2><div class="card">
    <p>${s.pin ? '<b>Aktiv.</b> Deine Daten sind verschlüsselt gespeichert.' : 'Aus. Mit PIN werden deine Daten verschlüsselt (AES-256) und die App sperrt sich automatisch.'}</p>
    ${s.pin ? `<label class="f"><span>Automatisch sperren nach</span><select id="lockMin">${[0, 1, 5, 15, 30, 60].map(m => `<option value="${m}"${s.lockMin === m ? ' selected' : ''}>${m === 0 ? 'sofort beim Verlassen' : `${m} Minute${m === 1 ? '' : 'n'} im Hintergrund`}</option>`).join('')}</select></label>` : ''}
    <div class="row">${s.pin ? '<button class="btn" data-act="lockNow">Jetzt sperren</button><button class="btn" data-act="pinChange">PIN ändern</button><button class="btn danger" data-act="pinOff">PIN entfernen</button>' : '<button class="btn primary" data-act="pinOn">PIN einrichten</button>'}</div>
  </div></div>
  <div class="set-sec"><h2>Sicherung</h2><div class="card">
    <p>Letzte Sicherung: <b>${esc(lb)}</b></p>
    <p class="small muted">Die Sicherung ist eine Datei, die du auf den Laptop übertragen und dort in dieser App im Ansichtsmodus öffnen kannst. Mit Passwort ist sie verschlüsselt.</p>
    <div class="row"><button class="btn primary" data-act="export">Sicherung exportieren</button><button class="btn" data-act="import">Sicherung öffnen</button></div>
    <p class="small muted" id="persist" style="margin-bottom:0"></p>
  </div></div>
  <div class="set-sec"><h2>Kategorien & Listen</h2><div class="card"><div class="row">
    <button class="btn" data-act="cats" data-k="todoCats">Aufgaben-Kategorien (${state.todoCats.length})</button>
    <button class="btn" data-act="cats" data-k="projCats">Projekt-Kategorien (${state.projCats.length})</button>
    <button class="btn" data-act="manageGoals">Ziele (${activeGoals().length})</button>
    <button class="btn" data-act="manageSports">Sportarten (${state.sports.length})</button>
  </div></div></div>
  <div class="set-sec"><h2>Daten</h2><div class="card"><div class="row">
    <button class="btn" data-act="demo">Beispieldaten laden</button>
    <button class="btn danger" data-act="wipe">Alle Daten löschen</button>
  </div></div></div>
  <p class="small muted">Mein Dashboard · Version ${VERSION}${PREVIEW ? ' · Vorschau' : ''}</p>`;
  const lm = $('#lockMin'); if (lm) lm.onchange = () => { s.lockMin = +lm.value; save(); };
  const pe = $('#persist');
  if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(p => { pe.textContent = p ? 'Der Browser hat den Speicher als dauerhaft markiert und räumt ihn nicht automatisch auf.' : 'Hinweis: Installiere die App auf dem Startbildschirm, damit der Browser den Speicher dauerhaft behält.'; }).catch(() => {});
}
ACT.export = () => exportSheet();
ACT.import = () => $('#importFile').click();
ACT.demo = () => loadDemo();
ACT.lockNow = () => lockNow();
ACT.cats = a => manageCats(a.dataset.k);
ACT.pinOn = () => pinSheet('on');
ACT.pinChange = () => pinSheet('change');
ACT.pinOff = () => pinSheet('off');
ACT.wipe = async () => {
  if (!await ask('Wirklich ALLE Daten auf diesem Gerät löschen? Das kann nicht rückgängig gemacht werden. Erstelle vorher eine Sicherung.', { ok: 'Alles löschen', danger: true, typeToConfirm: 'LÖSCHEN' })) return;
  ls.del(KEY); ls.del(KEY_ENC); ls.del(KEY_UI); ls.del(KEY + '.defekt');
  state = blank(); sess = null; viewOnly = false;
  await flush(); location.hash = 'aufgaben'; render(true); toast('Alle Daten gelöscht');
};
ACT.hideBackup = () => { backupHidden = true; renderBanner(); };

function manageCats(key) {
  const list = state[key];
  const title = key === 'todoCats' ? 'Aufgaben-Kategorien' : 'Projekt-Kategorien';
  let newColor = defaultColor(list.length);
  const draw = () => `${list.length ? list.map(c => `<div class="mgr"><button class="icon-btn" data-a="color" data-id="${esc(c.id)}" aria-label="Farbe wechseln"><i class="dot" style="width:20px;height:20px;background:var(--c${c.color})"></i></button><input type="text" class="grow" data-id="${esc(c.id)}" value="${esc(c.name)}" maxlength="40" aria-label="Name"><button class="icon-btn" data-a="del" data-id="${esc(c.id)}" aria-label="Löschen">${ICON.trash}</button></div>`).join('') : '<p class="muted">Noch keine Kategorien.</p>'}
    <div class="row" style="margin-top:14px;flex-wrap:nowrap"><button type="button" class="cdot" data-a="color" data-id="__new" style="background:var(--c${newColor})" aria-label="Farbe der neuen Kategorie wählen"></button><input type="text" id="catNew" placeholder="Neue Kategorie" maxlength="40" style="flex:1"><button class="btn primary" data-a="add">Hinzufügen</button></div>
    <p class="hint" style="margin-top:10px">Tippe auf einen Farbpunkt, um die Farbe zu wählen.</p>`;
  openSheet(title, draw(), root => {
    const redraw = () => { root.innerHTML = draw(); };
    root.oninput = e => { const c = list.find(x => x.id === e.target.dataset.id); if (c && e.target.value.trim()) { c.name = e.target.value.trim(); save(); render(); } };
    root.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'catNew') { e.preventDefault(); root.querySelector('[data-a=add]').click(); } };
    root.onclick = async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const c = list.find(x => x.id === b.dataset.id);
      if (b.dataset.a === 'add') {
        const n = $('#catNew', root).value.trim(); if (!n) return;
        list.push({ id: uid(), name: n, color: newColor });
        newColor = defaultColor(list.length);
      } else if (b.dataset.a === 'color') {
        const nm = $('#catNew', root).value;
        openColorMenu(b, c ? c.color : newColor, col => {
          if (c) { c.color = col; save(); render(); } else newColor = col;
          redraw(); $('#catNew', root).value = nm;
        });
        return;
      }
      else if (b.dataset.a === 'del') {
        if (!await ask(`Kategorie „${c.name}“ löschen? Zugeordnete Einträge bleiben erhalten, nur ohne Kategorie.`, { ok: 'Löschen', danger: true })) return;
        list.splice(list.indexOf(c), 1);
        for (const x of key === 'todoCats' ? state.todos : state.projects) if (x.cat === c.id) x.cat = '';
        if (ui.todoFilter === c.id) ui.todoFilter = 'all';
      }
      save(); redraw(); render();
      if (b.dataset.a === 'add') $('#catNew', root).focus();
    };
  });
}

/* PIN */
function pinSheet(mode) {
  const needOld = mode !== 'on', needNew = mode !== 'off';
  openSheet(mode === 'on' ? 'PIN einrichten' : mode === 'change' ? 'PIN ändern' : 'PIN entfernen', `
    ${needNew ? `<div class="card" style="margin-bottom:14px;border-left:4px solid var(--hi)"><b>Wichtig:</b> Wenn du die PIN vergisst, kann niemand deine Daten wiederherstellen, auch nicht über eine Sicherung ohne Passwort. Wähle mindestens 6 Ziffern, damit die PIN schwer zu erraten ist.</div>` : ''}
    ${needOld ? '<label class="f"><span>Aktuelle PIN</span><input type="password" inputmode="numeric" id="pinOld" autocomplete="off"></label>' : ''}
    ${needNew ? '<label class="f"><span>Neue PIN (mind. 6 Ziffern)</span><input type="password" inputmode="numeric" id="pin1" autocomplete="new-password"></label><label class="f"><span>Neue PIN wiederholen</span><input type="password" inputmode="numeric" id="pin2" autocomplete="new-password"></label>' : ''}
    <p class="err" id="pinErr" style="color:var(--warn)"></p>
    <button class="btn primary wide" id="pinGo">${mode === 'off' ? 'PIN entfernen' : 'Speichern'}</button>`,
  root => {
    const err = $('#pinErr', root), go = $('#pinGo', root);
    setTimeout(() => $('input', root).focus(), 60);
    go.onclick = async () => {
      err.textContent = '';
      const p1 = needNew ? $('#pin1', root).value : '', p2 = needNew ? $('#pin2', root).value : '';
      if (needNew && !/^\d{6,}$/.test(p1)) { err.textContent = 'Die PIN muss aus mindestens 6 Ziffern bestehen.'; return; }
      if (needNew && p1 !== p2) { err.textContent = 'Die PINs stimmen nicht überein.'; return; }
      go.disabled = true; go.textContent = 'Einen Moment …';
      try {
        if (needOld) {
          await flush();
          await unseal(safeParse(ls.get(KEY_ENC)), $('#pinOld', root).value);
        }
        if (mode === 'off') { state.settings.pin = false; sess = null; }
        else { sess = await newSession(p1); state.settings.pin = true; ls.del(KEY + '.defekt'); }
        await flush();
        closeSheet(); render();
        toast(mode === 'off' ? 'PIN entfernt – Daten sind jetzt unverschlüsselt gespeichert' : 'PIN gespeichert – Daten sind verschlüsselt');
      } catch (e) {
        err.textContent = 'Die aktuelle PIN ist falsch.';
        go.disabled = false; go.textContent = mode === 'off' ? 'PIN entfernen' : 'Speichern';
      }
    };
  });
}

/* Sperrbildschirm */
let fails = 0, lockedUntil = 0;
function showLock() {
  $('#app').hidden = true; $('#lock').hidden = false;
  $('#lockPin').value = ''; $('#lockErr').textContent = '';
  setTimeout(() => $('#lockPin').focus(), 50);
}
async function lockNow() {
  await flush();
  state = null; sess = null; viewOnly = false;
  hideSheet(); sheetPushed = false; $('#dialogWrap').hidden = true;
  $('#view').innerHTML = '';
  showLock();
}
$('#lockForm').onsubmit = async e => {
  e.preventDefault();
  const btn = $('#lockBtn'), err = $('#lockErr');
  if (Date.now() < lockedUntil) { err.textContent = `Bitte ${Math.ceil((lockedUntil - Date.now()) / 1000)} Sekunden warten.`; return; }
  btn.disabled = true; btn.textContent = 'Entsperre …';
  try {
    const r = await unseal(safeParse(ls.get(KEY_ENC)), $('#lockPin').value);
    state = normalize(JSON.parse(r.text)); sess = { key: r.key, salt: r.salt, iter: r.iter };
    fails = 0;
    $('#lock').hidden = true; $('#app').hidden = false;
    start();
  } catch (x) {
    fails++;
    if (fails >= 3) lockedUntil = Date.now() + Math.min(60, 5 * (fails - 2)) * 1000;
    err.textContent = fails >= 3 ? `Falsche PIN. Nächster Versuch in ${Math.min(60, 5 * (fails - 2))} Sekunden.` : 'Falsche PIN.';
    $('#lockPin').value = '';
  }
  btn.disabled = false; btn.textContent = 'Entsperren';
};
$('#lockForgot').onclick = async () => {
  const ok = await ask('Ohne PIN lassen sich die verschlüsselten Daten nicht wiederherstellen. Du kannst nur alles löschen und neu anfangen (oder eine Sicherung importieren, deren Passwort du kennst).', { ok: 'Alles löschen', danger: true, typeToConfirm: 'LÖSCHEN' });
  if (!ok) return;
  ls.del(KEY_ENC); ls.del(KEY); ls.del(KEY + '.defekt');
  location.reload();
};
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); flush(); return; }
  if (state && state.settings.pin && sess && !viewOnly && Date.now() - hiddenAt > state.settings.lockMin * 60000) lockNow();
});
window.addEventListener('pagehide', () => { flush(); });
// App in zwei Fenstern offen? Dann nicht gegenseitig überschreiben: dieses Fenster neu laden.
window.addEventListener('storage', e => {
  if (e.key !== KEY && e.key !== KEY_ENC) return;
  viewOnly = true; clearTimeout(saveTimer);
  toast('Daten wurden in einem anderen Fenster geändert – lade neu …');
  setTimeout(() => location.reload(), 1200);
});

/* Export */
function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function exportSheet() {
  openSheet('Sicherung exportieren', `
    <p style="margin-top:0">Erstellt eine Datei mit allen Daten im Download-Ordner. Übertrage sie per Kabel oder Quick Share auf den Laptop und öffne sie dort in dieser App mit „Sicherung öffnen“.</p>
    <label class="row" style="margin-bottom:14px;gap:10px"><input type="checkbox" id="exEnc" checked style="width:22px;height:22px"><span><b>Mit Passwort verschlüsseln</b> (empfohlen)</span></label>
    <div id="exPw"><label class="f"><span>Passwort für die Sicherung</span><input type="password" id="ex1" autocomplete="new-password"></label><label class="f"><span>Passwort wiederholen</span><input type="password" id="ex2" autocomplete="new-password"></label>
    <p class="hint">Ohne dieses Passwort lässt sich die Datei nicht öffnen. Es darf sich von deiner PIN unterscheiden.</p></div>
    ${PREVIEW ? '<p class="hint" style="color:var(--warn)">In der Vorschau blockiert Claude Downloads. In der installierten App funktioniert der Export.</p>' : ''}
    <p class="err" id="exErr" style="color:var(--warn)"></p>
    <button class="btn primary wide" id="exGo">Exportieren</button>`,
  root => {
    const enc = $('#exEnc', root);
    enc.onchange = () => { $('#exPw', root).hidden = !enc.checked; };
    $('#exGo', root).onclick = async () => {
      const err = $('#exErr', root), go = $('#exGo', root);
      const p1 = $('#ex1', root).value, p2 = $('#ex2', root).value;
      if (enc.checked && p1.length < 6) { err.textContent = 'Bitte ein Passwort mit mindestens 6 Zeichen wählen.'; return; }
      if (enc.checked && p1 !== p2) { err.textContent = 'Die Passwörter stimmen nicht überein.'; return; }
      go.disabled = true; go.textContent = 'Einen Moment …';
      const t0 = today();
      const data = clone(state); data.settings.lastBackup = t0;
      const out = { app: APP, format: 1, version: VERSION, exported: new Date().toISOString(), encrypted: enc.checked };
      if (enc.checked) { const s = await newSession(p1); Object.assign(out, await seal(s.key, s.salt, s.iter, JSON.stringify(data))); }
      else out.data = data;
      download(`dashboard-sicherung-${t0}.json`, JSON.stringify(out));
      if (!viewOnly) { state.settings.lastBackup = t0; save(); }
      closeSheet(); render();
      toast('Sicherung erstellt – sie liegt im Download-Ordner');
    };
  });
}

/* Import */
$('#importFile').onchange = async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  let obj;
  try { obj = JSON.parse(await file.text()); } catch (x) { toast('Diese Datei ist keine gültige Sicherung'); return; }
  if (!obj || obj.app !== APP) { toast('Diese Datei ist keine Sicherung dieser App'); return; }
  let data;
  if (obj.encrypted) {
    const ok = await ask('Diese Sicherung ist verschlüsselt. Gib das Passwort ein.', { ok: 'Öffnen', extra: '<label class="f"><span>Passwort</span><input type="password" id="imPw" autocomplete="off"></label>' });
    if (!ok) return;
    try { data = JSON.parse((await unseal(obj, $('#imPw').value)).text); } catch (x) { toast('Falsches Passwort'); return; }
  } else data = obj.data;
  data = normalize(data);
  const when = obj.exported ? fmtDate(ymd(new Date(obj.exported))) : 'unbekannt';
  const nDays = Object.keys(data.entries).length;
  openSheet('Sicherung öffnen', `
    <p style="margin-top:0">Sicherung vom <b>${esc(when)}</b>: ${data.todos.length} Aufgaben, ${data.projects.length} Projekte, ${data.goals.length} Ziele, Einträge an ${nDays} Tagen.</p>
    <button class="btn primary wide" id="imView">Nur ansehen</button>
    <p class="hint" style="margin:6px 0 18px">Zum Beispiel am Laptop für die Auswertung. Es wird nichts auf diesem Gerät gespeichert.</p>
    <button class="btn danger wide" id="imReplace">Auf diesem Gerät speichern</button>
    <p class="hint" style="margin:6px 0 0">Ersetzt alle Daten auf diesem Gerät, zum Beispiel nach einem Handywechsel.</p>`,
  root => {
    $('#imView', root).onclick = () => {
      if (saveTimer) flush(); viewOnly = true; viewInfo = 'Sicherung vom ' + when; state = data;
      closeSheet(); setTimeout(() => { if (location.hash === '#auswertung') render(true); else location.hash = 'auswertung'; }, 80);
    };
    $('#imReplace', root).onclick = async () => {
      if (!await ask('Alle aktuellen Daten auf diesem Gerät werden durch die Sicherung ersetzt. Fortfahren?', { ok: 'Ersetzen', danger: true })) return;
      data.settings.pin = state.settings.pin; data.settings.lockMin = state.settings.lockMin;
      state = data; viewOnly = false; await flush();
      closeSheet(); render(true); toast('Sicherung übernommen');
    };
  });
};

/* Beispieldaten – nur allgemeine Beispiele zum Ausprobieren */
async function loadDemo() {
  if (!isEmpty() && !await ask('Beispieldaten ersetzen alle vorhandenen Daten. Fortfahren?', { ok: 'Ersetzen', danger: true })) return;
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const t0 = today(), D = n => addDays(t0, n), ts = n => parseYmd(D(n)).getTime() + 18 * 3600e3;
  const d = blank(); d.settings = Object.assign(d.settings, { pin: state.settings.pin, lockMin: state.settings.lockMin });
  d.todoCats = [{ id: 'c1', name: 'Uni', color: 0 }, { id: 'c2', name: 'Haushalt', color: 2 }, { id: 'c3', name: 'Privat', color: 4 }];
  d.projCats = [{ id: 'k1', name: 'Uni', color: 0 }, { id: 'k2', name: 'Hobby', color: 6 }];
  const T = (title, cat, date, subs = [], done = null) => ({ id: uid(), title, cat, date: date == null ? '' : D(date), subs: subs.map((s, i) => ({ id: uid(), title: s, done: i === 0, subs: [] })), note: '', done: done != null, doneAt: done != null ? ts(done) : null, created: ts(-40) });
  d.todos = [
    T('Übungsblatt abgeben', 'c1', 0, ['Aufgabe 1', 'Aufgabe 2', 'Aufgabe 3']), T('Bibliotheksbuch verlängern', 'c1', -1), T('Wäsche waschen', 'c2', 1),
    T('Geburtstagsgeschenk besorgen', 'c3', 4, ['Ideen sammeln', 'Bestellen']), T('Fahrrad reparieren', 'c3', null), T('Klausuranmeldung', 'c1', 9), T('Einkaufen', 'c2', 0),
  ];
  d.todos[0].subs[1].subs = [{ id: uid(), title: 'Teil a', done: true, subs: [] }, { id: uid(), title: 'Teil b', done: false, subs: [{ id: uid(), title: 'Formel nachschlagen', done: false, subs: [] }] }];
  for (let i = 0; i < 46; i++) { const back = -Math.floor(rnd() * 80) - 1; d.todos.push(T(['Lesen Kapitel', 'Putzen', 'Mails beantworten', 'Formular abschicken', 'Vorlesung nacharbeiten'][i % 5], ['c1', 'c2', 'c3'][i % 3], back, [], back)); }
  const P = (name, num, cat, s, e, steps, wd, wh, status = 'active') => ({ id: uid(), name, number: num, cat, start: D(s), end: D(e), steps: steps.map(([t, dd, dn, note]) => ({ id: uid(), title: t, date: dd == null ? '' : D(dd), note: note || '', done: !!dn, doneAt: dn ? ts(dd ?? -1) : null })), workDays: wd, workHours: wh, note: '', status, done: status === 'done', created: ts(s) });
  d.projects = [
    P('Hausarbeit Thermodynamik', '001', 'k1', -30, 14, [['Thema festlegen', -28, 1], ['Literatur sammeln', -18, 1], ['Gliederung', -6, 1], ['Rohfassung', 3, 0, 'Kapitel 2 und 3 zuerst'], ['Korrektur lesen', 10], ['Abgabe', 14]], 6, 31),
    P('Regal bauen', '002', 'k2', -12, 20, [['Maße nehmen', -10, 1], ['Holz kaufen', 2], ['Zusammenbauen', 12]], 1, 4.5),
    P('Lerngruppe organisieren', '003', 'k1', -70, -20, [['Termine abstimmen', -65, 1], ['Raum buchen', -60, 1]], 2, 6, 'done'),
    P('Fahrradtour planen', '004', 'k2', 25, 60, [['Route aussuchen', 27], ['Unterkünfte buchen', 40]], null, null, 'planned'),
  ];
  d.sports = [
    { id: 's1', name: 'Laufen', color: 1, fields: [{ id: 'f1', name: 'Distanz', type: 'number', unit: 'km' }, { id: 'f2', name: 'Dauer', type: 'duration' }, { id: 'f3', name: 'Ø Puls', type: 'number', unit: 'bpm' }] },
    { id: 's2', name: 'Radfahren', color: 0, fields: [{ id: 'f4', name: 'Distanz', type: 'number', unit: 'km' }, { id: 'f5', name: 'Höhenmeter', type: 'number', unit: 'm' }] },
    { id: 's3', name: 'Schwimmen', color: 2, fields: [{ id: 'f6', name: 'Bahnen', type: 'number', unit: '' }, { id: 'f7', name: 'Anstrengung', type: 'select', options: ['leicht', 'mittel', 'hart'] }] },
  ];
  const G = (id, name, type, x = {}) => Object.assign({ id, name, type, unit: '', target: null, dir: 'min', options: [], max: 5, archived: false, order: d.goals.length, created: ts(-90) }, x);
  d.goals = [
    G('g1', 'Lesen', 'check'), G('g2', 'Seiten gelernt', 'number', { unit: 'Seiten', target: 20 }), G('g3', 'Lernzeit', 'duration', { target: 180 }),
    G('g4', 'Ins Bett gegangen', 'time'), G('g5', 'Stimmung', 'scale', { max: 5 }), G('g6', 'Essen', 'select', { options: ['gesund', 'okay', 'ungesund'] }),
    G('g7', 'Sport', 'sport'), G('g8', 'Satz des Tages', 'text'),
  ];
  for (let i = 75; i >= 1; i--) {
    if (rnd() < 0.12) continue;
    const e = {};
    e.g1 = rnd() < 0.68; e.g2 = Math.round(8 + rnd() * 28); e.g3 = Math.round((100 + rnd() * 160) / 5) * 5;
    const bed = 22 * 60 + Math.round(rnd() * 150); e.g4 = fmtClock(bed);
    e.g5 = 2 + Math.round(rnd() * 3); e.g6 = ['gesund', 'okay', 'ungesund'][Math.floor(rnd() * 2.6)];
    const r = rnd();
    e.g7 = r < 0.45 ? [] : [r < 0.75 ? { id: uid(), sport: 's1', f: { f1: Math.round((4 + rnd() * 7) * 10) / 10, f2: Math.round(25 + rnd() * 40), f3: Math.round(140 + rnd() * 25) } } : r < 0.9 ? { id: uid(), sport: 's2', f: { f4: Math.round(15 + rnd() * 35), f5: Math.round(rnd() * 400) } } : { id: uid(), sport: 's3', f: { f6: Math.round(20 + rnd() * 30), f7: ['leicht', 'mittel', 'hart'][Math.floor(rnd() * 3)] } }];
    if (rnd() < 0.3) e.g8 = ['Guter Tag in der Uni.', 'Viel geschafft.', 'Müde, aber zufrieden.', 'Schönes Wetter, lange draußen.'][Math.floor(rnd() * 4)];
    d.entries[D(-i)] = e;
  }
  state = d; save(); render(true);
  toast('Beispieldaten geladen');
}

/* ---------- Start ---------- */
let started = false;
function start() {
  ui.goalDay = defaultDay();
  route();
  if (started) return;
  started = true;
  if (!PREVIEW && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (!PREVIEW && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const had = !!navigator.serviceWorker.controller;
    setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => {}), 1500);
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Neue Version installiert', 'Neu laden', () => location.reload(), 15000); });
  }
}
function boot() {
  if (ls.get(KEY_ENC)) { showLock(); return; }
  const raw = ls.get(KEY);
  let d = raw ? safeParse(raw) : null;
  if (raw && !d) { ls.set(KEY + '.defekt', raw); toast('Gespeicherte Daten waren beschädigt – eine Kopie wurde aufbewahrt'); }
  state = normalize(d);
  start();
}
boot();
})();
