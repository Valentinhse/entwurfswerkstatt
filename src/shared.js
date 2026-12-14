const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const clean = (x) => JSON.parse(JSON.stringify(x));
const FACH = {
  Sachunterricht: 'Sachunterricht',
  BNT: 'BNT – Biologie, Naturphänomene und Technik',
  Biologie: 'Biologie',
  AES: 'AES – Alltagskultur, Ernährung, Soziales',
};
const fachName = (f) => (f.fach === 'anders' ? f.fachfrei || 'anderes Fach' : FACH[f.fach] || f.fach);
function reveal(el) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.top < 0 || r.top > innerHeight * 0.55)
    el.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
}
let toastT = 0;
const toast = (t) => {
  const el = $('#toast');
  el.textContent = t;
  el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.hidden = true), 3200);
};
const filled = (e, k) =>
  k === 'skizze'
    ? !!(e?.sec?.skizze?.phasen?.length && !e.sec.skizze.template)
    : !!String(e?.sec?.[k] || '').trim();
const when = (ts) => {
  try {
    return new Date(ts).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  } catch (x) {
    return '';
  }
};

function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]{2,240})\]/g, '<mark>[$1]</mark>');
}
function md(t) {
  const out = [];
  let list = null;
  const close = () => {
    if (list) {
      out.push('</' + list + '>');
      list = null;
    }
  };
  for (const raw of String(t || '').split('\n')) {
    const l = raw.trimEnd();
    let m;
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) {
      close();
      continue;
    }
    if ((m = l.match(/^#{1,4}\s+(.*)/))) {
      close();
      out.push('<h3>' + inline(m[1]) + '</h3>');
    } else if ((m = l.match(/^\s*[-•*]\s+(.*)/))) {
      if (list !== 'ul') {
        close();
        out.push('<ul>');
        list = 'ul';
      }
      out.push('<li>' + inline(m[1]) + '</li>');
    } else if ((m = l.match(/^\s*(\d+)[.)]\s+(.*)/))) {
      if (list !== 'ol') {
        close();
        out.push('<ol>');
        list = 'ol';
      }
      out.push('<li>' + inline(m[2]) + '</li>');
    } else if (!l.trim()) close();
    else {
      close();
      out.push('<p>' + inline(l) + '</p>');
    }
  }
  close();
  return out.join('');
}

function skizzeText(sk) {
  if (!sk) return '';
  return [
    'Stundenfrage: ' + sk.stundenfrage,
    'Stundenziel: ' + sk.stundenziel,
    ...(sk.teilziele || []).map((t) => t.id + ': ' + t.text),
    'Phasen:',
    ...sk.phasen.map(
      (p) =>
        `${p.von}–${p.bis} min | ${p.phase} | Verlauf: ${String(p.verlauf).replace(/\n/g, ' / ')} | Sozialform: ${p.sozialform} | Medien: ${p.medien} | Überlegungen: ${p.ueberlegungen} | ${p.tz}`,
    ),
  ].join('\n');
}
const secText = (e, k) => (k === 'skizze' ? skizzeText(e.sec.skizze) : String(e.sec[k] || ''));
function normSkizze(v) {
  if (!v || !Array.isArray(v.phasen) || !v.phasen.length) return null;
  const minute = (n) =>
    typeof n === 'number' && Number.isInteger(n)
      ? n
      : typeof n === 'string' && /^\d+$/.test(n.trim())
        ? Number(n)
        : '';
  const s = (x) =>
    x == null ? '' : typeof x === 'string' ? x : Array.isArray(x) ? x.join(', ') : String(x);
  return {
    stundenfrage: s(v.stundenfrage),
    stundenziel: s(v.stundenziel),
    teilziele: (Array.isArray(v.teilziele) ? v.teilziele : []).map((t, i) =>
      typeof t === 'string'
        ? { id: 'TZ' + (i + 1), text: t }
        : { id: s(t && t.id) || 'TZ' + (i + 1), text: s(t && t.text) },
    ),
    phasen: v.phasen.map((p) => ({
      von: minute(p?.von),
      bis: minute(p?.bis),
      phase: s(p && p.phase),
      verlauf: s(p && p.verlauf),
      sozialform: s(p && p.sozialform),
      medien: s(p && p.medien),
      ueberlegungen: s(p && p.ueberlegungen),
      tz: s(p && p.tz),
    })),
  };
}
export {
  $,
  $$,
  esc,
  clean,
  fachName,
  reveal,
  toast,
  filled,
  when,
  inline,
  md,
  skizzeText,
  secText,
  normSkizze,
};
export const NIV = [
  ['basal', 'basal-perzeptiv'],
  ['konkret', 'konkret-gegenständlich'],
  ['anschaulich', 'anschaulich'],
  ['abstrakt', 'abstrakt-begrifflich'],
];
