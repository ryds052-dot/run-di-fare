/**
 * Run Di Fare: saves what players send into the "Run Di Fare: answer reviews" sheet,
 * and gives the game the answers and questions that have been reviewed.
 * Setup steps are in backend/README.md.
 */
const SHEET_ID = '1cvbOGL9mfg5buL4DwsxYOp3QLRVro3-gsNHJRMj9BAM';
const EMAILS_ON = false; // turn on together with EMAILS in src/config.js
const MAX_ROWS = 8000; // stops junk from filling the sheet
const MAX_PER_MINUTE = 200;

const tab_ = (name) => SpreadsheetApp.openById(SHEET_ID).getSheetByName(name);
const reply_ = (data) => ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
const today_ = () => Utilities.formatDate(new Date(), 'America/Jamaica', 'yyyy-MM-dd');

// The same clean-up the game uses, so "Stringy  ONE!" and "stringy one" are one suggestion.
function norm_(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bsaint\b/g, 'st')
    .replace(/^(the|a|an) /, '')
    .trim();
}
// Trims, limits length, and stops text from running as a formula.
function text_(s, max) {
  const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}
const plain_ = (s) => String(s).replace(/^'(?=[=+\-@])/, '');
function rows_(sheet, columns) {
  const n = sheet.getLastRow() - 1;
  const rows = n > 0 ? sheet.getRange(2, 1, n, columns).getValues() : [];
  while (rows.length && rows[rows.length - 1][0] === '') rows.pop(); // ignore empty formula rows
  return rows;
}
function busy_() {
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get('hits') || 0) + 1;
  cache.put('hits', n, 60);
  return n > MAX_PER_MINUTE;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const raw = e.postData.contents;
    if (raw.length > 20000) return reply_({ ok: false });
    const body = JSON.parse(raw);
    const save = { answer: saveAnswer_, question: saveQuestion_, run: saveRun_, email: saveEmail_ }[body.type];
    if (!save) return reply_({ ok: false });
    lock.waitLock(8000);
    if (busy_()) return reply_({ ok: false });
    return reply_(save(body));
  } catch (err) {
    return reply_({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

function saveAnswer_(b) {
  const question = text_(b.q, 160), answer = text_(b.a, 80);
  const key = norm_(question) + '|' + norm_(answer);
  if (!norm_(question) || !norm_(answer)) return { ok: false };
  const sheet = tab_('Suggested answers'), rows = rows_(sheet, 11);
  const at = rows.findIndex((r) => r[10] === key);
  if (at >= 0) {
    // Seen before: count it, and leave the earlier decision alone.
    sheet.getRange(at + 2, 3).setValue(Number(rows[at][2] || 0) + 1);
    sheet.getRange(at + 2, 5).setValue(today_());
    return { ok: true, status: rows[at][5] };
  }
  if (rows.length >= MAX_ROWS) return { ok: false };
  sheet.getRange(rows.length + 2, 1, 1, 11).setValues([[question, answer, 1, today_(), today_(), 'New', '', '', '', '', key]]);
  return { ok: true, status: 'New' };
}

function saveQuestion_(b) {
  const question = text_(b.q, 160), answers = text_(b.l, 700), key = norm_(question);
  if (!key || !answers) return { ok: false };
  const sheet = tab_('Suggested questions'), rows = rows_(sheet, 13);
  const at = rows.findIndex((r) => r[12] === key);
  if (at >= 0) {
    sheet.getRange(at + 2, 3).setValue(Number(rows[at][2] || 0) + 1);
    return { ok: true, status: rows[at][4] };
  }
  if (rows.length >= MAX_ROWS) return { ok: false };
  sheet.getRange(rows.length + 2, 1, 1, 13).setValues([[question, answers, 1, today_(), 'New', '', '', '', '', '', '', '', key]]);
  return { ok: true, status: 'New' };
}

// Runs are added to totals. No record of the individual player or run is kept.
function saveRun_(b) {
  const day = String(b.day), total = Number(b.total);
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !(total >= 0 && total <= 28000) || !Array.isArray(b.answers)) return { ok: false };
  const days = tab_('Days'), list = rows_(days, 3), d = list.findIndex((r) => String(r[0]) === day);
  if (d >= 0) days.getRange(d + 2, 2, 1, 2).setValues([[Number(list[d][1]) + 1, Number(list[d][2]) + total]]);
  else days.getRange(list.length + 2, 1, 1, 3).setValues([[day, 1, total]]);

  const sheet = tab_('Answer counts'), rows = rows_(sheet, 5);
  b.answers.slice(0, 8).forEach((x) => {
    const question = text_(x[0], 160), answer = text_(x[1], 80), key = norm_(question) + '|' + norm_(answer);
    if (!norm_(question) || !norm_(answer)) return;
    const at = rows.findIndex((r) => r[4] === key);
    if (at >= 0) {
      rows[at][3] = Number(rows[at][3]) + 1;
      sheet.getRange(at + 2, 4).setValue(rows[at][3]);
    } else if (rows.length < MAX_ROWS) {
      const row = [question, answer, Number(x[2]) || '', 1, key];
      sheet.getRange(rows.length + 2, 1, 1, 5).setValues([row]);
      rows.push(row);
    }
  });
  return { ok: true };
}

function saveEmail_(b) {
  const email = String(b.email || '').trim().toLowerCase();
  if (!EMAILS_ON || b.agreed !== true || email.length > 120 || !/^[^\s@=+\-][^\s@]*@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false };
  const sheet = tab_('Emails'), rows = rows_(sheet, 3);
  if (rows.some((r) => r[0] === email)) return { ok: true };
  if (rows.length >= MAX_ROWS) return { ok: false };
  sheet.getRange(rows.length + 2, 1, 1, 3).setValues([[email, today_(), '16 or older, emails about Run Di Fare']]);
  return { ok: true };
}

function doGet(e) {
  const day = String((e && e.parameter && e.parameter.day) || '');
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return reply_({ answers: [] });
  const cache = CacheService.getScriptCache(), saved = cache.get('live' + day);
  if (saved) return reply_(JSON.parse(saved));
  const answers = rows_(tab_('Suggested answers'), 11)
    .filter((r) => (r[5] === 'Accepted' || r[5] === 'Corrected') && r[6] && r[7] >= 1 && r[7] <= 4)
    .map((r) => ({ q: plain_(r[0]), a: String(r[6]), also: [plain_(r[1])], r: Number(r[7]) }));
  const airs = rows_(tab_('Suggested questions'), 13).find((r) => r[4] === 'Ready' && String(r[9]) === day);
  const live = { day, answers, question: airs ? [airs[0], airs[5], airs[6], airs[7], airs[8]].map(String) : null };
  const packed = JSON.stringify(live);
  if (packed.length < 90000) cache.put('live' + day, packed, 300);
  return reply_(live);
}
