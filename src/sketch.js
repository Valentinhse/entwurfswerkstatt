import { esc, inline } from './shared.js';
import { icon } from './icons.js';
import { checkSketch, checkTime, readGoals } from './review.js';

const columns = {
  phase: 'Phase',
  verlauf: 'Verlauf',
  sozialform: 'Sozialform',
  medien: 'Medien',
  ueberlegungen: 'Überlegungen',
  tz: 'Teilziel',
};
export function newPhase(von, bis = von + 5, phase = '') {
  return { von, bis, phase, verlauf: '', sozialform: '', medien: '', ueberlegungen: '', tz: '' };
}
export function blankSketch(e) {
  const times = [0, 5, 12, 32, 40, 45].map((n) => Math.round((n * (e.form.dauer || 45)) / 45));
  const names = ['Einstieg', 'Hinführung', 'Erarbeitung', 'Sicherung', 'Abschluss'];
  const { teilziele, stundenziel } = readGoals(e.sec.ziele);
  return {
    stundenfrage: e.stundenfrage,
    stundenziel,
    teilziele: teilziele.length ? teilziele : [{ id: 'TZ1', text: '' }],
    phasen: names.map((name, i) => newPhase(times[i], times[i + 1], name)),
    template: true,
  };
}

export function sketchHints(e) {
  const sk = e.sec.skizze;
  const time = checkTime(sk, e.form.dauer || 45);
  const errors = checkSketch(sk, e.form.dauer || 45, e.sec.ziele);
  return `${time.ok ? `<p class="ok">${icon('check')}${esc(time.m)}</p>` : ''}
     ${errors.length ? `<ul class="warnings">${errors.map((error) => `<li>${esc(error)}</li>`).join('')}</ul>` : ''}`;
}
function phaseEditor(p, i, phases) {
  return `<fieldset class="phase">
    <legend>Phase ${i + 1}</legend>
    <div class="phase-top">
      ${['von', 'bis'].map((key) => `<label>${key === 'von' ? 'Von' : 'Bis'} (Min.)<input type="number" step="1" min="0" inputmode="numeric" data-r="${i}" data-f="${key}" value="${esc(p[key])}"></label>`).join('')}
      <label>Unterrichtsphase<input data-r="${i}" data-f="phase" value="${esc(p.phase)}"></label>
      <label>Teilziele<input data-r="${i}" data-f="tz" value="${esc(p.tz)}" placeholder="z. B. TZ1, TZ2"></label>
    </div>
    <div class="row2">
      ${['verlauf', 'ueberlegungen'].map((key) => `<label>${key === 'verlauf' ? 'Verlauf und Interaktion' : 'Didaktische Überlegungen'}<textarea rows="3" data-r="${i}" data-f="${key}">${esc(p[key])}</textarea></label>`).join('')}
    </div>
    <div class="row2">
      ${['sozialform', 'medien'].map((key) => `<label>${columns[key]}<input data-r="${i}" data-f="${key}" value="${esc(p[key])}"></label>`).join('')}
    </div>
    <button type="button" class="quiet" data-act="delrow" data-r="${i}" ${phases.length === 1 ? 'disabled title="Mindestens eine Phase bleibt erhalten."' : ''} aria-label="Phase entfernen, Zeile ${i + 1}">Phase entfernen</button>
    </fieldset>`;
}
function sketchEditor(sk) {
  return `<p class="small">Zeiten in Minuten ab Stundenbeginn. Die Buchstaben L und S stehen für Lehrkraft und Schüler*innen.</p>
    <label>Stundenfrage<input data-s="stundenfrage" value="${esc(sk.stundenfrage)}"></label>
    <label>Stundenziel<textarea data-s="stundenziel" rows="2">${esc(sk.stundenziel)}</textarea></label>
    ${sk.teilziele
      .map(
        (
          goal,
          i,
        ) => `<div class="goal"><label>${esc(goal.id)}<input data-tz="${i}" value="${esc(goal.text)}"></label>
      <button type="button" class="quiet iconbtn" data-act="delgoal" data-index="${i}" aria-label="${esc(goal.id)} entfernen">${icon('x')}</button></div>`,
      )
      .join('')}
    <button type="button" data-act="addgoal">${icon('plus')}Teilziel hinzufügen</button>
    ${sk.phasen.map(phaseEditor).join('')}
    <div class="btns">
      <button type="button" data-act="addrow">${icon('plus')}Phase hinzufügen</button>
      <button type="button" class="pri" data-act="edit" data-k="skizze">Fertig</button>
    </div>`;
}
function preview(sk) {
  const rows = sk.phasen
    .map(
      (p) => `<tr><td data-l="Zeit">${esc(p.von)}–${esc(p.bis)}′</td>
   ${Object.entries(columns)
     .map(([field, label]) => `<td data-l="${label}">${inline(p[field])}</td>`)
     .join('')}</tr>`,
    )
    .join('');
  return `<p class="sf"><span class="lab">Stundenfrage</span><span data-question>${inline(sk.stundenfrage)}</span></p>
  <p><span class="lab">Stundenziel</span>${inline(sk.stundenziel)}</p>
  ${sk.teilziele?.length ? `<span class="lab small">Teilziele</span><ul class="tz">${sk.teilziele.map((t) => `<li><b>${esc(t.id)}</b> ${inline(t.text)}</li>`).join('')}</ul>` : ''}
  <div class="scroll"><table class="sk stack" aria-label="Unterrichtsverlauf"><thead><tr>
  ${['Zeit', 'Phase', 'Geplanter Verlauf und Interaktion', 'Arbeits- und Sozialform', 'Medien', 'Didaktisch-methodische Überlegungen', 'TZ'].map((x) => `<th scope="col">${x}</th>`).join('')}
  </tr></thead><tbody>${rows}</tbody></table></div>`;
}
export function skizzeHTML(sk, edit, e) {
  return `<div class="skz">${edit ? sketchEditor(sk) : preview(sk)}
    ${edit ? '' : `<button type="button" class="print-sketch" data-act="print-sketch">${icon('print')}Nur Skizze drucken</button>`}
    <div id="sk-check"  class="small" role="status">${sketchHints(e)}</div>
  </div>`;
}
export function moveSketch(e, button) {
  const sk = e.sec.skizze;
  const action = button.dataset.act;
  let focus = '';
  if (action === 'addrow') {
    const last = sk.phasen.at(-1);
    const start = Number(last?.bis) || 0;
    const end = Number(e.form.dauer);
    sk.phasen.push(newPhase(start, start < end ? Math.min(end, start + 5) : start + 5));
    focus = `[data-f="phase"][data-r="${sk.phasen.length - 1}"]`;
  } else if (action === 'delrow') {
    sk.phasen.splice(+button.dataset.r, 1);
    focus = '[data-act=addrow]';
  } else if (action === 'addgoal') {
    const numbers = sk.teilziele.map((t) => Number(t.id.replace(/\D/g, '')) || 0);
    sk.teilziele.push({ id: 'TZ' + (Math.max(0, ...numbers) + 1), text: '' });
    focus = `[data-tz="${sk.teilziele.length - 1}"]`;
  } else if (action === 'delgoal') {
    sk.teilziele.splice(+button.dataset.index, 1);
    focus = '[data-act=addgoal]';
  }
  delete sk.template;
  return focus;
}
export function updateSketch(e, t) {
  const sk = e.sec.skizze;
  if (!sk) return;
  if (t.dataset.f) {
    const p = sk.phasen[Number(t.dataset.r)];
    if (t.type === 'number') p[t.dataset.f] = t.value === '' ? '' : t.valueAsNumber;
    else p[t.dataset.f] = t.value;
  } else if (t.dataset.tz != null) {
    sk.teilziele[+t.dataset.tz].text = t.value;
  } else if (t.dataset.s) {
    sk[t.dataset.s] = t.value;
    if (t.dataset.s === 'stundenfrage') {
      document.querySelector('#e-frage').value = e.stundenfrage = t.value;
      return;
    }
  } else return;
  delete sk.template;
}
