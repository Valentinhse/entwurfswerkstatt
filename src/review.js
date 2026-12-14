import { esc, filled, secText } from './shared.js';
import { STRIP, ORDER, SECS } from './planning.js';

export function checkTime(sk, duration) {
  let end = 0;
  for (const [i, p] of sk.phasen.entries()) {
    if (!Number.isInteger(p.von) || !Number.isInteger(p.bis) || p.von < 0 || p.bis <= p.von) {
      return { ok: false, m: `Phase ${i + 1} braucht eine gültige Anfangs- und eine spätere Endzeit.` };
    }
    if (p.von !== end) {
      const what = p.von < end ? 'Überschneidung' : 'Lücke';
      return {
        ok: false,
        m: `${what} vor Phase ${i + 1}. Erwarteter Beginn bei Minute ${end}, eingetragen ist ${p.von}.`,
      };
    }
    end = p.bis;
  }
  return end === +duration
    ? { ok: true, m: `Lückenloser Zeitplan von 0 bis ${end} Minuten.` }
    : { ok: false, m: `Die letzte Phase endet bei Minute ${end}. Geplant sind ${duration} Minuten.` };
}

const normalId = (s) => String(s).replace(/\s/g, '').toUpperCase();
const idsIn = (s) => [...new Set((s.match(/\bTZ\s*\d+\b/gi) || []).map(normalId))];
// Nur eindeutig gekennzeichnete Zielzeilen vergleichen. Freitext bleibt frei editierbar.
export function readGoals(text = '') {
  const lines = /^\s*[-*•]?\s*\**(TZ\s*\d+)\**\s*[:.)–-]?\**\s+(.+)$/gim;
  const teilziele = [...text.matchAll(lines)].map(([, id, goal]) => ({
    id: normalId(id),
    text: goal.trim(),
  }));
  const stundenziel =
    text.match(/^#{1,4}[ \t]+Stundenziel[ \t]*:?[ \t]*\r?\n\s*([^#\r\n][^\n]*)/im)?.[1]?.trim() || '';
  return { teilziele, stundenziel };
}
const comparable = (s) =>
  String(s || '')
    .replace(/\*\*/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\.$/, '');
export function checkSketch(sk, duration, goals = '') {
  const errors = [];
  const time = checkTime(sk, duration);
  if (!time.ok) errors.push(time.m);
  if (!sk.stundenziel?.trim()) errors.push('Ergänze das Stundenziel.');
  if (!sk.teilziele?.length) errors.push('Es fehlen Teilziele.');
  const known = new Set(),
    used = new Set();
  for (const t of sk.teilziele || []) {
    const id = normalId(t.id);
    if (known.has(id)) errors.push(`${id} kommt doppelt vor.`);
    if (!t.text?.trim()) errors.push(`Für ${id} fehlt ein Ziel.`);
    known.add(id);
  }
  const empty = [];
  for (const [index, p] of sk.phasen.entries()) {
    if (!p.phase?.trim() || !p.verlauf?.trim()) empty.push(index + 1);
    const ids = idsIn(p.tz || '');
    if (p.tz?.trim() && !ids.length)
      errors.push(`Prüfe die Teilzielangabe in Phase ${index + 1}. Verwende z. B. TZ1.`);
    ids.forEach((id) => used.add(id));
  }
  if (empty.length) errors.push(`Ergänze Phase oder Verlauf in Zeile ${empty.join(', ')}.`);
  const unused = [...known].filter((id) => !used.has(id));
  if (unused.length) errors.push(`Ordne ${unused.join(', ')} einer Phase zu.`);
  const unknown = [...used].filter((id) => !known.has(id));
  if (unknown.length)
    errors.push(`Die Phasen verweisen auf unbekannte Teilziele (${unknown.join(', ')}).`);
  const { teilziele, stundenziel } = readGoals(goals);
  const numbered = teilziele.length ? teilziele.map((t) => t.id) : idsIn(goals);
  if (numbered.length && (numbered.length !== known.size || numbered.some((id) => !known.has(id)))) {
    errors.push('Die Nummern der Teilziele in 2.4 und in der Skizze weichen voneinander ab.');
  } else if (teilziele.length) {
    const wording = new Map(sk.teilziele.map((t) => [normalId(t.id), comparable(t.text)]));
    const changed = teilziele
      .filter((t) => wording.get(t.id) && wording.get(t.id) !== comparable(t.text))
      .map((t) => t.id);
    if (changed.length)
      errors.push(
        `Vergleiche den Wortlaut von ${changed.join(', ')} in Abschnitt 2.4 und in der Skizze.`,
      );
  }
  if (stundenziel && sk.stundenziel?.trim() && comparable(stundenziel) !== comparable(sk.stundenziel)) {
    errors.push('Das Stundenziel ist in Abschnitt 2.4 und in der Skizze unterschiedlich formuliert.');
  }
  return errors;
}

export function reviewDraft(e) {
  const checks = [];
  const check = (target, message) => checks.push({ target, message });
  if (!e.titel?.trim()) check('e-titel', 'Ergänze das Thema der Stunde.');
  if (!e.stundenfrage?.trim()) check('e-frage', 'Formuliere eine Stundenfrage.');
  if (!e.form?.reihe?.trim()) check('e-reihe', 'Ordne die Stunde in die Unterrichtsreihe ein.');
  if (!e.form?.gruppe?.trim()) check('e-gruppe', 'Ergänze die Lernvoraussetzungen der Gruppe.');
  const empty = STRIP.filter((k) => !filled(e, k) && !(k === 'refl' && filled(e, 'rtext')));
  if (empty.length) check('s-' + empty[0], `Noch offen · ${empty.map((k) => SECS[k].s).join(', ')}`);
  if (filled(e, 'skizze')) {
    for (const text of checkSketch(e.sec.skizze, e.form.dauer, e.sec.ziele)) check('s-skizze', text);
  }
  for (const k of ORDER) {
    if (!filled(e, k) || (k === 'refl' && filled(e, 'rtext'))) continue;
    const matches = secText(e, k).match(/\[[^\]\n]{2,240}\]/g);
    if (matches)
      check(
        's-' + k,
        `${SECS[k].s} · ${matches.length} ${matches.length === 1 ? 'markierte Stelle' : 'markierte Stellen'} ergänzen.`,
      );
  }
  if (!e.literatur?.trim()) check('e-literatur', 'Trage die verwendete Literatur ein.');
  if (e.notes?.trim() && !filled(e, 'rtext'))
    check('s-rtext', 'Deine Notizen sind vorhanden. Ergänze die Reflexion nach der Stunde.');
  return checks;
}

export function paintReview(e) {
  const checks = reviewDraft(e);
  const count = checks.length;
  document.querySelector('#review-label').textContent =
    `Entwurf prüfen · ${count ? count + (count === 1 ? ' Hinweis' : ' Hinweise') : 'keine offenen Hinweise'}`;
  document.querySelector('#review-list').innerHTML = checks
    .map(
      (c) =>
        `<li><button type="button" class="quiet" data-target="${c.target}">${esc(c.message)}</button></li>`,
    )
    .join('');
}
