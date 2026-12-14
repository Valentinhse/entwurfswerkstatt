import * as docx from 'docx';
import { $, esc, fachName, toast, filled, md, inline } from './shared.js';
import { SECS } from './planning.js';
let DL;
function blocks(e) {
  const f = e.form || {},
    d = e.deck || {},
    B = [];
  B.push({ t: 'title', x: 'Ausführlicher Unterrichtsentwurf' });
  B.push({
    t: 'kv',
    rows: [
      ['Thema', e.titel],
      ['Stundenfrage', e.stundenfrage],
      ['Fach', fachName(f)],
      ['Stufe / Klasse', [f.stufe, d.klasse].filter(Boolean).join(', ')],
      ['Dauer', (f.dauer || 45) + ' Minuten'],
      ['Datum', d.datum],
      ['Name', d.name],
      ['Schule', d.schule],
      ['Ausbildungslehrkraft', d.mentor],
      ['Dozent*in', d.dozent],
    ].filter((r) => r[1]),
  });
  if (f.reihe?.trim())
    B.push({ t: 'h2', x: 'Einordnung in die Unterrichtsreihe' }, { t: 'md', x: f.reihe });
  if (e.idee?.ablauf?.trim())
    B.push({ t: 'h2', x: 'Kurzbeschreibung der Stunde' }, { t: 'md', x: e.idee.ablauf });
  const sec = (k, lvl, brk) => {
    if (!filled(e, k)) return;
    B.push({ t: lvl, x: SECS[k].n + ' ' + SECS[k].t, brk, land: k === 'skizze' });
    B.push(k === 'skizze' ? { t: 'skizze', sk: e.sec.skizze } : { t: 'md', x: e.sec[k] });
  };
  sec('sach', 'h1', true);
  if (['fk', 'lp', 'ds', 'ziele'].some((k) => filled(e, k)))
    B.push({ t: 'h1', x: '2) Didaktische Rekonstruktion' });
  sec('fk', 'h2');
  sec('lp', 'h2');
  sec('ds', 'h2');
  sec('ziele', 'h2');
  sec('skizze', 'h1');
  if (filled(e, 'rtext')) {
    B.push({ t: 'h1', x: '4) Reflexion' });
    B.push({ t: 'md', x: e.sec.rtext });
  } else if (filled(e, 'refl')) {
    B.push({ t: 'h1', x: '4) Reflexion – Beobachtungsschwerpunkte' });
    B.push({ t: 'md', x: e.sec.refl });
  }
  if (e.literatur?.trim()) B.push({ t: 'h1', x: 'Literatur' }, { t: 'md', x: e.literatur });
  return B;
}
const SKH = [
  'Zeit',
  'Phase',
  'Geplanter Verlauf / L-S-Interaktion',
  'Arbeits- und Sozialform',
  'Medien',
  'Didaktisch-methodische Überlegungen',
  'TZ',
];
const skRow = (p) => [
  p.von + '–' + p.bis + '′',
  p.phase,
  p.verlauf,
  p.sozialform,
  p.medien,
  p.ueberlegungen,
  p.tz,
];
function exportMarkup(e, sketchOnly = false) {
  const h = [];
  const compact = [
    { t: 'h1', x: e.titel || 'Unterrichtsskizze', land: true },
    {
      t: 'kv',
      rows: [
        ['Fach', fachName(e.form)],
        ['Dauer', e.form.dauer + ' Minuten'],
        ['Datum', e.deck?.datum],
      ].filter((row) => row[1]),
    },
    { t: 'skizze', sk: e.sec.skizze },
  ];
  for (const b of sketchOnly ? compact : blocks(e)) {
    if (b.t === 'title') h.push(`<h1>${esc(b.x)}</h1>`);
    else if (b.t === 'kv')
      h.push('<p>' + b.rows.map(([k, v]) => `<b>${esc(k)}:</b> ${esc(v)}`).join('<br>') + '</p>');
    else if (b.t === 'h1')
      h.push(
        `${b.land ? '<section class="landscape">' : ''}<h1${b.brk ? ' class="break"' : ''}>${esc(b.x)}</h1>`,
      );
    else if (b.t === 'h2') h.push(`<h2>${esc(b.x)}</h2>`);
    else if (b.t === 'md') h.push(md(b.x));
    else if (b.t === 'skizze') {
      const sk = b.sk;
      h.push(
        `<p><b>Stundenfrage:</b> ${inline(sk.stundenfrage)}</p><p><b>Stundenziel:</b> ${inline(sk.stundenziel)}</p>`,
      );
      if (sk.teilziele.length)
        h.push(
          '<ul>' +
            sk.teilziele.map((t) => `<li><b>${esc(t.id)}:</b> ${inline(t.text)}</li>`).join('') +
            '</ul>',
        );
      const td = 'style="border:1px solid #777;padding:4px;vertical-align:top;font-size:9.5pt"';
      h.push(
        `<table style="border-collapse:collapse;width:100%"><thead><tr>${SKH.map((x) => `<th ${td.replace('vertical-align:top', 'background:#dce9e0;text-align:left')}>${esc(x)}</th>`).join('')}</tr></thead><tbody>${sk.phasen
          .map(
            (p) =>
              '<tr>' +
              skRow(p)
                .map((x) => `<td ${td}>${inline(x).replace(/\n/g, '<br>')}</td>`)
                .join('') +
              '</tr>',
          )
          .join('')}</tbody></table></section>`,
      );
    }
  }
  return h.join('\n');
}
let sketchOnly = false;
function printDraft(e, onlySketch = false) {
  if (!e) return;
  sketchOnly = onlySketch;
  window.print();
}
export function preparePrint(e) {
  $('#print-only').innerHTML = e ? exportMarkup(e, sketchOnly && filled(e, 'skizze')) : '';
  if (!e) sketchOnly = false;
}

function exportHTML(e) {
  return `<html><head><meta charset="utf-8"></head><body style="font-family:Calibri,Arial,sans-serif;font-size:11pt">${exportMarkup(e)}</body></html>`;
}
function exportText(e) {
  const out = [];
  for (const b of blocks(e)) {
    if (b.t === 'title' || b.t === 'h1' || b.t === 'h2') out.push('\n' + b.x.toUpperCase() + '\n');
    else if (b.t === 'kv') out.push(b.rows.map(([k, v]) => k + ': ' + v).join('\n'));
    else if (b.t === 'md')
      out.push(
        String(b.x)
          .replace(/^#{1,4}\s+/gm, '')
          .replace(/\*\*/g, ''),
      );
    else if (b.t === 'skizze') {
      const sk = b.sk;
      out.push(
        'Stundenfrage: ' +
          sk.stundenfrage +
          '\nStundenziel: ' +
          sk.stundenziel +
          '\n' +
          sk.teilziele.map((t) => t.id + ': ' + t.text).join('\n') +
          '\n\n' +
          SKH.join('\t') +
          '\n' +
          sk.phasen
            .map((p) =>
              skRow(p)
                .map((x) => String(x).replace(/\n/g, ' / '))
                .join('\t'),
            )
            .join('\n'),
      );
    }
  }
  return out.join('\n').trim();
}
async function copyWord(e) {
  if (!e) return;
  const html = exportHTML(e),
    txt = exportText(e);
  try {
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([txt], { type: 'text/plain' }),
        }),
      ]);
    } else await navigator.clipboard.writeText(txt);
    toast(
      matchMedia('(pointer:coarse)').matches
        ? 'Kopiert – jetzt einfügen, z. B. in Word oder eine Mail.'
        : 'Kopiert – in Word mit Strg+V einfügen.',
    );
  } catch (x) {
    try {
      await navigator.clipboard.writeText(txt);
      toast('Als reiner Text kopiert.');
    } catch (y) {
      toast('Der Browser hat das Kopieren blockiert.');
    }
  }
}
async function makeDocx(e) {
  const D = docx;
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
    Table,
    TableRow,
    TableCell,
    WidthType,
    PageOrientation,
    ShadingType,
  } = D;
  const runs = (s, o = {}) => {
    const out = [],
      re = /(\*\*[^*]+?\*\*|\[[^\]]{2,240}\])/g;
    s = String(s ?? '');
    let i = 0,
      m;
    while ((m = re.exec(s))) {
      if (m.index > i) out.push(new TextRun({ ...o, text: s.slice(i, m.index) }));
      const t = m[0];
      out.push(
        t.startsWith('**')
          ? new TextRun({ ...o, text: t.slice(2, -2), bold: true })
          : new TextRun({ ...o, text: t, highlight: 'yellow' }),
      );
      i = m.index + t.length;
    }
    if (i < s.length) out.push(new TextRun({ ...o, text: s.slice(i) }));
    return out;
  };
  const mdP = (t) => {
    const out = [];
    for (const raw of String(t || '').split('\n')) {
      const l = raw.trim();
      let m;
      if (!l || /^(-{3,}|\*{3,})$/.test(l)) continue;
      if ((m = l.match(/^#{1,4}\s+(.*)/)))
        out.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: runs(m[1]) }));
      else if ((m = l.match(/^[-•*]\s+(.*)/)))
        out.push(new Paragraph({ bullet: { level: 0 }, children: runs(m[1]) }));
      else out.push(new Paragraph({ style: 'Normal', children: runs(l) }));
    }
    return out;
  };
  // A4 in Zwanzigstelpunkten. Die Skizze nutzt die gesamte Breite im Querformat.
  const available = 16838 - 2 * 850;
  const widths = [7, 12, 30, 12, 12, 21, 6].map((w) => Math.floor((available * w) / 100));
  widths[2] += available - widths.reduce((sum, w) => sum + w, 0);
  const border = { style: D.BorderStyle.SINGLE, size: 4, color: 'D3DCD6' };
  const cell = (t, w, head) =>
    new TableCell({
      width: { size: w, type: WidthType.DXA },
      margins: { top: 65, bottom: 65, left: 90, right: 90 },
      shading: head ? { type: ShadingType.CLEAR, color: 'auto', fill: 'DFEBE3' } : undefined,
      children: String(t ?? '')
        .split('\n')
        .map(
          (x) =>
            new Paragraph({
              style: 'Normal',
              keepNext: !!head,
              spacing: { before: 0, after: 20, line: 240 },
              children: runs(x, { size: 19, bold: !!head }),
            }),
        ),
    });
  const secs = [];
  let cur = [];
  const flush = (land) => {
    if (!cur.length) return;
    const edge = land ? 850 : 1247;
    const page = {
      size: {
        width: 11906,
        height: 16838,
        orientation: land ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
      },
      margin: { top: edge, bottom: edge, left: edge, right: edge, header: 425, footer: 425 },
    };
    secs.push({ properties: { page }, children: cur });
    cur = [];
  };
  for (const b of blocks(e)) {
    if (b.t === 'title')
      cur.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(b.x)] }));
    else if (b.t === 'kv')
      for (const [k, v] of b.rows)
        cur.push(
          new Paragraph({
            style: 'Normal',
            spacing: { after: 80 },
            children: [new TextRun({ text: k + ': ', bold: true }), new TextRun(String(v))],
          }),
        );
    else if (b.t === 'h1') {
      if (b.land) flush(false);
      cur.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          pageBreakBefore: !!b.brk,
          children: runs(b.x),
        }),
      );
    } else if (b.t === 'h2')
      cur.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: runs(b.x) }));
    else if (b.t === 'md') cur.push(...mdP(b.x));
    else if (b.t === 'skizze') {
      const sk = b.sk;
      cur.push(
        new Paragraph({
          style: 'Normal',
          children: [new TextRun({ text: 'Stundenfrage: ', bold: true }), ...runs(sk.stundenfrage)],
        }),
      );
      cur.push(
        new Paragraph({
          style: 'Normal',
          children: [new TextRun({ text: 'Stundenziel: ', bold: true }), ...runs(sk.stundenziel)],
        }),
      );
      for (const t of sk.teilziele)
        cur.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: t.id + ': ', bold: true }), ...runs(t.text)],
          }),
        );
      cur.push(
        new Table({
          width: { size: available, type: WidthType.DXA },
          columnWidths: widths,
          layout: D.TableLayoutType.FIXED,
          borders: {
            top: border,
            bottom: border,
            left: border,
            right: border,
            insideHorizontal: border,
            insideVertical: border,
          },
          rows: [
            new TableRow({ tableHeader: true, children: SKH.map((x, i) => cell(x, widths[i], true)) }),
            ...sk.phasen.map(
              (p) =>
                new TableRow({ cantSplit: true, children: skRow(p).map((x, i) => cell(x, widths[i])) }),
            ),
          ],
        }),
      );
      flush(true);
    }
  }
  flush(false);
  const heading = (size) => ({
    run: { font: 'Calibri', color: '173E30', size, bold: true },
    paragraph: { keepNext: true, keepLines: true, spacing: { before: 240, after: 120 } },
  });
  const doc = new Document({
    creator: 'Entwurfswerkstatt',
    title: e.titel || 'Unterrichtsentwurf',
    styles: {
      paragraphStyles: [
        {
          id: 'Normal',
          name: 'Normal',
          default: true,
          quickFormat: true,
          run: { font: 'Calibri', size: 22, color: '191F1C' },
          paragraph: { spacing: { line: 280, after: 120 }, widowControl: true },
        },
      ],
      default: {
        document: {
          run: { font: 'Calibri', size: 22, language: { value: 'de-DE' } },
          paragraph: { spacing: { line: 280, after: 120 }, widowControl: true },
        },
        title: heading(38),
        heading1: heading(32),
        heading2: heading(27),
        heading3: heading(24),
      },
    },
    sections: secs,
  });
  return Packer.toBlob(doc);
}
async function saveDocx(e) {
  if (!e) return;
  if (!DL && window.claude?.use)
    DL = await Promise.resolve()
      .then(() => window.claude.use('downloads'))
      .catch(() => null);
  if (!DL && !window.claude)
    DL = {
      save: async ({ filename, data }) => {
        const u = URL.createObjectURL(data),
          a = document.createElement('a');
        a.href = u;
        a.download = filename;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 4000);
      },
    };
  if (!DL) {
    toast('Speichern geht hier nicht – nutze „Kopieren“.');
    return;
  }
  const b = $('#b-docx'),
    lab = b.innerHTML;
  b.disabled = true;
  b.textContent = 'Wird erstellt …';
  try {
    const blob = await makeDocx(e);
    const name =
      ('Unterrichtsentwurf – ' + (e.titel || 'Entwurf').trim().replace(/\s+/g, ' '))
        .replace(/[\\/:*?"<>|]+/g, ' ')
        .slice(0, 120) + '.docx';
    await DL.save({ filename: name, data: blob });
    toast('Word-Datei gespeichert.');
  } catch (x) {
    const c = x && x.code;
    if (c === 'declined') toast('Speichern abgebrochen.');
    else if (c === 'unavailable' || c === 'host_unavailable' || c === 'not_granted') {
      DL = null;
      b.hidden = true;
      toast('Speichern geht hier nicht – nutze „Kopieren“.');
    } else toast('Die Word-Datei konnte nicht erstellt werden. Nutze „Kopieren“.');
  } finally {
    b.disabled = false;
    b.innerHTML = lab;
  }
}

export { copyWord, saveDocx, printDraft };
