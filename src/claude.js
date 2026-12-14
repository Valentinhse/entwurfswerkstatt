import Anthropic from '@anthropic-ai/sdk';
import { $, esc } from './shared.js';
let SP = null;
/* Auf claude.ai schreibt Claude über das Konto der Person, die die Seite nutzt.
   Als Datei auf dem eigenen Rechner (kein window.claude) über die Claude-API mit eigenem Key. */
const LOCAL = !window.claude;
const getSample = () => {
  if (LOCAL) return Promise.resolve(apiKey() ? apiSample : null);
  if (!window.claude.use) return Promise.resolve(null);
  return (
    SP ||
    (SP = Promise.resolve()
      .then(() => window.claude.use('sample'))
      .catch(() => {
        SP = null;
        return null;
      }))
  );
};
// Standardpreise in US-Dollar pro Mio. Eingabe- und Ausgabetokens.
// https://platform.claude.com/docs/en/models/overview
const MODELS = [
  { id: 'claude-opus-5-5', n: 'Opus 5.5', pin: 4, pout: 20 },
  { id: 'claude-sonnet-5-5', n: 'Sonnet 5.5', pin: 2, pout: 10 },
  { id: 'claude-haiku-5-5', n: 'Haiku 5.5', pin: 0.1, pout: 0.5 },
  { id: 'claude-fable-5-2', n: 'Fable 5.2', pin: 8, pout: 40 },
];
const KEYK = 'uew.apikey',
  USEK = 'uew.usage',
  MODK = 'uew.model';
const modelOf = (id) => MODELS.find((m) => m.id === id);
let chosen = MODELS[0],
  savedBefore = false,
  current = null;
try {
  chosen = modelOf(localStorage.getItem(MODK)) || chosen;
  savedBefore = !!localStorage.getItem(KEYK);
} catch {}
const curModel = () => chosen;
const modelName = (id) => modelOf(id)?.n || id;
// Neue Schlüssel bleiben nur im Speicher der geöffneten Seite. Eine ältere lokale
// Speicherung wird weder still überschrieben noch automatisch für Anfragen verwendet.
const apiKey = () => !!current;
function client(key) {
  return new Anthropic({
    apiKey: key,
    dangerouslyAllowBrowser: true,
    maxRetries: 1,
    baseURL: 'https://api.anthropic.com',
  });
}
async function apiClient() {
  if (!current) throw { code: 'no_key' };
  return { c: current, A: Anthropic };
}
function apiCode(err, A, signal) {
  if (signal && signal.aborted) return 'cancelled';
  if (err && err.code && !(A && err instanceof A.APIError)) return err.code;
  if (!A) return 'network';
  if (err instanceof A.APIUserAbortError) return 'cancelled';
  if (err instanceof A.AuthenticationError) return 'bad_key';
  if (err instanceof A.PermissionDeniedError) return 'model_unavailable';
  if (err?.status === 402) return 'no_credit';
  if (err instanceof A.RateLimitError) return 'rate_limited';
  if (A.OverloadedError && err instanceof A.OverloadedError) return 'overloaded';
  if (err instanceof A.NotFoundError) return 'model_unavailable';
  if (err instanceof A.BadRequestError)
    return /credit|balance|billing/i.test(String(err.message)) ? 'no_credit' : 'bad_request';
  if (err instanceof A.APIConnectionError) return 'network';
  if (err instanceof A.InternalServerError) return 'overloaded';
  return '';
}
function readUsage() {
  try {
    return JSON.parse(localStorage.getItem(USEK)) || {};
  } catch (x) {
    return {};
  }
}
function addUsage(u, M) {
  if (!u) return;
  const x = readUsage(),
    inp =
      (u.input_tokens || 0) +
      (u.cache_creation_input_tokens || 0) * 1.25 +
      (u.cache_read_input_tokens || 0) * 0.1,
    out = u.output_tokens || 0;
  x.n = (x.n || 0) + 1;
  x.usd = (x.usd || 0) + (inp * M.pin + out * M.pout) / 1e6;
  x.since = x.since || Date.now();
  try {
    localStorage.setItem(USEK, JSON.stringify(x));
  } catch (e) {}
  paintUsage();
}
function paintUsage() {
  const x = readUsage(),
    el = $('#k-usage');
  if (!el) return;
  el.textContent = x.n
    ? `Bisher in diesem Browser: ${x.n} ${x.n === 1 ? 'Anfrage' : 'Anfragen'}, ${x.usd < 0.01 ? 'unter 1 Cent' : 'ungefähr ' + x.usd.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $'} (seit ${new Date(x.since).toLocaleDateString('de-DE')}).`
    : 'In diesem Browser wurden noch keine Anfragen gezählt.';
  $('#b-kreset').hidden = !x.n;
}
const EFFORT = { complex: 'high', default: 'medium', quick: 'low' };
async function apiSample(prompt, o = {}) {
  let A = null,
    text = '';
  const M = o.model ? modelOf(o.model) || curModel() : curModel();
  try {
    const ac = await apiClient();
    A = ac.A;
    const body = {
      model: M.id,
      max_tokens: 16000,
      thinking: { type: 'adaptive' },
      output_config: { effort: EFFORT[o.modelTier] || 'medium' },
      messages: [{ role: 'user', content: prompt }],
    };

    const stream = ac.c.messages.stream(body, { signal: o.signal });
    stream.on('text', (delta, snap) => {
      text = snap;
      if (o.onText) o.onText({ delta, text: snap });
    });
    const m = await stream.finalMessage();
    addUsage(m.usage, M);
    if (m.stop_reason === 'refusal') throw { code: 'refused', text };
    const out = m.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('');
    if (!out.trim()) throw { code: 'empty_completion' };
    return { text: out, truncated: m.stop_reason === 'max_tokens' };
  } catch (err) {
    const c = apiCode(err, A, o.signal);
    throw { code: c, text: text || (err && err.text) || '' };
  }
}
apiSample.json = async (prompt, o = {}) => {
  const r = await apiSample(
    prompt + '\n\nGib nur das JSON-Objekt aus, ohne Codeblock und ohne Text davor oder danach.',
    o,
  );
  if (r.truncated) throw { code: 'truncated' };
  const s = r.text.replace(/```(?:json)?/gi, ''),
    a = s.indexOf('{'),
    b = s.lastIndexOf('}');
  try {
    return JSON.parse(s.slice(a, b + 1));
  } catch (x) {
    throw { code: 'invalid_json' };
  }
};
let checkController;
function keyAppearance() {
  $('#b-key').classList.toggle('connected', apiKey());
  $('#keylabel').textContent = apiKey() ? chosen.n : 'KI einrichten';
  $('#k-done').textContent = apiKey() ? 'Fertig' : 'Ohne KI weiterarbeiten';
  $('#b-kdel').hidden = !current && !savedBefore;
  $('#k-info').textContent = savedBefore
    ? 'Ein Schlüssel aus der alten Version ist dauerhaft in diesem Browser gespeichert. Du kannst ihn prüfen oder mit „Entfernen“ löschen.'
    : 'Neue Schlüssel gelten nur bis zum Neuladen oder Schließen dieser Seite.';
  $('#k-key').placeholder = current
    ? 'Schlüssel aktiv'
    : savedBefore
      ? 'Bisherigen Schlüssel prüfen'
      : 'sk-ant-…';
}
async function checkKey() {
  checkController?.abort();
  const controller = (checkController = new AbortController());
  const st = $('#k-status');
  const input = $('#k-key');
  const key = input.value.trim();
  let candidate = key ? client(key) : current;
  if (!candidate && savedBefore) {
    try {
      const old = localStorage.getItem(KEYK);
      if (old) candidate = client(old);
    } catch {}
  }
  if (!candidate) {
    input.focus();
    st.textContent = 'Gib deinen API-Schlüssel ein.';
    return;
  }
  input.value = '';
  st.classList.remove('bad');
  st.textContent = 'Schlüssel wird geprüft …';
  $('#b-ksave').disabled = true;
  const model = chosen;
  try {
    await candidate.models.retrieve(model.id, { signal: controller.signal });
    if (controller.signal.aborted) return;
    current = candidate;
    st.textContent = `Verbunden mit ${model.n}. Du kannst jetzt KI-Vorschläge anfordern.`;
  } catch (err) {
    if (controller.signal.aborted) return;
    const c = apiCode(err, Anthropic, controller.signal);
    if (candidate === current && (c === 'bad_key' || c === 'model_unavailable')) current = null;
    st.textContent =
      (c === 'bad_key' ? 'Schlüssel abgelehnt. Bitte prüfe, ob er vollständig ist.' : msg(c)) +
      (current && key ? ' Der bisherige Schlüssel bleibt aktiv.' : '');
    st.classList.add('bad');
  } finally {
    if (checkController === controller) {
      $('#b-ksave').disabled = false;
      keyAppearance();
    }
  }
}
function openKeyPanel() {
  if (!LOCAL) {
    $('#noai').hidden = false;
    return;
  }
  const p = $('#keypanel');
  $('#k-key').value = '';
  $('#k-status').textContent = '';
  $('#k-status').classList.remove('bad');
  keyAppearance();
  paintUsage();
  p.showModal();
  if (!current) $('#k-key').focus();
}
function paintModels() {
  const price = (n) => n.toLocaleString('de-DE', { minimumFractionDigits: 2 }) + ' $';
  $('#k-models').innerHTML = MODELS.map(
    (m) =>
      `<label class="mopt"><input type="radio" name="k-model" value="${m.id}"${m === chosen ? ' checked' : ''}><b>${esc(m.n)}</b><span class="pr">${m.pin < 1 ? 'ab ' : ''}${price(m.pin)} / ${price(m.pout)}</span></label>`,
  ).join('');
  keyAppearance();
}
if (LOCAL) {
  $('#b-key').hidden = false;
  paintModels();
  $('#k-models').addEventListener('change', (ev) => {
    const model = modelOf(ev.target.value);
    if (!model) return;
    checkController?.abort();
    $('#b-ksave').disabled = false;
    $('#k-status').textContent = '';
    chosen = model;
    try {
      localStorage.setItem(MODK, chosen.id);
    } catch {}
    keyAppearance();
    if (current && !$('#k-key').value.trim()) checkKey();
  });
  $('#b-key').addEventListener('click', openKeyPanel);
  $('#b-ksave').addEventListener('click', checkKey);
  $('#k-key').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      $('#b-ksave').click();
    }
  });
  $('#keypanel').addEventListener('close', () => {
    checkController?.abort();
    $('#k-key').value = '';
    $('#b-ksave').disabled = false;
  });
  $('#b-kdel').addEventListener('click', () => {
    checkController?.abort();
    current = null;
    $('#k-key').value = '';
    try {
      localStorage.removeItem(KEYK);
      savedBefore = false;
    } catch {}
    keyAppearance();
    $('#k-status').classList.toggle('bad', savedBefore);
    $('#k-status').textContent = savedBefore
      ? 'Der frühere Schlüssel konnte nicht aus dem Browserspeicher entfernt werden.'
      : 'Schlüssel entfernt.';
  });
  $('#b-kreset').addEventListener('click', () => {
    try {
      localStorage.removeItem(USEK);
    } catch {}
    paintUsage();
  });
}
const msg = (c) =>
  ({
    truncated: 'Claude hat die Antwort abgeschnitten. Bitte fordere eine kürzere Fassung an.',
    model_unavailable:
      'Dieses Modell ist für deinen API-Key nicht verfügbar. Wähle unter „KI einrichten“ ein anderes Modell.',
    bad_key: 'Der API-Key wurde nicht akzeptiert. Prüfe ihn oben rechts unter „KI einrichten“.',
    no_key: 'Trag zuerst oben rechts unter „KI einrichten“ deinen Key ein.',
    no_credit: 'Das Guthaben des API-Kontos reicht nicht. Lade es in der Anthropic Console auf.',
    overloaded: 'Claude ist gerade überlastet. Bitte in ein paar Minuten noch einmal.',
    network: 'Keine Verbindung zu Claude. Prüfe die Internetverbindung.',
    sdk_load:
      'Die Verbindung zu Claude konnte nicht aufgebaut werden. Prüfe die Internetverbindung und lade die Seite neu.',
    bad_request: 'Claude hat die Anfrage nicht angenommen. Bitte noch einmal versuchen.',
    not_granted:
      'Claude ist für diese Seite nicht freigegeben. Beim nächsten Klick „Erlauben“ wählen oder die Seite neu laden.',
    sampling_disabled: 'Claude ist für dieses Konto hier nicht verfügbar.',
    rate_limited: 'Gerade zu viele Anfragen oder Nutzungslimit erreicht. Bitte später noch einmal.',
    session_expired: 'Bitte melde dich bei Claude neu an.',
    refused: 'Claude hat diese Anfrage abgelehnt. Formuliere die Angaben etwas anders.',
    invalid_json: 'Die Antwort hatte nicht das erwartete Format. Bitte noch einmal versuchen.',
    empty_completion: 'Es kam keine Antwort. Bitte noch einmal versuchen.',
    prompt_too_large: 'Der Entwurf ist zu lang für eine Anfrage. Kürze einzelne Abschnitte.',
  })[c] || 'Verbindung unterbrochen. Bitte noch einmal versuchen.';

export { LOCAL, getSample, curModel, modelName, msg, openKeyPanel };
