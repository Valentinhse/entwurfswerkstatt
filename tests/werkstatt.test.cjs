const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const JSZip = require('jszip');
const url = pathToFileURL(path.resolve('index.html')).href;
let browser;
before(async () => {
  const channel = process.env.BROWSER_CHANNEL ?? (process.platform === 'win32' ? 'chrome' : undefined);
  browser = await chromium.launch({ channel: channel || undefined, headless: true });
});
after(async () => browser?.close());
async function open(t, { width = 1366, scheme = 'light', init, api } = {}) {
  const p = await browser.newPage({
    viewport: { width, height: 850 },
    colorScheme: scheme,
    reducedMotion: 'reduce',
  });
  const errors = [];
  p.setDefaultTimeout(4500);
  p.on('pageerror', (err) => errors.push(err.message));
  // Auch der SDK-Test fängt sämtliche HTTP(S)-Anfragen im Browser ab.
  await p.route(/^https?:/, async (route) => {
    if (api && new URL(route.request().url()).origin === 'https://api.anthropic.com') return api(route);
    errors.push('Unerwartete externe Anfrage ' + route.request().url());
    return route.abort();
  });
  t.after(async () => {
    await p.close();
    assert.deepEqual(errors, []);
  });
  if (init) await p.addInitScript(init);
  await p.goto(url);
  await p.evaluate(() => document.fonts.ready);
  return p;
}
async function stored(p) {
  return p.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem('uew.v1'));
  });
}
async function draft(p) {
  const data = await stored(p);
  return data.drafts[data.cur];
}
async function own(p, title = 'Unsere Zahlen', description = 'Mit Gegenständen Mengen vergleichen.') {
  await p.locator('[data-dialog="own-dialog"]:visible').first().click();
  await p.fill('#o-titel', title);
  await p.fill('#o-text', description);
  await p.click('#b-own');
  await p.waitForSelector('#e-main');
}
async function edit(p, key, value) {
  await p.click(`#s-${key} .sbtn [data-act="edit"]`);
  await p.fill(`#b-${key} textarea.edit`, value);
  await p.click(`#s-${key} .sbtn [data-act="edit"]`);
}
async function noOverflow(p) {
  const sizes = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(sizes[0] <= sizes[1] + 1, 'Zu breite Seite ' + sizes);
}
test('Eigenständige Datei mit lokalen Schriften und Illustrationen', async (t) => {
  const p = await open(t);
  const html = await fs.readFile('index.html', 'utf8');
  assert.ok(!(await p.innerText('body')).includes('\uFFFD'));
  for (const entry of await fs.readdir('src')) {
    const source = await fs.readFile(path.join('src', entry), 'utf8');
    assert.ok(!source.includes('\uFFFD'), entry + ' enthält fehlerhafte Zeichen');
  }
  assert.doesNotMatch(html, /<script[^>]+src="https:/);
  assert.equal(await p.locator('.idea').count(), 3);
  assert.deepEqual(
    await p.locator('.art img').evaluateAll((imgs) => imgs.map((img) => img.naturalWidth)),
    [900, 900, 900],
  );
  assert.ok(
    await p.evaluate(() => document.fonts.check('16px Figtree') && document.fonts.check('24px Lora')),
  );
  await p.click('#b-ideen');
  assert.ok(await p.isVisible('#keypanel'));
  await p.keyboard.press('Escape');
  await p.locator('.details').first().click();
  assert.equal(await p.locator('#idea-details .niv li').count(), 4);
  await p.keyboard.press('Escape');
  await p.locator('.pin').nth(1).click();
  await p.click('#filter-pins');
  assert.equal(await p.locator('.idea').count(), 1);
  await p.reload();
  await p.click('#filter-pins');
  assert.match(await p.innerText('.idea h3'), /warm/);
  await p.click('.pin');
  assert.match(await p.innerText('#i-list'), /Noch keine Ideen/);
  await p.click('[data-act=all]');
  assert.equal(await p.locator('.idea').count(), 3);
});
test('Alle drei Vorlagen haben lückenlose Zeitpläne für 45, 60 und 90 Minuten', async (t) => {
  const p = await open(t);
  for (const duration of [45, 60, 90])
    for (let i = 0; i < 3; i++) {
      await p.selectOption('#f-dauer', String(duration));
      await p.locator('.use').nth(i).click();
      const d = await draft(p),
        sk = d.sec.skizze;
      assert.equal(sk.phasen.length, 5);
      assert.equal(sk.teilziele.length, 3);
      assert.equal(sk.phasen.at(-1).bis, duration);
      assert.equal(await p.locator('#sk-check .warnings').count(), 0);
      assert.match(await p.innerText('#sk-check'), /Lückenloser/);
      await p.click('nav [data-v=ideen]');
    }
  await p.click('nav [data-v=gespeichert]');
  await p.waitForSelector('#g-list .saved');
  assert.equal(await p.locator('.saved').count(), 9);
});
test('Eigene Idee ohne KI, Feldänderungen, Aktualisierung, Löschen', async (t) => {
  const p = await open(t);
  await p.click('#clear-form');
  assert.equal(await p.inputValue('#f-gruppe'), '');
  await p.click('#clear-form');
  assert.match(await p.inputValue('#f-gruppe'), /Tiere/);
  await p.click('#clear-form');
  await p.selectOption('#f-fach', 'anders');
  await p.fill('#f-fachfrei', 'Textiles Gestalten');
  await p.fill('#f-anzahl', '10');
  await p.click('#b-chips');
  await p.locator('#chips button').first().click();
  await p.locator('#chips button').first().click();
  assert.equal((await p.inputValue('#f-gruppe')).match(/Talker/g).length, 1);
  await p.click('#more-f summary');
  await p.fill('#f-reihe', 'Stunde 2 von 4');
  await own(p, 'Stoffe vergleichen', 'Wolle und Leinen fühlen.');
  await p.fill('#e-frage', 'Wie fühlen sich Stoffe an?');
  await edit(
    p,
    'sach',
    '### Werkstoffe\n**Leinen** und Wolle. [Quelle ergänzen]\n<img src=x onerror=alert(1)>',
  );
  assert.equal(await p.locator('#b-sach img').count(), 0);
  assert.equal(await p.innerText('#b-sach strong'), 'Leinen');
  assert.equal(await p.locator('#b-sach mark').count(), 1);
  await p.click('#e-sources summary');
  await p.fill('#e-literatur', 'Meine geprüfte Quelle');
  await p.fill('#n-notes', 'Anonymisierte Beobachtung');
  await p.reload();
  assert.equal(await p.inputValue('#e-titel'), 'Stoffe vergleichen');
  const current = await draft(p);
  assert.equal(current.notes, 'Anonymisierte Beobachtung');
  assert.equal(current.form.reihe, 'Stunde 2 von 4');
  assert.equal(current.form.fachfrei, 'Textiles Gestalten');
  assert.equal(current.literatur, 'Meine geprüfte Quelle');
  assert.ok(current.sec.sach.includes('Leinen'));
  await p.click('nav [data-v=gespeichert]');
  await p.click('[data-open]');
  assert.equal(await p.inputValue('#e-frage'), 'Wie fühlen sich Stoffe an?');
  await p.click('nav [data-v=gespeichert]');
  await p.click('[data-del]');
  await p.click('[data-del]');
  assert.deepEqual((await stored(p)).drafts, {});
  await p.click('nav [data-v=entwurf]');
  await p.waitForSelector('#e-empty');
});
test('Skizze ohne KI anlegen, Zeiten, Teilziele und Stundenfrage live abgleichen', async (t) => {
  const p = await open(t);
  await own(p);
  assert.equal((await draft(p)).form.gruppe, '');
  await edit(
    p,
    'ziele',
    '### Stundenziel\nZwei Mengen vergleichen.\n\n### Teilziele\n- **TZ1:** Eine Unterscheidung zeigen.',
  );
  await p.click('#s-skizze .sbtn [data-act=edit]');
  assert.equal(await p.locator('.phase').count(), 5);
  assert.equal(await p.inputValue('[data-tz="0"]'), 'Eine Unterscheidung zeigen.');
  await p.fill('[data-s=stundenfrage]', 'Welche Gruppe hat mehr?');
  assert.equal(await p.inputValue('#e-frage'), 'Welche Gruppe hat mehr?');
  assert.equal(await p.inputValue('[data-s=stundenziel]'), 'Zwei Mengen vergleichen.');
  await p.fill('[data-s=stundenziel]', 'Drei Mengen vergleichen.');
  assert.match(await p.innerText('#sk-check'), /Stundenziel ist/);
  await p.fill('[data-s=stundenziel]', 'Zwei Mengen vergleichen.');
  await p.fill('[data-tz="0"]', 'Drei Gruppen bilden.');
  assert.match(await p.innerText('#sk-check'), /Wortlaut von TZ1/);
  await p.fill('[data-tz="0"]', 'Eine Unterscheidung zeigen.');
  await p.fill('[data-r="0"][data-f=bis]', '0');
  assert.match(await p.innerText('#sk-check'), /spätere Endzeit/);
  await p.fill('[data-r="0"][data-f=bis]', '8');
  assert.match(await p.innerText('#sk-check'), /Überschneidung/);
  await p.fill('[data-r="0"][data-f=bis]', '4');
  assert.match(await p.innerText('#sk-check'), /Lücke/);
  await p.fill('[data-r="0"][data-f=bis]', '5');
  assert.match(await p.innerText('#sk-check'), /Lückenlos/);
  await p.fill('[data-r="0"][data-f=tz]', 'TZ7');
  assert.match(await p.innerText('#sk-check'), /unbekannte Teilziele/);
  await p.fill('[data-r="0"][data-f=tz]', 'TZ1');
  for (let i = 0; i < 5; i++)
    await p.fill(`[data-r="${i}"][data-f=verlauf]`, 'Gegenstände zählen und sortieren.');
  assert.equal(await p.locator('#sk-check .warnings').count(), 0);
  await p.click('[data-act=addgoal]');
  await p.fill('[data-tz="1"]', 'Ein neues Ziel');
  assert.match(await p.innerText('#sk-check'), /TZ2/);
  await p.click('[data-act=addrow]');
  assert.equal(await p.locator('.phase').count(), 6);
  await p.locator('[data-act=delrow]').last().click();
  await p.locator('[data-act=delrow]').last().click();
  await p.click('#s-skizze .sbtn [data-act=edit]');
  await p.fill('#e-frage', 'Wo sind mehr?');
  assert.equal(await p.innerText('[data-question]'), 'Wo sind mehr?');
  assert.equal((await draft(p)).sec.skizze.stundenfrage, 'Wo sind mehr?');
  await p.click('#review-label');
  await p.click('[data-target=e-reihe]');
  assert.ok(await p.isVisible('#e-reihe'));
  await p.fill('#e-reihe', 'Mengen');
  assert.equal(await p.locator('[data-target=e-reihe]').count(), 0);
});
test('DOCX und Druck enthalten nur beabsichtigte Inhalte und keine Notizen', async (t) => {
  const p = await open(t);
  await p.locator('.use').first().click();
  await p.click('#e-cover summary');
  await p.fill('#d-name', 'Mustername');
  await p.click('#e-conditions summary');
  await p.fill('#e-reihe', 'Reihe mit drei Stunden');
  await p.click('#e-sources summary');
  await p.fill('#e-literatur', 'Literatur zu Wintervögeln');
  await p.fill('#n-notes', 'Interne Notiz');
  await edit(p, 'rtext', 'Eigene Reflexion');
  const wait = p.waitForEvent('download');
  await p.click('#b-docx');
  const file = await wait;
  assert.ok(file.suggestedFilename().endsWith('.docx'));
  const zip = await JSZip.loadAsync(await fs.readFile(await file.path()));
  const xml = await zip.file('word/document.xml').async('string');
  assert.match(xml, /w:orient="landscape"/);
  assert.match(xml, /w:tblHeader/);
  assert.equal((xml.match(/<w:tr>/g) || []).length, 6);
  assert.match(xml, /Mustername/);
  assert.match(xml, /Reihe mit drei Stunden/);
  assert.match(xml, /Literatur zu Wintervögeln/);
  assert.match(xml, /Eigene Reflexion/);
  assert.doesNotMatch(xml, /Interne Notiz|Gropengießer|Beobachtungsschwerpunkte/);
  const print = await p.evaluate(() => {
    window.dispatchEvent(new Event('beforeprint'));
    return document.querySelector('#print-only').textContent;
  });
  assert.match(print, /Eigene Reflexion/);
  assert.doesNotMatch(print, /Interne Notiz|Gropengießer/);
  assert.ok((await p.pdf({ preferCSSPageSize: true })).byteLength > 10000);
});
test('Verschiedene Bildschirmbreiten und dunkler Modus', async (t) => {
  const p = await open(t, { scheme: 'dark', width: 390 });
  assert.equal(await p.isVisible('#form-fields'), false);
  await p.click('#toggle-form');
  assert.ok(await p.isVisible('#f-gruppe'));
  for (const width of [
    320, 360, 375, 390, 430, 480, 545, 690, 768, 850, 860, 1024, 1150, 1170, 1280, 1440,
  ]) {
    await p.setViewportSize({ width, height: 844 });
    await noOverflow(p);
  }
  await p.locator('.use').first().click();
  for (const width of [320, 375, 390, 540, 601, 768, 1024, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    await noOverflow(p);
  }
  await p.setViewportSize({ width: 360, height: 800 });
  await p.click('#s-skizze .sbtn [data-act=edit]');
  await noOverflow(p);
  await p.click('nav [data-v=gespeichert]');
  await noOverflow(p);
});

// Die Tests verwenden ausschließlich fingierte Antworten, auch bei der SDK-Integration.
const skizze = {
  stundenfrage: 'Vorschlag für eine Frage?',
  stundenziel: 'Eine Menge passend zuordnen.',
  teilziele: [{ id: 'TZ1', text: 'Zwei Mengen vergleichen.' }],
  phasen: [
    {
      von: 0,
      bis: 45,
      phase: 'Vergleich',
      verlauf: 'L: Zeige auf die größere Menge.\nS: Wählen eine Gruppe.',
      medien: 'Steine',
      sozialform: 'Partnerarbeit',
      ueberlegungen: 'Mit zwei kleinen Mengen beginnen.',
      tz: 'TZ1',
    },
  ],
};
function stream(text, model, stop = 'end_turn') {
  const events = [
    {
      type: 'message_start',
      message: {
        id: 'msg_test',
        type: 'message',
        role: 'assistant',
        content: [],
        model,
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 100, output_tokens: 1 },
      },
    },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    ...[text.slice(0, 21), text.slice(21)].map((part) => ({
      type: 'content_block_delta',
      index: 0,
      delta: { type: 'text_delta', text: part },
    })),
    { type: 'content_block_stop', index: 0 },
    {
      type: 'message_delta',
      delta: { stop_reason: stop, stop_sequence: null },
      usage: { output_tokens: 100 },
    },
    { type: 'message_stop' },
  ];
  return events
    .map((event) => 'event: ' + event.type + '\ndata: ' + JSON.stringify(event) + '\n\n')
    .join('');
}
test('Offizielles Claude-SDK mit lokal simuliertem Stream, Modellauswahl und Datenschutz', async (t) => {
  const requests = [];
  const p = await open(t, {
    api: async (route) => {
      const req = route.request();
      const model = 'claude-sonnet-5-5';
      if (req.method() === 'GET')
        return route.fulfill({ json: { id: model, type: 'model', display_name: 'Sonnet 5.5' } });
      if (req.method() !== 'POST') return route.abort();
      const body = req.postDataJSON();
      requests.push(body);
      const prompt = body.messages[0].content;
      const text = prompt.includes('6 verschiedene')
        ? Array.from({ length: 6 }, (_, i) =>
            JSON.stringify({
              titel: 'Idee ' + (i + 1),
              ablauf: 'Dinge vergleichen.',
              zugang: 'Sortieren',
              stundenfrage: 'Welche Menge ist größer?',
            }),
          ).join('\n')
        : prompt.includes('Erstelle die Unterrichtsskizze')
          ? JSON.stringify(skizze)
          : '### Vorerfahrungen\nDie Gruppe vergleicht Mengen. [Quelle ergänzen]';
      return route.fulfill({
        status: 200,
        contentType: 'text/event-stream; charset=utf-8',
        body: stream(text, model),
      });
    },
  });
  await p.click('#b-key');
  await p.check('input[value=claude-sonnet-5-5]');
  await p.fill('#k-key', 'test-schluessel-nur-lokal');
  await p.click('#b-ksave');
  await p.waitForFunction(() => document.querySelector('#k-status').textContent.includes('Verbunden'));
  assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('test-schluessel'));
  await p.click('#k-done');
  await p.click('#clear-form');
  await p.selectOption('#f-fach', 'Mathematik');
  await p.fill('#f-thema', 'Mengen');
  await p.click('#more-f summary');
  await p.fill('#f-reihe', 'Zweiter Teil der Reihe');
  await p.click('#b-ideen');
  await p.waitForSelector('#i-list .idea:nth-of-type(6)');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].model, 'claude-sonnet-5-5');
  assert.match(requests[0].messages[0].content, /Zweiter Teil der Reihe/);
  await p.locator('.use').first().click();
  assert.equal(requests.length, 1, 'Entwurf anlegen darf noch keine weiteren KI-Aufrufe auslösen');
  await p.click('#e-cover summary');
  await p.fill('#d-schule', 'SchuleVertraulich');
  await p.click('#e-sources summary');
  await p.fill('#e-literatur', 'LiteraturVertraulich');
  await p.fill('#n-notes', 'NotizenVertraulich');
  await p.click('#b-all');
  await p.waitForFunction(() => document.querySelectorAll('#strip li.done').length === 7);
  assert.equal(requests.length, 8);
  assert.ok(requests.every((b) => b.stream === true && b.model === 'claude-sonnet-5-5'));
  for (const body of requests) {
    const text = body.messages[0].content;
    assert.doesNotMatch(
      text,
      /SchuleVertraulich|LiteraturVertraulich|NotizenVertraulich|test-schluessel/,
    );
    assert.match(text, /Fach: Mathematik/);
    assert.doesNotMatch(text, /Basiskonzepten der Biologie|biologiespezifischen Dimensionen/);
  }
  assert.equal((await draft(p)).sec.skizze.stundenfrage, 'Welche Menge ist größer?');
  assert.equal(await p.locator('#b-skizze table tbody tr').count(), 1);
  assert.equal((await p.evaluate(() => JSON.parse(localStorage.getItem('uew.usage')))).n, 8);
  await p.click('#b-key');
  await p.click('#b-kdel');
  await p.click('#k-done');
  assert.match(await p.innerText('#b-key'), /KI einrichten/);
});
function mockClaude() {
  window.calls = [];
  window.mockMode = 'ok';
  const sample = async (prompt, opts) => {
    window.calls.push(prompt);
    const text = '### Vorschlag\nNeu formulierter Text';
    opts.onText?.({ delta: text, text });
    if (window.mockMode === 'pending') {
      return new Promise((resolve, reject) => {
        opts.signal.addEventListener('abort', () => reject({ code: 'cancelled' }), { once: true });
      });
    }
    if (window.mockMode === 'error') throw { code: 'network' };
    if (window.mockMode === 'array')
      return {
        text: JSON.stringify([
          { titel: 'Eins', ablauf: 'Ablauf A' },
          { titel: 'Zwei', ablauf: 'Ablauf B' },
        ]),
      };
    return { text, truncated: window.mockMode === 'truncated' };
  };
  sample.json = async () => ({ phasen: [] });
  window.claude = { use: async (name) => (name === 'sample' ? sample : null) };
}
test('Stopp, gekürzte Antworten und Fehler schützen die eigene Textfassung', async (t) => {
  const p = await open(t, { init: mockClaude });
  await own(p);
  await edit(p, 'sach', 'Mein eigener Text');
  for (const mode of ['pending', 'truncated', 'error', 'ok']) {
    await p.evaluate((m) => (window.mockMode = m), mode);
    await p.click('#s-sach [data-act=revopen]');
    await p.fill('#r-sach', 'Bitte kürzer.');
    await p.click('#s-sach [data-act=rev]');
    if (mode === 'pending') {
      await p.waitForSelector('#b-sach .caret');
      assert.equal((await draft(p)).sec.sach, 'Mein eigener Text');
      await p.click('#b-stop');
    }
    await p.waitForSelector('#s-sach [data-act=revopen]');
    if (mode !== 'ok') assert.equal((await draft(p)).sec.sach, 'Mein eigener Text');
    else assert.match((await draft(p)).sec.sach, /Neu formulierter/);
  }
  await p.click('#s-sach [data-act=undo]');
  assert.equal((await draft(p)).sec.sach, 'Mein eigener Text');
  assert.equal(await p.isVisible('#s-sach [data-act=undo]'), false);
  const n = await p.evaluate(() => window.calls.length);
  await p.click('#s-rtext .sbtn [data-act=gen]');
  await p.waitForSelector('#b-rtext .err');
  assert.equal(await p.evaluate(() => window.calls.length), n);
  await p.fill('#n-notes', 'Echte Beobachtung');
  await p.click('#s-rtext .sbtn [data-act=gen]');
  await p.waitForSelector('#b-rtext h3');
  assert.match(await p.evaluate(() => window.calls.at(-1)), /Echte Beobachtung/);
});
test('Fehler bei der Ideensuche bewahren Beispiele und gespeicherte Favoriten', async (t) => {
  const p = await open(t, { init: mockClaude });
  await p.locator('.pin').last().click();
  await p.evaluate(() => (window.mockMode = 'error'));
  await p.click('#b-ideen');
  await p.waitForSelector('#i-status.bad');
  assert.equal(await p.locator('.idea').count(), 3);
  assert.equal(await p.locator('.pin[aria-pressed=true]').count(), 1);
  await p.evaluate(() => (window.mockMode = 'array'));
  await p.click('#b-ideen');
  await p.waitForSelector('#i-list .idea:not(.ex)');
  assert.equal(await p.locator('.idea').count(), 3);
  await p.click('#filter-pins');
  assert.match(await p.innerText('.idea h3'), /Futterhaus/);
  await p.click('#filter-all');
  await p.click('#b-examples');
  assert.equal(await p.locator('.idea.ex').count(), 3);
  assert.equal(await p.locator('.idea:not(.ex)').count(), 2);
  assert.equal(await p.locator('.pin[aria-pressed=true]').count(), 1);
});
test('Löschen während der Generierung erzeugt kein neues Exemplar', async (t) => {
  const p = await open(t, { init: mockClaude });
  await p.evaluate(() => (window.mockMode = 'pending'));
  await own(p);
  await p.click('#b-all');
  await p.waitForSelector('#b-sach .caret');
  await p.click('nav [data-v=gespeichert]');
  await p.click('[data-del]');
  await p.click('[data-del]');
  await p.waitForSelector('#g-list .ghost');
  assert.deepEqual((await stored(p)).drafts, {});
  await p.reload();
  assert.equal(await p.locator('.saved').count(), 0);
});

test('Übernahme alter Entwürfe und Favoriten ohne automatischen Zugriff auf den alten Schlüssel', async (t) => {
  const p = await open(t, {
    init: () => {
      const form = {
        fach: 'BNT',
        stufe: 'Hauptstufe',
        thema: 'Wald',
        dauer: '60',
        tier: 'complex',
        anzahl: '11',
      };
      const alt = {
        id: 'ealt',
        created: 123,
        updated: 123,
        titel: 'Lebensraum Wald',
        form,
        idee: { titel: 'Wald', ablauf: 'Blätter vergleichen.' },
        deck: { klasse: '5a' },
        sec: { sach: 'Meine frühere Fassung' },
        notes: 'Beobachtungen im Wald',
      };
      const ideas = [
        { ex: 1, titel: 'Futter-Detektive: Was fressen Vögel im Winter?', pin: true },
        { ex: 1, titel: 'Warum frieren Vögel nicht?' },
        { ex: 1, titel: 'Wer kommt ans Futterhaus?' },
        { titel: 'Eigene Entdeckung', ablauf: 'Lupen verteilen.', pin: true },
      ];
      localStorage.setItem('uew.v1', JSON.stringify({ form, ideas, drafts: { ealt: alt } }));
      localStorage.setItem('uew.apikey', 'alter-testschluessel');
    },
  });
  assert.equal(await p.inputValue('#f-thema'), 'Wald');
  await p.click('#filter-pins');
  assert.equal(await p.locator('.idea').count(), 2);
  await p.click('#b-ideen');
  assert.match(await p.innerText('#k-info'), /alten Version/);
  assert.equal(await p.inputValue('#k-key'), '');
  await p.click('#b-kdel');
  await p.click('#k-done');
  assert.equal(await p.evaluate(() => localStorage.getItem('uew.apikey')), null);
  await p.click('nav [data-v=gespeichert]');
  await p.click('[data-open]');
  assert.equal(await p.inputValue('#e-titel'), 'Lebensraum Wald');
  assert.equal(await p.inputValue('#e-dauer'), '60');
  assert.equal(await p.inputValue('#n-notes'), 'Beobachtungen im Wald');
  assert.equal(await p.inputValue('#d-klasse'), '5a');
  assert.match(await p.innerText('#b-sach'), /frühere Fassung/);
  await p.fill('#e-frage', 'Welche Blätter finden wir?');
  assert.equal((await draft(p)).sec.sach, 'Meine frühere Fassung');
});

test('Blockierter Browserspeicher zeigt eine Warnung und lässt den Word-Export zu', async (t) => {
  const p = await open(t, {
    init: () => {
      Storage.prototype.setItem = () => {
        throw new DOMException('Kein Platz', 'QuotaExceededError');
      };
    },
  });
  await own(p);
  await p.fill('#e-frage', 'Welche Menge ist größer?');
  await p.waitForSelector('#storage-warning');
  assert.match(await p.innerText('#storage-warning'), /Word-Datei/);
  assert.match(await p.innerText('#save-state'), /fehlgeschlagen/);
  const download = p.waitForEvent('download');
  await p.click('#b-docx');
  const zip = await JSZip.loadAsync(await fs.readFile(await (await download).path()));
  assert.match(await zip.file('word/document.xml').async('string'), /Welche Menge ist größer/);
});

test('Skizzen sind einzeln auf A4 druckbar. Der Gesamtdruck und die Zwischenablage bleiben vollständig.', async (t) => {
  const p = await open(t, {
    init: () => {
      window.print = () => window.dispatchEvent(new Event('beforeprint'));
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          write: async ([item]) => {
            window.exported = {};
            for (const type of item.types)
              window.exported[type] = await (await item.getType(type)).text();
          },
        },
      });
    },
  });
  for (let i = 0; i < 3; i++) {
    await p.locator('.use').nth(i).click();
    await p.click('#e-cover summary');
    await p.fill('#d-name', 'Privater Name');
    await p.fill('#n-notes', 'Nicht drucken');
    await p.click('#b-to-sketch');
    await p.click('[data-act=print-sketch]');
    const print = await p.textContent('#print-only');
    assert.match(print, /Stundenziel/);
    assert.doesNotMatch(print, /Privater Name|Ausführlicher Unterrichtsentwurf|Nicht drucken/);
    const pdf = await p.pdf({ printBackground: true, preferCSSPageSize: true });
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length, 1);
    assert.match(pdf.toString('latin1'), /\/MediaBox\s*\[0 0 84\d[.\d]* 59\d[.\d]*\]/);
    await p.click('#b-print');
    assert.match(await p.textContent('#print-only'), /Privater Name/);
    await p.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await p.click('#b-copy');
    await p.waitForFunction(() => window.exported?.['text/plain'] && window.exported?.['text/html']);
    const copy = await p.evaluate(() => {
      const data = window.exported;
      delete window.exported;
      return data;
    });
    assert.match(copy['text/html'], /<table /);
    assert.match(copy['text/plain'], /Privater Name/);
    assert.doesNotMatch(JSON.stringify(copy), /Nicht drucken/);
    await p.click('nav [data-v=ideen]');
  }
});

test('Automatisierte Barrierefreiheitsprüfung der wichtigsten Ansichten mit axe', async (t) => {
  const p = await open(t);
  await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  async function check(view) {
    const issues = await p.evaluate(async () => {
      const { violations } = await axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
      });
      return violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target[0])]);
    });
    assert.deepEqual(issues, [], view + ' ' + JSON.stringify(issues));
  }
  await check('Ideen');
  for (const name of [
    '.details',
    '#b-key',
    '[data-dialog="own-dialog"]:visible',
    '[data-dialog="help"]',
  ]) {
    await p.locator(name).first().click();
    await check(name);
    await p.keyboard.press('Escape');
  }
  await p.locator('.use').first().click();
  await check('Entwurf');
  await p.click('#s-skizze .sbtn [data-act=edit]');
  await check('Skizze bearbeiten');
  await p.click('nav [data-v=gespeichert]');
  await p.waitForSelector('.saved');
  await check('Gespeichert');
  await p.emulateMedia({ colorScheme: 'dark' });
  await p.setViewportSize({ width: 360, height: 800 });
  await p.click('nav [data-v=ideen]');
  await p.waitForSelector('#toggle-form');
  await check('Mobil, dunkel');
  await p.click('#toggle-form');
  await check('Mobil, ausgeklappt');
});

test('Optionale Kontosynchronisierung berücksichtigt neuere lokale Fassungen und zwischenzeitliches Löschen', async (t) => {
  const p = await open(t, {
    init: () => {
      const draft = (id, titel, updated) => ({
        id,
        titel,
        updated,
        created: 1,
        form: { fach: 'Kunst', dauer: '45' },
        idee: {},
        deck: {},
        sec: { sach: titel },
      });
      const drafts = {
        first: draft('first', 'Lokal aktuell', 20),
        second: draft('second', 'Lokal veraltet', 10),
        remove: draft('remove', 'Zu entfernen', 5),
      };
      localStorage.setItem('uew.v1', JSON.stringify({ drafts }));
      const server = [
        draft('first', 'Server veraltet', 10),
        draft('second', 'Server aktuell', 20),
        draft('remove', 'Zu entfernen', 5),
      ];
      window.writes = [];
      const col = {
        get: () =>
          new Promise((resolve) => {
            window.finishRead = () => resolve({ docs: server.map((d) => ({ data: () => d })) });
          }),
        doc: (id) => ({
          set: (data) => window.writes.push(['set', id, data.titel]),
          delete: () => window.writes.push(['delete', id]),
        }),
      };
      window.claude = {
        use: (name) => ({ db: { collection: () => col }, user: { id: () => 'dummy' } })[name],
      };
    },
  });
  await p.waitForFunction(() => window.finishRead != null);
  await p.click('nav [data-v=gespeichert]');
  await p.click('[data-del=remove]');
  await p.click('[data-del=remove]');
  await p.evaluate(() => window.finishRead());
  await p.waitForFunction(() => window.writes.length >= 2);
  const local = (await stored(p)).drafts;
  assert.equal(local.first.titel, 'Lokal aktuell');
  assert.equal(local.second.titel, 'Server aktuell');
  assert.equal(local.remove, undefined);
  assert.deepEqual(await p.evaluate(() => window.writes), [
    ['delete', 'remove'],
    ['set', 'first', 'Lokal aktuell'],
  ]);
  assert.equal(await p.locator('.saved').count(), 2);
});
