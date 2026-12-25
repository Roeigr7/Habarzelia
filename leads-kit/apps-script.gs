// {{BRAND}} - קבלת פניות מהאתר: שורה בגיליון + מייל.
// נפרס כ-Web app (Execute as: Me, Who has access: Anyone). האתר שולח לכאן מ-/api/contact.
const TO = '{{EMAILS_TO}}';
const TOKEN = '{{SHEET_TOKEN}}';
const HEAD = ['תאריך', 'שם', 'טלפון', 'אימייל', 'נושא', 'הודעה', 'עמוד', 'סטטוס', 'מה ענה / הערות'];
const STATUS = ['חדש', 'חזרתי אליו', 'נקבע', 'לא רלוונטי'];

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out({ ok: false, error: 'bad-json' }); }
  if (d.token !== TOKEN) return out({ ok: false, error: 'forbidden' });
  if (d.action) return out(dash(d)); // requests from Amnon's dashboard (/api/dash)
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (s.getLastRow() === 0) { s.appendRow(HEAD); formatSheet(); }
  const now = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'dd/MM/yyyy HH:mm');
  const v = (x) => String(x || '').slice(0, 4000);
  // a leading ' keeps phone numbers (0...) and formulas as plain text
  const text = (x) => (/^[\s=+\-@]/.test(v(x)) ? "'" + v(x) : v(x));
  const lock = LockService.getScriptLock(), held = lock.tryLock(8000); // so a save or the sync can't write over the new row; a lead is never refused for it
  try {
    s.appendRow([now, text(d.name), "'" + v(d.phone), text(d.email), text(d.topic), "'" + v(d.message), text(d.page), 'חדש', '']);
    SpreadsheetApp.flush();
  } finally { if (held) lock.releaseLock(); }
  const wa = 'https://wa.me/' + v(d.phone).replace(/\D/g, '').replace(/^0/, '972');
  const rows = [['שם', d.name], ['טלפון', d.phone], ['אימייל', d.email || '-'], ['נושא', d.topic || '-'], ['הודעה', d.message || '-'], ['עמוד', d.page || '-']]
    .map(([k, x]) => '<tr><td style="padding:6px 12px;color:#777;vertical-align:top">' + k + '</td><td style="padding:6px 12px;white-space:pre-wrap">' + esc(x) + '</td></tr>').join('');
  MailApp.sendEmail({
    to: TO,
    replyTo: d.email || undefined,
    name: 'אתר {{BRAND}}',
    subject: 'פנייה חדשה מהאתר: ' + (d.topic || 'כללי') + ' · ' + v(d.name),
    htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px"><h2 style="margin:0 0 12px">פנייה חדשה מהאתר</h2><table>' + rows + '</table><p><a href="' + wa + '">לענות בוואטסאפ</a> · <a href="tel:' + esc(d.phone) + '">להתקשר</a></p><p style="color:#999;font-size:12px">כל הפניות: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + '</p></div>',
  });
  return out({ ok: true, subs: pushSubs() }); // the site sends the phone notifications
}
function esc(s) { return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
// ---- Dashboard ({{SITE_URL}}/dashboard/) reads and writes this sheet ----
function dash(d) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheets()[0];
  const v = (x, n) => String(x == null ? '' : x).slice(0, n || 4000);
  const safe = (x) => (/^[=+\-@]/.test(x) ? "'" + x : x); // never let text become a formula
  if (d.action === 'list') {
    const n = s.getLastRow();
    if (n < 2) return { ok: true, url: ss.getUrl(), rows: [] };
    const shown = s.getRange(2, 1, n - 1, HEAD.length).getDisplayValues();
    const raw = s.getRange(2, 1, n - 1, 1).getValues();
    const rows = [];
    shown.forEach((r, i) => {
      if (!r.some((c) => c !== '')) return;
      const t = raw[i][0];
      rows.push({ row: i + 2, iso: t instanceof Date ? t.toISOString() : '', v: r });
    });
    return { ok: true, url: ss.getUrl(), rows: rows };
  }
  // Phone notifications: the dashboard app's push subscriptions (one per device), kept in Script Properties.
  if (d.action === 'pushsubs') return { ok: true, subs: pushSubs() };
  if (d.action === 'pushsub') {
    const sub = d.sub || {};
    if (!/^https:\/\//.test(String(sub.endpoint || '')) || !sub.keys) return { ok: false, error: 'bad-sub' };
    PropertiesService.getScriptProperties().setProperty('push:' + pushKey(sub.endpoint), JSON.stringify({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }));
    return { ok: true, devices: pushSubs().length };
  }
  if (d.action === 'pushdel') { PropertiesService.getScriptProperties().deleteProperty('push:' + pushKey(d.endpoint)); return { ok: true }; }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (d.action === 'update') {
      // The row number can move if someone sorts the sheet, so the date + phone must still match.
      const match = (i) => { if (i < 2 || i > s.getLastRow()) return false; const r = s.getRange(i, 1, 1, 3).getDisplayValues()[0]; return r[0] === d.date && r[2] === d.phone; };
      let row = Number(d.row) || 0;
      if (!match(row)) {
        row = 0;
        const n = s.getLastRow();
        if (n > 1) s.getRange(2, 1, n - 1, 3).getDisplayValues().some((r, i) => (r[0] === d.date && r[2] === d.phone ? (row = i + 2) : false));
      }
      if (!row) return { ok: false, error: 'not-found' };
      if (d.status != null) { if (STATUS.indexOf(d.status) < 0) return { ok: false, error: 'bad-status' }; s.getRange(row, 8).setValue(d.status); }
      if (d.notes != null) s.getRange(row, 9).setValue(safe(v(d.notes)));
      return { ok: true, row: row };
    }
    if (d.action === 'delete') {
      // Same row check as update (date + phone, plus the name for leads without a phone).
      const ok = (r) => r[0] === v(d.date) && r[2] === v(d.phone) && (r[2] || r[1] === v(d.name));
      let row = Number(d.row) || 0;
      if (!(row >= 2 && row <= s.getLastRow() && ok(s.getRange(row, 1, 1, 3).getDisplayValues()[0]))) {
        row = 0;
        const n = s.getLastRow();
        if (n > 1) s.getRange(2, 1, n - 1, 3).getDisplayValues().some((r, i) => (ok(r) ? (row = i + 2) : false));
      }
      if (!row) return { ok: false, error: 'not-found' };
      const r = s.getRange(row, 2, 1, 2).getDisplayValues()[0];
      // Remember it, so the sync with the old sheet doesn't bring it back.
      PropertiesService.getScriptProperties().setProperty('del:' + keyOf(r[1], r[0]).slice(0, 200), new Date().toISOString());
      s.deleteRow(row);
      return { ok: true };
    }
    if (d.action === 'import') {
      // One-time import of older leads (rows of 9 columns). Skips phones/names already in the sheet. No emails.
      if (s.getLastRow() === 0) { s.appendRow(HEAD); formatSheet(); }
      const n0 = s.getLastRow();
      const have = new Set(n0 > 1 ? s.getRange(2, 2, n0 - 1, 2).getDisplayValues().map((r) => (r[1] ? 'p' + r[1].replace(/\D/g, '') : 'n' + r[0].trim())) : []);
      const rows = (d.rows || []).filter((r) => Array.isArray(r) && r.length === HEAD.length).map((r) => r.map((c) => safe(v(c)))).filter((r) => {
        const k = r[2] ? 'p' + String(r[2]).replace(/\D/g, '') : 'n' + String(r[1]).trim();
        if (have.has(k)) return false; have.add(k); return true;
      });
      if (rows.length) {
        s.getRange(n0 + 1, 3, rows.length, 1).setNumberFormat('@');
        s.getRange(n0 + 1, 1, rows.length, HEAD.length).setValues(rows);
      }
      return { ok: true, added: rows.length };
    }
    if (d.action === 'add') {
      if (s.getLastRow() === 0) { s.appendRow(HEAD); formatSheet(); }
      const now = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'dd/MM/yyyy HH:mm');
      const st = STATUS.indexOf(d.status) >= 0 ? d.status : 'חדש';
      s.appendRow([now, safe(v(d.name, 120)), "'" + v(d.phone, 40), safe(v(d.email, 160)), safe(v(d.topic, 80)), "'" + v(d.message), 'הוזן ידנית', st, safe(v(d.notes))]);
      return { ok: true, row: s.getLastRow() };
    }
  } finally { lock.releaseLock(); }
  return { ok: false, error: 'bad-action' };
}

// Run once from the editor to approve permissions (sheet + mail).
function setup() { doPost({ postData: { contents: JSON.stringify({ token: TOKEN, name: 'בדיקה מהעורך', phone: '0500000000', topic: 'בדיקה', message: 'שורת בדיקה, אפשר למחוק', page: 'editor' }) } }); }

// Look and feel of the leads sheet. Safe to run again at any time.
function formatSheet() {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  s.setName('פניות');
  s.setRightToLeft(true);
  const n = HEAD.length, rows = Math.max(s.getMaxRows(), 500);
  if (s.getMaxRows() < rows) s.insertRowsAfter(s.getMaxRows(), rows - s.getMaxRows());
  if (s.getMaxColumns() > n) s.deleteColumns(n + 1, s.getMaxColumns() - n);
  s.getRange(1, 1, 1, n).setValues([HEAD]);
  const all = s.getRange(1, 1, rows, n);
  all.setFontFamily('Arial').setFontSize(12).setFontColor('#1f2328').setVerticalAlignment('middle').setHorizontalAlignment('right');
  s.getRange(1, 1, 1, n).setBackground('#2b2b2b').setFontColor('#ffffff').setFontWeight('bold').setFontSize(13).setHorizontalAlignment('center');
  s.setRowHeight(1, 40);
  s.setRowHeightsForced(2, rows - 1, 34);
  s.setFrozenRows(1);
  s.getBandings().forEach((b) => b.remove());
  s.getRange(2, 1, rows - 1, n).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false);
  [130, 150, 125, 210, 180, 360, 120, 130, 300].forEach((w, i) => s.setColumnWidth(i + 1, w));
  s.getRange(2, 6, rows - 1, 1).setWrap(true);
  s.getRange(2, 9, rows - 1, 1).setWrap(true);
  s.getRange(2, 3, rows - 1, 1).setHorizontalAlignment('left');
  s.getRange(2, 1, rows - 1, 1).setHorizontalAlignment('center');
  const st = s.getRange(2, 8, rows - 1, 1);
  st.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS, true).setAllowInvalid(false).build());
  st.setHorizontalAlignment('center').setFontWeight('bold');
  const colors = { 'חדש': ['#fff3cd', '#7a5200'], 'חזרתי אליו': ['#dbeafe', '#1e3a8a'], 'נקבע': ['#dcfce7', '#14532d'], 'לא רלוונטי': ['#eeeeee', '#555555'] };
  s.setConditionalFormatRules(Object.keys(colors).map((k) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(k).setBackground(colors[k][0]).setFontColor(colors[k][1]).setRanges([st]).build()));
  s.getRange(1, 1, rows, n).setBorder(null, null, null, null, true, true, '#d0d7de', SpreadsheetApp.BorderStyle.SOLID);
  const last = s.getLastRow();
  if (last > 1) { const r = s.getRange(2, 8, last - 1, 1); r.setValues(r.getValues().map(([x]) => [x || 'חדש'])); }
}

function pushKey(endpoint) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(endpoint || ''))).slice(0, 32); }
function pushSubs() {
  const p = PropertiesService.getScriptProperties().getProperties();
  return Object.keys(p).filter((k) => k.indexOf('push:') === 0).map((k) => { try { return JSON.parse(p[k]); } catch (e) { return null; } }).filter(Boolean);
}

// ---- Two-way sync with the old Facebook leads sheet "Habarzelia Leads" ----
// Every 5 minutes: new leads go both ways, and status + notes changes go both ways.
// Old sheet columns I (סטטוס) and J (מה ענה / הערות) mirror this sheet's H and I.
// Notes typed in the old sheet's legacy columns D-H are added to the notes too.
// If both sides changed the same field since the last run, this sheet (the dashboard) wins.
const OLD_ID = '{{OLD_SHEET_ID}}'; // '' = no old sheet to sync
const OS = 9, ON = 10;

function keyOf(phone, name) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('9720')) d = d.slice(3); else if (d.startsWith('972')) d = '0' + d.slice(3); else if (/^5\d{8}$/.test(d)) d = '0' + d;
  return d.length >= 7 ? 'p' + d : 'n' + String(name || '').trim();
}
function localPhone(p) { const k = keyOf(p, ''); return k.startsWith('p') ? k.slice(1) : String(p || '').trim(); }
function intlPhone(p) { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('0') ? '972' + d.slice(1) : d; }
const str = (x) => String(x == null ? '' : x).trim();
const legacyOf = (r) => r.slice(3, 8).map(str).filter(Boolean).join(' · ');

// Run once from the editor: approves access to the old sheet and starts the 5-minute sync.
function setupSync() {
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'syncOld').forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncOld').timeBased().everyMinutes(5).create();
  Logger.log(JSON.stringify(syncOld()));
}
// Run from the editor to see what a sync would change, without writing anything.
function syncDryRun() { Logger.log(JSON.stringify(syncOld(true))); }

function syncOld(dry) {
  if (!OLD_ID || OLD_ID.indexOf('{{') === 0) return { ok: true, skipped: 'no old sheet' };
  dry = dry === true;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: false, error: 'busy' };
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheets()[0];
    let st = ss.getSheetByName('_sync');
    const last = new Map();
    if (st && st.getLastRow() > 0) st.getRange(1, 1, st.getLastRow(), 4).getValues().forEach((r) => last.set(str(r[0]), { s: str(r[1]), n: str(r[2]), l: str(r[3]) }));

    const nN = s.getLastRow();
    const nv = nN > 1 ? s.getRange(2, 1, nN - 1, HEAD.length).getValues() : [];
    const nIdx = new Map();
    nv.forEach((r, i) => { if (!str(r[1]) && !str(r[2])) return; const k = keyOf(r[2], r[1]); if (!nIdx.has(k)) nIdx.set(k, i); });

    const oldSheets = SpreadsheetApp.openById(OLD_ID).getSheets();
    const od = oldSheets.map((sh) => {
      const n = sh.getLastRow();
      if (n < 2) return { sh, v: [] };
      if (sh.getMaxColumns() < ON) sh.insertColumnsAfter(sh.getMaxColumns(), ON - sh.getMaxColumns());
      return { sh, v: sh.getRange(2, 1, n - 1, ON).getValues() };
    });
    const oIdx = new Map(); // key -> [{si, i}]
    od.forEach((o, si) => o.v.forEach((r, i) => {
      if (!str(r[1]) && !str(r[2])) return;
      if (/^name$/i.test(str(r[1])) || /^lead id$/i.test(str(r[0]))) return;
      const k = keyOf(r[2], r[1]);
      if (!oIdx.has(k)) oIdx.set(k, []);
      oIdx.get(k).push({ si, i });
    }));

    const props = PropertiesService.getScriptProperties(), tomb = new Set();
    Object.keys(props.getProperties()).forEach((p) => { if (p.indexOf('del:') === 0) tomb.add(p.slice(4)); });
    const now = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'dd/MM/yyyy HH:mm');
    const next = new Map(), addNew = [], addOld = [], oDirty = new Set();
    let nDirty = false, toNew = 0, toOld = 0;
    const setOld = (refs, fs, fn) => refs.forEach(({ si, i }) => { const r = od[si].v[i]; if (str(r[OS - 1]) !== fs || str(r[ON - 1]) !== fn) { r[OS - 1] = fs; r[ON - 1] = fn; oDirty.add(si); toOld++; } });

    oIdx.forEach((refs, k) => {
      const r = od[refs[0].si].v[refs[0].i];
      const leg = legacyOf(r), os = str(r[OS - 1]), on = str(r[ON - 1]);
      if (tomb.has(k.slice(0, 200))) {
        if (nIdx.has(k)) { if (!dry) props.deleteProperty('del:' + k.slice(0, 200)); } // the same person wrote again: a lead again
        else { setOld(refs, 'נמחק', on); return; } // deleted in the dashboard: mark it in the old sheet, never re-add
      }
      if (!nIdx.has(k)) { // a new lead that arrived in the old sheet
        const fs = STATUS.indexOf(os) >= 0 ? os : 'חדש', fn = on || leg;
        addNew.push([now, str(r[1]), localPhone(r[2]), '', 'קורס נפחות בסיסי', '', 'פייסבוק', fs, fn]);
        setOld(refs, fs, fn); next.set(k, { s: fs, n: fn, l: leg });
        return;
      }
      const nr = nv[nIdx.get(k)], ns = str(nr[7]), nn = str(nr[8]), L = last.get(k);
      if (!L) { setOld(refs, ns, nn); next.set(k, { s: ns, n: nn, l: leg }); return; } // first run: the new sheet is the truth
      let on2 = on;
      if (leg && leg !== L.l) { // something was typed in the old D-H columns
        const before = L.l ? L.l.split(' · ') : [];
        const extra = leg.split(' · ').filter((x) => before.indexOf(x) < 0 && on2.indexOf(x) < 0 && nn.indexOf(x) < 0);
        if (extra.length) on2 = (on2 ? on2 + ' · ' : '') + extra.join(' · ');
      }
      let fs = ns, fn = nn;
      if (os !== L.s && ns === L.s && STATUS.indexOf(os) >= 0) fs = os;
      if (on2 !== L.n && nn === L.n) fn = on2;
      if (fs !== ns || fn !== nn) { nr[7] = fs; nr[8] = fn; nDirty = true; toNew++; }
      setOld(refs, fs, fn);
      next.set(k, { s: fs, n: fn, l: leg });
    });

    nIdx.forEach((i, k) => { // leads only in the new sheet (from the website) -> old sheet
      if (oIdx.has(k)) return;
      const r = nv[i], fs = str(r[7]) || 'חדש', fn = str(r[8]), leg = [str(r[4]), str(r[5])].filter(Boolean).join(' - ');
      addOld.push(['אתר', str(r[1]), intlPhone(r[2]), leg, '', '', '', '', fs, fn]);
      next.set(k, { s: fs, n: fn, l: legacyOf(['', '', '', leg, '', '', '', '']) });
    });

    const res = { ok: true, dry, newLeadsToNew: addNew.length, newLeadsToOld: addOld.length, changesToNew: toNew, cellsToOld: toOld };
    if (dry) return res;

    const safe = (x) => (/^[=+\-@]/.test(x) ? "'" + x : x);
    if (nDirty) s.getRange(2, 8, nv.length, 2).setValues(nv.map((r) => [r[7], safe(str(r[8]))]));
    if (addNew.length) {
      const at = s.getLastRow() + 1;
      s.getRange(at, 3, addNew.length, 1).setNumberFormat('@');
      s.getRange(at, 1, addNew.length, HEAD.length).setValues(addNew.map((r) => r.map((c) => safe(c))));
    }
    oDirty.forEach((si) => { const o = od[si]; o.sh.getRange(1, OS, 1, 2).setValues([['סטטוס', 'מה ענה / הערות']]); o.sh.getRange(2, OS, o.v.length, 2).setValues(o.v.map((r) => [r[OS - 1], safe(str(r[ON - 1]))])); });
    if (addOld.length) { const sh = oldSheets[0], at = sh.getLastRow() + 1; sh.getRange(1, OS, 1, 2).setValues([['סטטוס', 'מה ענה / הערות']]); sh.getRange(at, 1, addOld.length, ON).setValues(addOld.map((r) => r.map((c) => safe(c)))); }

    // A phone notification for leads that came in through the old sheet (not on the very first run).
    if (addNew.length && last.size) {
      try {
        UrlFetchApp.fetch('{{SITE_URL}}/api/dash/', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
          payload: JSON.stringify({ action: 'notify', token: TOKEN, leads: addNew.slice(0, 50).map((r) => ({ name: r[1], topic: r[4] })) }) });
      } catch (e) { /* the notification is a bonus; the sync itself already succeeded */ }
    }
    if (!st) { st = ss.insertSheet('_sync'); st.hideSheet(); }
    st.clearContents();
    const rows = [...next].map(([k, x]) => [k, x.s, x.n, x.l]);
    if (rows.length) { st.getRange(1, 1, rows.length, 4).setNumberFormat('@'); st.getRange(1, 1, rows.length, 4).setValues(rows); }
    return res;
  } finally { lock.releaseLock(); }
}
