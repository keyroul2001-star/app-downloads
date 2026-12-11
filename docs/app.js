'use strict';

const core = MyDompet;
const android = window.MyDompetAndroid;
const analyticsAvailable = !document.querySelector('meta[name="mydompet-static"]');
const appVersion = '1.2.2';
const appName = 'MyDompet';
const feedbackAddress = 'ddf2554@gmail.com';
const localSettings = key => {
  try { return android ? android.servicePreference(key) : localStorage.getItem('mydompet-' + key); }
  catch (_) { return null; }
};
function putLocalSetting(key, value) {
  if (android) return android.saveServicePreference(key, value);
  localStorage.setItem('mydompet-' + key, value);
  return true;
}
const $ = selector => document.querySelector(selector);
const main = $('#main');
const nav = $('#nav');
const navButtons = [...nav.querySelectorAll('button[data-page]')];
const dialog = $('#dialog');
const form = $('#form');
const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const field = (name, title, attributes, value = '') =>
  '<label class="field">' + title + '<input name="' + name + '" ' + attributes + ' value="' + esc(value) + '"></label>';
const option = (key, label, current) => '<option value="' + esc(key) + '"' +
  (key === current ? ' selected' : '') + '>' + esc(label) + '</option>';
const select = (name, title, options) => '<label class="field">' + title + '<select name="' + name + '">' + options + '</select></label>';
const amountField = (title, value = '') => field('amount', title, 'inputmode="decimal" required maxlength="13"', value);
const button = (action, title, style = '', key = '') =>
  '<button type="button" class="' + style + '" data-action="' + action + '" data-key="' + esc(key) + '">' + title + '</button>';
const card = (html, extraClass = '') =>
  '<section class="card stack' + (extraClass ? ' ' + extraClass : '') + '">' + html + '</section>';
const metric = (title, cents, color = '') => '<div class="metric"><small>' + title + '</small><strong class="' + color + '">' + core.rm(cents) + '</strong></div>';
const empty = text => '<p class="empty">' + text + '</p>';
const get = (array, key) => array.find(item => item.id === key);
const formatDate = date => date.split('-').reverse().join('/');
const dateHint = 'type="date" min="2000-01-01" max="9999-12-31" required';
const monthHint = 'type="month" min="2000-01" max="9999-12"';
const signed = entry => entry.kind === 'income' ? '+' : entry.kind === 'transfer' ? '' : '−';
const fromCents = cents => (cents / 100).toFixed(2);
const categories = new Map([
  ['Makan & minum', '🍴'], ['Barang dapur', '🛒'], ['Minyak', '⛽'],
  ['Tol & parkir', '🅿'], ['Pengangkutan', '🚌'], ['Servis kenderaan', '🔧'],
  ['Sewa & rumah', '🏠'], ['Bil utiliti', '💡'], ['Telefon & internet', '📱'],
  ['Kesihatan', '✚'], ['Insurans & takaful', '🛡'], ['Beli-belah', '🛍'],
  ['Penjagaan diri', '✂'], ['Hiburan', '🎬'], ['Langganan', '↻'],
  ['Keluarga', '♟'], ['Hadiah & sumbangan', '🎁'], ['Pendidikan', '📚'],
  ['Kerja & bisnes', '💼'], ['Percutian', '✈'], ['Kecemasan', '⚑'],
  ['Lain-lain', '⋯']
]);
const otherCategory = 'Lain-lain';
const categoryIcon = value => '<span class="category-icon" aria-hidden="true">' +
  esc(categories.get(categoryKey(value)) || categories.get(otherCategory)) + '</span>';
const themes = {
  blue: ['Biru Kobalt', 'Cobalt Blue', ['#084FCA', '#528AEA', '#DCE8FD', '#F3F0EA', '#222934']],
  sage: ['Hijau Sage', 'Sage Green', ['#28654F', '#66A287', '#DDECE2', '#F3F0EA', '#222934']],
  purple: ['Ungu Plum', 'Plum Violet', ['#624185', '#9878BD', '#EAE1F3', '#F3F0EA', '#222934']],
};
const legacyThemes = {
  gold: 'blue', navy: 'blue', midnight: 'blue', slate: 'blue', ice: 'blue', amber: 'blue',
  warm: 'sage', forest: 'sage', mint: 'sage', teal: 'sage',
  plum: 'purple', rose: 'purple',
};
const bankNames = core.bankNames;
let prefs = readPreferences();
const t = value => prefs.language === 'en' ? englishStrings[value] || value : value;
const categoryKey = value => value === 'Shopping' ? 'Beli-belah' : value;
const categoryLabel = value => categories.has(categoryKey(value)) ? t(categoryKey(value)) : value;

function readPreferences() {
  let saved = {};
  try {
    saved = JSON.parse(android?.preferences?.() || (!android && localStorage.getItem('mydompetPreferences')) || '{}');
  } catch (_) { /* Fall back to defaults if settings cannot be read. */ }
  return { language: saved.language === 'en' ? 'en' : 'ms',
    theme: Object.prototype.hasOwnProperty.call(themes, saved.theme) ? saved.theme :
      Object.prototype.hasOwnProperty.call(legacyThemes, saved.theme) ? legacyThemes[saved.theme] : 'blue',
    name: typeof saved.name === 'string' ? saved.name.slice(0, 40) : '',
    photo: typeof saved.photo === 'string' && /^[a-z0-9+/=]+$/i.test(saved.photo) ? saved.photo : '',
    reminders: saved.reminders === true, canNotify: saved.canNotify === true, exact: saved.exact === true };
}

function persistPreferences(next) {
  try {
    if (android && !android.savePreferences(next.language, next.theme, next.name.trim())) throw Error();
    if (!android) localStorage.setItem('mydompetPreferences', JSON.stringify(next));
    prefs = { ...next, name: next.name.trim() };
    return true;
  } catch (_) {
    notify(t('Tetapan gagal disimpan.'));
    return false;
  }
}

function accountIconKey(account) {
  if (account.bankIcon && account.bankIcon !== 'auto') return account.bankIcon;
  const name = account.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (/^mae/.test(name)) return 'mae';
  if (/^maybank/.test(name)) return 'maybank';
  if (name.startsWith('cimb')) return 'cimb';
  if (name.startsWith('bankislam')) return 'bank-islam';
  if (name.startsWith('bankrakyat')) return 'bank-rakyat';
  if (name.startsWith('ryt')) return 'ryt';
  if (/^(?:tng|touchngo|touchandgo)/.test(name)) return 'tng';
  if (/^(?:publicbank|publicislamic|pbe|mypb)/.test(name)) return 'public-bank';
  if (/^rhb/.test(name)) return 'rhb';
  if (/^(?:hongleong|hlb)/.test(name)) return 'hong-leong';
  if (/^(?:ambank|ambankgroup)/.test(name)) return 'ambank';
  if (/^(?:bsn|banksimpanannasional)/.test(name)) return 'bsn';
  if (/^affin/.test(name)) return 'affin';
  if (/^alliance/.test(name)) return 'alliance';
  if (/^(?:uob|unitedoverseas)/.test(name)) return 'uob';
  if (/^ocbc/.test(name)) return 'ocbc';
  if (/^hsbc/.test(name)) return 'hsbc';
  if (/^(?:standardchartered|scb|stanchart)/.test(name)) return 'standard-chartered';
  if (/^(?:bankmuamalat|muamalat)/.test(name)) return 'muamalat';
  if (/^(?:agrobank|agronet|bankpertanian)/.test(name)) return 'agrobank';
  if (/^(?:mbsb|mjourney)/.test(name)) return 'mbsb';
  if (/^gx/.test(name)) return 'gxbank';
  if (/^boost/.test(name)) return 'boost-bank';
  if (/^aeon/.test(name)) return 'aeon-bank';
  if (/^kaf/.test(name)) return 'kaf';
  if (/^alrajhi/.test(name)) return 'al-rajhi';
  return 'generic';
}

function accountBadge(key) {
  const generic = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">' +
    '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-14 5h4"/></svg>';
  return '<span class="bank-icon" data-bank="' + key + '" aria-hidden="true">' +
    (key === 'generic' ? generic : '') + '</span>';
}

let period = core.today().slice(0, 7);
let day = '';
let showFullCalendar = false;
let page = 'home';
let query = '';
let spendingSelection = '';
let state;
let blocked = false;
let modalSubmit;
let noticeTimer;

function read() {
  const json = android ? android.load() : localStorage.getItem('mydompet');
  if (json) return core.validate(JSON.parse(json));
  const initial = core.fresh();
  if (android && !android.save(JSON.stringify(initial))) throw new Error(t("Database gagal dimulakan."));
  return initial;
}

try { state = read(); }
catch (_) { state = core.fresh(); blocked = true; }

function notify(text) {
  const notice = $('#notice');
  clearTimeout(noticeTimer);
  notice.textContent = text;
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 3800);
}

function commit(next, allowRecovery = false) {
  if (blocked && !allowRecovery) throw new Error(t("Pulihkan backup sebelum menambah rekod."));
  const json = JSON.stringify(core.validate(next));
  if (android) {
    if (!android.save(json)) throw new Error(t("Data gagal disimpan. Rekod sebelumnya masih ada."));
  } else {
    localStorage.setItem('mydompet', json);
  }
  blocked = false;
  state = next;
}

function accountsOptions(selected) {
  return state.accounts.map(item => option(item.id, item.name, selected)).join('');
}

function periodInput() {
  return '<input class="period" aria-label="' + t("Pilih bulan") + '" id="period" ' + monthHint + ' value="' + esc(period) + '">';
}

function heading(title, right = '') {
  return '<div class="row page-heading"><h1>' + title + '</h1>' + right + '</div>';
}

function transactionRows(entries) {
  if (!entries.length) return empty(t("Tiada transaksi untuk paparan ini."));
  return entries.map(entry => {
    const account = get(state.accounts, entry.account).name;
    const plan = entry.kind === 'payment' ? get(state.plans, entry.plan).name : '';
    const route = entry.kind === 'transfer' ? account + ' → ' + get(state.accounts, entry.to).name : account;
    const title = entry.note || plan || (entry.category ? categoryLabel(entry.category) : t(core.metrics[entry.kind]));
    const color = entry.kind === 'income' ? 'positive' : entry.kind === 'transfer' ? '' : 'negative';
    const icon = entry.kind === 'expense' ? categoryIcon(entry.category) : '';
    return '<button type="button" class="row rule transaction-row" data-action="entry" data-key="' + esc(entry.id) + '"><span class="line"><strong class="transaction-title">' + icon + esc(title) +
      '</strong><span class="muted txn-meta">' + esc(route) + ' · ' + formatDate(entry.date) +
      '</span></span><span class="amount ' + color + '">' + signed(entry) + core.rm(entry.amount) +
      '</span><span class="chevron" aria-hidden="true">›</span></button>';
  }).join('');
}

function sortedEntries(entries) {
  return [...entries].reverse().sort((a, b) => b.date.localeCompare(a.date));
}

function home() {
  const balances = core.balances(state);
  const total = [...balances.values()].reduce((sum, value) => sum + value, 0);
  const thisMonth = core.report(state, core.today().slice(0, 7));
  const breakdown = state.accounts.map(account =>
    '<div class="balance-tile">' + accountBadge(accountIconKey(account)) +
    '<div class="account-tile-text"><span>' + esc(account.name) +
    '</span><b>' + core.rm(balances.get(account.id)) + '</b></div></div>').join('');
  const monthBudget = core.budget(state, core.today().slice(0, 7), balances);
  const reserved = state.accounts.filter(a => (monthBudget.accounts.get(a.id) || 0) > 0).map(a => {
    const amount = monthBudget.accounts.get(a.id);
    const gap = Math.max(0, amount - balances.get(a.id));
    return '<div class="row rule"><div><b>' + esc(a.name) + '</b><p class="muted">' + t('Perlu diasingkan') +
      '</p></div><div class="amount">' + core.rm(amount) +
      (gap ? '<p class="negative">' + t('Tak cukup') + ' ' + core.rm(gap) + '</p>' : '') + '</div></div>';
  }).join('');
  const reserveCard = reserved || monthBudget.unassigned ?
    card('<h2>' + t('Komitmen ikut akaun') + '</h2>' + reserved +
      (monthBudget.unassigned ? '<p class="muted">' + t('Akaun belum dipilih') + ' · ' + core.rm(monthBudget.unassigned) + '</p>' : '')) : '';
  const plus = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.7" aria-hidden="true"><path stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>';
  const accountIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4"/><path stroke-linecap="round" d="M7 9h10m-10 6h6"/></svg>';
  return '<section class="hero total-balance" aria-labelledby="total-balance-title"><div class="balance-main">' +
    '<div class="balance-figure"><h2 id="total-balance-title">' + t('Jumlah baki') + '</h2><strong>' +
    core.rm(total) + '</strong></div><div class="balance-buttons">' +
    '<button class="balance-button" type="button" data-action="entry" aria-label="' +
    t('Transaksi baharu') + '">' + plus + '</button></div></div></section>' +
    '<section class="account-section" aria-labelledby="home-accounts-title">' +
    '<div class="row account-heading"><h2 id="home-accounts-title">' + t('Akaun') + '</h2>' +
    '<button class="balance-toggle icon" type="button" aria-label="' + t('Pecahan baki akaun') +
    '" aria-controls="account-balances" aria-expanded="true">' + accountIcon + '</button></div>' +
    '<div id="account-balances">' +
    (breakdown ? '<div class="balance-grid">' + breakdown + '</div>' :
      '<p class="muted balance-empty">' + t('Belum ada akaun.') + '</p>') + '</div></section>' +
    (!android ? '<div class="quick-entry-shortcuts" role="group" aria-label="' + t('Pintasan transaksi') + '">' +
      button('quick-entry', '− ' + t('Rekod Belanja'), '', 'expense') +
      button('quick-entry', '+ ' + t('Rekod Pendapatan'), '', 'income') + '</div>' : '') +
    '<div class="home-shortcuts">' +
    '<button type="button" data-page="accounts">' + t('Semua akaun') + '</button>' +
    '<button type="button" data-page="plans">' + t('Komitmen') + '</button>' +
    '<button type="button" data-page="report">' + t('Laporan') + '</button></div>' +
    card('<h2>' + t('Bulan ini') + '</h2><div class="split">' + metric(t('Pendapatan'), thisMonth.income, 'positive') +
      metric(t('Perbelanjaan'), thisMonth.expense, 'negative') +
      metric(t('Anggaran boleh belanja'), monthBudget.available) +
      metric(t('Komitmen belum bayar'), monthBudget.remaining) + '</div>', 'month-summary') +
    card('<h2>' + t('Transaksi hari ini') + '</h2>' +
      transactionRows(sortedEntries(state.entries.filter(entry => entry.date === core.today())))) + reserveCard;
}

function accountsPage() {
  const balances = core.balances(state);
  const accounts = state.accounts.map(a =>
    '<div class="row rule account-row"><div class="account-identity">' + accountBadge(accountIconKey(a)) +
    '<div class="line"><strong>' + esc(a.name) + '</strong><p class="muted">' + t("Baki awal ") +
    core.rm(a.opening) + '</p></div></div><div class="stack"><span class="amount">' + core.rm(balances.get(a.id)) +
    '</span>' + button('account', t("Edit"), 'small', a.id) + '</div></div>').join('');
  return button('back-dashboard', t('Kembali ke ringkasan'), 'subtle') +
    heading(t('Akaun'), button('account', t('+ Tambah akaun'), 'primary')) +
    card(accounts || empty(t('Tambah akaun seperti Tunai, bank atau e-dompet untuk mula.')));
}

function listedEntries(range = core.transactionRange(period, day)) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const entries = state.entries.filter(entry => {
    if (entry.date < range.from || entry.date > range.through) return false;
    if (!terms.length) return true;
    const text = [entry.note, entry.category, categoryLabel(entry.category), t(core.metrics[entry.kind]),
      get(state.plans, entry.plan)?.name, get(state.accounts, entry.account)?.name,
      get(state.accounts, entry.to)?.name, core.rm(entry.amount), formatDate(entry.date)]
      .join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  return sortedEntries(entries);
}

function transactionTotals(entries) {
  const totals = core.cashTotals(entries);
  return metric(t('Jumlah duit masuk'), totals.income, 'positive') +
    metric(t('Jumlah duit keluar'), totals.expense, 'negative');
}

function entriesPage() {
  const range = core.transactionRange(period, day);
  const entries = listedEntries(range);
  const rangeLabel = formatDate(range.from) + (range.from === range.through ? '' : ' – ' + formatDate(range.through));
  const dates = new Set(state.entries.filter(entry => entry.date.startsWith(period)).map(entry => entry.date));
  return heading(t("Transaksi"), button('entry', t("+ Transaksi"), 'primary')) +
    '<label class="field transaction-search">' + t("Cari transaksi") +
    '<input id="transaction-search" type="search" maxlength="100" placeholder="' + t("Nota, kategori atau akaun") + '" value="' +
    esc(query) + '"></label>' +
    card('<div class="row">' + button('toggle-calendar', '▦ ' + rangeLabel, 'calendar-range') +
      (day ? button('clear-day', t("Semua hari")) : '') + '</div>' +
      (showFullCalendar ? '<div class="row calendar-month"><h2>' + t("Kalendar") + '</h2>' + periodInput() + '</div>' + calendarGrid(dates) : weekStrip(dates))) +
    card('<div id="transaction-totals" class="split">' +
      transactionTotals(entries) + '</div>') +
    card('<h2>' + t("Rekod transaksi") + '</h2><div id="transaction-results" class="stack">' +
      transactionRows(entries) + '</div>');
}

function weekStrip(dates) {
  const now = core.today();
  const anchor = day || (period === now.slice(0,7) ? now : period + '-01');
  const start = new Date(anchor + 'T12:00:00Z');
  start.setUTCDate(start.getUTCDate() - (start.getUTCDay()+6)%7);
  const formatter = new Intl.DateTimeFormat(prefs.language + '-MY', {weekday:'short',timeZone:'UTC'});
  return '<div class="week-strip">' + Array.from({length:7}, (_, i) => {
    const date = new Date(start.getTime() + i * 86400000);
    const key = date.toISOString().slice(0,10);
    const classes = (key === now ? 'today ' : '') + (dates.has(key) ? 'dot' : '');
    return '<button type="button" data-action="day" data-key="' + key + '" class="' + classes +
      '" aria-label="' + formatDate(key) + '" aria-pressed="' + (key === day) + '"' +
      (key.slice(0,7) !== period ? ' disabled' : '') + '><small>' + formatter.format(date) +
      '</small><b>' + date.getUTCDate() + '</b></button>';
  }).join('') + '</div>';
}

function calendarGrid(dates) {
  const [year, month] = period.split('-').map(Number);
  const first = new Date(Date.UTC(year, month - 1, 1));
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  let parts = [t("Isn"), t("Sel"), t("Rab"), t("Kha"), t("Jum"), t("Sab"), t("Ahd")].map(d => '<small>' + d + '</small>').join('');
  parts += '<span></span>'.repeat((first.getUTCDay() + 6) % 7);
  for (let number = 1; number <= last; number++) {
    const key = period + '-' + core.pad(number);
    parts += '<button type="button" class="' + (dates.has(key) ? 'dot' : '') +
      '" data-action="day" data-key="' + key + '" aria-pressed="' + (day === key) + '" aria-label="' +
      formatDate(key) + '">' + number + '</button>';
  }
  return '<div class="calendar">' + parts + '</div>';
}

function plansPage() {
  const plans = state.plans.filter(p => core.active(p, period)).sort((a,b) => a.day - b.day);
  const totals = plans.reduce((result, plan) => {
    const paid = Math.min(plan.amount, core.paid(state, plan.id, period));
    return {paid:result.paid+paid, due:result.due+plan.amount-paid};
  }, {paid:0,due:0});
  const percent = totals.paid+totals.due ? Math.round(totals.paid/(totals.paid+totals.due)*100) : 0;
  const items = plans.map(p => {
    const paid = core.paid(state, p.id, period);
    const status = paid >= p.amount ? t("Selesai") : paid > 0 ? t("Bayaran Separa") : t("Belum bayar");
    return '<div class="commitment-row"><div class="row"><div class="line"><h2>' + esc(p.name) + '</h2><p class="muted">' + t("Tarikh akhir ") + '' +
      formatDate(core.due(p, period)) + '</p>' +
      (p.sourceAccount ? '<p class="muted">' + esc(get(state.accounts, p.sourceAccount).name) + '</p>' : '') + '</div><span class="pill ' + (paid < p.amount ? 'pending' : 'paid') +
      '">' + status + '</span></div><p>' + core.rm(paid) + ' / ' + core.rm(p.amount) +
      '</p><div class="row wrap">' + button('plan', t("Edit"), '', p.id) +
      (paid < p.amount ? button('pay', t("Rekod bayaran"), 'primary', p.id) : '') + '</div></div>';
  }).join('');
  return heading(t("Komitmen"), button('plan', t("+ Komitmen"), 'primary')) +
    card('<div class="row"><h2>' + t("Bulan komitmen") + '</h2>' + periodInput() + '</div>') +
    (items ? '<section class="hero commitment-hero"><div class="split hero-metrics">' +
      metric(t('Dibayar'), totals.paid) + metric(t('Baki tertunggak'), totals.due) +
      '</div><progress max="100" value="' + percent + '" aria-label="' + t('Kemajuan bayaran') + '"></progress></section>' +
      card(items) : card(empty(t("Tiada komitmen aktif untuk bulan ini."))));
}

const chartColors = ['#224a8b', '#008575', '#8f438f', '#b84b35', '#5f7427', '#725bb1', '#866224', '#246b83', '#3e5570'];


function spendingChart(report) {
  const groups = [...report.groups.values()].sort((a, b) =>
    b.amount - a.amount || a.label.localeCompare(b.label));
  const selected = groups.find(group => group.key === spendingSelection);
  const percentFormat = new Intl.NumberFormat(prefs.language + '-MY', { maximumFractionDigits: 1 });
  if (!groups.length) return card('<h2>' + t("Carta perbelanjaan") + '</h2>' + empty(t("Tiada perbelanjaan untuk bulan ini.")));
  let offset = 0;
  const arcs = groups.map((group, index) => {
    const share = group.amount / report.expense * 100;
    const arc = '<circle cx="60" cy="60" r="46" pathLength="100" fill="none" stroke-width="16" ' +
      'stroke="' + chartColors[index % chartColors.length] + '" stroke-dasharray="' + share +
      ' ' + (100 - share) + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 60 60)" ' +
      'data-spending="' + esc(group.key) + '"' +
      (selected && selected.key !== group.key ? ' opacity="0.32"' : '') + '/>';
    offset += share;
    return arc;
  }).join('');
  const legend = groups.map((group, index) =>
    '<button type="button" class="spending-key" data-spending="' + esc(group.key) +
    '" aria-pressed="' + (selected?.key === group.key) + '" aria-controls="spending-details">' +
    '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="' +
    chartColors[index % chartColors.length] + '"/></svg><span class="line">' +
    (group.key === 'payment' ? '<span class="category-icon" aria-hidden="true">◷</span>' : categoryIcon(group.label)) +
    esc(group.key === 'payment' ? t(group.label) : categoryLabel(group.label)) + '</span><span class="spending-value"><strong>' + core.rm(group.amount) + '</strong><small>' +
    percentFormat.format(group.amount / report.expense * 100) + '%</small></span></button>').join('');
  const details = selected ? '<section id="spending-details" class="stack"><h2>' + t("Transaksi · ") + '' +
    esc(selected.key === 'payment' ? t(selected.label) : categoryLabel(selected.label)) + '</h2>' + transactionRows(sortedEntries(selected.entries)) + '</section>' :
    '<section id="spending-details" hidden></section>';
  return card('<h2>' + t("Carta perbelanjaan") + '</h2><div class="spending-chart">' +
    '<svg viewBox="0 0 120 120" aria-hidden="true">' + arcs + '</svg>' +
    '<div class="chart-total"><small>' + t("Jumlah belanja") + '</small><strong>' + core.rm(report.expense) +
    '</strong></div></div><p class="muted">' + t("Tekan segmen atau kategori untuk lihat transaksi.") + '</p>' +
    '<div class="spending-legend">' + legend + '</div>' + details);
}

function reportPage() {
  const report = core.report(state, period);
  const net = report.income - report.expense;
  return heading(t("Laporan"), periodInput()) + card('<h2>' + t("Aliran tunai") + '</h2><div class="net-flow">' + metric(t("Aliran bersih"), net, net < 0 ? 'negative' : 'positive') + '</div><div class="split">' +
    metric(t("Pendapatan"), report.income, 'positive') + metric(t("Perbelanjaan"), report.expense, 'negative') +
    metric(t("Bayaran komitmen"), report.payments, 'negative') +
    '</div><p class="muted">' + t("Jumlah belanja termasuk bayaran komitmen. Pindahan antara akaun dikecualikan.") + '</p>') +
    spendingChart(report);
}

function settingsPanel(title, body, subtitle = '') {
  return '<details class="settings-panel"><summary><span class="settings-label"><strong>' + title + '</strong>' +
    (subtitle ? '<small>' + esc(subtitle) + '</small>' : '') + '</span><span aria-hidden="true">›</span></summary>' +
    '<div class="settings-body">' + body + '</div></details>';
}

function settings() {
  const languages = option('ms', 'Bahasa Melayu', prefs.language) + option('en', 'English', prefs.language);
  const languageIndex = prefs.language === 'en' ? 1 : 0;
  const themeOptions = Object.entries(themes).map(([key, labels]) => option(key, labels[languageIndex], prefs.theme)).join('');
  const palette = '<div class="palette-preview" aria-hidden="true">' + themes[prefs.theme][2]
    .map(color => '<svg viewBox="0 0 32 10" width="32" height="10"><rect width="32" height="10" rx="5" fill="' + color + '"/></svg>').join('') + '</div>';
  const times = prefs.language === 'en' ? '10:30 AM · 2:00 PM · 7:00 PM · 11:00 PM' : '10:30 pagi · 2:00 petang · 7:00 malam · 11:00 malam';
  const permissions = prefs.reminders && !prefs.canNotify ?
    '<p class="muted">' + t('Benarkan notifikasi pada telefon untuk menerima peringatan.') + '</p>' +
    button('notification-settings', t('Buka tetapan notifikasi')) :
    prefs.reminders && !prefs.exact ?
      '<p class="muted">' + t('Masa penghantaran mungkin lewat tanpa kebenaran waktu tepat.') + '</p>' +
      button('exact-settings', t('Benarkan waktu tepat')) : '';
  return heading(t('Tetapan')) +
    settingsPanel(t('Akaun'), '<div class="row wrap">' +
      button('account', t('+ Tambah akaun'), 'primary') +
      '<button type="button" data-page="accounts">' + t('Urus akaun') + '</button></div>' +
      (state.accounts.length ? '<div class="settings-accounts stack">' + state.accounts.map(account =>
        '<button type="button" class="account-icon-action" data-action="account" data-key="' + esc(account.id) + '">' +
        accountBadge(accountIconKey(account)) + '<span class="line">' + esc(account.name) + '</span>' +
        '<small>' + t('Ikon akaun') + '</small></button>').join('') + '</div>' : '')) +
    settingsPanel(t('Paparan'), select('language', t('Bahasa'), languages) + select('theme', t('Tema warna'), themeOptions) + palette,
      themes[prefs.theme][languageIndex]) +
    (android ? settingsPanel(t('Peringatan harian'), '<p class="muted">' + times + '</p>' +
      button('reminders', t(prefs.reminders ? 'Matikan peringatan' : 'Aktifkan peringatan'), prefs.reminders ? '' : 'primary') +
      permissions) : '') +
    settingsPanel(t('Backup & pulihkan'), '<p class="muted">' +
      t('Simpan salinan JSON di lokasi pilihan kau. ') + t('Fail mengandungi rekod kewangan dalam teks biasa.') +
      '</p><p class="muted">' + t('Backup terakhir') + ' · ' + backupDate(localSettings('backup-date')) +
      '</p><div class="row wrap">' + button('export', t('Eksport backup'), 'primary') +
      button('import', t('Pulihkan backup')) + (readRecovery() ? button('undo-restore', t('Undur pemulihan terakhir')) : '') + '</div>') +
    settingsPanel(t('Maklum balas dan cadangan'), '<div class="row wrap">' +
      button('feedback', t('Maklum balas')) + button('suggestion', t('Cadangan')) + '</div>') +
    settingsPanel(t('Bantuan'), '<details><summary>' + t('Pindahan dan belanja') +
      '</summary><p>' + t('Pindahan mengubah dua baki akaun. Belanja mengurangkan baki dan masuk dalam laporan perbelanjaan.') +
      '</p></details><details><summary>' + t('Bayaran komitmen separa') +
      '</summary><p>' + t('Pilih bulan komitmen, tekan Rekod bayaran dan masukkan amaun sebenar yang dibayar.') +
      '</p></details><details><summary>' + t('Backup sebelum tukar telefon') +
      '</summary><p>' + t('Eksport salinan JSON, pindahkan fail ke telefon baharu dan pilih Pulihkan backup.') +
      '</p></details>' + button('guide', t('Panduan kali pertama'))) +
    (analyticsAvailable ? settingsPanel(t('Analitik penggunaan'), '<p class="muted">' +
      t('Jika dihidupkan, MyDompet menghantar ID pemasangan rawak, platform, versi dan masa dibuka. Rekod kewangan kekal pada peranti.') +
      '</p>' + button('analytics', t(localSettings('analytics') === 'on' ? 'Matikan analitik' : 'Hidupkan analitik'))) : '') +
    settingsPanel(t('Tentang & Kemas Kini'), '<p class="muted">' + t('Rekod disimpan pada peranti ini.') +
      '</p>' + (availableUpdate ? '<p>' + esc(availableUpdate.version) + ' · ' + esc(availableUpdate.notesByLanguage?.[prefs.language] || availableUpdate.notes) + '</p>' +
      button('apply-update', t('Kemas kini baharu'), 'primary') : '') +
      ((android || 'serviceWorker' in navigator) ? button('check-update', t('Semak kemas kini')) : ''), appName + ' ' + appVersion);
}

window.refreshAndroidPreferences = () => {
  prefs = readPreferences();
  if (!dialog.open) render();
};

const pages = { home, accounts: accountsPage, entries: entriesPage, plans: plansPage, report: reportPage, settings };
function render() {
  document.documentElement.lang = prefs.language;
  document.documentElement.dataset.theme = prefs.theme;
  document.body.dataset.page = page;
  nav.setAttribute('aria-label', t('Menu utama'));
  $('#close').setAttribute('aria-label', t('Tutup'));
  $('#backup-file').setAttribute('aria-label', t('Pilih fail backup'));
  for (const label of document.querySelectorAll('[data-label]')) label.textContent = t(label.dataset.label);
  const activePage = page === 'accounts' ? 'home' : page;
  navButtons.forEach(button => {
    if (button.dataset.page === activePage) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  const opened = [...main.querySelectorAll('.settings-panel')].map(panel => panel.open);
  main.innerHTML = blocked ? heading(t("Pemulihan data")) +
    card(empty(t("Rekod sedia ada gagal dibaca. Pulihkan fail backup untuk sambung.")) + button('import', t("Pulihkan backup"), 'primary')) :
    pages[page]();
  main.querySelectorAll('.settings-panel').forEach((panel, index) => {
    panel.open = Boolean(opened[index]);
  });
}

function modal(title, html, submit, text = t("Simpan")) {
  $('#dialog-title').textContent = title;
  $('#fields').innerHTML = html;
  $('#form-error').textContent = '';
  $('#submit').textContent = text;
  modalSubmit = submit;
  if (!dialog.open) {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }
}

function closeDialog() {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
  setTimeout(offerUpdate, 0);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const submit = $('#submit');
  if(submit.disabled || !dialog.open)return;
  submit.disabled = true;
  try {
    const completed = modalSubmit(new FormData(form));
    if (completed === false) return;
    closeDialog();
    render();
  } catch (error) { $('#form-error').textContent = t(error.message); }
  finally { submit.disabled = false; }
});

function confirmDelete(title, summary, change) {
  modal(title, '<p>' + summary + '</p>', () => { commit(change()); notify(t("Rekod dipadam.")); }, t("Padam"));
}

function editAccount(key) {
  const current = get(state.accounts, key);
  const icon = current?.bankIcon || 'auto';
  const choices = [['auto', t('Ikut nama akaun')], ['generic', t('Ikon umum')], ...Object.entries(bankNames)]
    .map(([value, label]) => option(value, label, icon)).join('');
  modal(current ? t("Edit akaun") : t("Akaun baharu"),
    field('name', t("Nama akaun"), 'required maxlength="80"', current?.name) +
    amountField(t("Baki awal (RM)"), current ? fromCents(current.opening) : '0') +
    '<div class="account-icon-field"><div id="account-icon-preview"></div>' +
    select('bankIcon', t('Ikon akaun'), choices) + '</div>' +
    (current ? button('drop-account', t("Padam akaun"), 'danger', current.id) : ''), data => {
      const account = {
        ...current,
        id: current?.id || core.id(),
        name: String(data.get('name')).trim(),
        opening: core.money(data.get('amount')),
        bankIcon: data.get('bankIcon'),
      };
      const accounts = current ? state.accounts.map(a => a.id === current.id ? account : a) : [...state.accounts, account];
      commit({ ...state, accounts });
      notify(t("Akaun disimpan."));
    });

  const refreshIcon = () => {
    $('#account-icon-preview').innerHTML = accountBadge(accountIconKey({
      name: form.elements.name.value,
      bankIcon: form.elements.bankIcon.value,
    }));
  };
  form.elements.name.addEventListener('input', refreshIcon);
  form.elements.bankIcon.addEventListener('change', refreshIcon);
  refreshIcon();
}

function editPlan(key) {
  const current = get(state.plans, key);
  modal(current ? t("Edit komitmen") : t("Komitmen baharu"),
    field('name', t("Nama komitmen"), 'required maxlength="80"', current?.name) +
    amountField(t("Amaun bulanan (RM)"), current ? fromCents(current.amount) : '') +
    select('sourceAccount', t('Akaun bayaran'), option('', t('Akaun belum dipilih'), !current?.sourceAccount ? '' : null) +
      accountsOptions(current?.sourceAccount)) +
    field('day', t("Hari bayar setiap bulan"), 'type="number" min="1" max="31" required', current?.day || 1) +
    field('first', t("Bulan mula"), monthHint + ' required', current?.first || period) +
    field('last', t("Bulan terakhir (pilihan)"), monthHint, current?.last) +
    (current ? '<p class="muted">' + t("Perubahan amaun turut mengubah sasaran bulan terdahulu untuk komitmen ini.") + '</p>' +
      button('drop-plan', t("Padam komitmen"), 'danger', current.id) : ''), data => {
      const plan = { id: current?.id || core.id(), name: String(data.get('name')).trim(), amount: core.money(data.get('amount')),
        day: Number(data.get('day')), first: data.get('first'), last: data.get('last') || null,
        sourceAccount: data.get('sourceAccount') || null };
      const plans = current ? state.plans.map(p => p.id === current.id ? plan : p) : [...state.plans, plan];
      commit({ ...state, plans });
      notify(t("Komitmen disimpan."));
    });
}

function categoryPicker(value) {
  const selected = categories.has(categoryKey(value)) ? categoryKey(value) : value ? otherCategory : '';
  const custom = selected === otherCategory && value !== otherCategory ? value : '';
  const options = Array.from(categories.keys(), name =>
    '<button type="button" class="category-option" data-category="' + esc(name) +
    '" aria-pressed="' + (name === selected) + '">' + categoryIcon(name) +
    '<span>' + esc(categoryLabel(name)) + '</span></button>').join('');
  return '<div id="category" class="field"><span id="category-label">' + t("Kategori (pilihan)") + '</span>' +
    '<button id="category-toggle" class="category-toggle" type="button" aria-controls="category-options" aria-expanded="false">' +
    '<span id="category-summary">' + categoryIcon(selected) + '<span>' + esc(value ? categoryLabel(value) : t("Pilih kategori")) +
    '</span></span><span aria-hidden="true">⌄</span></button>' +
    '<div id="category-options" class="category-grid" role="group" aria-labelledby="category-label" hidden>' + options +
    '<button type="button" class="category-reset" data-category="">' + t("Kosongkan pilihan") + '</button></div>' +
    '<input type="hidden" name="categoryChoice" value="' + esc(selected) + '">' +
    '<div id="custom-category"' + (selected === otherCategory ? '' : ' hidden') + '>' +
    field('customCategory', t("Nama kategori sendiri (pilihan)"), 'maxlength="80" placeholder="' + t("Contoh: Kamera") + '"', custom) +
    '</div></div>';
}

function togglePanel(control) {
  const panel = document.getElementById(control.getAttribute('aria-controls'));
  panel.hidden = !panel.hidden;
  control.setAttribute('aria-expanded', String(!panel.hidden));
}

function chooseCategory(name) {
  form.elements.categoryChoice.value = name;
  const custom = $('#custom-category');
  custom.hidden = name !== otherCategory;
  $('#category-options').querySelectorAll('[aria-pressed]').forEach(control =>
    control.setAttribute('aria-pressed', String(control.dataset.category === name)));
  $('#category-summary').innerHTML = categoryIcon(name) + '<span>' + esc(name ? categoryLabel(name) : t("Pilih kategori")) + '</span>';
  togglePanel($('#category-toggle'));
  if (!custom.hidden) form.elements.customCategory.focus();
  else $('#category-toggle').focus();
}

function editEntry(key, planKey = '', quickKind = '') {
  if (!state.accounts.length) {
    notify(t("Tambah sekurang-kurangnya satu akaun dahulu."));
    editAccount('');
    return;
  }
  const current = get(state.entries, key);
  const plan = get(state.plans, planKey || current?.plan);
  const isPayment = Boolean(plan);
  const entryId = current?.id || core.id();
  const entryKind = quickKind || current?.kind || (isPayment ? 'payment' : 'expense');
  const paymentPeriod = current?.period || period;
  const amount = current ? fromCents(current.amount) :
    isPayment ? fromCents(Math.max(0, plan.amount - core.paid(state, plan.id, paymentPeriod))) : '';
  const choices = ['expense', 'income', 'transfer'].map(name => option(name, t(core.metrics[name]), entryKind)).join('');
  modal(quickKind ? t(quickKind === 'income' ? 'Rekod Pendapatan' : 'Rekod Belanja') : isPayment ? t("Bayaran ") + plan.name : current ? t("Edit transaksi") : t("Transaksi baharu"),
    (isPayment ? '<p class="muted">' + t("Bulan komitmen ") + '' + esc(paymentPeriod) + '</p>' : quickKind ? '<input type="hidden" name="kind" value="' + entryKind + '">' : select('kind', t("Jenis"), choices)) +
    field('date', t("Tarikh transaksi"), dateHint, current?.date || (quickKind || isPayment || page === 'home' ? core.today() : day || core.today())) +
    select('account', t('Akaun transaksi'), accountsOptions(current?.account || plan?.sourceAccount)) +
    '<div id="destination">' + select('to', t("Akaun terima"), accountsOptions(current?.to)) + '</div>' +
    amountField(t("Amaun (RM)"), amount) +
    categoryPicker(current?.category) +
    field('note', t("Nota (pilihan)"), 'maxlength="160"', current?.note) +
    (current ? button('drop-entry', t("Padam transaksi"), 'danger', current.id) : ''), data => {
      const kind = isPayment ? 'payment' : data.get('kind');
      const entry = { id: entryId, kind, date: data.get('date'), account: data.get('account'),
        amount: core.money(data.get('amount')), note: String(data.get('note')).trim() };
      if (kind === 'transfer') entry.to = data.get('to');
      if (kind === 'expense') {
        const selected = data.get('categoryChoice');
        const custom = String(data.get('customCategory')).trim();
        entry.category = selected === otherCategory ? custom || otherCategory : selected;
      }
      if (isPayment) {
        entry.plan = plan.id;
        entry.period = paymentPeriod;
        const already = core.paid(state, plan.id, paymentPeriod) - (current?.amount || 0);
        if (entry.amount + already > plan.amount) throw new Error(t("Amaun melebihi baki komitmen."));
      }
      commit(current ? { ...state, entries: state.entries.map(e => e.id === entryId ? entry : e) } : core.addEntry(state, entry));
      notify(t("Transaksi disimpan."));
    });

  const updateFields = () => {
    const kind = form.elements.kind?.value || 'payment';
    $('#destination').hidden = kind !== 'transfer';
    $('#category').hidden = kind !== 'expense';
    if (kind !== 'expense' && !$('#category-options').hidden) togglePanel($('#category-toggle'));
  };
  form.elements.kind?.addEventListener('change', updateFields);
  updateFields();
  if (quickKind) form.elements.amount.focus();
}

function readRecovery() {
  try { return android ? android.readRecovery?.() : localStorage.getItem('mydompet-recovery'); }
  catch (_) { return null; }
}
function restoreState(next) {
  if (android?.restoreWithCheckpoint) {
    if (!android.restoreWithCheckpoint(JSON.stringify(core.validate(next)), !blocked)) {
      throw new Error('Rekod gagal dipulihkan dengan selamat.');
    }
    state = next;
    blocked = false;
    return;
  }
  if (!android && !blocked) localStorage.setItem('mydompet-recovery', JSON.stringify(state));
  commit(next, true);
}
function undoRestore() {
  const snapshot = readRecovery();
  if (!snapshot) return;
  modal(t('Undur pemulihan?'), '<p>' +
    t('Pulihkan salinan sebelum penggantian rekod terakhir.') +
    '</p>', () => {
      restoreState(core.validate(JSON.parse(snapshot)));
      page = 'home';
      notify(t('Backup dipulihkan.'));
    }, t('Pulihkan backup'));
}

window.receiveBackup = (text) => {
  try {
    const next = core.validate(JSON.parse(text));
    const dateLabel = backupDate(next.backupCreatedAt);
    delete next.backupCreatedAt;
    modal(t("Pulihkan backup"), '<p>' + t('Tarikh backup') + ' · ' + dateLabel + '</p><p>' + t("Ini menggantikan semua data MyDompet pada peranti dengan ") + '' + next.accounts.length +
      t(" akaun, ") + next.plans.length + t(" komitmen dan ") + next.entries.length + t(' transaksi daripada fail ini.') + '</p>',
    () => { restoreState(next); page = 'home'; notify(t("Backup dipulihkan.")); }, t("Gantikan data"));
  } catch (error) { notify(error instanceof SyntaxError ? t("Format fail backup tidak sah.") : t(error.message || "Backup tidak sah.")); }
};

window.checkAndroidQuickEntry = () => {
  const kind = android?.takeQuickEntry?.();
  if (!['expense', 'income'].includes(kind) || blocked) return;
  if (dialog.open) closeDialog();
  page = 'entries';
  render();
  editEntry('', '', kind);
};

window.checkAndroidBackup = () => {
  const backup = android?.takeBackup();
  if (backup != null) window.receiveBackup(backup);
};

document.addEventListener('change', event => {
  const field = event.target;
  if (page === 'settings' && ['language', 'theme'].includes(field.name)) {
    persistPreferences({ ...prefs, [field.name]: field.value });
    render();
    return;
  }
  if (event.target.id === 'period' && core.month(event.target.value)) {
    period = event.target.value;
    day = '';
    spendingSelection = '';
    render();
  }
});

document.addEventListener('input', event => {
  if (event.target.id !== 'transaction-search') return;
  query = event.target.value;
  const entries = listedEntries();
  $('#transaction-totals').innerHTML = transactionTotals(entries);
  $('#transaction-results').innerHTML = transactionRows(entries);
});

const actions = {
  reminders: () => android?.setReminders?.(!prefs.reminders),
  'notification-settings': () => android?.reminderSettings?.(false),
  'exact-settings': () => android?.reminderSettings?.(true),
  feedback: () => openFeedback('Feedback'),
  suggestion: () => openFeedback('Suggestion'),
  guide: openGuide,
  'skip-guide': finishGuide,
  'apply-update': applyUpdate,
  'check-update': () => checkUpdate(true),
  analytics: () => {
    const enabled = localSettings('analytics') !== 'on';
    if (!putLocalSetting('analytics', enabled ? 'on' : 'off')) return;
    render();
    if (enabled) sendAnalytics();
  },
  'back-dashboard': () => switchPage('home'),
  'quick-entry': openQuickEntry,
  account: editAccount,
  plan: editPlan,
  entry: editEntry,
  pay: key => editEntry('', key),
  day: key => { day = day === key ? '' : key; render(); },
  'clear-day': () => { day = ''; render(); },
  'toggle-calendar': () => { showFullCalendar = !showFullCalendar; render(); },
  'undo-restore': undoRestore,
  'drop-account': key => confirmDelete(t("Padam akaun?"), t("Akaun kosong akan dikeluarkan."), () => core.removeAccount(state, key)),
  'drop-plan': key => confirmDelete(t("Padam komitmen?"), t("Komitmen ini akan dikeluarkan."), () => core.removePlan(state, key)),
  'drop-entry': key => confirmDelete(t("Padam transaksi?"), t("Baki dan laporan akan dikira semula."), () =>
    ({ ...state, entries: state.entries.filter(e => e.id !== key) })),
  export: exportBackup,
  import: () => android ? android.importBackup() : $('#backup-file').click()
};

document.addEventListener('click', event => {
  const segment = event.target.closest('[data-spending]');
  if (segment) {
    const key = segment.dataset.spending;
    spendingSelection = spendingSelection === key ? '' : key;
    render();
    if (segment.tagName === 'BUTTON') {
      Array.from(document.querySelectorAll('.spending-key')).find(item => item.dataset.spending === key)?.focus();
    }
    return;
  }
  const control = event.target.closest('button');
  if (!control) return;
  if (control.matches('.balance-toggle, #category-toggle')) { togglePanel(control); return; }
  if (control.hasAttribute('data-category')) { chooseCategory(control.dataset.category); return; }
  if (control.id === 'close') { closeDialog(); return; }
  const next = control.dataset.page;
  if (next) { switchPage(next); return; }
  if (control.dataset.action) actions[control.dataset.action]?.(control.dataset.key);
});


const tabOrder = navButtons.map(button => button.dataset.page);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let swipe = null;
let dragFrame = 0;
let pageMotion;
let leavingPage = false;
let ignoreTouchClick = false;

const slideOffset = x => 'translate3d(' + x + 'px, 0, 0)';

function clearPageMotion() {
  cancelAnimationFrame(dragFrame);
  dragFrame = 0;
  pageMotion?.cancel();
  pageMotion = null;
  main.style.removeProperty('transform');
}

function playSlide(from, to, duration, fromOpacity = 1, toOpacity = 1) {
  clearPageMotion();
  const animation = main.animate([
    { transform: slideOffset(from), opacity: fromOpacity },
    { transform: slideOffset(to), opacity: toOpacity },
  ], { duration, easing: 'cubic-bezier(.22,.72,.23,1)', fill: 'both' });
  pageMotion = animation;
  return animation;
}

function settleSlide(from, opacity = 1) {
  if (!from || reducedMotion.matches || !main.animate) {
    clearPageMotion();
    return;
  }
  const animation = playSlide(from, 0, 285, opacity);
  animation.onfinish = () => {
    if (pageMotion === animation) clearPageMotion();
  };
}

function switchPage(next, dragOffset = 0) {
  const previousTab = tabOrder.indexOf(page === 'accounts' ? 'home' : page);
  const direction = Math.sign(tabOrder.indexOf(next) - previousTab);
  const distance = Math.min(124, main.clientWidth * .29);
  swipe = null;
  leavingPage = false;
  clearPageMotion();

  function showPage() {
    leavingPage = false;
    page = next;
    render();
    window.scrollTo(0, 0);
    settleSlide(direction * distance * (dragOffset ? .72 : 1), .78);
  }

  if (!dragOffset || !direction || reducedMotion.matches || !main.animate) {
    showPage();
    return;
  }
  leavingPage = true;
  const exitDistance = Math.max(distance, Math.abs(dragOffset) + 20);
  const animation = playSlide(dragOffset, -direction * exitDistance, 110, 1, .2);
  animation.onfinish = () => {
    if (pageMotion === animation) showPage();
  };
}

function dragOffsetAt(dx, gesture) {
  const neighbor = tabOrder[gesture.tab - Math.sign(dx)];
  const limit = neighbor ? gesture.width * .66 : 32;
  return dx / (1 + Math.abs(dx) / limit);
}

main.addEventListener('pointerdown', event => {
  if (!event.isPrimary) return;
  ignoreTouchClick = false;
  if (event.pointerType !== 'touch' || leavingPage) return;
  const tab = tabOrder.indexOf(page);
  if (tab < 0 || dialog.open || event.clientX < 24 || event.clientX > window.innerWidth - 24 ||
      event.target.closest('input, select, textarea, label, [data-spending], [contenteditable]')) return;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, tab, width: main.clientWidth, offset: 0, horizontal: false };
}, { passive: true });

main.addEventListener('pointermove', event => {
  if (!swipe || swipe.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  if (!swipe.horizontal) {
    if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
      swipe = null;
      return;
    }
    if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy) * 1.35) return;
    swipe.horizontal = true;
    ignoreTouchClick = true;
    if (main.setPointerCapture) main.setPointerCapture(event.pointerId);
    clearPageMotion();
  }
  if (reducedMotion.matches) return;
  swipe.offset = dragOffsetAt(dx, swipe);
  if (!dragFrame) {
    dragFrame = requestAnimationFrame(() => {
      dragFrame = 0;
      if (swipe) main.style.transform = slideOffset(swipe.offset);
    });
  }
}, { passive: true });

function finishSwipe(event) {
  if (!swipe || swipe.id !== event.pointerId) return;
  const start = swipe;
  swipe = null;
  if (!start.horizontal) return;
  const dx = event.clientX - start.x;
  const next = tabOrder[start.tab - Math.sign(dx)];
  const enoughDistance = Math.abs(dx) >= Math.min(70, start.width * .18);
  const quickFlick = Math.abs(dx) >= 35 && event.timeStamp - start.time < 185;
  if (event.type === 'pointerup' && next && !dialog.open && (enoughDistance || quickFlick)) {
    switchPage(next, dragOffsetAt(dx, start));
    return;
  }
  settleSlide(start.offset);
}

main.addEventListener('pointerup', finishSwipe, { passive: true });
main.addEventListener('pointercancel', finishSwipe, { passive: true });
main.addEventListener('lostpointercapture', event => {
  if (event.target === main) finishSwipe(event);
}, { passive: true });
main.addEventListener('click', event => {
  if (!ignoreTouchClick || !event.detail) return;
  ignoreTouchClick = false;
  event.preventDefault();
  event.stopPropagation();
}, true);

function openQuickEntry(kind) {
  if (!['expense', 'income'].includes(kind) || blocked || dialog.open) return;
  switchPage('entries');
  editEntry('', '', kind);
}

let availableUpdate;
let webRegistration;
let checkedOnOpen = false;
let analyticsSent = false;
let currentDate = core.today();

function backupDate(value) {
  const date = new Date(value || NaN);
  return Number.isFinite(date.getTime())
    ? esc(new Intl.DateTimeFormat(prefs.language + '-MY', { dateStyle: 'medium' }).format(date))
    : t('Tidak diketahui');
}

async function exportBackup() {
  if (blocked) return;
  if (android) { android.exportBackup(); return; }
  const timestamp = new Date().toISOString();
  const name = 'MyDompet-backup-' + core.today() + '.json';
  const data = JSON.stringify({ ...state, backupCreatedAt: timestamp });
  const backup = new File([data], name, { type: 'application/json' });
  const shareData = { files: [backup] };
  let shared = false;
  if (navigator.canShare?.(shareData)) {
    try {
      await navigator.share(shareData);
      shared = true;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  if (!shared) {
    const url = URL.createObjectURL(backup);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  putLocalSetting('backup-date', timestamp);
  render();
}

$('#backup-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    notify(t('Fail backup melebihi 8 MB.'));
    return;
  }
  try { window.receiveBackup(await file.text()); }
  catch (_) { notify(t('Fail backup tidak dapat dibaca.')); }
});

function openFeedback(kind) {
  const subject = '[MyDompet ' + kind + '] v' + appVersion;
  if (android) { android.openFeedback(feedbackAddress, subject); return; }
  window.location.href = 'mailto:' + feedbackAddress + '?subject=' + encodeURIComponent(subject);
}

function finishGuide() {
  putLocalSetting('guide', 'done');
  closeDialog();
}

function openGuide() {
  modal(t('Panduan kali pertama'),
    '<ol><li>' + t('Tambah akaun dan masukkan baki awal.') +
    '</li><li>' + t('Pilih Transaksi Baharu dan rekod duit masuk atau keluar.') +
    '</li></ol>' + button('skip-guide', t('Langkau')), () => {
      putLocalSetting('guide', 'done');
      page = 'accounts';
      if (!state.accounts.length) setTimeout(() => editAccount(''), 0);
    }, t('Tambah akaun'));
}

function applyUpdate() {
  if (!availableUpdate) return;
  if (!webRegistration?.waiting) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  webRegistration.waiting.postMessage({ type: 'activate-update' });
}

function offerUpdate() {
  if (!availableUpdate || checkedOnOpen || dialog.open || document.hidden) return;
  checkedOnOpen = true;
  modal(t('Kemas kini baharu'), '<p>' + esc(availableUpdate.version) + '</p><p>' +
    esc(availableUpdate.notesByLanguage?.[prefs.language] || availableUpdate.notes) + '</p>' + button('later-update', t('Nanti')),
    applyUpdate, t('Kemas kini sekarang'));
}

function updateReady(update) {
  availableUpdate = update;
  if (page === 'settings') render();
  offerUpdate();
}

async function checkUpdate(manual = false) {
  if (document.hidden) return;
  if (android) {
    if (manual || !dialog.open) android.checkUpdate(manual);
    return;
  }
  if (!('serviceWorker' in navigator)) return;
  try {
    if (!webRegistration) {
      webRegistration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      webRegistration.addEventListener('updatefound', () => {
        const worker = webRegistration.installing;
        worker?.addEventListener('statechange', inspectWebUpdate);
      });
    }
    inspectWebUpdate();
    await webRegistration.update();
    if (manual && !webRegistration.installing && !webRegistration.waiting) {
      notify(t('MyDompet sudah menggunakan versi web terkini.'));
    }
  } catch (_) {
    if (manual) notify(t('Semakan kemas kini gagal. Cuba lagi apabila dalam talian.'));
  }
}

function inspectWebUpdate() {
  if (!navigator.serviceWorker.controller || !webRegistration?.waiting) return;
  if (availableUpdate) { offerUpdate(); return; }
  const channel = new MessageChannel();
  channel.port1.onmessage = event => {
    channel.port1.close();
    updateReady(event.data);
  };
  webRegistration.waiting.postMessage({ type: 'version' }, [channel.port2]);
}

async function sendAnalytics() {
  if (!analyticsAvailable || analyticsSent || document.hidden || localSettings('analytics') !== 'on') return;
  const platform = android ? 'android' : (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) ? 'ios-web' : '';
  if (!platform) return;
  try {
    let id = localSettings('installation');
    if (!id) {
      id = core.id();
      if (!putLocalSetting('installation', id)) return;
    }
    const event = JSON.stringify({ id, platform, version: appVersion });
    analyticsSent = true;
    if (android) { android.sendAnalytics(event); return; }
    const response = await fetch('api/open', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: event, credentials: 'omit'
    });
    if (!response.ok) analyticsSent = false;
  } catch (_) { analyticsSent = false; }
}

function refreshDate() {
  const now = core.today();
  if (now === currentDate) return;
  if (period === currentDate.slice(0, 7) && !day) period = now.slice(0, 7);
  currentDate = now;
  if (!dialog.open && (page === 'home' || page === 'entries')) render();
}

function reopened() {
  refreshDate();
  if (!document.hidden) {
    checkedOnOpen = false;
    analyticsSent = false;
    offerUpdate();
    checkUpdate();
    sendAnalytics();
  }
}

window.resumeMyDompet = reopened;
window.myGfAnalyticsFailed = () => { analyticsSent = false; };
window.myGfBackupSaved = () => { if (page === 'settings' && !dialog.open) render(); };
actions['later-update'] = closeDialog;
document.addEventListener('visibilitychange', () => { if (!android) reopened(); });
window.addEventListener('online', () => { checkUpdate(); sendAnalytics(); });
setInterval(refreshDate, 15000);
render();
if (!blocked && !state.accounts.length && localSettings('guide') !== 'done') openGuide();
checkUpdate();
sendAnalytics();
