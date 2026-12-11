'use strict';

const MyDompet = (() => {
  const kinds = ['income', 'expense', 'transfer', 'payment'];
  const metrics = { income: 'Masuk', expense: 'Keluar', transfer: 'Pindahan', payment: 'Bayaran' };
  const fail = message => { throw new Error(message); };
  const fresh = () => ({ version: 1, accounts: [], plans: [], entries: [] });
  const pad = number => String(number).padStart(2, '0');
  const today = () => {
    const now = new Date();
    return [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('-');
  };
  const id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
  const date = value => {
    if (typeof value !== 'string' || !/^[2-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(value + 'T00:00:00Z');
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  const month = value => typeof value === 'string' && date(value + '-01');
  const money = value => {
    const candidate = String(value).trim().replace(',', '.');
    if (!/^-?\d{1,9}(\.\d{1,2})?$/.test(candidate)) fail('Masukkan amaun dalam RM, maksimum dua perpuluhan.');
    const [whole, fraction = ''] = candidate.replace('-', '').split('.');
    return (candidate.startsWith('-') ? -1 : 1) * (Number(whole) * 100 + Number(fraction.padEnd(2, '0')));
  };
  const rm = (value) => (value < 0 ? '-RM ' : 'RM ') +
      (Math.abs(value) / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const label = (s, max = 80) => typeof s === 'string' && s.trim() !== '' && s.length <= max;
  const cents = n => Number.isSafeInteger(n) && Math.abs(n) <= 99999999999;
  const validColor = n => typeof n === 'string' && /^#[a-f0-9]{6}$/i.test(n);
  const bankNames = Object.freeze({
    'mae': "MAE", 'cimb': "CIMB", 'bank-islam': "Bank Islam",
    'bank-rakyat': "Bank Rakyat", 'ryt': "Ryt Bank", 'tng': "Touch ’n Go eWallet",
    'maybank': "Maybank", 'public-bank': "Public Bank", 'rhb': "RHB Bank",
    'hong-leong': "Hong Leong Bank", 'ambank': "AmBank", 'bsn': "BSN",
    'affin': "AFFIN Bank", 'alliance': "Alliance Bank", 'uob': "UOB",
    'ocbc': "OCBC", 'hsbc': "HSBC", 'standard-chartered': "Standard Chartered",
    'muamalat': "Bank Muamalat", 'agrobank': "Agrobank", 'mbsb': "MBSB Bank",
    'gxbank': "GXBank", 'boost-bank': "Boost Bank", 'aeon-bank': "AEON Bank",
    'kaf': "KAF Digital Bank", 'al-rajhi': "Al Rajhi Bank",
  });
  const accountIcons = ['auto', 'generic', ...Object.keys(bankNames)];
  const validId = n => typeof n === 'string' && /^[a-f0-9]{32}$/.test(n);
  const validRecord = n => n !== null && typeof n === 'object' && !Array.isArray(n);

  function validate(state) {
    if (!validRecord(state) || state.version !== 1 ||
        !['accounts', 'plans', 'entries'].every(key => Array.isArray(state[key]))) {
      fail('Fail ini bukan backup MyDompet versi yang disokong.');
    }
    const seen = new Set();
    for (const item of [...state.accounts, ...state.plans, ...state.entries]) {
      if (!validRecord(item) || !validId(item.id) || seen.has(item.id)) fail('Rekod rosak atau ID berulang.');
      seen.add(item.id);
    }
    const accounts = new Set(state.accounts.map(a => a.id));
    for (const a of state.accounts) {
      if (!label(a.name) || !cents(a.opening) ||
          (a.incomeColor != null && !validColor(a.incomeColor)) ||
          (a.bankIcon != null && !accountIcons.includes(a.bankIcon))) fail('Rekod akaun tidak sah.');
    }
    for (const p of state.plans) {
      if (!label(p.name) || !cents(p.amount) || p.amount <= 0 || !Number.isInteger(p.day) ||
          p.day < 1 || p.day > 31 || !month(p.first) || (p.last != null && (!month(p.last) || p.last < p.first)) ||
          (p.sourceAccount != null && !accounts.has(p.sourceAccount))) {
        fail('Rekod komitmen tidak sah.');
      }
    }
    const plans = new Map(state.plans.map(p => [p.id, p]));
    for (const e of state.entries) {
      if (!kinds.includes(e.kind) || !date(e.date) || !cents(e.amount) || e.amount <= 0 ||
          !accounts.has(e.account) || typeof e.note !== 'string' || e.note.length > 160 ||
          (e.category != null && (typeof e.category !== 'string' || e.category.length > 80))) fail('Rekod transaksi tidak sah.');
      if (e.kind === 'transfer' && (!accounts.has(e.to) || e.to === e.account)) fail('Akaun pindahan tidak sah.');
      if (e.kind !== 'transfer' && e.to != null) fail('Rekod destinasi pindahan tidak sah.');
      if (e.kind === 'payment') {
        const plan = plans.get(e.plan);
        if (!plan || !month(e.period) || !active(plan, e.period)) fail('Bayaran tiada komitmen yang sah.');
      } else if (e.plan != null || e.period != null) {
        fail('Jenis transaksi terpaut tidak sah.');
      }
    }
    return state;
  }

  function active(plan, period) {
    return period >= plan.first && (!plan.last || period <= plan.last);
  }

  function due(plan, period) {
    const [year, number] = period.split('-').map(Number);
    const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
    return period + '-' + pad(Math.min(last, plan.day));
  }

  function balances(state) {
    const totals = new Map(state.accounts.map(a => [a.id, a.opening]));
    for (const e of state.entries) {
      totals.set(e.account, totals.get(e.account) + (e.kind === 'income' ? e.amount : -e.amount));
      if (e.kind === 'transfer') totals.set(e.to, totals.get(e.to) + e.amount);
    }
    return totals;
  }

  function transactionRange(period, day, current = today()) {
    if (day) return { from: day, through: day };
    const [year, number] = period.split('-').map(Number);
    const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
    return { from: period + '-01', through: current.startsWith(period) ? current : period + '-' + pad(last) };
  }

  function cashTotals(entries) {
    const totals = { income: 0, expense: 0 };
    for (const entry of entries) {
      if (entry.kind === 'income') totals.income += entry.amount;
      if (entry.kind === 'expense' || entry.kind === 'payment') totals.expense += entry.amount;
    }
    return totals;
  }

  function report(state, period) {
    const totals = { income: 0, expense: 0, payments: 0, byCategory: new Map(), groups: new Map() };
    const plans = new Map(state.plans.map(p => [p.id, p]));
    for (const e of state.entries) {
      if (!e.date.startsWith(period) || e.kind === 'transfer') continue;
      if (e.kind === 'income') { totals.income += e.amount; continue; }
      totals.expense += e.amount;
      if (e.kind === 'payment') totals.payments += e.amount;
      const category = e.kind === 'payment' ? plans.get(e.plan).name : (e.category === 'Shopping' ? 'Beli-belah' : e.category || 'Lain-lain');
      totals.byCategory.set(category, (totals.byCategory.get(category) || 0) + e.amount);
      const key = e.kind === 'payment' ? 'payment' : 'expense:' + category;
      if (!totals.groups.has(key)) {
        totals.groups.set(key, { key, label: e.kind === 'payment' ? 'Komitmen' : category, amount: 0, entries: [] });
      }
      const group = totals.groups.get(key);
      group.amount += e.amount;
      group.entries.push(e);
    }
    return totals;
  }

  function paid(state, planId, period) {
    return state.entries.reduce((sum, e) =>
      sum + (e.kind === 'payment' && e.plan === planId && e.period === period ? e.amount : 0), 0);
  }

  function budget(state, period, accountBalances = balances(state)) {
    const result = { total: [...accountBalances.values()].reduce((sum, amount) => sum + amount, 0),
      remaining: 0, unassigned: 0, accounts: new Map() };
    const payments = new Map();
    for (const entry of state.entries) {
      if (entry.kind === 'payment' && entry.period === period) {
        payments.set(entry.plan, (payments.get(entry.plan) || 0) + entry.amount);
      }
    }
    for (const plan of state.plans.filter(item => active(item, period))) {
      const owed = Math.max(0, plan.amount - (payments.get(plan.id) || 0));
      result.remaining += owed;
      if (plan.sourceAccount) {
        result.accounts.set(plan.sourceAccount, (result.accounts.get(plan.sourceAccount) || 0) + owed);
      } else {
        result.unassigned += owed;
      }
    }
    return { ...result, available: result.total - result.remaining };
  }

  function addEntry(state, entry) {
    if (state.entries.some(e => e.id === entry.id)) return state;
    return validate({ ...state, entries: [...state.entries, entry] });
  }

  function removeAccount(state, accountId) {
    if (state.entries.some(e => e.account === accountId || e.to === accountId)) {
      fail('Akaun ada transaksi. Padam atau pindahkan rekod berkaitan dahulu.');
    }
    return { ...state, accounts: state.accounts.filter(a => a.id !== accountId),
      plans: state.plans.map(p => p.sourceAccount === accountId ? { ...p, sourceAccount: null } : p) };
  }

  function removePlan(state, planId) {
    if (state.entries.some(e => e.plan === planId)) fail('Komitmen ini ada rekod bayaran. Isi bulan tamat untuk simpan sejarah.');
    return { ...state, plans: state.plans.filter(p => p.id !== planId) };
  }

  return { bankNames, fresh, id, today, date, month, pad, money, rm, validate, active, due, balances, report, paid, budget, validColor,
    addEntry, removeAccount, removePlan, transactionRange, cashTotals, metrics };
})();
if (typeof module !== 'undefined') module.exports = MyDompet;
