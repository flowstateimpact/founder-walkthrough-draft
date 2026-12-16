/* report-keys.js : the key bridge. One row for every key in source-notes/content-map.txt column "saves" (rows 1.1 to F).
   Each row says where that answer lives in the real bundle (localStorage 'fw.design02', Supabase answers.state),
   what kind it is, which Executive Summary section (1 to 13) it feeds, its sealed rule, and whether its screen exists today.
   Built screens today: 1.1, 1.14, 6.16 (design-02/build/app.js). Every unbuilt key lives under one object per chapter:
   c1 .. c8, and fin for the finale (row F). A new screen saves to exactly the path named here and the report fills itself.
   Labels and placeholders: connected/report-lines.json, id "k.<key>". Never hard-code words here.
   Works as a browser script (window.FWKeys) and under node (module.exports). */
(function (root) {
  // kinds: text | list | number | money | slider | choice | figure
  // row: [key, step, kind, path, summary sections, extras]
  // extras: max (characters, or items for a list), maxFrom ('ES' = executive-summary.md, 'work' = working cap until the screen is designed),
  //         seal (step that opens it), guess ('always' | rule name), founderOnly, alt (fallback path in today's bundle), field, shape, note
  const R = [
    // ---- 1.1 Ten seconds, three bets (BUILT)
    ['bet_price', '1.1', 'money', 'bets.price', [10], { seal: '5.8', sealChapter: 5, sealKey: 'price', guess: 'always' }],
    ['bet_customers', '1.1', 'number', 'bets.customers', [10], { seal: '6.9', sealChapter: 6, sealKey: 'customers', guess: 'always' }],
    ['bet_rival', '1.1', 'text', 'bets.rival', [8], { seal: '2.6', sealChapter: 2, sealKey: 'rival', guess: 'always', max: 120, maxFrom: 'work' }],
    ['bet_unit', '1.1', 'text', 'bets.unit', [10], { seal: '5.8', sealChapter: 5, sealKey: 'price', guess: 'always', note: 'sealed with bet_price' }],
    ['currency', '1.1', 'choice', 'bets.currency', [], { alt: 'facts.currency', note: 'BDT | GBP | USD; a trading firm sets it on facts.currency, which get() prefers when trading is 1' }],
    ['trading_status', '1.1', 'choice', 'trading', [3], { note: '0 = we are starting, 1 = we already sell' }],
    ['sales_last_year', '1.1', 'money', 'facts.sales', [3, 10]],
    ['customers_now', '1.1', 'number', 'facts.customersNow', [3, 4]],
    ['legal_form', '1.1', 'choice', 'facts.form', [3], { note: 'Sole trader | Partnership | Private limited company | Not registered yet | Something else' }],
    // ---- chapter 1, What you offer
    ['problem', '1.2', 'text', 'c1.problem', [4], { max: 400, maxFrom: 'work' }],
    ['proof', '1.2', 'text', 'c1.proof', [4], { shape: '{text, source: "said"|"did"}', guess: 'said', max: 280, maxFrom: 'work' }],
    ['roots', '1.2', 'list', 'c1.roots', [], { shape: '[{branch, whys:[text], root}] up to 3', max: 3 }],
    ['chosen_roots', '1.3', 'list', 'c1.chosen_roots', [], { shape: '[index into roots]' }],
    ['solution', '1.3', 'text', 'c1.solution', [5], { max: 280, maxFrom: 'work' }],
    ['offers', '1.4', 'list', 'c1.offers', [5], { shape: '[{name (3 words), type: "product"|"service"}] up to 4', max: 4 }],
    ['lead_offer', '1.4', 'text', 'c1.lead_offer', [5], { max: 40, maxFrom: 'work' }],
    ['segments', '1.5', 'list', 'c1.segments', [4, 7], { shape: '[{id, name, who, uses, pays, type: "person"|"firm"|"public", size, heard}]' }],
    ['pains', '1.6', 'list', 'c1.pains', [4, 8], { shape: '[{segment, pain, solved}]' }],
    ['current_alternatives', '1.6', 'list', 'c1.current_alternatives', [4], { shape: '[{pain, uses}]' }],
    ['features_seed', '1.7', 'list', 'c1.features_seed', [], { shape: '[text]' }],
    ['benefits', '1.7', 'list', 'c1.benefits', [5, 8], { shape: '[text]' }],
    ['market_size', '1.9', 'figure', 'c1.market_size', [3, 7], { shape: '{fit, reach, choose, price, units_per_month} feeds sums.market_money; drawn as three nested circles', guess: 'market' }],
    ['market_source', '1.9', 'text', 'c1.market_source', [7], { shape: '{how: "counted"|"estimated", source}', max: 200, maxFrom: 'work' }],
    ['jobs', '1.10', 'list', 'c1.jobs', [4], { shape: '[text]' }],
    ['chosen_jobs', '1.11', 'list', 'c1.chosen_jobs', [4], { shape: '[text]' }],
    ['importance', '1.12', 'figure', 'c1.importance', [4], { shape: '{segmentId: 0..10}', alt: 'vals', field: 'imp', guess: 'heard' }],
    ['dissatisfaction', '1.13', 'figure', 'c1.dissatisfaction', [4], { shape: '{segmentId: 0..10}', alt: 'vals', field: 'fed', guess: 'heard' }],
    ['chosen_segments', '1.14', 'list', 'chosen', [4, 7], { shape: '[segment id] up to 4; names come from c1.segments (today from the 1.14 sample groups)', max: 4 }],
    ['segment_reason', '1.14', 'text', 'reasons', [7], { shape: '{segmentId: reason}', max: 120, maxFrom: 'work' }],
    ['promise_v1', '1.15', 'text', 'c1.promise_v1', [], { max: 200, maxFrom: 'work' }],
    ['return_date_1', '1.16', 'text', 'c1.return_date_1', [], { shape: '{date: YYYY-MM-DD, what}', next30: true }],
    // ---- chapter 2, Who else they could choose
    ['top_needs', '2.2', 'list', 'c2.top_needs', [8], { shape: '[text]' }],
    ['features', '2.3', 'list', 'c2.features', [], { shape: '[text]' }],
    ['attributes', '2.4', 'list', 'c2.attributes', [8], { shape: '[text] the strategy canvas columns' }],
    ['scale_words', '2.5', 'figure', 'c2.scale_words', [], { shape: '{attribute: [poor, fair, great]}' }],
    ['rivals', '2.6', 'list', 'c2.rivals', [8], { shape: '[{name, kind: "direct"|"substitute"|"do nothing"}]' }],
    ['rankings', '2.7', 'figure', 'c2.rankings', [8], { shape: '{"you"|rival name: {attribute: 1..5}} drawn as the strategy canvas (2.8)', guess: 'flag' }],
    ['advantage', '2.8', 'text', 'c2.advantage', [5, 8], { max: 280, maxFrom: 'work' }],
    ['promise_v2', '2.9', 'text', 'c2.promise_v2', [5], { max: 200, maxFrom: 'work' }],
    ['rival_to_try', '2.10', 'text', 'c2.rival_to_try', [], { shape: '{date, what}', next30: true }],
    // ---- chapter 3, Who has a say
    ['work_split', '3.1', 'list', 'c3.work_split', [13], { shape: '[{task, how: "do"|"share"|"hand"}]' }],
    ['people_map', '3.2', 'figure', 'c3.people_map', [9], { shape: '[{name, role, ring: 1|2|3}] drawn as the partner rings' }],
    ['resources', '3.3', 'list', 'c3.resources', [], { shape: '[{who, brings}]' }],
    ['exchange', '3.4', 'list', 'c3.exchange', [], { shape: '[{who, get, give}]' }],
    ['chains', '3.5', 'figure', 'c3.chains', [9], { shape: '[{segment, steps:[name]}] the road to the customer' }],
    ['launch_partners', '3.6', 'list', 'c3.launch_partners', [9], { shape: '[name]' }],
    ['launch_chains', '3.7', 'list', 'c3.launch_chains', [9], { shape: '[index into chains]' }],
    ['backup_plan', '3.8', 'text', 'c3.backup_plan', [13], { max: 280, maxFrom: 'work' }],
    ['partner_reason', '3.8', 'text', 'c3.partner_reason', [9], { max: 280, maxFrom: 'work' }],
    ['first_call', '3.9', 'text', 'c3.first_call', [], { shape: '{date, what}', next30: true }],
    // ---- chapter 4, How the money comes in
    ['model_fit', '4.2', 'figure', 'c4.model_fit', [], { shape: '{q1..q4: answer}' }],
    ['models_kept', '4.3', 'list', 'c4.models_kept', [9], { shape: '[model name]' }],
    ['model_notes', '4.4', 'figure', 'c4.model_notes', [], { shape: '{model: note}' }],
    ['model_mix', '4.5', 'figure', 'c4.model_mix', [3, 9], { shape: '[{model, share (0..1), payer}] drawn as the income mix' }],
    ['own_purchase', '4.6', 'text', 'c4.own_purchase', [], { max: 280, maxFrom: 'work' }],
    ['top_ideas', '4.7', 'list', 'c4.top_ideas', [9], { shape: '[text]' }],
    ['middle_ideas', '4.8', 'list', 'c4.middle_ideas', [9], { shape: '[text]' }],
    ['bottom_ideas', '4.9', 'list', 'c4.bottom_ideas', [9], { shape: '[text]' }],
    ['activities', '4.10', 'figure', 'c4.activities', [9], { shape: '[{name, hours (of 100), stage: "top"|"middle"|"bottom"}]' }],
    ['visitors', '4.11', 'number', 'c4.visitors', [9], { guess: 'flag' }],
    ['lead_rate', '4.11', 'slider', 'c4.lead_rate', [9], { shape: '0..1', guess: 'flag' }],
    ['close_rate', '4.11', 'slider', 'c4.close_rate', [9], { shape: '0..1', guess: 'flag' }],
    ['marketing_spend', '4.11', 'money', 'c4.marketing_spend', [9, 10], { note: 'a month' }],
    ['cac', '4.11', 'money', 'c4.cac', [9, 10], { note: 'computed by sums.funnel; stored for 8.5 and F', derived: 'funnel' }],
    ['founder_sales_hours', '4.11', 'number', 'c4.founder_sales_hours', [], { note: 'a month' }],
    ['funnel_fix', '4.12', 'choice', 'c4.funnel_fix', [], { note: 'visitors | lead_rate | close_rate' }],
    ['funnel_reason', '4.12', 'text', 'c4.funnel_reason', [9], { max: 200, maxFrom: 'work' }],
    ['idea_this_week', '4.13', 'text', 'c4.idea_this_week', [], { shape: '{date, what}', next30: true }],
    // ---- chapter 5, Your price, and whether it pays
    ['price_position', '5.2', 'slider', 'c5.price_position', [], { shape: '0 (start low) .. 1 (start high)' }],
    ['price_tactics', '5.3', 'list', 'c5.price_tactics', [], { shape: '[tactic name]' }],
    ['price_rule', '5.4', 'text', 'c5.price_rule', [10], { max: 200, maxFrom: 'work' }],
    ['unit', '5.5', 'text', 'c5.unit', [10], { max: 30, maxFrom: 'work' }],
    ['unit_cost_rough', '5.5', 'money', 'c5.unit_cost_rough', [10], { guess: 'always' }],
    ['price_trial', '5.5', 'money', 'c5.price_trial', []],
    ['rival_prices', '5.6', 'list', 'c5.rival_prices', [8], { shape: '[{rival, listed, after}] feeds sums.rivals' }],
    ['price_range', '5.7', 'figure', 'c5.price_range', [10], { shape: '{lowest (PMC), optimal (OPP), indifference (IPP), highest (PME), n, state, band_pts} from sums.van_westendorp; drawn as the price band', derived: 'van_westendorp' }],
    ['price_replies', '5.7', 'list', 'c5.price_replies', [], { shape: '[[too cheap, cheap, expensive, too expensive]]' }],
    ['price', '5.8', 'money', 'c5.price', [10]],
    ['units_per_bet_unit', '5.8', 'number', 'c5.units_per_bet_unit', []],
    ['orders_per_month', '5.9', 'number', 'c5.orders_per_month', [10], { guess: 'flag' }],
    ['months_kept', '5.9', 'number', 'c5.months_kept', [10], { guess: 'flag' }],
    ['ltv', '5.9', 'money', 'c5.ltv', [10], { derived: 'ltv_cac' }],
    ['keep_idea', '5.9', 'text', 'c5.keep_idea', [], { shape: '{date, what}', next30: true }],
    ['ltv_cac', '5.10', 'figure', 'c5.ltv_cac', [10], { shape: '{ratio, band (sums.dial_band), payback_months} from sums.ltv_cac', derived: 'ltv_cac' }],
    ['viability_case', '5.11', 'text', 'c5.viability_case', [10], { max: 400, maxFrom: 'work' }],
    ['viability_risk', '5.11', 'text', 'c5.viability_risk', [13], { max: 200, maxFrom: 'work' }],
    ['ratio_keep', '5.11', 'text', 'c5.ratio_keep', [10], { max: 200, maxFrom: 'work' }],
    ['return_date_5', '5.12', 'text', 'c5.return_date_5', [], { shape: '{date, what}', next30: true }],
    // ---- chapter 6, The numbers ahead
    ['bet_cash_line', '6.1', 'figure', 'c6.bet_cash_line', [], { shape: '[cash at month 1..36] the drawn guess', seal: '6.15', sealChapter: 6, guess: 'always' }],
    ['number_mode', '6.2', 'choice', 'c6.number_mode', [], { note: 'guess | rough | books: under "books" the chapter 6 inputs are known, otherwise guessed' }],
    ['business_kind', '6.3', 'choice', 'c6.business_kind', [9]],
    ['scenarios', '6.5', 'figure', 'causes', [10], { shape: '{hard, likely, bright: cause text}', drivers: 'c6.scenario_drivers', note: 'written today on 6.16; the app default causes are samples until edited (causesSample). The sums driver for each cause (sums.applyCause shape) lives at c6.scenario_drivers' }],
    ['start_month', '6.6', 'number', 'c6.start_month', [10], { note: 'forecast month 1..36 the firm starts; the calendar month is plan_start' }],
    ['first_sale_month', '6.6', 'number', 'c6.first_sale_month', [10], { note: 'forecast month 1..36' }],
    ['forecast_lines', '6.7', 'list', 'c6.forecast_lines', [11], { shape: '[{name, start_month}]' }],
    ['unit_costs', '6.8', 'figure', 'c6.unit_costs', [10, 11], { shape: '{line: [y1, y2, y3]}', guess: 'numbers' }],
    ['direct_fixed_costs', '6.8', 'money', 'c6.direct_fixed_costs', [10], { note: 'a month', guess: 'numbers' }],
    ['return_rate', '6.8', 'slider', 'c6.return_rate', [], { shape: '0..1', guess: 'numbers' }],
    ['units', '6.9', 'figure', 'c6.units', [10, 11], { shape: '{line: [y1, y2, y3]}', guess: 'numbers' }],
    ['prices', '6.9', 'figure', 'c6.prices', [10, 11], { shape: '{line: [y1, y2, y3]}', guess: 'numbers' }],
    ['payroll', '6.10', 'list', 'c6.payroll', [11], { shape: '[{role, start, yearly}]', guess: 'numbers' }],
    ['founders', '6.10', 'list', 'c6.founders', [2], { shape: '[{name, background (150)}] up to 3', max: 3, maxFrom: 'ES', itemMax: { background: 150 } }],
    ['overheads', '6.11', 'list', 'c6.overheads', [11], { shape: '[{item, every: "month"|"year", amount}]', guess: 'numbers' }],
    ['tax_rate', '6.12', 'slider', 'c6.tax_rate', [11], { shape: '0..1', guess: 'numbers' }],
    ['tax_pay_lag', '6.12', 'number', 'c6.tax_pay_lag', [], { note: 'months' }],
    ['min_turnover_tax', '6.12', 'slider', 'c6.min_turnover_tax', [], { shape: '0..1' }],
    ['funding', '6.13', 'list', 'c6.funding', [3, 6, 10], { shape: '{loans: [{name, amount, month, basis, rate, term | repay_month}], equity_in: [{source, month, amount}]}' }],
    ['payment_days', '6.14', 'figure', 'c6.payment_days', [10], { shape: '{customer_credit_share, customer_days, supplier_credit_share, supplier_days}', guess: 'numbers' }],
    ['equipment', '6.14', 'list', 'c6.equipment', [10], { shape: '[{item, cost, month, life}]' }],
    ['stock_share', '6.14', 'figure', 'c6.stock_share', [], { shape: '{share, months}', guess: 'numbers' }],
    ['owner_drawings', '6.14', 'list', 'c6.owner_drawings', [], { shape: '[y1, y2, y3] a year' }],
    ['intangibles', '6.14', 'list', 'c6.intangibles', [], { shape: '[{item, cost, month, life}]' }],
    ['opening_balance', '6.14', 'figure', 'c6.opening_balance', [], { shape: '{cash, receivables, stock, payables, loans, fixed_assets_net, fa_remaining_life, losses_bf, retained_earnings}' }],
    ['graph_notes', '6.15', 'text', 'c6.graph_notes', [], { max: 280, maxFrom: 'work' }],
    ['scenario_notes', '6.16', 'text', 'lender', [10], { max: 400, maxFrom: 'work', note: 'the lender note on 6.16' }],
    ['break_even', '6.16', 'figure', 'c6.break_even', [3, 10, 11], { shape: '{hard, likely, bright: month} from sums.forecast', derived: 'forecast', note: '6.16 draws a sample firm today, so nothing is saved until chapter 6 inputs exist' }],
    ['least_trusted_number', '6.17', 'text', 'c6.least_trusted_number', [], { max: 200, maxFrom: 'work' }],
    // ---- chapter 7, The good it does
    ['who_notices', '7.1', 'list', 'c7.who_notices', [], { shape: '[text]', guess: 'always' }],
    ['system', '7.2', 'text', 'c7.system', [12], { max: 400, maxFrom: 'work' }],
    ['system_resources', '7.3', 'list', 'c7.system_resources', [], { shape: '[text]' }],
    ['system_roles', '7.3', 'list', 'c7.system_roles', [], { shape: '[{who, role}]' }],
    ['system_ties', '7.4', 'list', 'c7.system_ties', [], { shape: '[{from, to, tie}]' }],
    ['system_rules', '7.4', 'list', 'c7.system_rules', [], { shape: '[text]' }],
    ['system_results', '7.5', 'list', 'c7.system_results', [], { shape: '[text]' }],
    ['leverage', '7.6', 'text', 'c7.leverage', [], { max: 200, maxFrom: 'work' }],
    ['system_after', '7.6', 'text', 'c7.system_after', [], { max: 280, maxFrom: 'work' }],
    ['impact_claim', '7.7', 'text', 'c7.impact_claim', [12], { max: 280, maxFrom: 'work' }],
    ['mission', '7.8', 'text', 'c7.mission', [12], { max: 200, maxFrom: 'work' }],
    ['vision', '7.8', 'text', 'c7.vision', [13], { max: 200, maxFrom: 'work' }],
    ['beneficiaries', '7.9', 'list', 'c7.beneficiaries', [11, 12], { shape: '[{who, effect: "gains"|"might lose"}]' }],
    ['un_goals', '7.10', 'list', 'c7.un_goals', [12], { shape: '[{number 1..17, name}] at most 2', max: 2, maxFrom: 'ES' }],
    ['un_evidence', '7.10', 'text', 'c7.un_evidence', [12], { max: 280, maxFrom: 'work' }],
    ['theory', '7.11', 'figure', 'c7.theory', [12], { shape: '{activities, outputs, outcomes, impact} the chain from what you do to what changes' }],
    ['outcomes', '7.12', 'list', 'c7.outcomes', [12], { shape: '[{text, when: "soon"|"later"|"one day"}]' }],
    ['indicators', '7.13', 'list', 'c7.indicators', [11, 12], { shape: '[{outcome, measure, now, year3}]' }],
    ['first_count', '7.14', 'text', 'c7.first_count', [], { shape: '{date, what}', next30: true }],
    // ---- chapter 8, How you grow
    ['bet_headline', '8.1', 'text', 'c8.bet_headline', [], { seal: '8.16', sealChapter: 8, guess: 'always', max: 120, maxFrom: 'work', note: 'opens at 8.16; until that screen exists, on leaving cover 8 for the report' }],
    ['outside_forces', '8.2', 'list', 'c8.outside_forces', [13], { shape: '[text] two', max: 2 }],
    ['futures', '8.2', 'list', 'c8.futures', [], { shape: '[{name, story}] four', max: 4 }],
    ['far_goal', '8.3', 'text', 'c8.far_goal', [13], { max: 200, maxFrom: 'work' }],
    ['values', '8.4', 'list', 'c8.values', [13], { shape: '[text]' }],
    ['kpis', '8.5', 'list', 'c8.kpis', [13], { shape: '[{name, now, target}] five', max: 5 }],
    ['milestones', '8.6', 'list', 'c8.milestones', [13], { shape: '[{text (110), month}] six', max: 6, maxFrom: 'ES', itemMax: { text: 110 } }],
    ['focus_1', '8.7', 'choice', 'c8.focus_1', [13]],
    ['plan_start', '8.7', 'text', 'c8.plan_start', [13], { shape: 'YYYY-MM' }],
    ['okr_1', '8.8', 'figure', 'c8.okr_1', [13], { shape: '{objective, results: [text]}' }],
    ['work_1', '8.8', 'list', 'c8.work_1', [], { shape: '[text]' }],
    ['focus_2', '8.9', 'choice', 'c8.focus_2', [13]],
    ['okr_2', '8.10', 'figure', 'c8.okr_2', [13], { shape: '{objective, results: [text]}' }],
    ['work_2', '8.10', 'list', 'c8.work_2', [], { shape: '[text]' }],
    ['focus_3', '8.11', 'choice', 'c8.focus_3', [13]],
    ['okr_3', '8.12', 'figure', 'c8.okr_3', [13], { shape: '{objective, results: [text]}' }],
    ['work_3', '8.12', 'list', 'c8.work_3', [], { shape: '[text]' }],
    ['risks', '8.13', 'list', 'c8.risks', [13], { shape: '[{risk, likely 1..5, harm 1..5, answer}]' }],
    ['dream_team', '8.14', 'list', 'c8.dream_team', [2, 13], { shape: '[{role, when}]' }],
    ['plan_version', '8.15', 'text', 'c8.plan_version', [], { max: 20, maxFrom: 'work', note: 'stamped on the PDF' }],
    ['growth_paragraph', '8.15', 'text', 'c8.growth_paragraph', [13], { max: 880, maxFrom: 'ES' }],
    ['return_dates', '8.16', 'list', 'c8.return_dates', [], { shape: '[{date, what}] gathered for the next thirty days page', next30: true }],
    // ---- F, the finale: Executive Summary (founder-only fields are named placeholders until the founder writes them)
    ['summary', 'F', 'figure', 'fin.summary', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], { shape: '{s4..s13: the founder\'s own section text}', note: 'empty sections are composed from the chapter keys that feed them' }],
    ['tagline', 'F', 'text', 'fin.tagline', [1], { max: 300, maxFrom: 'ES', founderOnly: true }],
    ['venture_status', 'F', 'list', 'fin.venture_status', [3], { shape: '[{fact, value}] up to 7', max: 7, maxFrom: 'ES', founderOnly: true }],
    ['asks', 'F', 'figure', 'fin.asks', [6], { shape: '{items: [kind] up to 3, use (280), amount (the sum asked for, a number)}', max: 3, maxFrom: 'ES', itemMax: { use: 280 }, founderOnly: true }],
    ['contact_details', 'F', 'figure', 'fin.contact_details', [1], { shape: '{name (40), address, email, website, social: [url]}', itemMax: { name: 40 }, founderOnly: true, note: 'name is the firm name on the cover; "Your firm" until set' }]
  ];

  const CHAPTERS = ['What you offer', 'Who else they could choose', 'Who has a say', 'How the money comes in',
    'Your price, and whether it pays', 'The numbers ahead', 'The good it does', 'How you grow'];
  // last step of each chapter in content-map.txt: passing it marks the chapter done (today: reaching the next cover)
  const LAST = { 1: '1.16', 2: '2.10', 3: '3.9', 4: '4.13', 5: '5.12', 6: '6.17', 7: '7.14', 8: '8.16' };
  const BUILT = ['1.1', '1.14', '6.16'];

  // Executive Summary (source-notes/executive-summary.md): 13 sections on 3 pages, with their limits
  const SUMMARY = [
    { n: 1, page: 1, id: 's.1', limits: { name: 40, tagline: 300 } },
    { n: 2, page: 1, id: 's.2', limits: { founders: 3, background: 150, logos: 4 } },
    { n: 3, page: 1, id: 's.3', limits: { facts: 7 } },
    { n: 4, page: 1, id: 's.4', limits: { text: 860 } },
    { n: 5, page: 1, id: 's.5', limits: { text: 860 } },
    { n: 6, page: 1, id: 's.6', limits: { asks: 3, use: 280 } },
    { n: 7, page: 2, id: 's.7', limits: { text: 990 }, figure: 'market_circles' },
    { n: 8, page: 2, id: 's.8', limits: { text: 990 }, figure: 'strategy_canvas' },
    { n: 9, page: 2, id: 's.9', limits: { text: 990 }, figure: 'income_mix' },
    { n: 10, page: 3, id: 's.10', limits: { text: 1000 } },
    { n: 11, page: 3, id: 's.11', limits: { years: 3, rows: 9 }, figure: 'projections_table' },
    { n: 12, page: 3, id: 's.12', limits: { text: 380, un_goals: 2 } },
    { n: 13, page: 3, id: 's.13', limits: { text: 880, milestones: 6, milestone: 110 }, figure: 'milestones' }
  ];
  // the named figures (ROUND 1 change 5, ROUND 2 change 3) and the keys that draw them
  const FIGURES = {
    bubbles: { step: '1.14', keys: ['segments', 'importance', 'dissatisfaction', 'market_size', 'chosen_segments'] },
    market_circles: { step: '1.9', keys: ['market_size', 'market_source'] },
    strategy_canvas: { step: '2.8', keys: ['attributes', 'rankings', 'rivals'] },
    partner_rings: { step: '3.2', keys: ['people_map'] },
    income_mix: { step: '4.5', keys: ['model_mix'] },
    price_band: { step: '5.7', keys: ['price_range', 'price'] },
    cash_lines: { step: '6.16', keys: ['scenarios', 'break_even', 'units', 'prices', 'unit_costs', 'payroll', 'overheads', 'funding'] },
    projections_table: { step: 'F', keys: ['units', 'prices', 'unit_costs', 'payroll', 'overheads', 'tax_rate', 'beneficiaries', 'indicators'] },
    milestones: { step: '8.6', keys: ['milestones'] }
  };

  const chapterOf = step => (step === 'F' ? 9 : +String(step).split('.')[0]);
  const KEYS = R.map(([key, step, kind, path, sections, x = {}]) =>
    Object.assign({ key, step, chapter: chapterOf(step), label: 'k.' + key, kind, path, sections, built: BUILT.includes(step) }, x));
  // keys whose answer exists today even though the step that owns them is not built
  KEYS.forEach(k => { if (k.key === 'scenarios') k.built = true; });
  const BY = Object.fromEntries(KEYS.map(k => [k.key, k]));

  const dig = (o, path) => path.split('.').reduce((v, p) => (v == null ? undefined : v[p]), o);
  const blank = v => v == null || v === '' || (Array.isArray(v) && !v.length) ||
    (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
  const stepNum = s => s.split('.').map(Number);
  const stepPassed = (b, step) => {                       // has the founder been past this step?
    if (step === 'F') return !!(b.done || []).includes(8);
    const [c, n] = stepNum(step);
    if ((b.done || []).includes(c)) return true;
    return (b.seen || []).some(s => { const [sc, sn] = stepNum(s); return sc === c && sn >= n; });
  };

  // is this key still sealed for this bundle? true = show "Sealed until chapter N", never the value
  function isSealed(b, key) {
    const k = BY[key];
    if (!k || !k.seal || !b) return false;
    if (k.key.startsWith('bet_') && k.step === '1.1' && +b.trading === 1) return false;   // trading firms file facts, not bets
    if (BUILT.includes(k.seal)) return !stepPassed(b, k.seal);
    return !((+b.reached || 0) >= k.sealChapter);         // screen not built yet: opens on reaching that chapter's cover
  }

  // the founder's answer at that key, in its saved shape, or undefined. Sealed keys still return the value: check isSealed first.
  function get(b, key) {
    const k = BY[key];
    if (!k || !b) return undefined;
    let v;
    if (k.key === 'currency' && +b.trading === 1) v = dig(b, k.alt);
    if (blank(v)) v = dig(b, k.path);
    if (blank(v) && k.alt && k.field) {                   // 1.14 placings today: vals{id:{imp,fed}}
      const src = dig(b, k.alt) || {};
      const o = {}; Object.keys(src).forEach(id => { if (src[id] && src[id][k.field] != null) o[id] = src[id][k.field]; });
      v = o;
    }
    if (k.sealKey && k.step === '1.1' && !(b.sealed || {})[k.sealKey] && +b.trading !== 1) v = undefined;  // a bet never sealed is a draft, not an answer
    if (key === 'scenarios' && b.causesSample) v = undefined;   // the app's sample causes are never the founder's words
    return blank(v) ? undefined : v;
  }
  const has = (b, key) => get(b, key) !== undefined;

  // does this answer carry the hollow "guess" mark?
  function isGuess(b, key) {
    const k = BY[key];
    if (!k || !k.guess || !has(b, key)) return false;
    if ((b.guessed || {})[key] === true) return true;    // any screen may mark an answer as guessed
    switch (k.guess) {
      case 'always': return !(k.step === '1.1' && +b.trading === 1 && !key.startsWith('bet_'));
      case 'flag': return false;
      case 'said': return (get(b, key) || {}).source === 'said';
      case 'market': { const s = get(b, 'market_source'); return !s || s.how !== 'counted'; }
      case 'numbers': return get(b, 'number_mode') !== 'books';
      case 'heard': {                                      // a placing on a group nobody has asked is a guess
        const segs = get(b, 'segments');
        if (!segs) return true;                            // today: 1.14 places sample groups, not the founder's own
        const ids = Object.keys(get(b, key) || {});
        return segs.some(s => ids.includes(s.id) && s.heard === false);
      }
    }
    return false;
  }

  // what state is a chapter in for the contents: 'done' | 'progress' | 'ahead'
  function chapterState(b, n) {
    if ((b.done || []).includes(n)) return 'done';
    if ((+b.reached || 0) >= n || KEYS.some(k => k.chapter === n && has(b, k.key))) return 'progress';
    return 'ahead';
  }

  // the bundle in the exact input shape of sums.forecast (sums-test.py TEST). null when a chapter 6 answer is missing;
  // sums.forecast then names what is missing and the page shows a dash, never a zero. cause: 'hard' | 'likely' | 'bright'.
  function toForecast(b, cause) {
    const g = k => get(b, k);
    const lines = g('forecast_lines'), units = g('units'), prices = g('prices'), costs = g('unit_costs');
    if (!lines || !units || !prices || !costs) return null;
    const pay = g('payment_days') || {}, stock = g('stock_share') || {}, fund = g('funding') || {};
    const forms = { 'Private limited company': 'company', 'Sole trader': 'sole_trader', 'Partnership': 'partnership' };
    const x = {
      currency: g('currency'), trading_status: +b.trading === 1 ? 'already_selling' : 'starting',
      legal_form: forms[g('legal_form')] || g('legal_form'), start_month: g('start_month'), first_sale_month: g('first_sale_month'),
      lines: lines.map(l => Object.assign({ name: l.name, units: units[l.name], prices: prices[l.name], unit_costs: costs[l.name] },
        l.start_month > 1 ? { start_month: l.start_month } : {})),
      direct_fixed_monthly: g('direct_fixed_costs'), payroll: g('payroll') || [], overheads: g('overheads') || [],
      owner_drawings_yearly: g('owner_drawings') || [0, 0, 0], equipment: g('equipment') || [], intangibles: g('intangibles') || [],
      loans: fund.loans || [], equity_in: fund.equity_in || [],
      tax_rate: g('tax_rate'), tax_pay_lag_months: g('tax_pay_lag'), min_turnover_tax_rate: g('min_turnover_tax') ?? 0,
      customer_credit_share: pay.customer_credit_share, customer_days: pay.customer_days,
      supplier_credit_share: pay.supplier_credit_share, supplier_days: pay.supplier_days,
      stock_share: stock.share, stock_months: stock.months, opening: g('opening_balance')
    };
    const d = cause && cause !== 'likely' ? (dig(b, BY.scenarios.drivers) || {})[cause] : null;
    return d ? { input: x, cause: d } : { input: x, cause: null };
  }

  const api = { KEYS, toForecast, BY, CHAPTERS, LAST, BUILT, SUMMARY, FIGURES, get, has, isGuess, isSealed, chapterState, dig };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FWKeys = api;
})(typeof window !== 'undefined' ? window : globalThis);
