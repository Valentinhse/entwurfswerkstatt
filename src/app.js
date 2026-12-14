import {
  $,
  $$,
  NIV,
  esc,
  clean,
  fachName,
  reveal,
  toast,
  filled,
  when,
  inline,
  md,
  normSkizze,
} from './shared.js';
import { SECS, ORDER, STRIP, WAVES, ideaPrompt, buildPrompt } from './planning.js';
import { paintReview, checkSketch } from './review.js';
import { blankSketch, skizzeHTML, sketchHints, moveSketch, updateSketch } from './sketch.js';
import { copyWord, saveDocx, printDraft, preparePrint } from './export.js';
import { LOCAL, getSample, curModel, modelName, msg, openKeyPanel } from './claude.js';
import { EXFORM, EXIDEAS, CHIPS, samplePlan, covers } from './examples.js';
import { icon, paintIcons } from './icons.js';
paintIcons();
const KEY = 'uew.v1';
let L = {};
try {
  L = JSON.parse(localStorage.getItem(KEY)) || {};
} catch (e) {
  L = {};
}
if (typeof L !== 'object' || Array.isArray(L)) L = {};
L.drafts = L.drafts || {};

let lsT = 0;
function lsFlush() {
  if (!lsT) return;
  clearTimeout(lsT);
  lsT = 0;
  const warning = $('#storage-warning');
  try {
    localStorage.setItem(KEY, JSON.stringify(L));
    warning.hidden = true;
    if (S.cur) $('#save-state').innerHTML = icon('check') + 'Im Browser gespeichert';
  } catch {
    $('#save-state').textContent = 'Speichern fehlgeschlagen';
    warning.textContent =
      'Der Browser konnte die Änderungen nicht speichern. Sichere deinen Entwurf vor dem Schließen als Word-Datei.';
    warning.hidden = false;
  }
}
const lsSave = () => {
  clearTimeout(lsT);
  lsT = setTimeout(lsFlush, 300);
};
/* Wer den Tab direkt nach einer Änderung schließt, verliert sie nicht. */
addEventListener('pagehide', lsFlush);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) lsFlush();
});

const S = { cur: null };
// Vorherige Fassung für die letzte KI-Änderung je Abschnitt. Sie bleibt im
// Arbeitsspeicher, bis der Abschnitt manuell geändert oder der Entwurf gewechselt wird.
const previous = new Map();
const ST = {},
  ERR = {},
  ERRC = {},
  PART = {},
  EDIT = new Set(),
  REV = new Set(),
  PEND = new Set(),
  CTL = new Set();
function restoreIdeas(list) {
  if (!Array.isArray(list) || !list.length) return clean(EXIDEAS);
  let sampleIndex = 0;
  return list.filter(Boolean).map((it) => {
    if (!it.ex) return it;
    const sample = EXIDEAS.find((x) => x.sample === it.sample) || EXIDEAS[sampleIndex++];
    return sample ? { ...clean(sample), pin: it.pin } : it;
  });
}
let IDEAS = restoreIdeas(L.ideas),
  pinsOnly = false;
let STOP = false,
  ICTL = null,
  COL = null;

const tier = () => S.cur?.form?.tier || $('#f-tier').value || 'default';
/* ---------- form ---------- */
const FIDS = [
  'fach',
  'fachfrei',
  'stufe',
  'thema',
  'dauer',
  'anzahl',
  'alter',
  'gruppe',
  'ort',
  'anlass',
  'reihe',
  'tier',
];
function readForm() {
  const f = {};
  for (const k of FIDS) f[k] = String($('#f-' + k).value || '').trim();
  return f;
}
function toggleSubject() {
  const show = $('#f-fach').value === 'anders';
  $('#l-fachfrei').hidden = !show;
  $('#f-fachfrei').required = show;
}
function fillForm(f) {
  for (const k of FIDS)
    $('#f-' + k).value =
      f[k] ?? (k === 'dauer' || k === 'fach' || k === 'stufe' || k === 'tier' ? EXFORM[k] : '');
  toggleSubject();
  $('#more-f').open = !!(f.ort || f.anlass || f.reihe);
}
$('#chips').innerHTML = CHIPS.map(
  (c) => `<button type="button" data-c="${esc(c)}">${esc(c)}</button>`,
).join('');

/* ---------- ideas ---------- */
function normIdea(o) {
  if (!o || typeof o !== 'object' || !o.titel) return null;
  const s = (x) => (x == null ? '' : String(x)),
    d = o.diff && typeof o.diff === 'object' ? o.diff : {};
  return {
    titel: s(o.titel),
    stundenfrage: s(o.stundenfrage),
    zugang: s(o.zugang),
    sinne: Array.isArray(o.sinne) ? o.sinne.map(s).slice(0, 5) : [],
    ablauf: s(o.ablauf),
    kern: s(o.kern),
    material: s(o.material),
    lebenswelt: s(o.lebenswelt),
    diff: {
      basal: s(d.basal),
      konkret: s(d.konkret),
      anschaulich: s(d.anschaulich),
      abstrakt: s(d.abstrakt),
    },
    stolperstein: s(o.stolperstein),
  };
}

const method = (it) => {
  const z = it.zugang || 'Unterrichtsidee';
  const [tone, symbol] = /experiment|versuch/i.test(z)
    ? ['blue', 'flask']
    : /beobacht|erkund/i.test(z)
      ? ['sand', 'eye']
      : ['', 'search'];
  return `<span class="chip ${tone}">${icon(symbol)}${esc(z)}</span>`;
};
function ideaCard(it, i) {
  const cover = it.ex && Object.hasOwn(covers, it.sample) ? covers[it.sample] : null;
  return `<article class="idea${cover ? ' ex' : ''}">
    ${cover ? `<div class="art"><img src="${cover}" alt="" width="900" height="600"></div>` : ''}
    <button type="button" class="pin" data-act="pin" data-i="${i}" aria-pressed="${!!it.pin}" aria-label="${esc(it.titel)} merken" title="${it.pin ? 'Aus gemerkten Ideen entfernen' : 'Idee merken'}">${icon('bookmark')}</button>
    <div class="card-body">
      ${method(it)}
      <h3>${esc(it.titel)}</h3>
      <p>${esc(it.kurz || it.ablauf)}</p>
      <button type="button" class="quiet details" data-act="details" data-i="${i}" aria-haspopup="dialog" aria-label="Details ansehen zu ${esc(it.titel)}">Details ansehen ${icon('chevron')}</button>
      <button type="button" class="use" data-act="use" data-i="${i}" aria-label="${esc(it.titel)} ausarbeiten">Ausarbeiten ${icon('arrow')}</button>
    </div>
  </article>`;
}
function showDetails(it) {
  const d = it.diff || {},
    dialog = $('#idea-details');
  const data = [
    ['Fachlicher Kern', it.kern],
    ['Material', it.material],
    ['Sinne', it.sinne?.join(', ')],
    ['Lebensweltbezug', it.lebenswelt],
    ['Vorbereitung', it.stolperstein],
  ];
  const levels = NIV.filter(([k]) => d[k]);
  const link = EXIDEAS.find((x) => it.ex && x.sample === it.sample)?.link;
  dialog.innerHTML = `<div class="khead"><h2 id="detail-title">${esc(it.titel)}</h2><button type="button" data-close class="quiet iconbtn" aria-label="Schließen">${icon('x')}</button></div>
  ${it.stundenfrage ? `<p class="frage">${esc(it.stundenfrage)}</p>` : ''}
  <p>${esc(it.ablauf)}</p>
  <dl>${data
    .filter((pair) => pair[1])
    .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`)
    .join('')}</dl>
  ${levels.length ? `<h3>Differenzierung</h3><ul class="niv">${levels.map(([k, n]) => `<li><b>${n}</b><span>${esc(d[k])}</span></li>`).join('')}</ul>` : ''}
  ${link ? `<a href="${esc(link[1])}" class="small" target="_blank" rel="noopener noreferrer">${esc(link[0])}</a>` : ''}
  <div class="dialog-foot"><button type="button" data-close>Zurück</button><button type="button" class="pri use">Ausarbeiten ${icon('arrow')}</button></div>`;
  dialog.querySelector('.use').onclick = () => {
    dialog.close();
    startDraft(it);
  };
  dialog.showModal();
  dialog.scrollTop = 0;
}
function renderIdeas(busy = false) {
  const examples = IDEAS.every((x) => x.ex);
  const count = IDEAS.filter((x) => x.pin).length;
  $('#ideas-title').textContent = pinsOnly
    ? 'Gemerkte Ideen'
    : examples && !busy
      ? 'Beispielideen'
      : 'Stundenideen';
  $('#filter-all').setAttribute('aria-pressed', String(!pinsOnly));
  $('#filter-pins').setAttribute('aria-pressed', String(pinsOnly));
  $('#pin-count').textContent = count ? String(count) : '';
  const focused = document.activeElement?.closest('#i-list button');
  let cards = IDEAS.map((idea, index) => (!pinsOnly || idea.pin ? ideaCard(idea, index) : '')).join('');
  if (pinsOnly && !count)
    cards =
      '<div class="ghost"><div><p><b>Noch keine Ideen gemerkt</b><br>Mit dem Lesezeichen auf einer Karte legst du sie hier ab.</p><button type="button" data-act="all">Alle Ideen zeigen</button></div></div>';
  if (busy && !pinsOnly)
    cards +=
      '<div class="ghost" aria-hidden="true"><span class="think">Die nächste Idee entsteht …</span></div>';
  $('#i-list').innerHTML = cards;
  if (focused)
    (
      $('#i-list [data-act="' + focused.dataset.act + '"][data-i="' + focused.dataset.i + '"]') ||
      $('#filter-pins')
    ).focus({ preventScroll: true });
  $('#b-mehr').hidden = pinsOnly || busy || examples;
  $('#b-examples').hidden =
    pinsOnly ||
    busy ||
    EXIDEAS.every((example) => IDEAS.some((it) => it.ex && it.sample === example.sample));
}
function iStatus(t, bad) {
  const el = $('#i-status');
  el.textContent = t;
  el.classList.toggle('bad', !!bad);
}
async function genIdeas(more) {
  if (ICTL) return;
  ICTL = new AbortController();
  const sample = await getSample();
  if (!sample) {
    ICTL = null;
    openKeyPanel();
    return;
  }
  const f = readForm();
  saveForm();
  pinsOnly = false;
  const original = IDEAS;
  IDEAS = more ? [...IDEAS] : IDEAS.filter((x) => x.pin);
  busyIdeas(true);
  iStatus('Claude entwickelt Ideen für deine Lerngruppe …');
  wake();
  if (!more) {
    foldForm(true);
    reveal($('.ihead'));
  }
  let pending = '',
    n = 0;
  const seen = new Set(IDEAS.map((x) => x.titel.trim().toLowerCase()));
  function add(raw) {
    const it = normIdea(raw);
    if (!it?.titel.trim() || !it.ablauf.trim() || n >= 6 || ICTL.signal.aborted) return;
    const id = it.titel.trim().toLowerCase();
    if (seen.has(id)) return;
    seen.add(id);
    IDEAS.push(it);
    n++;
    renderIdeas(true);
    iStatus(`${n} von 6 Ideen …`);
    if (more && n === 1) reveal($('#i-list').children[IDEAS.length - 1]);
  }
  function parseLine(line) {
    const s = line.trim().replace(/,\s*$/, '');
    if (!s.startsWith('{') && !s.startsWith('[')) return;
    try {
      const data = JSON.parse(s);
      if (Array.isArray(data)) data.forEach(add);
      else if (Array.isArray(data.ideen)) data.ideen.forEach(add);
      else add(data);
    } catch {
      /* Bei mehrzeiligem JSON wartet der Parser auf die vollständige Antwort. */
    }
  }
  const eat = (delta) => {
    const lines = (pending + delta).split('\n');
    pending = lines.pop();
    for (const line of lines) parseLine(line);
  };
  try {
    const response = await sample(ideaPrompt(f, more, IDEAS), {
      signal: ICTL.signal,
      modelTier: f.tier || 'default',
      cache: false,
      onText: ({ delta }) => {
        if (delta) eat(delta);
      },
    });
    if (ICTL.signal.aborted) throw { code: 'cancelled' };
    parseLine(pending);
    if (n < 6 && response?.text) {
      const full = response.text.replace(/```(?:json)?/gi, '').trim();
      parseLine(full);
      for (const line of full.split('\n')) parseLine(line);
    }
    iStatus(
      n
        ? n === 1
          ? 'Eine neue Idee.'
          : `${n} neue Ideen.`
        : msg(response?.truncated ? 'truncated' : 'invalid_json'),
      !n,
    );
  } catch (err) {
    const c = ICTL.signal.aborted ? 'cancelled' : err?.code;
    iStatus(c === 'cancelled' ? 'Angehalten.' : msg(c), c !== 'cancelled');
  } finally {
    if (!n) IDEAS = original;
    ICTL = null;
    busyIdeas(false);
    wake();
    L.ideas = IDEAS;
    lsSave();
  }
}
function busyIdeas(b) {
  $('#mobile-ideas').disabled = b;
  $('#b-ideen').disabled = b;
  $('#b-istop').hidden = !b;
  $('#b-ideen span').textContent = b ? 'Ideen entstehen …' : 'Ideen finden';
  $('#b-key').disabled = b || !!CTL.size;
  renderIdeas(b);
}

function saveForm() {
  L.form = readForm();
  formSummary();
  lsSave();
}
function formSummary() {
  const f = readForm();
  $('#form-summary').textContent = [f.thema, fachName(f), f.stufe, f.dauer + ' Min.']
    .filter(Boolean)
    .join(' · ');
}
function foldForm(folded) {
  $('#rahmen').classList.toggle('folded', folded);
  const b = $('#toggle-form');
  b.setAttribute('aria-expanded', String(!folded));
  b.querySelector('span').textContent = folded ? 'Anpassen' : 'Einklappen';
  b.setAttribute('aria-label', folded ? 'Stundenangaben anpassen' : 'Stundenangaben einklappen');
  formSummary();
}
$('#toggle-form').onclick = () => foldForm(!$('#rahmen').classList.contains('folded'));
$('#rahmen').addEventListener('invalid', () => foldForm(false), true);

/* ---------- drafts ---------- */
function newDraft(idea) {
  const f = readForm();
  const i = clean(idea);
  delete i.ex;
  delete i.pin;
  delete i.link;
  if (idea.ex) f.thema = 'Vögel im Winter';
  return {
    id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    created: Date.now(),
    updated: Date.now(),
    titel: i.titel || 'Neuer Entwurf',
    stundenfrage: i.stundenfrage || '',
    idee: i,
    form: f,
    deck: {},
    sec: idea.ex ? samplePlan(idea, f.dauer) : {},
    notes: '',
    literatur: '',
  };
}
const saveTimers = new Map(),
  dbWrites = new Map(),
  removedDuringLoad = new Set();
function save() {
  const e = S.cur;
  if (!e) return;
  e.updated = Date.now();
  L.drafts[e.id] = e;
  lsSave();
  $('#save-state').textContent = 'Speichert …';
  paintReview(e);
  clearTimeout(saveTimers.get(e.id));
  if (COL)
    saveTimers.set(
      e.id,
      setTimeout(() => {
        saveTimers.delete(e.id);
        pushDb(e);
      }, 1200),
    );
}
// Serialisierung pro Entwurf, damit ein späteres Löschen auch bei einer laufenden
// Synchronisation die letzte Operation bleibt.
function pushDb(e, remove = false) {
  if (!COL) return;
  const id = e.id;
  const task = (dbWrites.get(id) || Promise.resolve())
    .then(async () => {
      if (remove) await COL.doc(id).delete();
      else if (L.drafts[id] === e) await COL.doc(id).set(clean(e));
    })
    .catch(() => {
      toast('Synchronisierung fehlgeschlagen. Prüfe deine Verbindung.');
    })
    .finally(() => {
      if (dbWrites.get(id) === task) dbWrites.delete(id);
    });
  dbWrites.set(id, task);
}
function abortAll() {
  STOP = true;
  for (const c of CTL) c.abort();
}
function openDraft(e) {
  abortAll();
  S.cur = e;
  L.cur = e.id;
  lsSave();
  EDIT.clear();
  REV.clear();
  eStatus('');
  for (const k of ORDER) {
    ST[k] = filled(e, k) ? 'done' : 'idle';
    delete ERR[k];
  }
  renderDraft();
}
const modsOf = (e) => [...new Set(Object.values(e.mod || {}))].map(modelName);
function paintMeta(e) {
  const f = e.form || {},
    m = modsOf(e);
  $('#e-meta').textContent = [
    fachName(f),
    f.stufe,
    (f.dauer || 45) + ' Minuten',
    f.anzahl ? f.anzahl + ' Schüler*innen' : '',
    m.length ? 'geschrieben mit ' + m.join(' und ') : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
function renderDraft() {
  const e = S.cur;
  $('#e-empty').hidden = !!e;
  $('#e-main').hidden = !e;
  if (!e) return;
  previous.clear();
  e.deck = e.deck || {};
  e.sec = e.sec || {};
  e.form = e.form || {};
  e.idee = e.idee || {};
  e.stundenfrage = e.stundenfrage || e.sec.skizze?.stundenfrage || '';
  if (e.sec.skizze) e.sec.skizze.stundenfrage = e.stundenfrage;
  for (const field of ['stufe', 'dauer', 'anzahl', 'alter', 'ort', 'anlass', 'reihe', 'gruppe'])
    $('#e-' + field).value = e.form[field] || '';
  $('#e-fach').value = e.form.fach === 'anders' ? e.form.fachfrei : e.form.fach || '';
  $('#e-ablauf').value = e.idee.ablauf || '';
  $('#e-literatur').value = e.literatur || '';
  for (const details of $$('#e-main details')) details.open = false;
  $('#save-state').textContent = '';
  paintReview(e);

  $('#e-titel').value = e.titel || '';
  $('#e-frage').value = e.stundenfrage || '';
  paintMeta(e);
  for (const k of ['name', 'datum', 'schule', 'klasse', 'mentor', 'dozent'])
    $('#d-' + k).value = e.deck[k] || '';
  $('#secs').innerHTML = ORDER.map(
    (k) => (k === 'fk' ? '<h2 class="grp">2) Didaktische Rekonstruktion</h2>' : '') + shell(k),
  ).join('');
  for (const k of ORDER) paintSec(k);
  paintStrip();
  busyUI();
  resizeTitle();
}
function resizeTitle() {
  const title = $('#e-titel');
  if (title.clientWidth) {
    title.style.height = 'auto';
    title.style.height = title.scrollHeight + 3 + 'px';
  }
}
addEventListener('resize', resizeTitle);
function shell(k) {
  const d = SECS[k];
  const notes =
    k === 'rtext'
      ? `<div class="notes"><label>Deine Notizen nach der Stunde<textarea id="n-notes" rows="5" placeholder="Was hast du konkret beobachtet? Was war überraschend? Woran ließ sich das Teilziel erkennen? Bitte anonym bleiben." aria-describedby="notes-info"></textarea></label><p class="small" id="notes-info">Deine Notizen werden nicht exportiert. Nur bei einer KI-Anfrage zur Reflexion werden sie als Grundlage an Claude übermittelt.</p></div>`
      : '';
  return `<article class="sec sheet" id="s-${k}" tabindex="-1">
  <div class="shead"><h2><span class="num">${d.n}</span> ${esc(d.t)}</h2><div class="sbtn"><button type="button" hidden data-act="undo" data-k="${k}">${icon('reset')}KI-Änderung zurücknehmen</button><button type="button" data-act="gen" data-k="${k}"></button><button type="button" data-act="revopen" data-k="${k}" aria-expanded="false" aria-controls="v-${k}">Mit KI überarbeiten</button><button type="button" data-act="edit" data-k="${k}">Selbst bearbeiten</button></div></div>
  <div class="rev" id="v-${k}" hidden><input id="r-${k}" enterkeyhint="send" placeholder="Was soll anders werden? z. B. kürzer, einfacher" aria-label="Änderungswunsch für ${esc(d.s)}"><button type="button" class="pri" data-act="rev" data-k="${k}">Überarbeiten</button><button type="button" class="quiet" data-act="gen" data-k="${k}">Ganz neu schreiben</button></div>
  <details class="hint"><summary>Hinweise zum Schreiben</summary><p>${esc(d.hint)}</p></details>
  ${notes}
  <div class="body" id="b-${k}"></div>
</article>`;
}
let rafs = {};
function paintSoon(k) {
  if (rafs[k]) return;
  rafs[k] = requestAnimationFrame(() => {
    rafs[k] = 0;
    paintSec(k);
  });
}
function paintSec(k) {
  const e = S.cur,
    art = $('#s-' + k);
  if (!e || !art) return;
  const st = ST[k] || 'idle',
    has = filled(e, k),
    busy = st === 'busy',
    editing = EDIT.has(k);
  art.dataset.st = st;
  art.querySelector('[data-act=undo]').hidden = busy || editing || !previous.has(k);
  const g = art.querySelector('[data-act=gen]');
  g.hidden = editing || (has && !busy);
  g.disabled = busy;
  g.innerHTML =
    icon('sparkles') +
    (busy ? 'Schreibt …' : k === 'rtext' ? 'Mit KI reflektieren' : 'Mit KI schreiben');
  const ed = art.querySelector('[data-act=edit]');
  ed.hidden = busy;
  ed.innerHTML = editing
    ? icon('check') + 'Fertig'
    : icon('pencil') + (has ? 'Bearbeiten' : k === 'skizze' ? 'Skizze anlegen' : 'Selbst schreiben');
  ed.classList.toggle('pri', editing);
  const ro = art.querySelector('[data-act=revopen]'),
    open = REV.has(k) && has && !busy && !EDIT.has(k);
  ro.hidden = !has || busy || EDIT.has(k);
  ro.setAttribute('aria-expanded', String(open));
  art.querySelector('.rev').hidden = !open;
  if (k === 'rtext') {
    const n = $('#n-notes');
    if (n && document.activeElement !== n) n.value = e.notes || '';
  }
  const b = $('#b-' + k);
  if (EDIT.has(k) && !busy) {
    if (k === 'skizze') {
      b.innerHTML = skizzeHTML(e.sec.skizze, true, e);
    } else if (!b.querySelector('textarea')) {
      b.innerHTML =
        '<textarea placeholder="Beginne hier mit deinem Text …" class="edit" data-k="' +
        k +
        '" aria-label="' +
        esc(SECS[k].s) +
        ' bearbeiten"></textarea>';
      const t = b.firstChild;
      t.value = e.sec[k] || '';
      t.style.height = Math.max(185, t.scrollHeight + 8) + 'px';
    }
    return;
  }
  let h = ERR[k] ? `<p class="err">${esc(ERR[k])}</p>` : '';
  if (k === 'skizze') {
    if (busy)
      h += `<p class="think">${PART[k] ? 'Die Tabelle entsteht … ' + PART[k].toLocaleString('de-DE') + ' Zeichen' : 'Claude denkt nach …'}</p>`;
    if (has && !busy) h += skizzeHTML(e.sec.skizze, false, e);
    else if (!busy && !ERR[k])
      h +=
        '<p class="ph">Lege einen Zeitplan an oder erstelle ihn mit der KI aus den Teilzielen in 2.4.</p>';
  } else if (busy) {
    h += PART[k]
      ? md(PART[k]) + '<span class="caret"></span>'
      : '<p class="think">Claude denkt nach …</p>';
  } else if (has) {
    h += md(e.sec[k]);
  } else if (!ERR[k] && k === 'rtext') {
    h +=
      '<p class="ph">Die Reflexion ersetzt im Export die Beobachtungsschwerpunkte. Deine Notizen bleiben im Entwurf.</p>';
  }
  b.innerHTML = h;
}
const complete = (e, k) => filled(e, k) || (k === 'refl' && filled(e, 'rtext'));
function paintStrip() {
  const e = S.cur;
  if (!e) return;
  $('#b-to-sketch').hidden = !filled(e, 'skizze');
  $('#strip').innerHTML = STRIP.map((k) => {
    const st = ST[k] === 'busy' ? 'busy' : ST[k] === 'err' ? 'err' : complete(e, k) ? 'done' : '';
    return `<li class="${st}"><button type="button" data-go="${k === 'refl' && filled(e, 'rtext') ? 'rtext' : k}"  aria-label="${esc(SECS[k].n.replace(')', '') + ' ' + SECS[k].s + (st === 'done' ? ', fertig' : st === 'busy' ? ', wird geschrieben' : st === 'err' ? ', Fehler' : ''))}"><i></i><span class="nm">${esc(SECS[k].s)}</span><span class="no">${esc(SECS[k].n.replace(')', ''))}</span></button></li>`;
  }).join('');
}
function busyUI() {
  const e = S.cur;
  if (!e) {
    $('#b-key').disabled = !!ICTL;
    return;
  }
  const any = !!CTL.size || RUNE === e,
    miss = STRIP.filter((k) => !complete(e, k)).length;
  const b = $('#b-all');
  b.hidden = !any && miss === 0;
  b.querySelector('span').textContent = any
    ? 'Schreibt …'
    : miss === STRIP.length
      ? 'Mit KI ausarbeiten'
      : 'Mit KI ergänzen';
  $('#b-stop').hidden = !any;
  b.disabled = any || EDIT.size > 0;
  b.title = EDIT.size
    ? 'Beende zuerst die Bearbeitung über „Fertig“.'
    : 'Claude schreibt die noch leeren Abschnitte.';
  for (const btn of $$('#secs .sbtn [data-act=edit]')) btn.disabled = any;
  $('#b-key').disabled = any || !!ICTL;
  for (const field of $$(
    '#e-conditions input,#e-conditions textarea,#e-conditions select,#e-titel,#e-frage,#n-notes',
  ))
    field.disabled = any;
  for (const btn of $$('#secs .rev button, #secs .sbtn button:not([data-act=edit])'))
    btn.disabled = any || !!EDIT.size;
}
function secDone(k, ok) {
  if (!ok && ERR[k]) eStatus(ERR[k], true);
  else if (ok && $('#e-status').classList.contains('bad')) eStatus('');
}
function eStatus(t, bad) {
  const el = $('#e-status');
  el.textContent = t;
  el.classList.toggle('bad', !!bad);
}

/* ---------- generation ---------- */
/* Handy: Geht das Display aus oder wandert die Seite in den Hintergrund, reißt die Verbindung zu Claude ab.
   Deshalb bleibt der Bildschirm an, solange geschrieben wird, und ein so unterbrochener Durchlauf macht von selbst weiter. */
let WL = null,
  WLP = false,
  HID = 0;
async function wake() {
  const want = () => CTL.size > 0 || !!ICTL || !!RUN;
  if (want()) {
    if (WL || WLP || document.hidden || !navigator.wakeLock) return;
    WLP = true;
    try {
      const w = await navigator.wakeLock.request('screen');
      WL = w;
      w.addEventListener('release', () => {
        if (WL === w) WL = null;
      });
    } catch (x) {}
    WLP = false;
    if (!want()) wake();
  } else if (WL) {
    const w = WL;
    WL = null;
    try {
      await w.release();
    } catch (x) {}
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) HID++;
  else wake();
});
const visible = () =>
  new Promise((r) => {
    if (!document.hidden) return r();
    const f = () => {
      if (!document.hidden) {
        document.removeEventListener('visibilitychange', f);
        r();
      }
    };
    document.addEventListener('visibilitychange', f);
  });
function applySuggestion(e, k, value) {
  if (filled(e, k)) previous.set(k, { content: e.sec[k], model: e.mod?.[k] });
  e.sec[k] = value;
}
function undoSuggestion(e, k) {
  const before = previous.get(k);
  if (!before || CTL.size || EDIT.has(k)) return;
  previous.delete(k);
  REV.delete(k);
  e.sec[k] = before.content;
  if (k === 'skizze') e.sec.skizze.stundenfrage = e.stundenfrage;
  if (before.model) e.mod[k] = before.model;
  else if (e.mod) delete e.mod[k];
  delete ERR[k];
  ST[k] = 'done';
  paintMeta(e);
  paintSec(k);
  paintStrip();
  busyUI();
  save();
  if (k === 'ziele' && $('#sk-check')) $('#sk-check').innerHTML = sketchHints(e);
  $('#s-' + k + ' [data-act="edit"]').focus({ preventScroll: true });
  toast('Vorherige Fassung wiederhergestellt.');
}
async function gen(k, wish) {
  const e = S.cur;
  if (!e || ST[k] === 'busy' || PEND.has(k)) return false;
  if (k === 'rtext' && !String(e.notes || '').trim() && !(wish != null && filled(e, 'rtext'))) {
    ERR[k] = 'Bitte zuerst oben Notizen nach der Stunde eintragen.';
    ST[k] = 'err';
    paintSec(k);
    return false;
  }
  PEND.add(k);
  const sample = await getSample().finally(() => PEND.delete(k));
  if (!sample) {
    openKeyPanel();
    return false;
  }
  if (S.cur !== e) return false;
  const ctl = new AbortController();
  CTL.add(ctl);
  const active = () => S.cur === e && L.drafts[e.id] === e && !ctl.signal.aborted;
  EDIT.delete(k);
  REV.delete(k);
  ST[k] = 'busy';
  delete ERR[k];
  delete ERRC[k];
  PART[k] = 0;
  wake();
  paintSec(k);
  paintStrip();
  busyUI();
  try {
    const prompt = buildPrompt(e, k, wish),
      mod = LOCAL ? curModel().id : undefined;
    const options = {
      signal: ctl.signal,
      modelTier: tier(),
      model: mod,
      cache: false,
      onText: ({ text }) => {
        if (!active() || !text) return;
        PART[k] = SECS[k].json ? text.length : text;
        paintSoon(k);
      },
    };
    // Die Vorschau wird erst nach einer vollständigen Antwort zur gespeicherten
    // Fassung. Stopp, Verbindungsfehler und Entwurfswechsel lassen das Original stehen.
    if (SECS[k].json) {
      const raw = await sample.json(prompt, options);
      if (!active()) return false;
      const sk = normSkizze(raw);
      if (!sk || !sk.phasen.some((p) => p.phase.trim() && p.verlauf.trim()))
        throw { code: 'invalid_json' };
      if (e.stundenfrage) sk.stundenfrage = e.stundenfrage;
      else if (sk.stundenfrage) $('#e-frage').value = e.stundenfrage = sk.stundenfrage;
      applySuggestion(e, k, sk);
    } else {
      const r = await sample(prompt, options);
      if (!active()) return false;
      if (r?.truncated) throw { code: 'truncated' };
      if (!r?.text?.trim()) throw { code: 'empty_completion' };
      applySuggestion(e, k, r.text);
    }
    if (mod) {
      e.mod = e.mod || {};
      e.mod[k] = mod;
      paintMeta(e);
    }
    ST[k] = 'done';
    save();
    if (k === 'ziele' && $('#sk-check')) $('#sk-check').innerHTML = sketchHints(e);
    return true;
  } catch (err) {
    if (!active()) return false;
    const c = err?.code;
    if (c !== 'cancelled') {
      ERR[k] = msg(c);
      ERRC[k] = c || 'network';
      ST[k] = 'err';
    }
    return false;
  } finally {
    CTL.delete(ctl);
    wake();
    if (S.cur === e) {
      if (ST[k] === 'busy') ST[k] = filled(e, k) ? 'done' : 'idle';
      PART[k] = '';
      paintSec(k);
      paintStrip();
    }
    busyUI();
  }
}
/* Ein Durchlauf je Entwurf. Läuft noch der (gerade abgebrochene) Durchlauf eines anderen Entwurfs, wartet der neue, bis er ausgeklungen ist. */
let RUN = null,
  RUNE = null;
async function writeAll() {
  const e = S.cur;
  if (!e || RUNE === e || EDIT.size || CTL.size) return;
  const prev = RUN;
  RUNE = e;
  STOP = false;
  const me = (RUN = (async () => {
    if (prev) await prev;
    if (S.cur === e) await writeDraft(e);
  })());
  wake();
  busyUI();
  try {
    await me;
  } finally {
    if (RUN === me) {
      RUN = null;
      RUNE = null;
    }
    wake();
    busyUI();
  }
}
async function writeDraft(e) {
  const sample = await getSample();
  if (!sample) {
    openKeyPanel();
    return;
  }
  if (S.cur !== e || STOP) return;
  const RUNNING =
    'Claude schreibt Abschnitt für Abschnitt. Das dauert einige Minuten – lass die Seite so lange offen. Was fertig ist, kannst du schon lesen.';
  eStatus(RUNNING);
  for (const w of WAVES) {
    for (let tries = 0; ; tries++) {
      const todo = w.filter((k) => !complete(e, k));
      if (!todo.length) break;
      const hid = HID;
      eStatus(
        `${STRIP.filter((k) => complete(e, k)).length} von ${STRIP.length} Abschnitten ausgefüllt. Claude schreibt ${todo.map((k) => SECS[k].s).join(' und ')} …`,
      );

      const res = await Promise.all(todo.map((k) => gen(k)));
      if (STOP || S.cur !== e || !res.includes(false)) break;
      if (
        tries < 2 &&
        (HID !== hid || document.hidden) &&
        todo.every((k) => filled(e, k) || ERRC[k] === 'network')
      ) {
        eStatus('Die Verbindung war unterbrochen – es geht gleich weiter.');
        await visible();
        if (STOP || S.cur !== e) break;
        eStatus(RUNNING);
        continue;
      }
      eStatus(
        (ERR[todo.find((k) => ERR[k])] || 'Ein Abschnitt konnte nicht geschrieben werden.') +
          ' Starte die fehlenden Abschnitte erneut, sobald du bereit bist.',
        true,
      );
      return;
    }
    if (STOP || S.cur !== e) break;
  }
  if (S.cur !== e) return;
  if (STOP) eStatus('Angehalten. Fertige Abschnitte bleiben erhalten.');
  else if (filled(e, 'skizze') && checkSketch(e.sec.skizze, e.form.dauer, e.sec.ziele).length) {
    eStatus('Die Abschnitte sind geschrieben. Prüfe die Hinweise zur Unterrichtsskizze.');
  } else
    eStatus(
      STRIP.every((k) => complete(e, k))
        ? 'Alle Abschnitte sind ausgefüllt. Prüfe jetzt die fachlichen Aussagen und Quellen.'
        : '',
    );
}

/* ---------- saved list ---------- */
function renderSaved() {
  const arr = Object.values(L.drafts).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  $('#g-note').textContent = COL
    ? 'Deine Entwürfe werden mit deinem Claude-Konto synchronisiert.'
    : 'Die Entwürfe liegen in diesem Browser. Speichere wichtige Entwürfe zusätzlich als Word-Datei.';
  $('#g-list').innerHTML = arr.length
    ? arr
        .map((e) => {
          const f = e.form || {};
          return `<article class="saved">
    <h2>${esc(e.titel || 'Ohne Titel')}</h2>
    <p class="small">${esc([fachName(f), f.stufe, (f.dauer || 45) + ' Min.', modsOf(e).join(' + ')].filter(Boolean).join(' · '))}<br>zuletzt ${esc(when(e.updated))}</p>
    <div class="prog" title="${STRIP.filter((k) => complete(e, k)).length} von 7 Abschnitten">${STRIP.map((k) => `<i class="${complete(e, k) ? 'on' : ''}"></i>`).join('')}</div>
    <div class="iact"><button type="button" class="pri" data-open="${esc(e.id)}">Öffnen</button><button type="button" data-del="${esc(e.id)}">Löschen</button></div>
  </article>`;
        })
        .join('')
    : `<div class="ghost" style="grid-column:1/-1"><div><p><b>Noch keine Entwürfe.</b><br>Sobald du eine Idee ausarbeitest, erscheint der Entwurf hier.</p><a class="btn pri" href="#ideen">Zu den Ideen</a></div></div>`;
}
async function initDb() {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user || typeof user.id !== 'function') return;
    const uid = await user.id();
    if (!uid) return;
    const col = db.collection('data/users/' + uid + '/entwuerfe');
    const snap = await col.get();
    const remoteTime = new Map();
    for (const d of snap.docs) {
      const x = d.data();
      if (!x || !x.id || removedDuringLoad.has(x.id)) continue;
      remoteTime.set(x.id, x.updated || 0);
      const have = L.drafts[x.id];
      const isOpen = S.cur?.id === x.id;
      if (isOpen && (EDIT.size || CTL.size || PEND.size)) continue;
      if (!have || (have.updated || 0) < (x.updated || 0)) {
        L.drafts[x.id] = clean(x);
        if (isOpen) openDraft(L.drafts[x.id]);
      }
    }
    COL = col;
    lsSave();
    for (const id of removedDuringLoad) pushDb({ id }, true);
    removedDuringLoad.clear();
    for (const x of Object.values(L.drafts)) {
      if (!remoteTime.has(x.id) || (x.updated || 0) > remoteTime.get(x.id)) pushDb(x);
    }
    if (document.body.dataset.v === 'gespeichert') renderSaved();
  } catch (x) {
    COL = null;
  }
}

/* ---------- routing ---------- */
const VIEWS = ['ideen', 'entwurf', 'gespeichert'];
function route() {
  const h = location.hash.slice(1),
    v = VIEWS.includes(h) ? h : 'ideen';
  document.body.dataset.v = v;
  for (const x of VIEWS) $('#v-' + x).hidden = x !== v;
  for (const a of $$('.tabs a')) a.setAttribute('aria-current', a.dataset.v === v ? 'page' : 'false');
  if (v === 'gespeichert') renderSaved();
  if (v === 'entwurf') resizeTitle();
}
function go(v) {
  if (location.hash.slice(1) !== v) location.hash = v;
  route();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', () => {
  route();
  window.scrollTo(0, 0);
});

/* ---------- events ---------- */
document.addEventListener('click', (ev) => {
  const opener = ev.target.closest('[data-dialog]');
  if (opener) {
    const dialog = document.getElementById(opener.dataset.dialog);
    if (dialog.id === 'own-dialog') {
      const f = readForm();
      $('#own-note').textContent =
        `${fachName(f)} · ${f.stufe} · ${f.dauer} Minuten. ${L.exform || f.gruppe === EXFORM.gruppe ? 'Du startest ohne die Angaben der Beispielgruppe.' : 'Die Angaben aus „Deine Stunde“ werden übernommen.'}`;
      if (!$('#o-titel').value && !L.exform && f.thema !== EXFORM.thema) $('#o-titel').value = f.thema;
    }
    dialog.showModal();
  }
  ev.target.closest('[data-close]')?.closest('dialog')?.close();
});
$('#filter-all').onclick = () => {
  pinsOnly = false;
  renderIdeas(!!ICTL);
};
$('#filter-pins').onclick = () => {
  pinsOnly = true;
  renderIdeas(!!ICTL);
};
$('#b-chips').onclick = () => {
  const chips = $('#chips');
  chips.hidden = !chips.hidden;
  $('#b-chips').setAttribute('aria-expanded', String(!chips.hidden));
};
$('#rahmen').addEventListener('submit', (ev) => {
  ev.preventDefault();
  genIdeas(false);
});
function updateForm() {
  toggleSubject();
  $('#exform').hidden = true;
  L.exform = false;
  saveForm();
}
$('#rahmen').addEventListener('input', updateForm);
$('#rahmen').addEventListener('change', updateForm);
let undoForm;
$('#clear-form').onclick = () => {
  if (undoForm) {
    L.exform = undoForm.exform;
    fillForm(undoForm.form);
    undoForm = null;
    $('#exform').hidden = !L.exform;
    saveForm();
    $('#clear-form span').textContent = 'Leeren';
    $('#clear-form').title = 'Formular leeren';
  } else {
    undoForm = { form: readForm(), exform: L.exform };
    fillForm({});
    updateForm();
    $('#clear-form span').textContent = 'Zurück';
    $('#clear-form').title = 'Vorherige Angaben wiederherstellen';
    $('#f-thema').focus();
  }
};
$('#rahmen').addEventListener('input', () => {
  undoForm = null;
  $('#clear-form span').textContent = 'Leeren';
  $('#clear-form').title = 'Formular leeren';
});
$('#chips').addEventListener('click', (ev) => {
  const c = ev.target.closest('button[data-c]');
  if (!c) return;
  const t = $('#f-gruppe');
  if (t.value.includes(c.dataset.c)) {
    toast('Dieses Merkmal ist bereits eingetragen.');
    return;
  }
  t.value = (t.value.trim() ? t.value.trimEnd() + '\n' : '') + '- ' + c.dataset.c;
  t.dispatchEvent(new Event('input', { bubbles: true }));
  t.focus();
});
$('#b-examples').onclick = () => {
  const missing = EXIDEAS.filter(
    (example) => !IDEAS.some((it) => it.ex && it.sample === example.sample),
  );
  IDEAS.push(...clean(missing));
  L.ideas = IDEAS;
  lsSave();
  renderIdeas();
  reveal($('#i-list').children[IDEAS.length - missing.length]);
};
$('#b-mehr').addEventListener('click', () => {
  if ($('#rahmen').reportValidity()) genIdeas(true);
});
$('#b-istop').addEventListener('click', () => ICTL?.abort());
$('#i-list').addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-act]');
  if (!b) return;
  if (b.dataset.act === 'all') {
    $('#filter-all').click();
    return;
  }
  const it = IDEAS[+b.dataset.i];
  if (!it) return;
  if (b.dataset.act === 'pin') {
    it.pin = !it.pin;
    renderIdeas(!!ICTL);
    L.ideas = IDEAS;
    lsSave();
    toast(it.pin ? 'Idee gemerkt.' : 'Aus den gemerkten Ideen entfernt.');
  } else if (b.dataset.act === 'details') showDetails(it);
  else if (b.dataset.act === 'use') startDraft(it);
});
$('#own-form').onsubmit = (ev) => {
  ev.preventDefault();
  const t = $('#o-titel').value.trim(),
    x = $('#o-text').value.trim();
  if (!t && !x) {
    $('#o-titel').setCustomValidity('Gib einen Titel oder eine kurze Idee ein.');
    $('#o-titel').reportValidity();
    return;
  }
  $('#own-dialog').close();
  if (!startDraft({ own: true, titel: t || 'Eigene Idee', stundenfrage: '', ablauf: x })) return;
  $('#own-form').reset();
};
$('#own-form').oninput = () => $('#o-titel').setCustomValidity('');
function startDraft(idea) {
  if (!$('#rahmen').reportValidity()) return false;
  saveForm();
  const e = newDraft(idea);
  if (idea.own) {
    if (L.exform || e.form.gruppe === EXFORM.gruppe) {
      for (const k of ['anzahl', 'alter', 'gruppe']) if (e.form[k] === EXFORM[k]) e.form[k] = '';
    }
    e.form.thema = e.titel;
  }
  L.drafts[e.id] = e;
  lsSave();
  pushDb(e);
  openDraft(e);
  go('entwurf');
  return true;
}
$('.skip').onclick = (ev) => {
  ev.preventDefault();
  $('#hauptbereich').focus();
};
$('#b-all').addEventListener('click', writeAll);
$('#b-stop').addEventListener('click', () => {
  abortAll();
});
$('#b-copy').addEventListener('click', () => copyWord(S.cur));
$('#b-docx').addEventListener('click', () => saveDocx(S.cur));
$('#e-titel').addEventListener('input', (ev) => {
  if (!S.cur) return;
  S.cur.titel = ev.target.value;
  resizeTitle();
  save();
});
$('#e-frage').addEventListener('input', (ev) => {
  if (!S.cur) return;
  const question = (S.cur.stundenfrage = ev.target.value);
  if (S.cur.sec.skizze) {
    S.cur.sec.skizze.stundenfrage = question;
    const field = $('[data-s=stundenfrage]'),
      preview = $('[data-question]');
    if (field) field.value = question;
    if (preview) preview.innerHTML = inline(question);
  }
  save();
});
$('#b-to-sketch').onclick = () => $('#strip [data-go="skizze"]').click();
$('#b-print').onclick = () => printDraft(S.cur);
addEventListener('beforeprint', () =>
  preparePrint(document.body.dataset.v === 'entwurf' ? S.cur : null),
);
addEventListener('afterprint', () => preparePrint(null));
$('#e-conditions').addEventListener('input', (ev) => {
  const e = S.cur;
  if (!e) return;
  const key = ev.target.id.slice(2),
    val = ev.target.value;
  if (key === 'ablauf') e.idee.ablauf = val;
  else if (key === 'fach') {
    e.form.fach = 'anders';
    e.form.fachfrei = val;
  } else e.form[key] = val;
  if (key === 'dauer' && e.sec.skizze && $('#sk-check')) $('#sk-check').innerHTML = sketchHints(e);
  paintMeta(e);
  save();
});
$('#e-literatur').oninput = (ev) => {
  S.cur.literatur = ev.target.value;
  save();
};
$('#review-list').addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-target]');
  if (!btn) return;
  const item = document.getElementById(btn.dataset.target);
  const parent = item.closest('details');
  if (parent) parent.open = true;
  item.focus({ preventScroll: true });
  item.scrollIntoView({ block: 'center' });
});
for (const deck of $$('.setup-details > details'))
  deck.addEventListener('toggle', () => {
    if (deck.open) for (const d of $$('.setup-details > details')) if (d !== deck) d.open = false;
  });

for (const k of ['name', 'datum', 'schule', 'klasse', 'mentor', 'dozent'])
  $('#d-' + k).addEventListener('input', (ev) => {
    if (!S.cur) return;
    S.cur.deck[k] = ev.target.value;
    save();
  });
$('#strip').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-go]');
  if (b) {
    const el = $('#s-' + b.dataset.go);
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  }
});
$('#secs').addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-act]');
  if (!b || !S.cur) return;
  const k = b.dataset.k,
    a = b.dataset.act,
    e = S.cur;
  if (a === 'print-sketch') printDraft(e, true);
  else if (a === 'undo') undoSuggestion(e, k);
  else if (a === 'gen') gen(k).then((ok) => secDone(k, ok));
  else if (a === 'edit') {
    if (EDIT.has(k)) {
      EDIT.delete(k);
      if (k === 'skizze' && e.sec.skizze.template) delete e.sec.skizze;
      if (!filled(e, k) && e.mod) delete e.mod[k];
      save();
      paintMeta(e);
    } else {
      EDIT.add(k);
      REV.delete(k);
      delete ERR[k];
      if (k === 'skizze' && !e.sec.skizze) e.sec.skizze = blankSketch(e);
    }
    ST[k] = filled(e, k) ? 'done' : 'idle';
    paintSec(k);
    paintStrip();
    busyUI();
    const focus = EDIT.has(k)
      ? $('#b-' + k + ' textarea, #b-' + k + ' input')
      : $('#s-' + k + ' [data-act="edit"]');
    focus?.focus();
  } else if (a === 'revopen') {
    if (REV.has(k)) REV.delete(k);
    else REV.add(k);
    paintSec(k);
    if (REV.has(k)) $('#r-' + k).focus();
  } else if (a === 'rev') {
    const inp = $('#r-' + k);
    gen(k, inp.value.trim()).then((ok) => {
      if (ok) inp.value = '';
      secDone(k, ok);
    });
  } else if (['addgoal', 'delgoal', 'addrow', 'delrow'].includes(a)) {
    if (a.startsWith('del') && !b.classList.contains('sure')) {
      b.classList.add('sure');
      const label = b.innerHTML;
      b.innerHTML = a === 'delrow' ? 'Wirklich entfernen?' : icon('check');
      b.title = 'Entfernen bestätigen';
      setTimeout(() => {
        if (b.isConnected) {
          b.classList.remove('sure');
          b.innerHTML = label;
          b.title = '';
        }
      }, 4000);
      return;
    }
    previous.delete('skizze');
    const selector = moveSketch(e, b);
    save();
    paintSec('skizze');
    paintStrip();
    busyUI();
    $('#b-skizze ' + selector)?.focus();
  }
});
$('#secs').addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && ev.target.matches('.rev input')) {
    ev.preventDefault();
    const k = ev.target.id.slice(2);
    const btn = $(`#s-${k} [data-act=rev]`);
    if (btn) btn.click();
  }
});
$('#secs').addEventListener('input', (ev) => {
  const t = ev.target,
    e = S.cur;
  if (!e) return;
  if (t.id === 'n-notes') {
    e.notes = t.value;
    save();
    return;
  }
  if (t.matches('textarea.edit')) {
    previous.delete(t.dataset.k);
    e.sec[t.dataset.k] = t.value;
    paintStrip();
    if (t.dataset.k === 'ziele' && $('#sk-check')) $('#sk-check').innerHTML = sketchHints(e);
    t.style.height = 'auto';
    t.style.height = Math.max(185, t.scrollHeight + 8) + 'px';
    save();
    return;
  }
  if (!t.closest('.skz')) return;
  if (t.dataset.s !== 'stundenfrage') previous.delete('skizze');
  updateSketch(e, t);
  save();
  paintStrip();
  $('#sk-check').innerHTML = sketchHints(e);
});
$('#g-list').addEventListener('click', (ev) => {
  const o = ev.target.closest('[data-open]'),
    d = ev.target.closest('[data-del]');
  if (o) {
    const e = L.drafts[o.dataset.open];
    if (e) {
      openDraft(e);
      go('entwurf');
    }
  }
  if (d) {
    if (!d.classList.contains('sure')) {
      d.classList.add('sure');
      d.textContent = 'Wirklich löschen?';
      setTimeout(() => {
        if (d.isConnected) {
          d.classList.remove('sure');
          d.textContent = 'Löschen';
        }
      }, 4000);
      return;
    }
    const id = d.dataset.del;
    if (S.cur && S.cur.id === id) {
      abortAll();
      S.cur = null;
      L.cur = null;
      renderDraft();
    }
    delete L.drafts[id];
    lsSave();
    clearTimeout(saveTimers.get(id));
    saveTimers.delete(id);
    if (!LOCAL && !COL) removedDuringLoad.add(id);
    pushDb({ id }, true);
    renderSaved();
    toast('Entwurf gelöscht.');
  }
});

/* ---------- start ---------- */
function start(data) {
  if (data && data.L && typeof data.L === 'object') {
    L = data.L;
    L.drafts = L.drafts || {};
    if (Array.isArray(L.ideas) && L.ideas.length) IDEAS = restoreIdeas(L.ideas);
  }
  if (L.form) fillForm(L.form);
  else {
    fillForm(EXFORM);
    L.exform = true;
  }
  $('#exform').hidden = !L.exform;
  foldForm(true);
  renderIdeas(false);
  const cid = data?.cur || L.cur;
  if (cid && L.drafts[cid]) openDraft(L.drafts[cid]);
  else renderDraft();
  route();
  if (window.claude?.hot?.snapshot)
    window.claude.hot.snapshot(() => ({ L: clean(L), cur: S.cur ? S.cur.id : null }));
  if (LOCAL) {
    $('#storage-help').textContent =
      'Deine Eingaben und Entwürfe werden in diesem Browser gespeichert. Für eine Kopie außerhalb dieses Browsers nutze den Word-Export.';
    $('#b-docx').hidden = false;
  } else if (!window.claude.use) {
    $('#noai').hidden = false;
  } else {
    $('#storage-help').textContent =
      'Wenn die Claude-Synchronisierung verfügbar ist, werden auch die Entwürfe einschließlich Deckblatt und Notizen in deinem Konto gespeichert.';
    Promise.resolve()
      .then(() => window.claude.use('downloads'))
      .then((d) => {
        if (d) $('#b-docx').hidden = false;
      })
      .catch(() => {});
    initDb();
  }
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
