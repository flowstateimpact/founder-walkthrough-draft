/* sums.js : the one sums engine for the founder walkthrough and its report.
   A line-for-line port of source-notes/sums-test.py (numbers seat, 15 Dec 2026), same function names.
   Full precision inside; rounding only in display(), as SUMS.md section 0 says.
   Proof of parity: node connected/sums-parity.mjs (runs SUMS.md section 12 through this file and diffs it against python3 sums-test.py).
   Works as a plain browser script (window.FWSums) and under node (module.exports). */
(function (root) {
  const H = 36;                      // forecast months
  const DAYS_PER_MONTH = 365 / 12;   // days-to-months basis
  const TOL = 0.01;                  // balance check tolerance
  const z = () => new Array(H + 2).fill(0);
  const isNone = v => v === null || v === undefined;

  // ------------------------------------------------------------ helpers
  function safe_div(a, b) {
    if (isNone(a) || isNone(b) || b === 0) return null;
    return a / b;
  }
  function lag_split(amount, month, lag_months, out) {
    const f = Math.floor(lag_months), r = lag_months - f;
    for (const [m, share] of [[month + f, 1 - r], [month + f + 1, r]]) {
      if (share && m <= H) out[m] += amount * share;
    }
  }

  // ------------------------------------------------------------ 1.9
  function market_money(fit, reach, choose, price, units_per_month) {
    if ([fit, reach, choose].some(isNone)) return { error: 'blank' };
    if (!(fit >= reach && reach >= choose && choose >= 0)) return { error: 'circles out of order: choose <= reach <= fit' };
    let money = null;
    if (!isNone(price) && !isNone(units_per_month)) money = choose * price * units_per_month * 12;
    return { reach_share: safe_div(reach, fit), choose_share: safe_div(choose, reach), money_per_year: money };
  }

  // ------------------------------------------------------------ 4.11
  function funnel(visitors, lead_rate, close_rate, marketing_spend) {
    if ([visitors, lead_rate, close_rate, marketing_spend].some(isNone)) return { new_customers: null, cac: null };
    const nw = visitors * lead_rate * close_rate;
    return { leads: visitors * lead_rate, new_customers: nw, cac: safe_div(marketing_spend, nw) };
  }

  // ------------------------------------------------------------ 5.5
  function unit_margin(price, cost) {
    if (isNone(price) || isNone(cost)) return null;
    if (price <= 0 || cost < 0) return { error: 'impossible' };
    const m = price - cost;
    return { margin: m, margin_pct: m / price, markup_pct: safe_div(m, cost) };
  }

  // ------------------------------------------------------------ 5.6
  function rivals(entries) {
    const paid = entries.filter(([l, a]) => (a || l)).map(([l, a]) => (isNone(a) ? l : a));
    if (!paid.length) return null;
    const out = { n: paid.length, low: Math.min(...paid), high: Math.max(...paid) };
    out.average = paid.length >= 2 ? paid.reduce((s, x) => s + x, 0) / paid.length : null;
    return out;
  }

  // ------------------------------------------------------------ 5.7
  const VW_MIN_SHOW = 30, VW_MIN_SOLID = 100;
  function dkw_band(n, alpha = 0.05) { return Math.sqrt(Math.log(2 / alpha) / (2 * n)); }
  function van_westendorp(replies) {
    const valid = replies.filter(r => !r.some(isNone) && 0 < r[0] && r[0] <= r[1] && r[1] <= r[2] && r[2] <= r[3]);
    const n = valid.length;
    const res = { n_valid: n, n_dropped: replies.length - n };
    if (n < VW_MIN_SHOW) { res.state = 'hidden'; return res; }
    const grid = [...new Set(valid.flat())].sort((a, b) => a - b);
    const share = f => grid.map(p => valid.filter(r => f(r, p)).length / n);
    const tc = share((r, p) => r[0] >= p), ch = share((r, p) => r[1] >= p);
    const ex = share((r, p) => r[2] <= p), te = share((r, p) => r[3] <= p);
    const not_ch = ch.map(x => 1 - x), not_ex = ex.map(x => 1 - x);
    function cross(f, g) {
      const d = f.map((a, i) => a - g[i]);
      for (let k = 0; k < d.length; k++) {
        if (d[k] === 0) { let j = k; while (j + 1 < d.length && d[j + 1] === 0) j++; return (grid[k] + grid[j]) / 2; }
        if (k + 1 < d.length && d[k] * d[k + 1] < 0) return grid[k] + (grid[k + 1] - grid[k]) * d[k] / (d[k] - d[k + 1]);
      }
      return null;
    }
    Object.assign(res, { PMC: cross(tc, not_ch), OPP: cross(tc, te), IPP: cross(ch, ex), PME: cross(te, not_ex),
      band_pts: dkw_band(n), state: n >= VW_MIN_SOLID ? 'solid' : 'faint' });
    if (isNone(res.PMC) || isNone(res.PME) || res.PMC >= res.PME) res.state = 'no range';
    return res;
  }

  // ------------------------------------------------------------ 5.8
  function bet_gap(price, bet_price, units_per_bet_unit) {
    if ([price, bet_price, units_per_bet_unit].some(isNone) || units_per_bet_unit <= 0) return null;
    const bpu = bet_price / units_per_bet_unit;
    return { bet_per_unit: bpu, gap_pct: safe_div(price - bpu, bpu) };
  }

  // ------------------------------------------------------------ 5.9, 5.10
  function ltv_cac(price, cost, orders_per_month, months_kept, cac) {
    if ([price, cost, orders_per_month, months_kept].some(isNone)) return { ltv: null };
    const monthly_margin = (price - cost) * orders_per_month;
    const ltv = monthly_margin * months_kept;
    const out = { monthly_margin, ltv, ratio: safe_div(ltv, cac),
      payback_months: monthly_margin > 0 ? safe_div(cac, monthly_margin) : null };
    if (monthly_margin <= 0) out.note = 'no margin: no customer ever pays back';
    return out;
  }
  function dial_band(ratio) {
    if (isNone(ratio)) return 'not shown';
    if (ratio < 0.995) return 'below 1';
    if (ratio < 1.005) return 'at 1';
    if (ratio < 3) return 'between 1 and 3';
    return '3 and above';
  }

  // ------------------------------------------------------------ funnel to forecast
  function funnel_units(new_per_month, customers_now, orders_per_month, months_kept, first_sale) {
    const units = new Array(H + 1).fill(0);
    for (let t = 1; t <= H; t++) {
      const existing = customers_now * Math.max(0, 1 - (t - 1) / months_kept);
      const k = t - first_sale + 1;
      const new_active = new_per_month * Math.min(Math.max(k, 0), months_kept);
      units[t] = (existing + new_active) * orders_per_month;
    }
    return units;
  }

  // ------------------------------------------------------------ loans
  function loan_schedule(loan) {
    const rec = z(), chg = z(), pri = z();
    const P = loan.amount, a = loan.month, kind = loan.basis, r = loan.rate || 0;
    if (a >= 1) rec[a] += P;
    if (kind === 'reducing') {
      const n = loan.term, i = r / 12;
      const pmt = i === 0 ? P / n : P * i / (1 - Math.pow(1 + i, -n));
      let bal = P;
      for (let k = 1; k <= n; k++) {
        const m = a + k; if (m > H) break;
        const it = bal * i, pr = pmt - it;
        bal -= pr; chg[m] += it; pri[m] += pr;
      }
    } else if (kind === 'flat') {
      const n = loan.term, total = P * r * n / 12;
      for (let k = 1; k <= n; k++) {
        const m = a + k; if (m > H) break;
        chg[m] += total / n; pri[m] += P / n;
      }
    } else if (kind === 'lump') {
      let bal = P;
      for (let m = Math.max(a + 1, 1); m <= H; m++) {
        chg[m] += bal * r / 12;
        if (m === loan.repay_month) { pri[m] += bal; bal = 0; }
      }
    }
    return [rec, chg, pri];
  }

  // ------------------------------------------------------------ the forecast (SUMS.md 6.1 order)
  // Inputs the forecast cannot run without. A blank one is never read as zero (SUMS.md 0 and 6.3):
  // the forecast returns {incomplete:[names]} and the page shows a dash for every figure it would feed.
  const REQUIRED = ['tax_rate', 'tax_pay_lag_months', 'customer_days', 'supplier_days', 'customer_credit_share',
    'supplier_credit_share', 'stock_share', 'stock_months', 'first_sale_month', 'start_month', 'direct_fixed_monthly'];
  function missingInputs(x) {
    const miss = REQUIRED.filter(k => isNone(x[k]));
    if (!x.opening) miss.push('opening');
    (x.loans || []).forEach((l, i) => {
      if (isNone(l.amount) || isNone(l.month)) miss.push('loans[' + i + '].amount/month');
      if (l.basis === 'lump') { if (isNone(l.repay_month)) miss.push('loans[' + i + '].repay_month'); }
      else if (!(l.term >= 1)) miss.push('loans[' + i + '].term');
    });
    return miss;
  }
  function forecast(x) {
    const miss = missingInputs(x);
    if (miss.length) return { incomplete: miss };
    const ob = x.opening;
    const cust_lag = x.customer_days / DAYS_PER_MONTH, supp_lag = x.supplier_days / DAYS_PER_MONTH;
    const units = z(), rev = z(), vc = z();
    for (const ln of x.lines) {
      const start = isNone(ln.start_month) ? x.first_sale_month : ln.start_month;
      for (let y = 0; y < 3; y++) {
        const months = [];
        for (let m = 12 * y + 1; m <= 12 * y + 12; m++) if (m >= start) months.push(m);
        for (const m of months) {
          const u = ln.units[y] / months.length;
          units[m] += u; rev[m] += u * ln.prices[y]; vc[m] += u * ln.unit_costs[y];
        }
      }
    }
    const dfc = z(), pay = z(), ovh = z(), drawings = z();
    for (let m = 1; m <= H; m++) {
      dfc[m] = m >= x.start_month ? x.direct_fixed_monthly : 0;
      for (const role of x.payroll) if (m >= role.start) pay[m] += role.yearly / 12;
      for (const o of x.overheads) if (m >= (o.start || 1)) ovh[m] += o.every === 'month' ? o.amount : o.amount / 12;
      drawings[m] = x.owner_drawings_yearly[Math.floor((m - 1) / 12)] / 12;
    }
    const dep = z(), capex_cash = z();
    const assets = [...x.equipment, ...x.intangibles];
    if (ob.fixed_assets_net) assets.push({ cost: ob.fixed_assets_net, month: 1, life: ob.fa_remaining_life, opening: true });
    for (const a of assets) {
      for (let m = a.month; m < Math.min(a.month + a.life, H + 1); m++) dep[m] += a.cost / a.life;
      if (!a.opening && !a.non_cash) capex_cash[a.month] += a.cost;
    }
    const loan_in = z(), charge = z(), principal = z();
    for (const ln of x.loans) {
      const [r, c, p] = loan_schedule(ln);
      for (let m = 1; m <= H; m++) { loan_in[m] += r[m]; charge[m] += c[m]; principal[m] += p[m]; }
    }
    const equity_in = z();
    for (const e of x.equity_in) equity_in[e.month] += e.amount;
    const gp = z(), ebitda = z(), pbt = z();
    for (let m = 1; m <= H; m++) {
      gp[m] = rev[m] - vc[m] - dfc[m];
      ebitda[m] = gp[m] - pay[m] - ovh[m];
      pbt[m] = ebitda[m] - dep[m] - charge[m];
    }
    const tax = z(), tax_paid = z();
    let losses = ob.losses_bf || 0;
    const mtt = x.min_turnover_tax_rate || 0;
    for (let y = 0; y < 3; y++) {
      let ytd_prev_tax = 0, ytd_pbt = 0;
      for (let m = 12 * y + 1; m <= 12 * y + 12; m++) {
        ytd_pbt += pbt[m];
        let rs = 0; for (let j = 12 * y + 1; j <= m; j++) rs += rev[j];
        const turnover_tax = mtt * rs;
        const ytd_tax = Math.max(x.tax_rate * Math.max(0, ytd_pbt - losses), turnover_tax);
        tax[m] = ytd_tax - ytd_prev_tax;
        ytd_prev_tax = ytd_tax;
      }
      const used = Math.min(losses, Math.max(0, ytd_pbt));
      losses = losses - used + Math.max(0, -ytd_pbt);
      const pay_m = 12 * (y + 1) + x.tax_pay_lag_months;
      if (pay_m <= H) tax_paid[pay_m] += ytd_prev_tax;
    }
    const net = pbt.map((v, m) => v - tax[m]);
    const s = x.stock_share, k = x.stock_months;
    const usage = vc.map(v => s * v);
    const vc_ext = m => usage[Math.min(m, H)];
    const stock_open = z(), stock_close = z(), purchases = z();
    let prev = ob.stock;
    for (let m = 1; m <= H; m++) {
      let target = 0; for (let j = 1; j <= Math.floor(k); j++) target += vc_ext(m + j);
      target += (k - Math.floor(k)) * vc_ext(m + Math.floor(k) + 1);
      purchases[m] = Math.max(0, usage[m] + target - prev);
      stock_open[m] = prev;
      prev = prev + purchases[m] - usage[m];
      stock_close[m] = prev;
    }
    const collect = z(), supp_pay = z();
    for (let m = 1; m <= H; m++) {
      collect[m] += rev[m] * (1 - x.customer_credit_share);
      lag_split(rev[m] * x.customer_credit_share, m, cust_lag, collect);
      supp_pay[m] += purchases[m] * (1 - x.supplier_credit_share);
      lag_split(purchases[m] * x.supplier_credit_share, m, supp_lag, supp_pay);
    }
    for (const [arr, amt, lag] of [[collect, ob.receivables, cust_lag], [supp_pay, ob.payables, supp_lag]]) {
      const spread = Math.max(1, Math.ceil(lag));
      for (let m = 1; m <= Math.min(spread, H); m++) arr[m] += amt / spread;
    }
    const rows = [];
    let cash = ob.cash, ar = ob.receivables, ap = ob.payables, fa = ob.fixed_assets_net, loan_bal = ob.loans, tax_due = 0;
    let equity = ob.cash + ob.receivables + ob.stock + ob.fixed_assets_net - ob.payables - ob.loans;
    let retained = ob.retained_earnings || 0;
    equity -= retained;
    for (let m = 1; m <= H; m++) {
      const cash_in_trade = collect[m];
      const cash_out_trade = supp_pay[m] + (vc[m] - usage[m]) + dfc[m] + pay[m] + ovh[m] + charge[m] + tax_paid[m];
      const cash_fund_in = loan_in[m] + equity_in[m];
      const cash_out_other = capex_cash[m] + principal[m] + drawings[m];
      const ncf = cash_in_trade + cash_fund_in - cash_out_trade - cash_out_other;
      cash += ncf;
      ar += rev[m] - collect[m];
      ap += purchases[m] - supp_pay[m];
      fa += assets.filter(a => a.month === m && !a.opening).reduce((t, a) => t + a.cost, 0) - dep[m];
      loan_bal += loan_in[m] - principal[m];
      tax_due += tax[m] - tax_paid[m];
      equity += equity_in[m] + assets.filter(a => a.non_cash && a.month === m).reduce((t, a) => t + a.cost, 0);
      retained += net[m] - drawings[m];
      const A = cash + ar + stock_close[m] + fa, L = ap + loan_bal + tax_due, E = equity + retained;
      rows.push({ m, units: units[m], revenue: rev[m], direct_cost: vc[m] + dfc[m], gross_profit: gp[m], payroll: pay[m],
        overheads: ovh[m], depreciation: dep[m], interest_or_profit: charge[m], pbt: pbt[m], tax: tax[m], net_profit: net[m],
        collections: collect[m], supplier_payments: supp_pay[m], capex: capex_cash[m], loan_in: loan_in[m], equity_in: equity_in[m],
        principal: principal[m], tax_paid: tax_paid[m], drawings: drawings[m], burn: cash_out_trade + principal[m] - cash_in_trade,
        net_cash_flow: ncf, closing_cash: cash, receivables: ar, stock: stock_close[m], payables: ap, fixed_assets: fa,
        loans: loan_bal, tax_payable: tax_due, assets: A, liabilities: L, equity: E, check: A - L - E,
        current_ratio: safe_div(cash + ar + stock_close[m], ap + tax_due), retained });
    }
    return summarise(rows);
  }

  function customers_from_units(units_year, orders_per_month) {
    if (units_year == null || !orders_per_month) return null;
    return units_year / (orders_per_month * 12);
  }

  function summarise(rows) {
    let low = rows[0]; for (const r of rows) if (r.closing_cash < low.closing_cash) low = r;
    let be = null;
    for (let i = 0; i < rows.length; i++) if (rows.slice(i).every(r => r.pbt >= 0)) { be = rows[i].m; break; }
    const ro = rows.find(r => r.closing_cash < 0), run_out = ro ? ro.m : null;
    const rf = rows.find(r => r.drawings > 0 && r.retained < 0), reserves_flag = rf ? rf.m : null;
    rows.forEach((r, i) => {
      const w = rows.slice(Math.max(0, i - 2), i + 1);
      const avg_burn = w.reduce((t, x) => t + x.burn, 0) / w.length;
      r.runway = avg_burn <= 0 ? null : r.closing_cash <= 0 ? 0 : r.closing_cash / avg_burn;
    });
    const years = [];
    for (let y = 0; y < 3; y++) {
      const yr = rows.slice(12 * y, 12 * y + 12), o = {};
      for (const k of ['units', 'revenue', 'direct_cost', 'gross_profit', 'payroll', 'overheads', 'depreciation',
        'interest_or_profit', 'pbt', 'tax', 'net_profit', 'net_cash_flow']) o[k] = yr.reduce((t, r) => t + r[k], 0);
      o.closing_cash = yr[yr.length - 1].closing_cash;
      o.other_costs = o.depreciation + o.interest_or_profit;
      o.total_costs = o.direct_cost + o.payroll + o.overheads + o.other_costs + o.tax;
      years.push(o);
    }
    return { rows, years, lowest_cash: low.closing_cash, lowest_month: low.m, break_even_month: be, run_out_month: run_out,
      max_check: Math.max(...rows.map(r => Math.abs(r.check))), drawings_without_profit_month: reserves_flag };
  }

  // ------------------------------------------------------------ display rounding (Python round(): half to even)
  function pyRound(v) {
    const f = Math.floor(v), d = v - f;
    if (d > 0.5) return f + 1; if (d < 0.5) return f;
    return f % 2 === 0 ? f : f + 1;
  }
  function group(intStr) { return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fixedGrouped(v, dp, grouped = true) {
    const sc = Math.pow(10, dp), r = pyRound(Math.abs(v) * sc) / sc;   // half to even, as Python's format does
    const s = r.toFixed(dp), neg = v < 0 || Object.is(v, -0);
    const [i, f] = s.split('.');
    const body = (grouped ? group(i) : i) + (f !== undefined ? '.' + f : '');
    return (neg && /[1-9]/.test(s) ? '-' : (neg && dp > 0 ? '-' : '')) + body;
  }
  function display(v, kind = 'money') {
    if (isNone(v)) return '-';
    if (kind === 'money' || kind === 'units') { const r = pyRound(v); return (r < 0 ? '-' : '') + group(String(Math.abs(r))); }
    if (kind === 'price') return fixedGrouped(v, 2);
    if (kind === 'pct') return fixedGrouped(v * 100, 1, false) + '%';
    if (kind === 'ratio') return fixedGrouped(v, 1, false);
    if (kind === 'months_up') return String(Math.ceil(v - 1e-9));
    return String(v);
  }

  // ------------------------------------------------------------ hard, likely, bright (SUMS.md 7): one cause, one driver
  const DRIVERS = ['units_all', 'units_line', 'price', 'unit_cost', 'customer_days', 'supplier_days', 'first_sale_month',
    'hire_start', 'funding_amount', 'funding_month', 'overhead'];
  function applyCause(x, c) {
    const y = JSON.parse(JSON.stringify(x));
    if (!c || !c.driver) return y;
    if (!DRIVERS.includes(c.driver)) throw new Error('applyCause: unknown driver ' + c.driver);
    const fund = () => {   // explicit target: c.target 'loan' or 'equity'; without one, a loan first (older saves)
      const l = c.target === 'equity' ? y.equity_in[c.index] : c.target === 'loan' ? y.loans[c.index] : (y.loans[c.index] || y.equity_in[c.index]);
      if (!l) throw new Error('applyCause: no funding at ' + (c.target || 'loan/equity') + ' ' + c.index);
      return l;
    };
    const f = c.factor, v = c.value;
    if (c.driver === 'units_all') y.lines.forEach(l => { l.units = l.units.map(u => u * f); });
    if (c.driver === 'units_line') y.lines[c.line].units = y.lines[c.line].units.map(u => u * f);
    if (c.driver === 'price') y.lines.forEach(l => { l.prices = l.prices.map(p => p * f); });
    if (c.driver === 'unit_cost') y.lines.forEach(l => { l.unit_costs = l.unit_costs.map(p => p * f); });
    if (c.driver === 'customer_days') y.customer_days = v;
    if (c.driver === 'supplier_days') y.supplier_days = v;
    if (c.driver === 'first_sale_month') y.first_sale_month = v;
    if (c.driver === 'hire_start') y.payroll[c.index].start = v;
    if (c.driver === 'funding_amount') fund().amount = v;
    if (c.driver === 'funding_month') fund().month = v;
    if (c.driver === 'overhead') y.overheads[c.index].amount = v;
    return y;
  }

  const api = { H, DAYS_PER_MONTH, TOL, VW_MIN_SHOW, VW_MIN_SOLID, safe_div, lag_split, market_money, funnel, unit_margin, rivals,
    dkw_band, van_westendorp, bet_gap, ltv_cac, dial_band, funnel_units, customers_from_units, loan_schedule, forecast, summarise, display, pyRound,
    DRIVERS, applyCause, missingInputs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FWSums = api;
})(typeof window !== 'undefined' ? window : globalThis);
