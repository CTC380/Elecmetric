/* Builds tools/gst_hsn_data.js from a CSV of HSN/SAC reference records, after validating every row.
   Usage: node tools/gst_hsn_import.js [input.csv] [output.js]      (defaults: data/gst_hsn_seed.csv -> tools/gst_hsn_data.js)
   Columns: id,series,type,code,description,keywords,rate,entry,notification,notification_date,effective_from,effective_to,check,note,notice_url,source_url,verified_on
   - type: goods | services. code: 2, 4, 6 or 8 digits (spaces and dots are removed). rate: a percentage (0 to 100, up to 4 decimals) or "varies".
   - records of one series replace each other over time, so their effective ranges must not overlap. effective_to is blank while a record is current.
   - check: "notification text" (read against the notification) or "secondary report" (taken from a published report of it); shown to the reader.
   Use this to load a full HSN/SAC dataset: put the rows in a CSV with the same columns and run the script. Nothing is guessed: a row that fails validation stops the build. */
const fs = require('fs'), path = require('path');
const COLS = ['id', 'series', 'type', 'code', 'description', 'keywords', 'rate', 'entry', 'notification', 'notification_date', 'effective_from', 'effective_to', 'check', 'note', 'notice_url', 'source_url', 'verified_on'];
function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; } else f += c; }
  if (f !== '' || row.length) { row.push(f); rows.push(row); } return rows;
}
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const isUrl = (s) => /^https:\/\/[^\s]+$/.test(s);
function build(csvText) {
  const rows = parseCsv(csvText), errors = [], head = rows.shift() || [];
  if (head.join(',') !== COLS.join(',')) return { errors: ['Header must be exactly: ' + COLS.join(',')], records: [] };
  const recs = [], ids = {};
  rows.forEach((r, i) => { const n = i + 2, e = (m) => errors.push('Row ' + n + ': ' + m);
    if (r.length !== COLS.length) { e('expected ' + COLS.length + ' columns, found ' + r.length); return; }
    const o = {}; COLS.forEach((c, k) => { o[c] = r[k].trim(); });
    if (!/^[a-z0-9][a-z0-9-]*$/.test(o.id)) e('id must be lowercase letters, digits and hyphens'); else if (ids[o.id]) e('duplicate id ' + o.id); else ids[o.id] = 1;
    if (!/^[a-z0-9][a-z0-9-]*$/.test(o.series)) e('series must be lowercase letters, digits and hyphens');
    if (o.type !== 'goods' && o.type !== 'services') e('type must be goods or services');
    o.code = o.code.replace(/[\s.]/g, ''); if (!/^(\d{2}|\d{4}|\d{6}|\d{8})$/.test(o.code)) e('code must be 2, 4, 6 or 8 digits');
    if (!o.description) e('description is required');
    if (o.rate !== 'varies' && !(/^\d{1,3}(\.\d{1,4})?$/.test(o.rate) && Number(o.rate) <= 100)) e('rate must be a percentage from 0 to 100 or "varies"');
    if (!o.entry) e('entry (schedule and serial number) is required'); if (!o.notification) e('notification is required');
    if (!isDate(o.notification_date)) e('notification_date must be YYYY-MM-DD'); if (!isDate(o.effective_from)) e('effective_from must be YYYY-MM-DD');
    if (o.effective_to !== '' && !isDate(o.effective_to)) e('effective_to must be YYYY-MM-DD or blank'); if (isDate(o.effective_from) && o.effective_to !== '' && isDate(o.effective_to) && o.effective_to < o.effective_from) e('effective_to is before effective_from');
    if (o.check !== 'notification text' && o.check !== 'secondary report') e('check must be "notification text" or "secondary report"');
    if (o.notice_url !== '' && !isUrl(o.notice_url)) e('notice_url must be an https link or blank'); if (!isUrl(o.source_url)) e('source_url must be an https link'); if (!isDate(o.verified_on)) e('verified_on must be YYYY-MM-DD');
    o.keywords = o.keywords === '' ? [] : o.keywords.split(';').map((k) => k.trim().toLowerCase()).filter(Boolean); recs.push(o); });
  const bySeries = {}; recs.forEach((o) => { (bySeries[o.series] = bySeries[o.series] || []).push(o); });
  Object.keys(bySeries).forEach((s) => { const l = bySeries[s].filter((o) => isDate(o.effective_from)).sort((a, b) => a.effective_from < b.effective_from ? -1 : 1);
    for (let i = 1; i < l.length; i++) { const prev = l[i - 1]; if (prev.effective_to === '' || prev.effective_to >= l[i].effective_from) errors.push('Series ' + s + ': ' + prev.id + ' overlaps ' + l[i].id + ' (set effective_to on the earlier record to the day before the later one starts)'); }
    if (new Set(l.map((o) => o.code)).size > 1) errors.push('Series ' + s + ': all records of a series must share one code'); });
  return { errors, records: recs };
}
function render(records) {
  const asOf = records.reduce((m, o) => (o.verified_on > m ? o.verified_on : m), '0000-00-00');
  return '/* GENERATED by tools/gst_hsn_import.js from the CSV of HSN/SAC reference records. Do not edit by hand: edit the CSV and rebuild. */\n(function (root) {\n  \'use strict\';\n  var DATA = ' + JSON.stringify({ dataAsOf: asOf, records: records }, null, 1) + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = DATA; else root.GstHsnData = DATA;\n})(typeof window !== \'undefined\' ? window : this);\n';
}
if (require.main === module) {
  const inp = process.argv[2] || path.join(__dirname, '..', 'data', 'gst_hsn_seed.csv'), out = process.argv[3] || path.join(__dirname, 'gst_hsn_data.js');
  const r = build(fs.readFileSync(inp, 'utf8')); if (r.errors.length) { console.error(r.errors.join('\n')); process.exit(1); }
  fs.writeFileSync(out, render(r.records)); console.log('wrote ' + path.relative(process.cwd(), out) + ' (' + r.records.length + ' records)');
}
module.exports = { parseCsv, build, render, COLS };
