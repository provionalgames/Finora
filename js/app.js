(() => {
  const STORE_KEY = 'finora_data'; // gegevens van deze browser
  const VIEW_KEY = 'finora_view'; // laatst bekeken pagina van dit tabblad
  const OLD_STORE_KEY = 'finora_pc200_planner_v6'; // vroegere versie van de app
  const MONTHS = ['Januari','Februari','Maart','April','Mei','Juni','Juli','Augustus','September','Oktober','November','December'];
  const MONTHS_SHORT = MONTHS.map(m => m === 'Maart' ? 'Mrt' : m.slice(0, 3));
  const FREQ_LABELS = { monthly: 'Maandelijks', quarterly: 'Driemaandelijks', biannually: 'Halfjaarlijks', annually: 'Jaarlijks', onetime: 'Eenmalig' };
  const STEPS = { monthly: 1, quarterly: 3, biannually: 6, annually: 12 }; // om de hoeveel maanden een transactie terugkomt
  const PAGES = { overview: 'Jaaroverzicht', payroll: 'Activiteit & loon', expenses: 'Transacties', savings: 'Spaardoelen', settings: 'Instellingen' };
  const CATS = ['Wonen','Auto','Verzekering','Nutsvoorzieningen','Abonnementen','Gezondheid','Belastingen','Winkelen','Verzorging','Overig'];
  const OLD_SHOPPING = 'Winkelen & verzorging'; // vroeger één categorie, sanitize() splitst ze
  const RENAMED = { 'Mortgage':'Hypotheek','Tv/internet':'TV & internet','Car - fuel':'Auto - Brandstof','Car - inscurance':'Auto - Verzekering','Car - Inspection':'Auto - Keuring','Road tax':'Verkeersbelasting','City tax':'Gemeentebelasting','State tax':'Staatsbelasting','Trash service':'Afvalophaling','Haircut':'Kapper' };
  const DEFAULT_NAMES = ['Hypotheek of huur','Elektriciteit','Water','Afvalophaling','TV & internet','Spotify','Kredietkaart','Familiale verzekering','Brandverzekering','Auto - Verzekering','Auto - Brandstof','Auto - Onderhoud','Auto - Keuring','Verkeersbelasting','Gemeentebelasting','Staatsbelasting','Onroerende voorheffing','Ziekenfonds - Ledenbijdrage','Winkelen','Kapper'];
  const DEFAULT_CATS = [...CATS];
  const CAT_COLORS = ['#8b5cf6','#f59e0b','#06b6d4','#ec4899','#84cc16','#f97316','#14b8a6','#a16207','#fda4af','#6366f1','#d946ef'];
  // Per jaar: ecocheques, bruto jaarlijkse premie cao en de sociale inhouding daarop
  const BONUS_AMOUNTS = { ecocheques: 250, premium: 330.84, premiumCut: 2.53 };
  const BONUS_MONTHS = { ecocheques: 5, premium: 6 }; // standaard juni en juli, aan te passen in Instellingen
  const DEFAULT_DEFAULTS = {
    gross: 3000, phone: 0, carVaa: 0,
    kmComp: 0, abroadDay: 0, homeOfficeMonth: 0
  };
  // Officiële bedragen bedrijfsvoorheffing (bijlage III KB/WIB 92), per jaar.
  // vrij = belastingvrije som, hq = maximum huwelijksquotiënt; vrij2 en hq2 gelden vanaf maand vrijFrom (0-11, 12 = geen wijziging)
  const TAX_KEYS = ['kosten', 't1', 't2', 't3', 'r1', 'r2', 'r3', 'r4'];
  const YEAR_LIMITS = {
    2026: { kosten: 6070, t1: 16710, t2: 29500, t3: 51050, r1: 26.75, r2: 42.8, r3: 48.15, r4: 53.5, vrij: 11170, vrij2: 11550, hq: 13790, hq2: 11780, vrijFrom: 10, commute: 41.7, source: 'sleutelformule 2026 van de FOD Financiën',
      extra: [0, 10675, 13660, 17375, 20840, 23580, 26340, 31830, 34640, 45860, 59900] },
    2027: { kosten: 6300, t1: 17340, t2: 30610, t3: 52970, r1: 26.75, r2: 42.8, r3: 48.15, r4: 53.5, vrij: 12090, vrij2: 12090, hq: 10110, hq2: 10110, vrijFrom: 12, commute: 43.3, source: 'koninklijk besluit van 10 december 2026 (bijlage III)',
      extra: [0, 11075, 14175, 18030, 21620, 24470, 27330, 33030, 35940, 47590, 62150] }
  };
  // Kinderen ten laste, rij 1-8 en 'per extra kind': [vermindering per jaar, grens vrijstelling premie, grens extra vermindering]
  const kidRows = (reduction, limit, cut) => reduction.map((v, i) => [v, limit[i], cut[i] || 0]);
  const CUT_2026 = [28940, 28940, 31835, 37625, 40520];
  Object.assign(YEAR_LIMITS[2026], { single: 624, single2: 636,
    kids: kidRows([624, 1656, 4404, 7620, 11100, 14592, 18120, 21996, 3864], [18858, 22470, 28960, 36200, 43440, 50680, 57920, 65160, 7240], CUT_2026),
    kids2: kidRows([684, 1644, 4344, 7488, 10884, 14292, 17712, 21492, 3780], [19543, 22750, 29060, 36130, 43200, 50270, 57340, 64410, 7070], CUT_2026) });
  const KIDS_2027 = kidRows([732, 1656, 4332, 7452, 10860, 14256, 17664, 21384, 3792], [20543, 23540, 29830, 36900, 43970, 51040, 58110, 65180, 7070], [30030, 30030, 33035, 39040, 42040]);
  Object.assign(YEAR_LIMITS[2027], { single: 636, single2: 636, kids: KIDS_2027, kids2: KIDS_2027 });
  const KID_CUT_RATES = [7.5, 20, 35, 55, 75]; // extra vermindering op premies, 1 tot 5 kinderen
  const KID_COLS = ['Vermindering per jaar (€)', 'Premie vrij tot jaarloon (€)', 'Extra korting tot jaarloon (€)'];
  const LATEST_YEAR = Math.max(...Object.keys(YEAR_LIMITS).map(Number));
  // Percentage op vakantiegeld en op premies, per schijf van het normale belastbare jaarloon
  const EXTRA_RATES = [[0,0],[19.17,23.22],[21.2,25.23],[26.25,30.28],[31.3,35.33],[34.33,38.36],[36.34,40.38],[39.37,43.41],[42.39,46.44],[47.44,51.48],[53.5,53.5]];
  // Zo stonden ze eerst in Finora: de schijven van de aangifte, niet die van de voorheffing
  const OLD_BRACKETS = { t1: 16720, t2: 29510, t3: 51070 };
  const EXTRA_COLS = ['Jaarloon vanaf (€)', 'Vakantiegeld (%)', 'Premie (%)'];
  // Loonindex PC 200 op 1 januari
  const PC200_INDEX = { 2026: 2.21, 2027: 4.35 };
  // Bijzondere bijdrage (RSZ), maandbedragen: [vanaf, vast bedrag, % boven 'vanaf', minimum, maximum]. 0 = geen minimum of maximum
  const DEFAULT_BBSZ = {
    single: [[0,0,0,0,0],[1945.38,0,4.22,0,0],[2190.18,10.33,1.1,0,0],[3737,27.35,3.38,0,0],[4100,39.61,1.1,0,0],[6038.82,60.94,0,0,0]],
    married: [[0,0,0,0,0],[1095.10,5.15,0,0,0],[1945.38,0,5.9,5.15,0],[2190.18,14.44,1.1,0,51.64]],
    mono: [[0,0,0,0,0],[1945.38,0,5.9,0,0],[2190.18,14.44,1.1,0,60.94]]
  };
  const HOUSEHOLDS = { single: 'Alleenstaand', married: 'Gehuwd of samenwonend, partner met inkomen', mono: 'Gehuwd of samenwonend, partner zonder inkomen' };
  const BBSZ_COLS = ['Vanaf (€)', 'Vast bedrag (€)', '% boven vanaf', 'Minimum (€)', 'Maximum (€)'];

  /* ---------- Hulpfuncties ---------- */
  const $ = id => document.getElementById(id);
  const key = n => String(n || '').trim().toLowerCase();
  function round2(n) { const v = Number(n) || 0; return Math.sign(v) * Math.round(Math.abs(v) * 100 + 1e-6) / 100; }
  const euroFormat = new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' });
  const euro = n => euroFormat.format(Number(n) || 0);
  // Leest een getal zoals het getypt is ('€ 3.600,50', '3600 euro'). Leeg = 0, geen geldig getal = null
  function readNum(v) {
    let t = String(v).replace(/[€\s]/g, '').replace(/eur(o)?$/i, '');
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  const parseNum = v => readNum(v) || 0;
  const validInput = v => (readNum(v) ?? -1) >= 0;
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  // Getal voor in een invoerveld, met komma: 3000,00
  const fmt = (n, decimals = 2) => (Number(n) || 0).toLocaleString('nl-BE', { minimumFractionDigits: decimals, maximumFractionDigits: 2, useGrouping: false });
  const total = list => (list || []).reduce((t, e) => t + (Number(e.amount) || 0), 0);
  const lower = monthIndex => MONTHS[monthIndex].toLowerCase();
  function clampDay(year, monthIndex, day) {
    const maxDay = new Date(year, monthIndex + 1, 0).getDate();
    return Math.min(Math.max(1, parseInt(day, 10) || 1), maxDay);
  }
  const formatDayMonth = (year, monthIndex, day) => `${String(clampDay(year, monthIndex, day)).padStart(2, '0')}/${String(monthIndex + 1).padStart(2, '0')}`;
  // Volledige datum als tekst: 2026-12-28. Een betaling kan in een andere maand vallen dan de transactie
  const isoDate = (year, monthIndex, day) => `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(clampDay(year, monthIndex, day)).padStart(2, '0')}`;
  const todayIso = () => { const d = new Date(); return isoDate(d.getFullYear(), d.getMonth(), d.getDate()); };
  function validDate(v) {
    const [, y, m, d] = (/^(\d{4})-(\d{2})-(\d{2})$/.exec(v) || []).map(Number);
    return m >= 1 && m <= 12 && v === isoDate(y, m - 1, d);
  }
  // Dag/maand, met het jaar erbij als dat niet het bekeken jaar is
  const formatDate = (v, year) => { const [y, m, d] = v.split('-'); return `${d}/${m}${Number(y) === year ? '' : '/' + y}`; };
  // Dag in de kalender van de eigen maand: de betaaldag, of de vervaldag als er in een andere maand betaald is
  const calendarDay = (e, year, monthIndex) => clampDay(year, monthIndex, e.paid && e.paidOn?.startsWith(isoDate(year, monthIndex, 1).slice(0, 8)) ? e.paidOn.slice(8) : e.dueDay || 15);
  // Wettelijke feestdagen in België (Pasen volgens de Gregoriaanse computus)
  function holidays(year) {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100;
    const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    const easter = new Date(year, Math.floor(n / 31) - 1, n % 31 + 1), list = {};
    const put = (date, name) => list[`${date.getMonth()}-${date.getDate()}`] = name;
    const after = days => new Date(year, easter.getMonth(), easter.getDate() + days);
    [[0,1,'Nieuwjaar'],[4,1,'Dag van de Arbeid'],[6,21,'Nationale feestdag'],[7,15,'O.L.V. Hemelvaart'],[10,1,'Allerheiligen'],[10,11,'Wapenstilstand'],[11,25,'Kerstmis']].forEach(([mo, d, name]) => put(new Date(year, mo, d), name));
    put(after(1), 'Paasmaandag'); put(after(39), 'O.L.H. Hemelvaart'); put(after(50), 'Pinkstermaandag');
    return list;
  }

  /* ---------- Categorieën ---------- */
  function guessCategory(name) {
    const n = key(name);
    if (/^sparen - /.test(n)) return 'Sparen';
    if (/verzekering|insc?urance|saldo/.test(n)) return /^auto|^car/.test(n) ? 'Auto' : 'Verzekering';
    if (/belasting|heffing|tax/.test(n)) return 'Belastingen';
    if (/^auto|^car/.test(n)) return 'Auto';
    if (/hypotheek|mortgage|huur/.test(n)) return 'Wonen';
    if (/elektr|water|afval|trash|gas/.test(n)) return 'Nutsvoorzieningen';
    if (/spotify|internet|netflix|kredietkaart|creditkaart/.test(n)) return 'Abonnementen';
    if (/ziekenfonds|mutualiteit|lens|apotheek|dokter/.test(n)) return 'Gezondheid';
    if (/kapper|barbier|drogist|schoonheid|verzorging/.test(n)) return 'Verzorging';
    if (/winkel/.test(n)) return 'Winkelen';
    return 'Overig';
  }
  const catOptions = sel => CATS.map(c => `<option value="${esc(c)}" data-icon="${iconOf(c)}" data-color="${catColor(c)}" ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('');
  const findName = name => data.catalog.find(c => key(c.name) === key(name));
  const categoryOf = name => {
    const c = findName(name)?.category || guessCategory(name);
    return CATS.includes(c) ? c : 'Overig';
  };
  // Vaste kleur per categorie, overal in de app dezelfde
  const catColor = c => c === 'Sparen' ? '#2563eb' : c === 'Overig' ? '#94a3b8' : CAT_COLORS[CATS.indexOf(c) % CAT_COLORS.length];
  // Iconen voor categorieën: [naam, tekening, woorden waaraan een categorie herkend wordt]
  const CAT_ICONS = {
    home: ['Huis', '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM9 21v-8h6v8"/>', /wonen|huis(?!dier)|huur|hypo/],
    shield: ['Schild', '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6ZM9 12l2 2 4-4"/>', /verzeker|noodfonds|buffer/],
    car: ['Auto', '<path d="M5 11l2-5a2 2 0 0 1 2-1h6a2 2 0 0 1 2 1l2 5M3 17v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4ZM5 17v2M19 17v2M7 14h.01M17 14h.01"/>', /auto|wagen|vervoer|brandstof/],
    bolt: ['Energie', '<path d="M13 2L4 14h7l-1 8 9-12h-7Z"/>', /nuts|energie|elektr|water|gas/],
    screen: ['Scherm', '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M10 8l4 2.5-4 2.5Z"/>', /abonn|stream|internet|media|laptop|computer/],
    heart: ['Gezondheid', '<path d="M12 20S3 15 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 15 12 20 12 20Z"/>', /gezond|dokter|medisch|zorgkas/],
    bank: ['Overheid', '<path d="M3 9l9-6 9 6ZM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18"/>', /belast|tax|overheid|bank/],
    cart: ['Winkelkar', '<path d="M2 3h3l3 12h10l3-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/>', /winkel|boodschap|shop/],
    scissors: ['Schaar', '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 8L20 19M8.5 16L20 5"/>', /verzorg|kapper|beauty/],
    target: ['Doel', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', /spar|beleg/],
    food: ['Eten', '<path d="M6 3v7a2 2 0 0 0 4 0V3M8 3v18M17 21v-7h-3V8c0-3 1.5-5 3-5Z"/>', /eten|voeding|resto|horeca|lunch/],
    plane: ['Reizen', '<path d="M21 3L3 10l7 4 4 7ZM10 14l4-4"/>', /reis|reizen|vakantie/],
    gift: ['Cadeau', '<path d="M4 12v9h16v-9M2 7h20v5H2ZM12 7v14M12 7S7 7 7 4.5 11 2 12 7c1-5 5-5 5-2.5S12 7 12 7"/>', /cadeau|geschenk|gift/],
    people: ['Gezin', '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M19 15a7 7 0 0 1 3 6"/>', /gezin|kind|familie/],
    book: ['Boek', '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1ZM12 6v14"/>', /school|studie|opleiding|boek/],
    music: ['Vrije tijd', '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', /hobby|vrije tijd|ontspan|muziek|sport/],
    paw: ['Huisdier', '<circle cx="5" cy="11" r="1.5"/><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="19" cy="11" r="1.5"/><path d="M12 11c-3 0-6 4-5 7 1 2 3 1 5 1s4 1 5-1c1-3-2-7-5-7Z"/>', /dier|hond|kat\b/],
    tag: ['Label', '<path d="M3 3h9l9 9-9 9-9-9ZM7.5 7.5h.01"/>', /^$/]
  };
  const guessIcon = category => Object.keys(CAT_ICONS).find(k => CAT_ICONS[k][2].test(key(category))) || 'tag';
  const iconOf = category => data.catIcons[category] || guessIcon(category);
  const iconSvg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${CAT_ICONS[k][1]}</svg>`;
  // Bewaart alleen een keuze die afwijkt van het automatische icoon
  function setIcon(category, icon) {
    if (icon === guessIcon(category)) delete data.catIcons[category];
    else data.catIcons[category] = icon;
  }
  function setCategory(name, category) {
    const item = findName(name);
    if (item) item.category = category;
    else if (key(name)) data.catalog.push({ name: name.trim(), category });
  }

  /* ---------- Gegevens ---------- */
  // Zet de oude structuur (losse namen) om naar een catalogus van { name, category }
  function normalize(d, raw) {
    if (!raw || raw.catalog || !raw.expenseNames) { delete d.expenseNames; return d; }
    const fix = n => RENAMED[n] || n, saved = raw.categories || {};
    const names = [...raw.expenseNames];
    Object.values(d.years).forEach(y => y.expenses.forEach(list => list.forEach(e => { names.push(e.name); e.name = fix(e.name); })));
    const map = new Map();
    names.forEach(old => { const n = fix(old); if (key(n) && !map.has(key(n))) map.set(key(n), { name: n, category: saved[key(old)] || guessCategory(n) }); });
    d.catalog = [...map.values()];
    delete d.expenseNames; delete d.categories;
    return d;
  }
  // Vult ontbrekende waarden aan; 'old' is de vroegere instelling die voor alle jaren gold
  function makeLimits(raw, old, year) {
    const src = raw || old || {}, out = {}, first = YEAR_LIMITS[2026], def = YEAR_LIMITS[Math.min(LATEST_YEAR, Math.max(2026, year))];
    const num = (v, f) => (v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : f);
    let renewed = false;
    // Een bedrag van 2026 dat nog in een later jaar staat, wordt vervangen door het officiële bedrag
    const pick = (v, official, stale) => {
      if (year < 2026 || num(v, null) === null || Number(v) === official || !stale.includes(Number(v))) return num(v, official);
      renewed = true;
      return official;
    };
    TAX_KEYS.forEach(k => { out[k] = pick(src[k], def[k], [first[k], OLD_BRACKETS[k]]); });
    const fixed = year < 2026 ? { ...def, vrij: 11550, vrij2: 11550, vrijFrom: 12 } : def, later = year > 2026;
    out.vrij = pick(src.vrij, fixed.vrij, later ? [first.vrij, first.vrij2] : []);
    out.vrij2 = pick(src.vrij2, fixed.vrij2, later ? [first.vrij, first.vrij2] : []);
    out.hq = pick(src.hq, fixed.hq, later ? [first.hq, first.hq2] : []);
    out.hq2 = pick(src.hq2, fixed.hq2, later ? [first.hq, first.hq2] : []);
    out.vrijFrom = Math.min(12, num(src.vrijFrom, fixed.vrijFrom));
    out.extra = EXTRA_RATES.map((rates, i) => [pick(src.extra?.[i]?.[0], def.extra[i], [first.extra[i]]), ...rates.map((v, j) => num(src.extra?.[i]?.[j + 1], v))]);
    ['kids', 'kids2'].forEach(k => { out[k] = def[k].map((r, i) => r.map((v, j) => num(src[k]?.[i]?.[j], v))); });
    out.commute = num(src.commute, def.commute);
    out.single = num(src.single, def.single);
    out.single2 = num(src.single2, def.single2);
    out.index = num(src.index, PC200_INDEX[year] || 0);
    out.checked = !!YEAR_LIMITS[year] && (renewed || src.checked === undefined) || !!src.checked;
    out.bbsz = Object.fromEntries(Object.entries(DEFAULT_BBSZ).map(([h, rows]) => [h, rows.map((r, i) => r.map((v, j) => num(src.bbsz?.[h]?.[i]?.[j], v)))]));
    if (!src.bbsz && src.bbszFrom !== undefined) {
      const r = out.bbsz.single[2];
      [r[0], r[1], r[2]] = [num(src.bbszFrom, r[0]), num(src.bbszBase, r[1]), num(src.bbszRate, r[2])];
    }
    return out;
  }
  // Waarde uit kolom j voor n kinderen; vanaf het negende kind telt het bedrag per extra kind
  const kidValue = (rows, n, j) => n ? rows[Math.min(n, 8) - 1][j] + Math.max(0, n - 8) * rows[8][j] : 0;
  const taxFree = (L, month) => month >= L.vrijFrom ? L.vrij2 : L.vrij;
  // Brutoloon na index. Centenindex 2027: de eerste 2% telt niet voor het deel boven € 4.000 (voltijds)
  const indexed = (gross, pct, year) => round2(gross * (1 + pct / 100) - (year === 2027 ? Math.max(0, gross - 4000) * Math.min(2, pct) / 100 : 0));
  function blankMonth(d) {
    const def = d || DEFAULT_DEFAULTS;
    return {
      pay: {
        gross: Number(def.gross) || 0, phoneEnabled: true, phone: Number(def.phone) || 0,
        carVaaEnabled: true, carVaa: Number(def.carVaa) || 0, taxFreeBase: 0
      },
      activity: { otType: 'gross', otHours: 0, abroadDays: 0, officeDays: 0, holidayHours: 0, km: 0 },
      settings: { kmComp: Number(def.kmComp) || 0, abroadDay: Number(def.abroadDay) || 0, homeOfficeMonth: Number(def.homeOfficeMonth) || 0 }
    };
  }
  function newYear(y, d) {
    return {
      year: y,
      months: Array.from({ length: 12 }, () => blankMonth(d)),
      expenses: Array.from({ length: 12 }, () => []),
      abroad: Array.from({ length: 12 }, () => []), // dagen buitenland, gemarkeerd in de kalender
      vacation: { cap: 152 },
      januaryPay: null, // in januari ontvangen loon, alleen gebruikt als het vorige jaar niet in Finora staat
      bonuses: { holidayMonths: 12, bonus13Months: 12, bonus13Cut: null, ...BONUS_AMOUNTS }, // bonus13Cut: null = berekend
      limits: makeLimits(null, null, y)
    };
  }
  function defaultData() {
    const y = new Date().getFullYear();
    const d = { ...DEFAULT_DEFAULTS };
    return { theme: 'light', accent: '#167c63', salaryDay: 1, upcomingFilter: 'month', law: { marital: 'single', dependents: 0 }, bonusMonths: { ...BONUS_MONTHS }, defaults: d, catalog: DEFAULT_NAMES.map(name => ({ name, category: guessCategory(name) })), years: { [y]: newYear(y, d) } };
  }
  function sanitize(d) {
    const base = defaultData(), obj = v => (v && typeof v === 'object' ? v : {});
    const num = (v, f = 0) => { const n = typeof v === 'string' ? parseNum(v) : Number(v); return v !== undefined && v !== null && Number.isFinite(n) ? Math.max(0, n) : f; };
    const day = (v, f) => Math.min(31, Math.max(1, parseInt(v, 10) || f));
    d.defaults = { ...DEFAULT_DEFAULTS, ...obj(d.defaults) };
    d.theme = d.theme === 'dark' ? 'dark' : 'light';
    if (!/^#[0-9a-f]{6}$/i.test(d.accent)) d.accent = base.accent;
    d.salaryDay = day(d.salaryDay, 1);
    d.salaryPayout = d.salaryPayout === 'first' ? 'first' : 'day';
    if (!['day', 'week', 'month'].includes(d.upcomingFilter)) d.upcomingFilter = 'month';
    d.law = { marital: HOUSEHOLDS[obj(d.law).marital] ? obj(d.law).marital : 'single', dependents: Math.round(num(obj(d.law).dependents)) };
    d.bonusMonths = Object.fromEntries(Object.entries(BONUS_MONTHS).map(([k, v]) => { const m = Number(obj(d.bonusMonths)[k] ?? v); return [k, Number.isInteger(m) && m >= 0 && m < 12 ? m : v]; }));
    const oldLimits = d.limits;
    const ids = new Set(), years = {};
    Object.entries(obj(d.years)).forEach(([k, y]) => {
      const year = Number(k);
      if (!Number.isInteger(year) || !y) return;
      const blank = newYear(year, d.defaults);
      const months = blank.months.map((b, i) => {
        const m = obj(y.months?.[i]), out = {};
        ['pay', 'activity', 'settings'].forEach(part => {
          out[part] = { ...b[part], ...obj(m[part]) };
          Object.keys(b[part]).forEach(f => { if (typeof b[part][f] === 'number') out[part][f] = num(out[part][f], b[part][f]); });
        });
        return out;
      });
      const expenses = blank.expenses.map((_, i) => (y.expenses?.[i] || []).filter(e => e && String(e.name || '').trim()).map(e => {
        let id = String(e.id || '');
        while (!id || ids.has(id)) id = 'f' + Math.random().toString(36).slice(2, 10);
        ids.add(id);
        // Vroeger werd alleen de dag bewaard (paidDay), nu de volledige datum (paidOn)
        const dueDay = day(e.dueDay, 15), paidOn = !e.paid ? null : validDate(e.paidOn) ? e.paidOn : isoDate(year, i, day(e.paidDay, dueDay));
        return { id, name: String(e.name).trim(), amount: round2(num(e.amount)), freq: FREQ_LABELS[e.freq] ? e.freq : 'monthly', dueDay, paid: !!e.paid, paidOn, every: !!e.every && e.freq !== 'onetime' };
      }));
      const abroad = blank.abroad.map((_, i) => {
        const last = new Date(year, i + 1, 0).getDate(), list = Array.isArray(y.abroad?.[i]) ? y.abroad[i] : [];
        return [...new Set(list.map(Number))].filter(n => Number.isInteger(n) && n >= 1 && n <= last).sort((a, b) => a - b);
      });
      abroad.forEach((list, i) => { if (list.length) months[i].activity.abroadDays = list.length; });
      years[year] = { year, months, expenses, abroad, vacation: { cap: num(y.vacation?.cap, 152) }, januaryPay: num(y.januaryPay, null), bonuses: { ...blank.bonuses, ...obj(y.bonuses), bonus13Cut: num(y.bonuses?.bonus13Cut, null), ...Object.fromEntries(Object.entries(BONUS_AMOUNTS).map(([k, v]) => [k, num(y.bonuses?.[k], v)])) }, limits: makeLimits(y.limits, oldLimits, year) };
      // Vroeger stond de belastingvrije som in elke maand; de standaardwaarde volgt nu het jaar
      if (d.format !== 2 && obj(y.limits).vrij === undefined) months.forEach(m => { if (m.pay.taxFreeBase === 11550) m.pay.taxFreeBase = 0; });
    });
    d.years = Object.keys(years).length ? years : base.years;
    const names = new Map();
    (Array.isArray(d.catalog) ? d.catalog : base.catalog).forEach(c => { const n = String(c?.name || '').trim(); if (n && !names.has(key(n))) names.set(key(n), { name: n, category: c.category || guessCategory(n) }); });
    Object.values(d.years).forEach(y => y.expenses.flat().forEach(e => { if (!names.has(key(e.name))) names.set(key(e.name), { name: e.name, category: guessCategory(e.name) }); }));
    d.catalog = [...names.values()];
    d.catalog.filter(c => c.category === OLD_SHOPPING).forEach(c => { c.category = guessCategory(c.name) === 'Verzorging' ? 'Verzorging' : 'Winkelen'; });
    if (Array.isArray(d.catList)) d.catList = [...new Set([...d.catList.filter(Boolean).flatMap(c => c === OLD_SHOPPING ? ['Winkelen', 'Verzorging'] : [c]), 'Overig'])];
    d.catIcons = Object.fromEntries(Object.entries(obj(d.catIcons)).filter(([, icon]) => Object.hasOwn(CAT_ICONS, icon)));
    if (!d.goals && d.savingsGoal) d.goals = [{ id: 'g1', name: 'Spaardoel', tx: 'Sparen - Spaardoel', target: d.savingsGoal, start: 0 }];
    d.goals = (Array.isArray(d.goals) ? d.goals : []).filter(g => g && g.name && num(g.target) > 0).map((g, i) => ({ id: 'g' + i, ...g, tx: g.tx || 'Sparen - ' + g.name, target: num(g.target), start: num(g.start), monthly: num(g.monthly), from: /^\d{4}-(0[1-9]|1[0-2])$/.test(g.from) ? g.from : '', skip: (Array.isArray(g.skip) ? g.skip : []).filter(Number.isInteger) }));
    delete d.limits; delete d.savingsGoal; delete d.budgets; delete d.categories; delete d.expenseNames;
    return d;
  }

  let data = sanitize(defaultData());
  let selectedYear = Math.max(...Object.keys(data.years).map(Number));
  let selectedMonth = new Date().getMonth();
  let calDay = 0;
  const openLines = new Set(); // loonberekening: opengeklapte groepen en regels, standaard is alles dicht
  let renameTarget = null;
  let goalEdit = null;
  let wholeYear = false; // jaaroverzicht: heel het jaar in plaats van de gekozen maand

  const yr = () => data.years[selectedYear];
  const allYears = () => Object.keys(data.years).map(Number).sort((a, b) => a - b);
  const yearsAround = () => [allYears().filter(y => y < selectedYear).pop(), allYears().find(y => y > selectedYear)];

  /* ---------- Loonberekening ---------- */
  const bbszRow = (rows, wage) => rows.filter((r, i) => !i || wage > r[0]).pop();
  function bbszAmount(rows, wage) {
    const [from, base, rate, min, max] = bbszRow(rows, wage);
    let v = base + rate / 100 * Math.max(0, wage - from);
    if (min) v = Math.max(min, v);
    if (max) v = Math.min(max, v);
    return v;
  }
  // Uurloon zoals op de loonbrief: afgerond op 4 decimalen (38 uur per week = 164,67 uur per maand)
  const round4 = n => Math.round((Number(n) || 0) * 1e4 + 1e-6) / 1e4;
  const hourly = m => round4(m.pay.gross / 164.67);
  function calcOvertime(m) {
    const hours = Number(m.activity.otHours) || 0, net = m.activity.otType === 'relance';
    return { grossPay: net ? 0 : round2(hours * round4(hourly(m) * 1.5)), relanceNet: net ? round2(hours * hourly(m)) : 0 };
  }
  // Loon waarop RSZ en de bijzondere bijdrage worden berekend, zonder premie
  const rszBase = m => round2((Number(m.pay.gross) || 0) + (m.pay.phoneEnabled ? Number(m.pay.phone) || 0 : 0) + calcOvertime(m).grossPay);
  // Bijzondere bijdrage: voorschot in maand 1 en 2 van het kwartaal, afrekening op het kwartaalloon in maand 3
  // Geeft ook de tussenstappen terug, voor de uitleg in de loonberekening
  function specialContribution(monthIndex, yObj, bonusGross) {
    const rows = yObj.limits.bbsz[data.law.marital], first = monthIndex - monthIndex % 3;
    const bases = [0, 1, 2].map(i => rszBase(yObj.months[first + i]));
    const month = i => round2(bbszAmount(rows, bases[i]));
    if (monthIndex % 3 < 2) return { rows, amount: month(monthIndex % 3), average: bases[monthIndex % 3] };
    if (monthIndex === 11) bases[2] += bonusGross;
    const average = (bases[0] + bases[1] + bases[2]) / 3, quarter = 3 * bbszAmount(rows, average), paid = [month(0), month(1)];
    return { rows, amount: round2(quarter - paid[0] - paid[1]), average, first, bases, quarter: round2(quarter), paid };
  }
  function monthSalary(m, monthIndex, yObj) {
    const p = m.pay, a = m.activity, s = m.settings;
    const L = yObj.limits;
    const bruto = round2(Number(p.gross) || 0);
    const vaaPhone = p.phoneEnabled ? round2(Number(p.phone) || 0) : 0;
    const vaaAuto = p.carVaaEnabled ? round2(Number(p.carVaa) || 0) : 0;
    const ot = calcOvertime(m);
    const rszBasis = rszBase(m);
    const rsz = round2(rszBasis * 0.1307);
    const taxableMonthly = round2(rszBasis - rsz + vaaAuto);
    // Met een bedrijfswagen is een deel van het voordeel vrij als woon-werkverkeer; dat telt alleen voor de voorheffing
    const commuteFree = round2(Math.min(vaaAuto, L.commute));
    const taxableAnnual = round2((taxableMonthly - commuteFree) * 12);
    const kosten = round2(Math.min(L.kosten, Math.max(0, taxableAnnual) * 0.3));
    const netTaxableAnnual = round2(taxableAnnual - kosten);
    // Partner zonder inkomen: 30% van het inkomen (tot het maximum) wordt apart belast, met een tweede belastingvrije som
    const spouse = data.law.marital === 'mono' ? round2(Math.min(Math.max(0, netTaxableAnnual) * 0.3, monthIndex >= L.vrijFrom ? L.hq2 : L.hq)) : 0;
    const parts = spouse ? [spouse, round2(netTaxableAnnual - spouse)] : [netTaxableAnnual];
    const [s1, s2, s3, s4] = [[0, L.t1, L.r1], [L.t1, L.t2, L.r2], [L.t2, L.t3, L.r3], [L.t3, Infinity, L.r4]]
      .map(([from, to, rate]) => round2(parts.reduce((t, n) => t + round2(Math.max(0, Math.min(n, to) - from) * rate / 100), 0)));
    const basisTax = round2(s1 + s2 + s3 + s4);
    const taxFreeBase = round2(Number(p.taxFreeBase) || taxFree(L, monthIndex));
    const bvs = round2(round2(taxFreeBase * L.r1 / 100) * parts.length);
    const kids = data.law.dependents, later = monthIndex >= L.vrijFrom, kidTable = later ? L.kids2 : L.kids;
    const kidReduction = kids ? kidValue(kidTable, kids, 0) + (data.law.marital === 'single' ? (later ? L.single2 : L.single) : 0) : 0;
    const annualTax = round2(Math.max(0, basisTax - bvs - kidReduction));
    const withholding = round2(annualTax / 12);
    const otReduction = a.otType === 'gross' ? Math.min(withholding, round2(round2(hourly(m) * (Number(a.otHours) || 0)) * 0.5775)) : 0;
    const aftrekNatura = round2(-vaaPhone);
    const aftrekCarVaa = round2(-vaaAuto);
    const kmAllowance = round2((Number(a.km) || 0) * (Number(s.kmComp) || 0));
    const homeAllowance = (Number(a.officeDays) || 0) > 0 ? round2(Number(s.homeOfficeMonth) || 0) : 0;
    const abroadAllowance = round2((Number(a.abroadDays) || 0) * (Number(s.abroadDay) || 0));
    const totalAllowances = round2(ot.relanceNet + kmAllowance + homeAllowance);

    // PC200 Vakantiegeld (juni = index 5) & Eindejaarspremie (december = index 11)
    const bonuses = yObj.bonuses;
    const hMonths = Math.min(12, Math.max(0, Number(bonuses.holidayMonths ?? 12)));
    const bMonths = Math.min(12, Math.max(0, Number(bonuses.bonus13Months ?? 12)));
    // Tarief volgens het normale belastbare jaarloon, dus zonder overuren
    const normalYear = round2(((bruto + vaaPhone) * (1 - 0.1307) + vaaAuto) * 12);
    const [, holidayRate, bonusRate] = L.extra.filter((r, i) => !i || normalYear > r[0]).pop();

    // Voorheffing op vakantiegeld en premie; met kinderen kan een deel vrijgesteld zijn of een extra korting gelden
    const extraTax = (taxable, rate, month) => {
      const table = month >= L.vrijFrom ? L.kids2 : L.kids;
      const exempt = round2(Math.min(taxable, Math.max(0, kidValue(table, kids, 1) - normalYear)));
      const cut = kids >= 1 && kids <= 5 && normalYear <= table[kids - 1][2] ? KID_CUT_RATES[kids - 1] : 0;
      const tax = round2((taxable - exempt) * rate / 100);
      return [exempt, round2(tax - round2(tax * cut / 100))];
    };
    const grossHoliday = round2(bruto * 0.92 * (hMonths / 12));
    const rszHoliday = round2(round2(bruto * 0.85 * (hMonths / 12)) * 0.1307);
    const taxableHoliday = round2(grossHoliday - rszHoliday);
    const [exemptHoliday, taxHoliday] = extraTax(taxableHoliday, holidayRate, 5);
    const netHoliday = round2(taxableHoliday - taxHoliday);

    const grossBonus13 = round2(bruto * (bMonths / 12));
    const rszBonus13 = round2(grossBonus13 * 0.1307);
    const taxableBonus13 = round2(grossBonus13 - rszBonus13);
    const [exemptBonus13, taxBonus13] = extraTax(taxableBonus13, bonusRate, 11);

    // De premie verhoogt het kwartaalloon: dat deel van de bijzondere bijdrage gaat van de premie af, zoals op de loonbrief. Zelf ingevuld bedrag gaat voor
    const special = specialContribution(monthIndex, yObj, grossBonus13);
    const autoCut13 = monthIndex === 11 ? round2(special.amount - specialContribution(monthIndex, yObj, 0).amount) : 0;
    const cutBonus13 = monthIndex === 11 && grossBonus13 ? round2(bonuses.bonus13Cut ?? autoCut13) : 0;
    const netBonus13 = round2(taxableBonus13 - taxBonus13 - cutBonus13), bbsz = round2(special.amount - cutBonus13);
    const salaryBeforeAllowances = round2(taxableMonthly - withholding + otReduction - bbsz + aftrekNatura + aftrekCarVaa);
    const holidayPayNet = monthIndex === 5 ? netHoliday : 0;
    const bonus13Net = monthIndex === 11 ? netBonus13 : 0;

    // Ecocheques: vrij van RSZ en belasting
    const ecocheques = monthIndex === data.bonusMonths.ecocheques ? round2(bonuses.ecocheques) : 0;

    // Jaarlijkse premie cao: zelfde tarief als de eindejaarspremie
    const grossPremium = round2(bonuses.premium), rszPremium = round2(grossPremium * 0.1307), taxablePremium = round2(grossPremium - rszPremium);
    const [exemptPremium, taxPremium] = extraTax(taxablePremium, bonusRate, data.bonusMonths.premium), cutPremium = grossPremium ? round2(bonuses.premiumCut) : 0;
    const netPremium = round2(taxablePremium - taxPremium - cutPremium), premiumNet = monthIndex === data.bonusMonths.premium ? netPremium : 0;

    const net = round2(salaryBeforeAllowances + abroadAllowance + totalAllowances + holidayPayNet + bonus13Net + ecocheques + premiumNet);
    return {
      bruto, vaaPhone, vaaAuto, ot, rszBasis, rsz, bbsz, special, abroadAllowance, taxableMonthly, taxableAnnual, kosten, netTaxableAnnual, s1, s2, s3, s4, basisTax, bvs, annualTax, withholding, otReduction, salaryBeforeAllowances, kmAllowance, homeAllowance, totalAllowances, aftrekNatura, aftrekCarVaa,
      hMonths, bMonths, holidayRate, bonusRate, taxFreeBase, commuteFree, kidReduction, exemptHoliday, exemptBonus13, grossHoliday, rszHoliday, taxableHoliday, taxHoliday, netHoliday, holidayPayNet,
      grossBonus13, rszBonus13, taxableBonus13, taxBonus13, autoCut13, cutBonus13, netBonus13, bonus13Net, ecocheques, net,
      grossPremium, rszPremium, taxablePremium, exemptPremium, taxPremium, cutPremium, netPremium, premiumNet,
      normalYear, mainIncome: parts[parts.length - 1]
    };
  }
  // Betaaldag van het loon: een vaste dag, of de eerste dag die geen weekend of feestdag is
  function salaryDayOf(year, monthIndex) {
    if (data.salaryPayout !== 'first') return clampDay(year, monthIndex, data.salaryDay || 1);
    const free = holidays(year);
    let d = 1;
    while ([0, 6].includes(new Date(year, monthIndex, d).getDay()) || free[`${monthIndex}-${d}`]) d++;
    return d;
  }

  /* ---------- Meldingen en vensters ---------- */
  // Melding rechtsonder. type: ok, del, info of warn. Een nieuwe melding over hetzelfde vervangt de vorige.
  // Met een knop: undo (ongedaan maken) of action { text, run }
  function showToast(title, detail = '', { type = 'ok', undo, action } = {}) {
    const stack = $('toastStack'), item = document.createElement('div');
    item.className = type;
    item.title = 'Klik om te sluiten';
    item.dataset.about = title;
    item.innerHTML = `<i>${ICONS[{ ok: 'check', del: 'trash' }[type] || 'info']}</i><p><b>${esc(title)}</b>${detail ? `<small>${esc(detail)}</small>` : ''}</p>${undo || action ? `<button type="button">${undo ? 'Ongedaan maken' : esc(action.text)}</button>` : ''}`;
    let timer;
    const close = () => { clearTimeout(timer); item.classList.remove('show'); setTimeout(() => item.remove(), 200); };
    const wait = () => { clearTimeout(timer); timer = setTimeout(close, undo || action ? 7000 : 5000); };
    item.onclick = close;
    item.onpointerenter = () => clearTimeout(timer);
    item.onpointerleave = wait;
    if (undo || action) {
      item.dataset.undo = '1';
      item.querySelector('button').onclick = () => {
        item.dataset.undo = '';
        if (action) return action.run();
        undo();
        showToast(title, 'Ongedaan gemaakt');
      };
    }
    // Een melding met een knop blijft staan, anders kun je die niet meer gebruiken
    const same = [...stack.children].find(el => el.dataset.about === title && !el.dataset.undo && el.classList.contains('show'));
    if (same) { same.replaceWith(item); item.classList.add('show'); }
    else { stack.append(item); requestAnimationFrame(() => item.classList.add('show')); }
    while (stack.children.length > 3) stack.firstElementChild.remove();
    wait();
  }
  // Tekent en bewaart een wijziging en meldt het alleen als er echt iets veranderd is. detail mag een functie zijn: die leest de waarde na het tekenen
  function save(title, detail, options) {
    const before = lastStored;
    renderAll();
    if (!storageOk) showToast('Niet bewaard', 'De browser blokkeert opslag. Maak een back-up via Instellingen.', { type: 'warn' });
    else if (lastStored === before) return false;
    else showToast(title, typeof detail === 'function' ? detail() : detail, options);
    return true;
  }
  const warn = (title, detail) => showToast(title, detail, { type: 'warn' });
  const warnNumber = typed => warn('Geen geldig getal', `"${typed}" is niet bewaard`);
  let modalOpener = null;
  const setInert = on => document.querySelectorAll('.topbar, .page-head, main, footer').forEach(el => { el.inert = on; });
  function openModal(id, focusId) {
    modalOpener = document.activeElement;
    $(id).classList.remove('hidden');
    enhanceSelects();
    (focusId ? $(focusId) : $(id).querySelector('.select-trigger, button')).focus();
    setInert(true);
  }
  function closeModals() {
    const open = document.querySelectorAll('.modalbg:not(.hidden)');
    if (!open.length) return;
    open.forEach(m => m.classList.add('hidden'));
    setInert(false);
    if (modalOpener?.isConnected) modalOpener.focus({ preventScroll: true });
  }

  /* ---------- Keuzelijsten ---------- */
  let openMenu = null;
  function closeMenu(refocus) {
    if (!openMenu) return;
    const { menu, trigger } = openMenu;
    openMenu = null;
    menu.remove();
    trigger.setAttribute('aria-expanded', 'false');
    if (refocus && trigger.isConnected) trigger.focus();
  }
  function positionMenu() {
    const { menu, anchor } = openMenu, rect = anchor.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    menu.style.minWidth = `${Math.min(rect.width, vw - 16)}px`;
    menu.style.maxWidth = `${vw - 16}px`;
    menu.style.left = `${Math.max(8, Math.min(rect.left, vw - menu.offsetWidth - 8))}px`;
    const height = menu.offsetHeight, below = vh - rect.bottom - 10;
    menu.style.top = `${below >= height || below >= rect.top - 10 ? Math.min(rect.bottom + 6, vh - height - 8) : Math.max(8, rect.top - height - 6)}px`;
  }
  // options: [{ value, text, selected, icon, color }]
  function showMenu(trigger, options, onPick, { anchor = trigger, focus = true } = {}) {
    closeMenu();
    const menu = document.createElement('div');
    menu.className = 'select-menu';
    menu.setAttribute('role', 'listbox');
    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', !!opt.selected);
      btn.className = opt.selected ? 'active' : '';
      if (opt.icon) btn.innerHTML = `<span class="with-icon"${opt.color ? ` style="--c:${opt.color}"` : ''}>${iconSvg(opt.icon)}${esc(opt.text)}</span>`;
      else btn.textContent = opt.text;
      btn.onclick = () => {
        closeMenu(true);
        onPick(opt.value);
      };
      menu.append(btn);
    });
    menu.onkeydown = e => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (e.key === 'Tab') closeMenu(true);
      if (!step) return;
      e.preventDefault();
      const items = [...menu.querySelectorAll('button')];
      items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
    };
    document.body.append(menu);
    trigger.setAttribute('aria-expanded', 'true');
    openMenu = { trigger, menu, anchor };
    positionMenu();
    if (focus) focusMenu();
  }
  const focusMenu = () => (openMenu.menu.querySelector('.active') || openMenu.menu.querySelector('button'))?.focus();
  function toggleMenu(select, trigger) {
    if (openMenu?.trigger === trigger) return closeMenu();
    showMenu(trigger, [...select.options].map(o => ({ value: o.value, text: o.text, selected: o.selected, ...o.dataset })), value => {
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  // Namen bij een transactie: alles via de pijl, gefilterd tijdens het typen
  function showNames(filter, focus) {
    const input = $('expenseName'), names = data.catalog.map(c => c.name).filter(n => key(n).includes(key(filter))).sort((a, b) => a.localeCompare(b));
    if (!names.length || (filter && names.length === 1 && key(names[0]) === key(filter))) return closeMenu();
    showMenu(input, names.map(n => ({ value: n, text: n, selected: key(n) === key(input.value) })), name => {
      input.value = name;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, { anchor: input.parentElement, focus });
  }
  // Vervangt elke <select> door een knop met een eigen menu en houdt de tekst gelijk
  function enhanceSelects() {
    document.querySelectorAll('select').forEach(select => {
      let trigger = select.parentElement.classList.contains('select') && select.nextElementSibling;
      if (!trigger) {
        const wrap = document.createElement('div');
        wrap.className = `select ${select.className}`;
        select.replaceWith(wrap);
        trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'select-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.append(document.createElement('span'));
        trigger.onclick = e => { e.preventDefault(); toggleMenu(select, trigger); };
        wrap.append(select, trigger);
      }
      const option = select.selectedOptions[0], text = option?.textContent || '', label = trigger.firstChild, icon = option?.dataset.icon;
      label.textContent = text;
      label.classList.toggle('with-icon', !!icon);
      if (icon) { label.style.setProperty('--c', option.dataset.color); label.insertAdjacentHTML('afterbegin', iconSvg(icon)); }
      trigger.disabled = select.disabled;
      trigger.setAttribute('aria-label', `${select.getAttribute('aria-label') || select.closest('label')?.querySelector('span').textContent || ''}: ${text}`);
      if (select.classList.contains('fit')) trigger.style.minWidth = `calc(${Math.max(0, ...[...select.options].map(o => o.textContent.length))}ch + ${icon ? 76 : 48}px)`;
    });
  }

  /* ---------- Jaaroverzicht ---------- */
  // De maand voor Komende transacties: deze maand, of als alles betaald is de eerstvolgende met open transacties
  function upcomingMonth() {
    const now = new Date(), year = now.getFullYear(), month = now.getMonth();
    for (const y of allYears().filter(y => y >= year)) {
      const m = data.years[y].expenses.findIndex((list, i) => (y > year || i >= month) && list.some(x => !x.paid));
      if (m >= 0) return { year: y, month: m };
    }
    return { year, month };
  }
  function getUpcomingExpenses() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const filter = ['day', 'week', 'month'].includes(data.upcomingFilter) ? data.upcomingFilter : 'month';
    const windowDays = filter === 'day' ? 0 : 7, at = upcomingMonth();
    const all = [];
    // Maand: zie upcomingMonth. Dag en week: tot en met die dag, ook over maand- en jaargrenzen, met alles wat te laat is
    Object.values(data.years).forEach(yObj => {
      yObj.expenses.forEach((list, mIdx) => {
        if (filter === 'month' && (yObj.year !== at.year || mIdx !== at.month)) return;
        list.forEach(exp => {
          if (exp.paid) return;
          const dueDay = clampDay(yObj.year, mIdx, exp.dueDay || 15);
          const diff = Math.round((new Date(yObj.year, mIdx, dueDay) - today) / 864e5);
          if (filter === 'month' || diff <= windowDays) all.push({ ...exp, dueDay, year: yObj.year, month: mIdx, late: diff < 0 });
        });
      });
    });
    return all.sort((a, b) => a.year - b.year || a.month - b.month || a.dueDay - b.dueDay);
  }
  // Loon van een maand dat pas de maand erna betaald wordt: alles behalve ecocheques en jaarlijkse premie
  function laterPay(y, i) {
    const s = monthSalary(y.months[i], i, y);
    return round2(s.net - s.ecocheques - s.premiumNet);
  }
  // Het loon dat in januari komt, is dat van december van het vorige jaar. Staat dat jaar niet in Finora, dan het ingevulde bedrag (null = niet ingevuld)
  const januaryPay = y => data.years[y.year - 1] ? laterPay(data.years[y.year - 1], 11) : y.januaryPay;
  // Nettoloon per maand van uitbetaling
  const paidIncome = y => y.months.map((m, i) => {
    const s = monthSalary(m, i, y);
    return round2((i ? laterPay(y, i - 1) : januaryPay(y) || 0) + s.ecocheques + s.premiumNet);
  });
  const receivedNet = y => round2(paidIncome(y).reduce((t, v, i) => t + (new Date(y.year, i, salaryDayOf(y.year, i)) <= new Date() ? v : 0), 0));
  const count = (n, one, many) => `${n.toLocaleString('nl-BE')} ${n === 1 ? one : many}`;
  // Wat er in een maand binnenkomt, zoals paidIncome maar per onderdeel: [naam, bedrag, uitleg]
  function incomeParts(y, i) {
    const from = i ? y : data.years[y.year - 1], k = (i + 11) % 12, now = monthSalary(y.months[i], i, y);
    let parts = [['Loon', y.januaryPay || 0]];
    if (from) {
      // Overuren: het verschil met dezelfde maand zonder overuren, dus na belasting
      const m = from.months[k], a = m.activity, c = monthSalary(m, k, from), plain = { ...m, activity: { ...a, otHours: 0 } };
      const overtime = Number(a.otHours) ? round2(c.net - monthSalary(plain, k, { ...from, months: from.months.map(x => x === m ? plain : x) }).net) : 0;
      const rest = [['Overuren', overtime, count(Number(a.otHours) || 0, 'uur', 'uur')], ['Buitenland', c.abroadAllowance, count(Number(a.abroadDays) || 0, 'dag', 'dagen')], ['Thuiswerk', c.homeAllowance], ['Kilometers', c.kmAllowance], ['Vakantiegeld', c.holidayPayNet], ['Eindejaarspremie', c.bonus13Net]];
      parts = [['Loon', round2(laterPay(from, k) - rest.reduce((t, [, v]) => t + v, 0))], ...rest];
    }
    return [...parts, ['Ecocheques', now.ecocheques], ['Jaarlijkse premie', now.premiumNet]].filter(([, v]) => v);
  }
  const isLate = (e, year, month) => !e.paid && isoDate(year, month, clampDay(year, month, e.dueDay || 15)) < todayIso();
  const byCategory = list => CATS.map(c => [c, total(list.filter(e => categoryOf(e.name) === c))]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
  const signed = v => `${v < 0 ? '− ' : ''}${euro(Math.abs(v))}`;
  const wholeEuro = v => { const n = Math.round(v); return `${n < 0 ? '− ' : ''}€ ${Math.abs(n).toLocaleString('nl-BE')}`; };
  function renderOverview() {
    const y = yr(), now = new Date(), income = paidIncome(y), all = y.expenses.flat(), costs = all.filter(e => categoryOf(e.name) !== 'Sparen');
    const net = round2(income.reduce((t, v) => t + v, 0)), missing = januaryPay(y) === null, paid = total(costs.filter(e => e.paid));
    const months = y.expenses.map((list, i) => { const done = total(list.filter(e => e.paid)), out = total(list); return { net: income[i], out, done, open: round2(out - done), left: round2(income[i] - out), late: list.filter(e => isLate(e, y.year, i)).length }; });
    $('monthView').classList.toggle('hidden', wholeYear);
    $('yearView').classList.toggle('hidden', !wholeYear);

    // Het jaar in één balk; een klik wisselt tussen heel het jaar en de gekozen maand
    const left = round2(net - total(all));
    $('yearBar').classList.toggle('on', wholeYear);
    $('yearBar').setAttribute('aria-pressed', wholeYear);
    $('yearBar').innerHTML = [[`Over in ${selectedYear}`, left], ['Netto inkomen', net], ['Betaald', paid], ['Te betalen', round2(total(costs) - paid)], ['Sparen', round2(total(all) - total(costs))]].map(([l, v]) => `<span><small>${l}</small><b class="${v < 0 ? 'neg' : ''}">${signed(v)}</b></span>`).join('')
      + `<span class="go">${wholeYear ? `Terug naar ${lower(selectedMonth)}` : `Heel ${selectedYear} bekijken`}</span>`;

    // Een vak per maand: wat er overblijft, in hele euro's; de details staan in de tooltip
    $('monthBar').innerHTML = months.map((m, i) => {
      const current = y.year === now.getFullYear() && i === now.getMonth(), late = m.late ? `, ${m.late} te laat` : '';
      return `<button type="button" data-pick-month="${i}" aria-pressed="${!wholeYear && i === selectedMonth}"${current ? ' aria-current="date"' : ''} aria-label="${MONTHS[i]}, over ${signed(m.left)}${late}" title="${MONTHS[i]}: over ${signed(m.left)}&#10;Nettoloon ${euro(m.net)}&#10;Betaald ${euro(m.done)}&#10;Te betalen ${euro(m.open)}${late}">
        <span class="name">${MONTHS[i].slice(0, 3)}</span>${m.late ? '<i class="late"></i>' : ''}<b class="${Math.round(m.left) < 0 ? 'neg' : ''}">${wholeEuro(m.left)}</b></button>`;
    }).join('');

    // Van loon naar over: wat er deze maand binnenkomt, min de uitgaven per categorie
    const i = selectedMonth, m = months[i], from = i ? y : data.years[y.year - 1], leave = Number(from?.months[(i + 11) % 12].activity.holidayHours) || 0;
    const line = (label, v, { sub, cls = '', icon = '', color = 'var(--green)' } = {}) => `<div class="line ${cls}"><span>${icon ? `<i class="cat-icon" style="--c:${color}">${icon}</i>` : ''}${label}${sub ? `<small class="freq">${sub}</small>` : ''}</span><b class="num ${cls && v < 0 ? 'neg' : ''}">${signed(v)}</b></div>`;
    const january = missing ? '<button type="button" class="link" data-january-pay>Loon van januari invullen</button>' : '';
    $('monthFlow').innerHTML = `<div class="head"><div><h2>${MONTHS[i]}</h2><p class="note">Loon van ${lower((i + 11) % 12)}${leave ? `, ${count(leave, 'uur', 'uur')} verlof` : ''}</p></div>${from ? '<button type="button" class="btn soft" data-open-pay>Loonberekening</button>' : ''}</div>
      ${!i && january ? `<div class="line">${january}</div>` : ''}${incomeParts(y, i).map(([l, v, sub]) => line(l, v, { sub, icon: payIcon(INCOME_ICONS[l] || GIFT) })).join('')}${line('Nettoloon', m.net, { cls: 'sum' })}
      ${byCategory(y.expenses[i]).map(([cat, v]) => line(esc(cat), -v, { icon: iconSvg(iconOf(cat)), color: catColor(cat) })).join('')}${line('Over', m.left, { cls: 'sum rest' })}`;

    // Alleen wat nog te betalen is; alles staat in Transacties
    const list = y.expenses[i].filter(e => !e.paid).map(e => ({ ...e, day: clampDay(y.year, i, e.dueDay || 15) })).sort((a, b) => a.day - b.day);
    $('monthTxNote').textContent = m.open ? `${euro(m.open)} nog te betalen` : m.done ? `${euro(m.done)} betaald` : 'Nog niets gepland';
    $('monthTx').innerHTML = list.map((e, n) => txRow(e, y.year, i, e.day, !n || list[n - 1].day !== e.day, isLate(e, y.year, i))).join('') || `<li class="empty">${y.expenses[i].length ? 'Alles is betaald.' : 'Nog geen transacties deze maand.'}</li>`;

    // Heel het jaar
    const received = receivedNet(y), top = months.reduce((t, x, n) => x.out > months[t].out ? n : t, 0), cap = Number(y.vacation.cap) || 152, used = y.months.reduce((t, x) => t + (Number(x.activity.holidayHours) || 0), 0);
    const stat = (label, value, sub, part) => `<div class="card"><span>${label}</span><strong>${value}</strong><small>${sub}</small>${part === undefined ? '' : `<div class="progress"><div style="width:${Math.max(0, Math.min(100, part * 100))}%"></div></div>`}</div>`;
    $('yearStats').innerHTML = stat('Netto inkomen', euro(net), `${euro(received)} ontvangen${january ? `. ${january}` : ''}`, received / (net || 1))
      + stat('Gemiddeld netto', euro(net / (missing ? 11 : 12)), 'per maand')
      + stat('Duurste maand', months[top].out ? euro(months[top].out) : '-', months[top].out ? lower(top) : 'nog geen uitgaven')
      + stat('Resterend verlof', `${fmt(Math.max(0, cap - used), 0)} u`, `van ${fmt(cap, 0)} u`, (cap - used) / cap);
    const cats = byCategory(all), spent = total(all);
    $('yearCats').innerHTML = cats.map(([cat, v]) => `<div style="--c:${catColor(cat)}"><span class="cat-icon">${iconSvg(iconOf(cat))}</span><span title="${esc(cat)}">${esc(cat)}</span><i class="meter" aria-hidden="true"><i style="width:${v / cats[0][1] * 100}%"></i></i><b class="num">${euro(v)}</b><small>${Math.round(v / spent * 100)}%</small></div>`).join('') || '<p class="empty">Nog geen uitgaven dit jaar.</p>';
  }
  // Tijdlijn: dag en bolletje van een rij. Alleen de eerste rij van een dag toont ze, zo zijn alle rijen even hoog
  // Met cell (kenmerken van een knop) is de dag aan te passen; bij de volgende rijen van die dag verschijnt hij dan bij het aanwijzen
  const dayCell = (first, year, month, day, state, showMonth, cell) => `<${cell ? `button ${cell}` : 'span'} class="tl-day ${state} ${first ? '' : 'again'}">${first || cell ? `<b>${day}</b><small>${showMonth ? MONTHS_SHORT[month].toLowerCase() : new Date(year, month, day).toLocaleDateString('nl-BE', { weekday: 'short' })}</small>` : ''}</${cell ? 'button' : 'span'}><i class="tl-dot ${first ? state : 'none'}"></i>`;
  const txRow = (e, year, month, day, first, late, showMonth) => {
    const cat = categoryOf(e.name);
    return `<li class="tl-row">${dayCell(first, year, month, day, late ? 'late' : 'open', showMonth)}
        <span class="cat-icon" style="--c:${catColor(cat)}" title="${esc(cat)}">${iconSvg(iconOf(cat))}</span>
        <span class="tl-name" title="${esc(e.name)}">${esc(e.name)}<small>${late ? '<span class="neg">Te laat</span>' : esc(FREQ_LABELS[e.freq])}</small></span>
        <b class="num">${euro(e.amount)}</b>
        <button type="button" class="tick" data-pay="${year}:${month}:${esc(e.id)}" aria-pressed="false" title="Markeer als betaald" aria-label="Betaald: ${esc(e.name)}"></button></li>`;
  };
  function renderUpcoming() {
    const byMonth = data.upcomingFilter === 'month', list = getUpcomingExpenses(), late = list.filter(u => u.late).length;
    const at = upcomingMonth(), now = new Date().getFullYear();
    $('upcomingSub').textContent = (byMonth ? `Nog te betalen in ${lower(at.month)}${at.year === now ? '' : ` ${at.year}`}` : data.upcomingFilter === 'day' ? 'Vandaag te betalen' : 'Te betalen binnen 7 dagen') + (late ? `, ${late} te laat` : '');
    $('upcomingList').innerHTML = list.map((u, i) => {
      const prev = list[i - 1];
      return txRow(u, u.year, u.month, u.dueDay, !prev || prev.dueDay !== u.dueDay || prev.month !== u.month || prev.year !== u.year, u.late, !byMonth);
    }).join('')
      || `<li class="empty">${!byMonth ? 'Niets te betalen in deze periode.' : data.years[at.year]?.expenses[at.month].length ? 'Alles is betaald.' : 'Nog geen transacties deze maand.'}</li>`;
  }
  function renderCalendar() {
    const y = yr(), year = y.year, m = selectedMonth, now = new Date();
    const days = new Date(year, m + 1, 0).getDate(), offset = (new Date(year, m, 1).getDay() + 6) % 7; // maandag = 0
    // Het loon van een maand wordt de maand erna betaald; in januari dus dat van december van het vorige jaar
    const payYear = m ? y : data.years[year - 1], payMonth = (m + 11) % 12;
    const earned = payYear && monthSalary(payYear.months[payMonth], payMonth, payYear), current = monthSalary(y.months[m], m, y);
    const pay = earned ? euro(earned.net - earned.holidayPayNet - earned.bonus13Net - earned.ecocheques - earned.premiumNet) : y.januaryPay !== null ? euro(y.januaryPay) : '-';
    // Apart vermeld: vakantiegeld en eindejaarspremie komen samen met het loon, een maand later; ecocheques en jaarlijkse premie in de maand zelf
    const extras = [['Vakantiegeld', earned?.holidayPayNet], ['Eindejaarspremie', earned?.bonus13Net], ['Ecocheques', current.ecocheques], ['Jaarlijkse premie', current.premiumNet]].filter(([, v]) => v);
    const payDay = salaryDayOf(year, m), free = holidays(year);
    const today = now.getFullYear() === year && now.getMonth() === m ? now.getDate() : 0;
    const byDay = {};
    y.expenses[m].forEach(e => (byDay[calendarDay(e, year, m)] ||= []).push(e));
    if (!calDay || calDay > days) calDay = today || payDay;
    // Een bolletje per transactie (hoogstens vier), feestdag en loon; de gekozen dag staat eronder uitgeschreven
    const dot = color => `<i style="background:var(${color})"></i>`;
    $('calendarGrid').innerHTML = '<div></div>'.repeat(offset) + Array.from({ length: days }, (_, i) => {
      const d = i + 1, items = byDay[d] || [], hol = free[`${m}-${d}`], away = y.abroad[m].includes(d);
      return `<button type="button" class="day ${d === today ? 'today' : ''} ${d === calDay ? 'sel' : ''} ${hol ? 'holiday' : ''} ${away ? 'abroad' : ''}" data-cal-day="${d}" aria-label="${d} ${lower(m)}${hol ? `, ${hol}` : ''}${d === payDay ? ', loon' : ''}${away ? ', buitenland' : ''}: ${items.length} transacties"><b>${d}</b><span>${d === payDay ? dot('--green') : ''}${hol ? dot('--holiday') : ''}${items.slice(0, 4).map(e => dot(e.paid ? '--paid' : '--open')).join('')}</span></button>`;
    }).join('');
    const own = byDay[calDay] || [], hol = free[`${m}-${calDay}`], away = y.abroad[m].includes(calDay), abroadDays = y.months[m].activity.abroadDays, manual = abroadDays && !y.abroad[m].length;
    // Loon en transacties van de dag, met dezelfde rijen als in de andere lijsten
    const open = own.filter(e => !e.paid), sub = open.length ? `${euro(total(open))} nog te betalen` : own.length ? `${euro(total(own))} betaald` : '';
    const income = (name, amount, path, note) => `<li class="tl-row"><span class="cat-icon" style="--c:var(--green)">${payIcon(path)}</span><span class="tl-head"><span class="tl-name">${name}</span>${note ? `<small>${note}</small>` : ''}</span><b class="num">${amount}</b></li>`;
    const payment = e => {
      const cat = categoryOf(e.name);
      return `<li class="tl-row ${e.paid ? 'paid' : ''}"><span class="cat-icon" style="--c:${catColor(cat)}" title="${esc(cat)}">${iconSvg(iconOf(cat))}</span>
        <span class="tl-head"><span class="tl-name" title="${esc(e.name)}">${esc(e.name)}</span><span class="freq">${esc(FREQ_LABELS[e.freq])}</span>${isLate(e, year, m) ? '<small class="neg">Te laat</small>' : ''}</span><b class="num">${euro(e.amount)}</b>
        <button type="button" class="tick" data-day-paid="${esc(e.id)}" aria-pressed="${!!e.paid}" title="${e.paid ? 'Markeer als onbetaald' : 'Markeer als betaald'}" aria-label="Betaald: ${esc(e.name)}">${e.paid ? ICONS.check : ''}</button></li>`;
    };
    const rows = [...(calDay === payDay ? [income(`Loon van ${lower(payMonth)}`, pay, INCOME_ICONS.Loon, payYear || y.januaryPay !== null ? '' : `${year - 1} staat niet in Finora`), ...extras.map(([l, v]) => income(l, euro(v), INCOME_ICONS[l] || GIFT))] : []), ...open.map(payment), ...own.filter(e => e.paid).map(payment)];
    $('calDayInfo').innerHTML = `<h3>${calDay} ${lower(m)}${sub ? `<small>${sub}</small>` : ''}</h3>
      <label class="day-abroad"><i></i><span>Buitenland</span><input type="checkbox" data-cal-abroad ${away ? 'checked' : ''}></label>
      ${hol ? `<p class="hol-name">${hol} (feestdag)</p>` : ''}
      ${rows.length ? `<ul class="day-list">${rows.join('')}</ul>` : '<p class="note">Niets gepland op deze dag.</p>'}
      ${manual ? `<p class="note">In Activiteit & loon staat ${fmt(abroadDays, 0)} ingevuld bij Dagen buitenland. Een dag markeren vervangt dat aantal.</p>` : ''}`;
  }
  // Markeert de gekozen dag; het aantal gemarkeerde dagen telt mee als Dagen buitenland
  function toggleAbroad() {
    const y = yr(), list = y.abroad[selectedMonth];
    y.abroad[selectedMonth] = list.includes(calDay) ? list.filter(d => d !== calDay) : [...list, calDay].sort((a, b) => a - b);
    y.months[selectedMonth].activity.abroadDays = y.abroad[selectedMonth].length;
    save('Buitenland', `${calDay} ${lower(selectedMonth)} ${selectedYear} ${list.includes(calDay) ? 'niet meer gemarkeerd' : 'gemarkeerd'}`);
  }
  // Zet één knop van een groep aan, ook voor schermlezers
  const pick = (group, match) => group.querySelectorAll('button').forEach(b => { const on = match(b); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  // Onthoudt per tabblad op welke pagina je was
  function keepView() {
    const view = { tab: document.querySelector('.navbtn.active')?.dataset.tab };
    try { sessionStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch { /* opslag niet beschikbaar */ }
  }

  /* ---------- Activiteit & loon ---------- */
  // Bewaart een getal bij verlaten van het veld of op Enter
  function bindCommitInput(el, onCommit) {
    const commit = () => {
      if (el.value === el.defaultValue) return;
      if (!validInput(el.value)) { warnNumber(el.value); el.value = el.defaultValue; return; }
      const num = parseNum(el.value);
      el.value = el.defaultValue = fmt(num);
      setTimeout(() => {
        const focusId = document.activeElement?.id;
        onCommit(num);
        if (focusId) $(focusId)?.focus();
      }, 0);
    };
    el.addEventListener('blur', commit);
    el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } });
  }
  const payIcon = path => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
  // [veld, naam, eenheid, stap van de knoppen, icoon]
  const ACTIVITY = [
    ['otHours', 'Overuren', 'uur', 1, '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
    ['holidayHours', 'Verlof', 'uur', 1, '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>'],
    ['abroadDays', 'Buitenland', 'dagen', 1, '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'],
    ['officeDays', 'Thuiswerk', 'dagen', 1, '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>'],
    ['km', 'Kilometers', 'km', 10, '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2"/>']
  ];
  const GIFT = '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-4-6-4-5-1 .3 1 3 1 5 1zM12 7c2-4 6-4 5-1-.3 1-3 1-5 1z"/>', LEAF = '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-13 13M5 21c1-5 4-8 8-10"/>';
  // Iconen bij de inkomsten in Jaaroverzicht; de rest (vakantiegeld en premies) krijgt een cadeau
  const activityIcon = k => ACTIVITY.find(x => x[0] === k)[4];
  const INCOME_ICONS = { Loon: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>', Overuren: activityIcon('otHours'), Buitenland: activityIcon('abroadDays'), Thuiswerk: activityIcon('officeDays'), Kilometers: activityIcon('km'), Ecocheques: LEAF };
  // Maanden met vakantiegeld, ecocheques of een premie
  const bonusMonths = () => [5, 11, data.bonusMonths.ecocheques, data.bonusMonths.premium];
  function saveActivity(k, v) {
    const [, label, unit] = ACTIVITY.find(x => x[0] === k);
    yr().months[selectedMonth].activity[k] = v;
    save(label, `${fmt(v, 0)} ${v === 1 && unit === 'dagen' ? 'dag' : unit} in ${lower(selectedMonth)} ${selectedYear}`);
  }
  // Regel van de loonberekening: [naam, bedrag, soort, uitleg]. Soort: plus, min, subtotal of total
  function payLine([label, value, cls = '', steps]) {
    const text = `<span>${label}</span><span class="num">${/plus|min/.test(cls) ? `${value < 0 ? '−' : '+'} ` : ''}${euro(Math.abs(value))}</span>`;
    return steps ? `<details class="pay-line ${cls}" ${openLines.has(label) ? 'open' : ''}><summary data-pay-line="${label}">${text}</summary><div class="pay-steps">${steps}</div></details>` : `<div class="pay-line ${cls}"><div>${text}</div></div>`;
  }
  const payLines = () => [...$('salaryRows').querySelectorAll('[data-pay-line]')];
  const showPayAll = () => { $('payAllBtn').textContent = payLines().every(l => openLines.has(l.dataset.payLine)) ? 'Verberg alle details' : 'Toon alle details'; };
  function renderPayroll() {
    const y = yr(), m = y.months[selectedMonth], p = m.pay, a = m.activity;
    const c = monthSalary(m, selectedMonth, y), relance = a.otType === 'relance';
    // Regel met de naam links en het veld met zijn eenheid rechts
    const row = (label, control, unit = '') => `<label><span>${label}</span>${control}${unit ? `<small>${unit}</small>` : ''}</label>`;
    const when = `in ${lower(selectedMonth)} ${selectedYear}`;
    const RATES = [['abroadDay', 'Buitenland per dag'], ['homeOfficeMonth', 'Thuiswerk per maand'], ['kmComp', 'Vergoeding per km']];
    const input = (id, value, extra = '') => `<input id="${id}" class="field" inputmode="decimal" value="${value}" ${extra}>`;
    const optional = (k, label) => row(label, `<div class="combo"><input id="pay_${k}Enabled" type="checkbox" aria-label="${label} meetellen" ${p[k + 'Enabled'] ? 'checked' : ''}><input id="pay_${k}" type="text" inputmode="decimal" value="${p[k + 'Enabled'] ? fmt(p[k]) : ''}" ${p[k + 'Enabled'] ? '' : 'disabled'}></div>`, '€');

    $('rateWarning').classList.toggle('hidden', y.limits.checked);
    $('rateWarningText').textContent = `De tarieven voor ${selectedYear} zijn nog niet bevestigd. Het nettoloon is een schatting.`;

    // Tegels: wat je deze maand deed. Wat het oplevert (EFFECT) staat bovenaan bij het nettoloon
    const cap = Number(y.vacation.cap) || 152, leave = round2(cap - y.months.reduce((t, x) => t + (Number(x.activity.holidayHours) || 0), 0)), calendar = y.abroad[selectedMonth].length > 0;
    const gain = v => v ? [`+ ${euro(v)}`, 'plus'] : [''];
    const EFFECT = { otHours: relance ? gain(c.ot.relanceNet) : gain(c.ot.grossPay), holidayHours: leave < 0 ? [`${fmt(-leave, 0)} u te veel`, 'neg'] : [`nog ${fmt(leave, 0)} u`], abroadDays: gain(c.abroadAllowance), officeDays: gain(c.homeAllowance), km: gain(c.kmAllowance) };
    const HINT = { otHours: relance ? 'Netto, vrijwillig' : 'Bruto, met toeslag', holidayHours: `Resterend van ${fmt(cap, 0)} uur in ${selectedYear}` };
    $('activityInputs').innerHTML = ACTIVITY.map(([k, label, unit, step, path]) => {
      const locked = k === 'abroadDays' && calendar, btn = (by, sign, word) => locked ? '' : `<button type="button" data-step="${k}:${by}" aria-label="${label}: ${word}">${sign}</button>`;
      return `<div class="card tile"><label class="with-icon" for="act_${k}">${payIcon(path)}${label}</label>
        <div class="stepper">${btn(-step, '−', 'minder')}<span>${input('act_' + k, fmt(a[k], 0), locked ? 'readonly title="Geteld uit de kalender. Pas de dagen aan in de kalender van Jaaroverzicht."' : '')}<small>${Number(a[k]) === 1 && unit === 'dagen' ? 'dag' : unit}${locked ? '<span class="from-cal">, uit kalender</span>' : ''}</small></span>${btn(step, '+', 'meer')}</div></div>`;
    }).join('');
    ACTIVITY.forEach(([k]) => bindCommitInput($('act_' + k), v => saveActivity(k, v)));

    $('salaryInputsNote').textContent = `Gelden voor ${lower(selectedMonth)} ${selectedYear}. Klik op een waarde om ze te wijzigen`;
    $('salaryInputs').innerHTML = row('Soort overuren', `<select id="act_otType"><option value="gross" ${relance ? '' : 'selected'}>Met toeslag</option><option value="relance" ${relance ? 'selected' : ''}>Netto, vrijwillig</option></select>`)
      + row('Bruto maandloon', input('pay_gross', fmt(p.gross)), '€') + row('Belastingvrije som', input('pay_taxFreeBase', p.taxFreeBase ? fmt(p.taxFreeBase) : '', `placeholder="${fmt(c.taxFreeBase)}" title="Leeg = het bedrag van het jaar"`), '€') + optional('phone', 'Telefoon VAA') + optional('carVaa', 'Wagen VAA')
      + RATES.map(([k, l]) => row(l, input('set_' + k, fmt(m.settings[k])), '€')).join('');
    $('act_otType').onchange = e => { a.otType = e.target.value; save('Soort overuren', `${a.otType === 'relance' ? 'Netto, vrijwillig' : 'Met toeslag'} ${when}`); };
    RATES.forEach(([k, label]) => bindCommitInput($('set_' + k), v => { m.settings[k] = v; save(label, `${euro(v)} ${when}`); }));
    [['gross', 'Bruto maandloon'], ['taxFreeBase', 'Belastingvrije som'], ['phone', 'Telefoon VAA'], ['carVaa', 'Wagen VAA']].forEach(([k, label]) => bindCommitInput($('pay_' + k), v => { p[k] = v; save(label, `${k === 'taxFreeBase' && !v ? 'Bedrag van het jaar' : euro(v)} ${when}`); }));
    [['phoneEnabled', 'Telefoon VAA'], ['carVaaEnabled', 'Wagen VAA']].forEach(([k, label]) => $('pay_' + k).onchange = e => { p[k] = e.target.checked; save(label, `Telt ${p[k] ? '' : 'niet '}mee ${when}`); });

    // Uitleg per regel. Een regel is [naam, bedrag, soort], een tekst is een tussentitel
    const euro4 = n => '€ ' + n.toLocaleString('nl-BE', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    const step = s => typeof s === 'string' ? `<h4>${s}</h4>` : `<div class="${s[2] || ''}"><span>${s[0]}</span><span>${typeof s[1] === 'string' ? s[1] : `${s[1] < 0 ? '− ' : s[2] === 'plus' ? '+ ' : ''}${euro(Math.abs(s[1]))}`}</span></div>`;
    // Optelling: het eerste bedrag, wat erbij of eraf gaat, en het resultaat
    const sum = (first, list, label, result) => [first, ...list.filter(([, v]) => v).map(([l, v]) => [l, v, 'plus']), [label, result, 'sum']];
    const slip = list => list.map(([l, v, cls]) => [l, v, /total/.test(cls) ? 'sum' : '']);
    const rate = pct => `Bedrijfsvoorheffing (${fmt(pct)}%)`, hours = `${fmt(a.otHours, 0)} uur`, wage = hourly(m), used = [c.s1, c.s2, c.s3, c.s4].filter(v => v > 0);
    const holidayRows = [['Bruto (92% × pro rata)', c.grossHoliday], ['RSZ-bijdrage (13,07% op 85%)', -c.rszHoliday, 'min'], ['Belastbaar', c.taxableHoliday, 'subtotal'], ...(c.exemptHoliday ? [['Vrij van voorheffing (kinderen)', c.exemptHoliday]] : []), [rate(c.holidayRate), -c.taxHoliday, 'min'], ['Geschat netto', c.netHoliday, 'total']];
    const bonus13Rows = [['Bruto (100% × pro rata)', c.grossBonus13], ['RSZ-bijdrage (13,07%)', -c.rszBonus13, 'min'], ['Belastbaar', c.taxableBonus13, 'subtotal'], ...(c.exemptBonus13 ? [['Vrij van voorheffing (kinderen)', c.exemptBonus13]] : []), [rate(c.bonusRate), -c.taxBonus13, 'min'], ...(c.cutBonus13 ? [['Sociale inhouding', -c.cutBonus13, 'min']] : []), ['Geschat netto', c.netBonus13, 'total']];
    const premiumRows = [['Bruto', c.grossPremium], ['RSZ-bijdrage (13,07%)', -c.rszPremium, 'min'], ['Belastbaar', c.taxablePremium, 'subtotal'], ...(c.exemptPremium ? [['Vrij van voorheffing (kinderen)', c.exemptPremium]] : []), [rate(c.bonusRate), -c.taxPremium, 'min'], ['Sociale inhouding', -c.cutPremium, 'min'], ['Geschat netto', c.netPremium, 'total']];
    const taxSteps = ['1. Belastbaar inkomen per jaar',
      [`12 × ${c.commuteFree ? `(${euro(c.taxableMonthly)} − ${euro(c.commuteFree)} vrij woon-werkverkeer)` : euro(c.taxableMonthly)}`, c.taxableAnnual],
      ['Forfaitaire beroepskosten', -c.kosten], ['Netto belastbaar', c.netTaxableAnnual, 'sum'],
      '2. Belasting per jaar',
      [used.length > 1 ? `Schijf 1 tot ${used.length}<small>${used.map(euro).join(' + ')}</small>` : 'Schijf 1', c.basisTax],
      [`Belastingvrije som (${fmt(y.limits.r1)}%)`, -c.bvs], ...(c.kidReduction ? [['Kinderen ten laste', -c.kidReduction]] : []), ['Jaarbelasting', c.annualTax, 'sum'],
      '3. Per maand', [`${euro(c.annualTax)} : 12`, c.withholding, 'sum']];
    const normalPay = round2(wage * a.otHours), reduction = round2(normalPay * 0.5775);
    const reductionSteps = [[`${hours} × ${euro4(wage)} uurloon`, normalPay], [`${euro(normalPay)} × 57,75%`, reduction, c.otReduction < reduction ? '' : 'sum'],
      ...(c.otReduction < reduction ? [['Hoogstens de bedrijfsvoorheffing zelf', c.otReduction, 'sum']] : [])];
    // Schijf van de bijzondere bijdrage in woorden, met het minimum of maximum als dat geldt
    const sp = c.special, spAmount = bbszAmount(sp.rows, sp.average);
    const spLabel = (() => {
      const [from, base, pct, min, max] = bbszRow(sp.rows, sp.average), plain = base + pct / 100 * Math.max(0, sp.average - from);
      if (!pct) return base ? `Vast bedrag boven ${euro(from)}` : 'Geen bijdrage op dit loon';
      return `${base ? euro(base) + ' + ' : ''}${fmt(pct)}% boven ${euro(from)}${min && plain < min ? `<small>Minimum ${euro(min)}</small>` : max && plain > max ? `<small>Maximum ${euro(max)}</small>` : ''}`;
    })();
    const specialSteps = sp.paid ? ['1. Gemiddeld loon van het kwartaal',
      ...sp.bases.map((v, i) => [MONTHS[sp.first + i] + (sp.first + i === 11 && c.grossBonus13 ? ', met eindejaarspremie' : ''), v]),
      [`${euro(sp.bases.reduce((t, v) => t + v, 0))} : 3`, sp.average, 'sum'],
      '2. Bijdrage voor het kwartaal', [spLabel, euro4(spAmount)], [`3 × ${euro4(spAmount)}`, sp.quarter, 'sum'],
      '3. Al betaald', ...sp.paid.map((v, i) => [MONTHS[sp.first + i], -v]), ...(c.cutBonus13 ? [['Op de eindejaarspremie', -c.cutBonus13]] : []), [c.bbsz < 0 ? `Terug in ${lower(selectedMonth)}` : `Nog in ${lower(selectedMonth)}`, Math.abs(c.bbsz), 'sum']]
      : [['RSZ-basis', sp.average], [spLabel, c.bbsz, 'sum']];
    const allowances = round2(c.abroadAllowance + c.totalAllowances), cut = round2(c.salaryBeforeAllowances - c.rszBasis), extra = round2(c.holidayPayNet + c.ecocheques + c.premiumNet + c.bonus13Net);
    const rows = [
      ['Bruto', c.rszBasis, 'group', 'Maandloon, overuren en voordelen'],
      ['Bruto maandloon', c.bruto],
      !relance && ['Overuren', c.ot.grossPay, 'plus', c.ot.grossPay && [[`Uurloon: ${euro(c.bruto)} : 164,67 uur`, euro4(wage)], ['Met toeslag van 50%', euro4(round4(wage * 1.5))], [`${hours} × ${euro4(round4(wage * 1.5))}`, c.ot.grossPay, 'sum']]],
      p.phoneEnabled && ['Telefoon VAA', c.vaaPhone, 'plus'],
      ['RSZ-basis', c.rszBasis, 'subtotal', sum(['Bruto maandloon', c.bruto], [['Overuren', c.ot.grossPay], ['Telefoon VAA', c.vaaPhone]], 'RSZ-basis', c.rszBasis)],
      ['RSZ en belastingen', cut, 'group', c.rszBasis ? `${Math.round(-cut / c.rszBasis * 100)}% van je bruto` : ''],
      ['RSZ-bijdrage (13,07%)', -c.rsz, 'min', [[`${euro(c.rszBasis)} × 13,07%`, c.rsz, 'sum']]],
      p.carVaaEnabled && ['Wagen VAA', c.vaaAuto, 'plus'],
      ['Belastbaar loon', c.taxableMonthly, 'subtotal', sum(['RSZ-basis', c.rszBasis], [['RSZ-bijdrage', -c.rsz], ['Wagen VAA', c.vaaAuto]], 'Belastbaar loon', c.taxableMonthly)],
      ['Bedrijfsvoorheffing', -c.withholding, 'min', taxSteps],
      !relance && ['Vermindering bedrijfsvoorheffing', c.otReduction, 'plus', c.otReduction && reductionSteps],
      ['Bijzondere bijdrage sociale zekerheid', -c.bbsz, c.bbsz < 0 ? 'plus' : 'min', specialSteps],
      p.phoneEnabled && ['Telefoon VAA', c.aftrekNatura, 'min'],
      p.carVaaEnabled && ['Wagen VAA', c.aftrekCarVaa, 'min'],
      ['Loon vóór vergoedingen', c.salaryBeforeAllowances, 'subtotal', sum(['Belastbaar loon', c.taxableMonthly], [['Bedrijfsvoorheffing', -c.withholding], ['Vermindering bedrijfsvoorheffing', c.otReduction], ['Bijzondere bijdrage', -c.bbsz], ['Telefoon VAA', c.aftrekNatura], ['Wagen VAA', c.aftrekCarVaa]], 'Loon vóór vergoedingen', c.salaryBeforeAllowances)],
      ['Vergoedingen', allowances, 'group', 'Zonder belasting'],
      relance && ['Vrijwillige overuren (netto)', c.ot.relanceNet, 'plus', c.ot.relanceNet && [[`Uurloon: ${euro(c.bruto)} : 164,67 uur`, euro4(wage)], [`${hours} × ${euro4(wage)}`, c.ot.relanceNet, 'sum']]],
      ['Vergoeding buitenland', c.abroadAllowance, 'plus', c.abroadAllowance && [[`${fmt(a.abroadDays, 0)} ${Number(a.abroadDays) === 1 ? 'dag' : 'dagen'} × ${euro(m.settings.abroadDay)}`, c.abroadAllowance, 'sum']]],
      c.kmAllowance > 0 && ['Kilometervergoeding', c.kmAllowance, 'plus', [[`${fmt(a.km, 0)} km × ${euro(m.settings.kmComp)}`, c.kmAllowance, 'sum']]],
      c.homeAllowance > 0 && ['Thuiswerkvergoeding', c.homeAllowance, 'plus', [['Vast bedrag per maand, vanaf 1 dag', c.homeAllowance, 'sum']]],
      ["Extra's", extra, 'group', `Alleen in ${lower(selectedMonth)}`],
      selectedMonth === 5 && ['Netto dubbel vakantiegeld', c.holidayPayNet, 'plus', c.holidayPayNet && slip(holidayRows)],
      c.ecocheques > 0 && ['Ecocheques', c.ecocheques, 'plus'],
      selectedMonth === data.bonusMonths.premium && ['Netto jaarlijkse premie', c.premiumNet, 'plus', c.premiumNet && slip(premiumRows)],
      selectedMonth === 11 && ['Netto eindejaarspremie', c.bonus13Net, 'plus', c.bonus13Net && slip(bonus13Rows)],
      ['Netto salaris', c.net, 'total', sum(['Loon vóór vergoedingen', c.salaryBeforeAllowances], [['Vrijwillige overuren', c.ot.relanceNet], ['Vergoeding buitenland', c.abroadAllowance], ['Kilometervergoeding', c.kmAllowance], ['Thuiswerkvergoeding', c.homeAllowance], ['Netto dubbel vakantiegeld', c.holidayPayNet], ['Ecocheques', c.ecocheques], ['Netto jaarlijkse premie', c.premiumNet], ['Netto eindejaarspremie', c.bonus13Net]], 'Netto salaris', c.net)]
    ].filter(Boolean);
    // Regels zonder bedrag en lege groepen vallen weg
    const groups = [], result = rows.pop();
    rows.forEach(r => { if (r[2] === 'group') groups.push({ name: r[0], total: r[1], note: r[3], lines: [] }); else if (r[1]) groups.at(-1).lines.push(r); });
    const line = ([label, value, cls, steps]) => payLine([label, value, cls, steps && steps.map(step).join('')]);
    $('salaryRows').innerHTML = groups.filter((g, i) => !i || g.lines.length).map((g, i) => `<details class="pay-group" ${openLines.has(g.name) ? 'open' : ''}><summary data-pay-line="${g.name}"><span>${g.name}<small>${g.note}</small></span><b class="${!i ? '' : g.total < 0 ? 'neg' : 'plus'}">${!i ? '' : g.total < 0 ? '− ' : '+ '}${euro(Math.abs(g.total))}</b></summary>${g.lines.map(line).join('')}</details>`).join('') + line(result);
    showPayAll();

    // Vakantiegeld, ecocheques en premies: een kaart in de maand waarin ze betaald worden
    const months = (id, current) => `<label><span>Gewerkte maanden</span><select id="${id}" class="fit">${Array.from({ length: 13 }, (_, i) => `<option value="${i}" ${i === current ? 'selected' : ''}>${i} / 12</option>`).join('')}</select></label>`;
    const amount = (k, label) => `<label><span>${label} (€)</span>${input('bonus_' + k, fmt(y.bonuses[k]))}</label>`;
    const cards = [
      selectedMonth === 5 && ['Vakantiegeld', 'Dubbel vakantiegeld, 92% pro rata', GIFT, c.netHoliday, months('holidayPayMonths', c.hMonths), holidayRows],
      selectedMonth === data.bonusMonths.ecocheques && ['Ecocheques', 'Zonder RSZ en belasting', LEAF, c.ecocheques, amount('ecocheques', 'Bedrag per jaar'), []],
      selectedMonth === data.bonusMonths.premium && ['Jaarlijkse premie', 'Premie volgens de cao', GIFT, c.netPremium, amount('premium', 'Bruto') + amount('premiumCut', 'Sociale inhouding'), premiumRows.filter(([l]) => l !== 'Bruto' && l !== 'Sociale inhouding')],
      selectedMonth === 11 && ['Eindejaarspremie', '13e maand, 100% pro rata', GIFT, c.netBonus13, months('bonus13Months', c.bMonths) + (c.grossBonus13 ? `<label><span>Sociale inhouding (€)</span>${input('bonus_bonus13Cut', y.bonuses.bonus13Cut === null ? '' : fmt(y.bonuses.bonus13Cut), `placeholder="${fmt(c.autoCut13)}" title="Leeg = berekend"`)}</label>` : ''), bonus13Rows.filter(([l]) => l !== 'Sociale inhouding')]
    ].filter(Boolean);
    $('bonusCards').innerHTML = cards.map(([name, note, path, net, fields, list]) => `<div class="card bonus"><span class="cat-icon">${payIcon(path)}</span><div class="bonus-name"><h2>${name}</h2><p class="note">${note}</p></div>
      <div class="bonus-calc">${fields}${list.filter(r => r[2] !== 'total').map(([l, v]) => `<div><small>${l}</small><b class="${v < 0 ? 'neg' : ''}">${v < 0 ? '− ' : ''}${euro(Math.abs(v))}</b></div>`).join('')}</div><div class="bonus-net"><small>Geschat netto</small><b>${euro(net)}</b></div></div>`).join('');
    [['ecocheques', 'Ecocheques'], ['premium', 'Bruto premie'], ['premiumCut', 'Sociale inhouding']].forEach(([k, label]) => { if ($('bonus_' + k)) bindCommitInput($('bonus_' + k), v => { y.bonuses[k] = v; save(label, `${euro(v)} in ${y.year}`); }); });
    if ($('bonus_bonus13Cut')) bindCommitInput($('bonus_bonus13Cut'), v => { y.bonuses.bonus13Cut = v || null; save('Sociale inhouding', `Eindejaarspremie ${y.year}: ${v ? euro(v) : 'berekend'}`); });
    [['holidayPayMonths', 'holidayMonths', 'Vakantiegeld'], ['bonus13Months', 'bonus13Months', 'Eindejaarspremie']].forEach(([id, k, label]) => { if ($(id)) $(id).onchange = e => { y.bonuses[k] = Number(e.target.value); save(label, `${y.bonuses[k]} van 12 maanden in ${y.year}`); }; });

    // Bovenaan: het nettoloon (met vergoedingen, zoals op de loonbrief), het verschil met de vorige maand en waar het brutoloon naartoe gaat
    const last = selectedMonth ? [y, selectedMonth - 1] : data.years[selectedYear - 1] ? [data.years[selectedYear - 1], 11] : null;
    const diff = last && round2(c.net - monthSalary(last[0].months[last[1]], last[1], last[0]).net);
    const parts = [['Nettoloon', round2(c.salaryBeforeAllowances + allowances), 'var(--green)'], ['Vakantiegeld', c.holidayPayNet, 'var(--holiday)'], ['Ecocheques', c.ecocheques, 'var(--paid)'], ['Jaarlijkse premie', c.premiumNet, 'var(--holiday)'], ['Eindejaarspremie', c.bonus13Net, 'var(--holiday)'], ['Belastingen', round2(c.withholding - c.otReduction + c.bbsz), 'var(--open)'], ['RSZ', c.rsz, 'var(--abroad)']].filter(x => x[1] > 0);
    // Wat je krijgt, wat eraf gaat en wat de activiteiten opleveren: drie groepen met een lijn ertussen
    const isCut = ([l]) => l === 'Belastingen' || l === 'RSZ', part = list => list.map(([l, v, color]) => `<span><i style="--c:${color}"></i>${l}<b>${euro(v)}</b></span>`).join('');
    $('paySummary').innerHTML = `<div><h2>Netto salaris ${lower(selectedMonth)}</h2><div class="big">${euro(c.net)}</div><p class="note">${!last ? 'Eerste maand in Finora' : diff ? `<b class="${diff < 0 ? 'neg' : 'plus'}">${euro(Math.abs(diff))} ${diff < 0 ? 'minder' : 'meer'}</b> dan in ${lower(last[1])}` : `Evenveel als in ${lower(last[1])}`}</p></div>
      <div><div class="pay-split" aria-hidden="true">${parts.map(([l, v, color]) => `<i style="flex:${v};--c:${color}" title="${l}"></i>`).join('')}</div><div class="pay-parts">${part(parts.filter(x => !isCut(x)))}<div class="pay-cut">${part(parts.filter(isCut))}</div><div class="pay-did">${ACTIVITY.filter(([k]) => EFFECT[k][0]).map(([k, label]) => `<span title="${HINT[k] || ''}">${label}${k === 'otHours' && !relance ? ' (bruto)' : ''}<b class="${EFFECT[k][1] || ''}">${EFFECT[k][0]}</b></span>`).join('')}</div></div></div>`;
  }

  /* ---------- Transacties ---------- */
  const ICONS = {
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v6M12 17v.01"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/></svg>'
  };
  const iconBtn = (attr, id, label, icon, cls = '') => `<button type="button" class="icon-btn ${cls}" data-${attr}="${esc(id)}" title="${label}" aria-label="${label}">${ICONS[icon]}</button>`;
  function findPreviousPayment(name) {
    const target = String(name || '').trim().toLowerCase();
    for (let y = selectedYear; y >= Math.min(...Object.keys(data.years).map(Number)); y--) {
      const yObj = data.years[y];
      if (!yObj) continue;
      const startM = y === selectedYear ? selectedMonth - 1 : 11;
      for (let m = startM; m >= 0; m--) {
        const found = (yObj.expenses[m] || []).find(e => String(e.name).trim().toLowerCase() === target);
        if (found) return found;
      }
    }
    return null;
  }
  function renderExpenses() {
    cellEdit = null; // de rijen worden vervangen, ook een veld dat open staat
    const list = yr().expenses[selectedMonth], sum = total(list), paid = total(list.filter(e => e.paid)), net = monthSalary(yr().months[selectedMonth], selectedMonth, yr()).net;
    const status = document.querySelector('#txStatus .on').dataset.status;
    const dayOf = e => clampDay(selectedYear, selectedMonth, e.dueDay), now = new Date(), today = now.getFullYear() === selectedYear && now.getMonth() === selectedMonth ? now.getDate() : 0;
    const isLate = e => !e.paid && new Date(selectedYear, selectedMonth, dayOf(e) + 1) <= now;
    const shown = list.filter(e => status === 'all' || (status === 'paid') === !!e.paid).sort((a, b) => dayOf(a) - dayOf(b)), left = round2(net - sum);
    $('monthExpenseTotal').textContent = euro(sum - paid);
    $('expenseProgress').style.width = `${sum ? paid / sum * 100 : 0}%`;
    $('txTotals').innerHTML = [['Betaald', paid], [`Totaal ${lower(selectedMonth)}`, sum], ['Over van je nettoloon', left]].map(([l, v]) => `<div><dt>${l}</dt><dd class="${v < 0 ? 'neg' : ''}">${euro(v)}</dd></div>`).join('');

    const row = (e, i) => {
      const day = dayOf(e), first = !i || dayOf(shown[i - 1]) !== day, same = shown.filter(x => dayOf(x) === day), cat = categoryOf(e.name);
      const state = same.some(isLate) ? 'late' : same.every(x => x.paid) ? 'done' : 'open';
      // Elk onderdeel is een knop die ter plaatse een veld of lijst opent, zie editCell
      const cell = (field, title) => `type="button" data-cell="${field}:${esc(e.id)}" title="${title}" aria-label="${title}, ${esc(e.name)}"`;
      const other = e.paid && !e.paidOn.startsWith(`${selectedYear}-`);
      return `<li class="tl-row ${e.paid ? 'paid' : ''}" data-id="${esc(e.id)}">${dayCell(first, selectedYear, selectedMonth, day, state, false, cell('day', 'Betaaldag wijzigen'))}
        <button ${cell('cat', `Categorie: ${esc(cat)}`)} class="cat-icon" style="--c:${catColor(cat)}" aria-haspopup="listbox">${iconSvg(iconOf(cat))}</button>
        <span class="tl-head"><button ${cell('name', esc(e.name))} class="tl-name">${esc(e.name)}</button><button ${cell('freq', 'Frequentie wijzigen')} class="freq" aria-haspopup="listbox">${FREQ_LABELS[e.freq]}</button></span>
        <button ${cell('paidOn', 'Betaaldatum wijzigen')} class="tl-paid ${isLate(e) ? 'neg' : ''} ${other ? 'other' : ''}">${e.paid ? `<span>Betaald </span>${formatDate(e.paidOn, selectedYear)}` : isLate(e) ? 'Te laat' : 'Te betalen'}</button>
        <button ${cell('amount', 'Bedrag wijzigen')} class="num tl-amount">${euro(e.amount)}</button>
        <button type="button" class="tick" data-toggle-paid="${esc(e.id)}" aria-pressed="${!!e.paid}" title="${e.paid ? 'Markeer als onbetaald' : 'Markeer als betaald'}" aria-label="Betaald: ${esc(e.name)}">${e.paid ? ICONS.check : ''}</button>
        ${iconBtn('del-exp', e.id, 'Verwijderen', 'trash', 'del')}</li>`;
    };
    const rows = shown.map(row), at = shown.findIndex(e => dayOf(e) >= today);
    if (today && rows.length) rows.splice(at < 0 ? rows.length : at, 0, '<li class="tl-now">Vandaag</li>');
    $('txList').innerHTML = rows.join('') || '<li class="empty">Geen transacties om te tonen.</li>';

    const present = new Set(list.map(e => key(e.name)));
    const names = data.catalog.map(c => c.name).filter(n => !present.has(key(n))).sort((a, b) => CATS.indexOf(categoryOf(a)) - CATS.indexOf(categoryOf(b)) || a.localeCompare(b));
    $('expenseNamesList').innerHTML = names.map(name => {
      const prev = findPreviousPayment(name), cat = categoryOf(name);
      return `<button type="button" draggable="true" class="chip" data-suggestion-name="${esc(name)}"><span class="with-icon" style="--c:${catColor(cat)}">${iconSvg(iconOf(cat))}${esc(name)}</span>${prev ? `<small>${euro(prev.amount)}</small>` : ''}</button>`;
    }).join('');
  }
  // Formulier voor een nieuwe transactie, eventueel al ingevuld, of met een id voor een bestaande
  let editedId = '';
  const editedExpense = () => editedId ? yr().expenses[selectedMonth].find(x => x.id === editedId) : undefined;
  function openExpenseModal(exp = null) {
    editedId = exp?.id || '';
    $('modalHeading').textContent = editedId ? 'Transactie bewerken' : 'Transactie toevoegen';
    $('expenseName').value = exp?.name || '';
    $('expenseAmount').value = exp?.amount ? fmt(exp.amount) : '';
    $('expenseFreq').value = exp?.freq || 'monthly';
    $('expenseMonth').value = selectedMonth;
    $('expenseDueDay').value = exp?.dueDay || 15;
    $('expensePaidOn').value = exp?.paidOn || '';
    $('expensePaid').checked = !!exp?.paid;
    $('expenseCat').innerHTML = catOptions(categoryOf(exp?.name));
    fillScope();
    openModal('expenseModal', exp ? 'expenseAmount' : 'expenseName');
  }
  // De frequentie bepaalt hoe vaak een transactie terugkomt, deze keuze tot wanneer.
  // Een bestaande transactie past standaard alleen zichzelf aan
  function fillScope() {
    const freq = $('expenseFreq').value, old = editedExpense(), yearly = freq === 'annually';
    const options = old ? [['once', 'Alleen deze'], ['always', 'Ook alle volgende'], ['year', yearly ? `Niet meer na ${selectedYear}` : `Ook de rest van ${selectedYear}`]]
      : [['always', 'Geen einde'], ['year', `Eind ${selectedYear}`]];
    $('expenseScopeLabel').textContent = old ? 'Aanpassen' : 'Herhalen tot';
    $('expenseScope').innerHTML = options.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
    $('expenseScope').value = old?.freq === freq ? 'once' : 'always';
    // Een nieuwe jaarlijkse transactie die dit jaar stopt, is gewoon eenmalig
    $('expenseScopeWrap').classList.toggle('hidden', !STEPS[freq] || (yearly && !old));
    $('expenseMonthWrap').classList.toggle('hidden', !(STEPS[freq] > 1));
    enhanceSelects();
    showScope();
  }
  // Leest het formulier; month is de maand waarin de transactie zelf komt
  function readExpense() {
    const old = editedExpense(), freq = $('expenseFreq').value, scope = STEPS[freq] ? $('expenseScope').value : 'once';
    const month = STEPS[freq] > 1 ? Number($('expenseMonth').value) : selectedMonth, paid = $('expensePaid').checked;
    const entry = {
      name: $('expenseName').value.trim(), amount: Math.max(0, round2(parseNum($('expenseAmount').value))), freq,
      dueDay: Math.min(31, Math.max(1, parseInt($('expenseDueDay').value, 10) || 15)), paid,
      paidOn: !paid ? null : validDate($('expensePaidOn').value) ? $('expensePaidOn').value : todayIso(),
      every: scope === 'always' || (scope === 'once' && !!STEPS[freq] && !!old?.every)
    };
    return { old, entry, month, scope };
  }
  // De maanden van een jaar waarin een transactie valt die in maand month begint
  const monthsOf = (freq, month) => STEPS[freq] ? MONTHS.map((_, i) => i).filter(i => (i - month) % STEPS[freq] === 0) : [];
  // Wat er in andere maanden en jaren verandert. Betaalde transacties blijven altijd zoals ze zijn
  function repeatPlan({ old, entry, month, scope }) {
    const plan = { add: [], change: [], remove: [], mark: [], kept: [], paid: 0 };
    if (scope === 'once') return plan;
    const { name, amount, freq, dueDay, every } = entry, values = { name, amount, freq, dueDay, every };
    const names = [name, old?.name].map(key).filter(Boolean), same = x => x !== old && names.includes(key(x.name));
    const now = monthsOf(freq, month), before = old ? monthsOf(old.freq, selectedMonth) : [];
    const apply = (lists, targets, former) => {
      targets.forEach(i => {
        const found = lists[i].filter(same), open = found.find(x => !x.paid);
        if (open) plan.change.push([open, values]);
        else if (found.length) { plan.paid++; plan.mark.push([found[0], { every }]); }
        else plan.add.push([lists[i], { ...values, paid: false, paidOn: null }]);
      });
      // Wat nog op het oude ritme openstaat, gaat weg
      former.filter(i => !targets.includes(i)).forEach(i => lists[i].filter(x => same(x) && !x.paid && x.freq === old.freq).forEach(x => plan.remove.push([lists[i], x])));
    };
    apply(yr().expenses, now.filter(i => i > month), before.filter(i => i > selectedMonth));
    allYears().filter(y => y > selectedYear).forEach(y => {
      const lists = data.years[y].expenses;
      // Een nieuwe transactie die later al in andere maanden terugkomt, zou daar dubbel staan
      if (every && !old && lists.some((l, i) => !now.includes(i) && l.some(x => same(x) && x.freq === freq))) plan.kept.push(y);
      else if (every) apply(lists, now, before);
      else new Set([...now, ...before]).forEach(i => lists[i].filter(x => same(x) && x.every).forEach(x => plan.mark.push([x, { every }])));
    });
    return plan;
  }
  const listText = new Intl.ListFormat('nl-BE');
  function showScope() {
    const form = readExpense(), { old, entry, month, scope } = form;
    $('expensePaidOnWrap').classList.toggle('hidden', !entry.paid);
    const plan = repeatPlan(form), all = monthsOf(entry.freq, month), rest = all.filter(i => i >= month);
    const count = (n, single, plural) => n ? `${n} ${n === 1 ? single : plural}` : '';
    const names = list => list.length === 1 ? `op ${clampDay(selectedYear, list[0], entry.dueDay)} ${lower(list[0])}` : entry.freq === 'monthly' ? `van ${lower(list[0])} tot en met december` : `in ${listText.format(list.map(lower))}`;
    const text = [scope === 'once' ? (old && month !== selectedMonth ? `Alleen deze transactie verhuist, naar ${lower(month)} ${selectedYear}.` : `Alleen in ${lower(month)} ${selectedYear}.`)
      : scope === 'year' ? `In ${selectedYear} ${names(rest)}.`
      : entry.freq === 'monthly' ? `Elke maand, vanaf ${lower(month)} ${selectedYear}.` : `Elk jaar ${names(all)}, vanaf ${all.length > 1 ? `${lower(month)} ` : ''}${selectedYear}.`];
    if (!STEPS[entry.freq] && STEPS[old?.freq]) text.push('Andere maanden blijven staan.');
    if (plan.kept.length) text.push(`In ${listText.format(plan.kept.map(String))} staat ze al in andere maanden, dat blijft zo.`);
    if (entry.name) text.push(...[count(plan.change.length, 'bestaande transactie wordt aangepast', 'bestaande transacties worden aangepast'), count(plan.remove.length, 'open transactie op het oude ritme wordt verwijderd', 'open transacties op het oude ritme worden verwijderd'), count(plan.paid, 'betaalde transactie blijft ongewijzigd', 'betaalde transacties blijven ongewijzigd')].filter(Boolean).map(t => t + '.'));
    if (scope === 'year' && plan.mark.some(([x]) => x.every)) text.push('Wat al in latere jaren staat, blijft staan.');
    $('expenseScopeNote').textContent = text.filter(Boolean).join(' ');
  }
  // Voert een repeatPlan uit en houdt in undo bij hoe het terug kan
  function runPlan(plan, undo) {
    const put = (to, x) => { const item = { ...x, id: newId() }; to.push(item); undo.push(() => { const at = to.indexOf(item); if (at >= 0) to.splice(at, 1); }); };
    const cut = (from, x) => { const at = from.indexOf(x); if (at < 0) return; from.splice(at, 1); undo.push(() => from.splice(at, 0, x)); };
    plan.remove.forEach(([from, x]) => cut(from, x));
    [...plan.change, ...plan.mark].forEach(([x, values]) => { const before = { ...x }; Object.assign(x, values); undo.push(() => Object.assign(x, before)); });
    plan.add.forEach(([to, x]) => put(to, x));
  }
  const planSize = plan => plan.add.length + plan.change.length;

  /* ---------- Transacties aanpassen in de rij ---------- */
  let cellEdit = null; // het veld dat open staat: { close }
  const cellOf = name => $('txList').querySelector(`[data-cell="${CSS.escape(name)}"]`);
  // Zelfde transactie in latere maanden, voor zover nog niet betaald
  const laterOnes = old => allYears().filter(y => y >= selectedYear).flatMap(y => data.years[y].expenses.flatMap((list, m) => y > selectedYear || m > selectedMonth ? list.filter(x => !x.paid && x.freq === old.freq && key(x.name) === key(old.name)) : []));
  // Wijzigt alleen deze transactie; de melding biedt aan om de volgende ook aan te passen. Een andere frequentie geldt meteen voor alle volgende
  function changeExpense(id, values, detail, month = selectedMonth) {
    const list = yr().expenses[selectedMonth], old = list.find(x => x.id === id);
    if (!old) return warn('Niet gewijzigd', 'Deze transactie bestaat niet meer');
    const repeat = !!STEPS[values.freq], moved = month !== selectedMonth, category = categoryOf(old.name), catalog = structuredClone(data.catalog);
    const entry = { ...old, ...values };
    entry.every = repeat || (!!STEPS[entry.freq] && !!old.every);
    const later = !values.freq && !values.paidOn && STEPS[old.freq] ? laterOnes(old) : [];
    const next = !later.length ? null : moved ? repeatPlan({ old, entry: { ...entry, every: true }, month, scope: 'always' }) : { add: [], remove: [], mark: [], change: later.map(x => [x, values]) };
    const plan = repeat ? repeatPlan({ old, entry, month, scope: 'always' }) : { add: [], remove: [], mark: [], change: [] };
    if (moved) { plan.remove.push([list, old]); plan.add.push([yr().expenses[month], entry]); }
    else plan.change.push([old, entry]);
    const undo = [() => { data.catalog = catalog; }], count = planSize(plan);
    runPlan(plan, undo);
    if (!findName(entry.name)) setCategory(entry.name, category);
    save(entry.name, count > 1 ? `${detail}, ${count} transacties` : detail, next ? { action: { text: `Ook volgende (${later.length})`, run: () => {
      const back = [...undo];
      runPlan(next, back);
      save(entry.name, `${detail}, ook voor ${later.length} volgende`, { undo: undoAll(back) });
    } } } : { undo: (count > 1 || moved) && undoAll(undo) });
  }
  // Opent een lijst of veld op de plaats van een onderdeel. Enter, Tab of ernaast klikken bewaart, Escape niet
  function editCell(btn) {
    const name = btn.dataset.cell, at = name.indexOf(':'), field = name.slice(0, at), id = name.slice(at + 1), item = yr().expenses[selectedMonth].find(x => x.id === id);
    if (!item) return;
    if (openMenu?.trigger === btn) return closeMenu();
    if (field === 'cat') return showMenu(btn, CATS.map(c => ({ value: c, text: c, icon: iconOf(c), color: catColor(c), selected: c === categoryOf(item.name) })), c => { setCategory(item.name, c); save(item.name, `Categorie: ${c}`); });
    if (field === 'freq') return showMenu(btn, Object.entries(FREQ_LABELS).map(([value, text]) => ({ value, text, selected: value === item.freq })), freq => { if (freq !== item.freq) changeExpense(id, { freq }, FREQ_LABELS[freq]); });
    const input = document.createElement('input'), date = field === 'day' || field === 'paidOn';
    input.className = `field tl-edit ${field === 'day' ? 'due' : field}`;
    input.setAttribute('aria-label', btn.getAttribute('aria-label'));
    if (date) input.type = 'date';
    if (field === 'day') {
      // Maandelijks: een dag in deze maand. Anders mag de transactie ook naar een andere maand
      const own = item.freq === 'monthly';
      input.min = isoDate(selectedYear, own ? selectedMonth : 0, 1);
      input.max = isoDate(selectedYear, own ? selectedMonth : 11, 31);
      input.value = isoDate(selectedYear, selectedMonth, item.dueDay);
    } else if (field === 'paidOn') {
      input.min = `${selectedYear - 1}-01-01`;
      input.max = `${selectedYear + 1}-12-31`;
      input.value = item.paidOn || '';
    } else if (field === 'amount') {
      input.inputMode = 'decimal';
      input.value = fmt(item.amount);
    } else input.value = item.name;
    const start = input.value;
    const close = keep => {
      if (cellEdit?.close !== close) return;
      cellEdit = null;
      const value = input.value.trim(), valid = input.validity.valid;
      input.remove();
      btn.classList.remove('hidden');
      if (!keep || !value || value === start) return;
      if (date && !(valid && validDate(value))) return warn('Geen geldige datum', field === 'day' ? `Kies een dag in ${item.freq === 'monthly' ? `${lower(selectedMonth)} ` : ''}${selectedYear}` : 'Niet bewaard');
      if (field === 'name') changeExpense(id, { name: value }, `Naam gewijzigd, was ${item.name}`);
      else if (field === 'paidOn') changeExpense(id, { paid: true, paidOn: value }, `Betaald op ${formatDate(value, selectedYear)}`);
      else if (field === 'day') { const month = Number(value.slice(5, 7)) - 1, dueDay = Number(value.slice(8)); changeExpense(id, { dueDay }, `Betaaldag ${dueDay} ${lower(month)}`, month); }
      else if (!validInput(value)) warnNumber(value);
      else changeExpense(id, { amount: round2(parseNum(value)) }, `${euro(parseNum(value))}, was ${euro(item.amount)}`);
    };
    input.onblur = () => { if (!pressing) close(true); }; // bij een klik elders wacht het bewaren tot die klik, anders verdwijnt de knop eronder
    input.onkeydown = e => {
      if (!['Enter', 'Escape', 'Tab'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      const all = [...$('txList').querySelectorAll('[data-cell]')].map(b => b.dataset.cell), to = e.key === 'Tab' ? all[all.indexOf(name) + (e.shiftKey ? -1 : 1)] || name : name;
      close(e.key !== 'Escape');
      cellOf(to)?.focus({ preventScroll: true });
    };
    btn.classList.add('hidden');
    btn.after(input);
    cellEdit = { close };
    input.focus({ preventScroll: true });
    if (date) try { input.showPicker(); } catch { /* niet elke browser opent de kalender zelf */ }
    else input.select();
  }
  // Voegt een bekende naam toe met het vorige bedrag. Zonder bedrag, of als ze terugkeert, opent het formulier
  function addSuggestion(name) {
    const prev = findPreviousPayment(name);
    const entry = { id: '', name, amount: Number(prev?.amount) || 0, freq: prev?.freq || 'monthly', dueDay: prev?.dueDay || 15, paid: false, paidOn: null, every: false };
    if (!entry.amount || STEPS[entry.freq]) return openExpenseModal(entry);
    yr().expenses[selectedMonth].push({ ...entry, id: newId() });
    save(name, `${euro(entry.amount)} toegevoegd in ${lower(selectedMonth)}`);
  }
  const newId = () => 'e' + Math.random().toString(36).slice(2, 10); // wordt mee bewaard, dus kort

  /* ---------- Spaardoelen ---------- */
  const goalDate = d => `${lower(Number(d.slice(5)) - 1)} ${d.slice(0, 4)}`;
  // Alle stortingen van een doel, in volgorde: { list, at, e }, met at = jaar * 12 + maand
  const deposits = tx => allYears().flatMap(y => data.years[y].expenses.flatMap((list, m) => list.filter(e => key(e.name) === key(tx)).map(e => ({ list, at: y * 12 + m, e }))));
  const atLabel = at => `${lower(at % 12)} ${Math.floor(at / 12)}`;
  const monthAt = d => { const [y, m] = d.split('-').map(Number); return y * 12 + m - 1; };
  // Wat er per maand gestort moet worden, vanaf nu of vanaf de startmaand (g.from): [{ at, amount }]. Leeg zonder streefmaand of bedrag per maand.
  // g.skip = overgeslagen maanden; wat daar niet gestort is, komt bij de maanden die nog volgen
  function goalPlan(g) {
    const now = new Date(), first = Math.max(now.getFullYear() * 12 + now.getMonth(), g.from ? monthAt(g.from) : 0), paid = deposits(g.tx).filter(d => d.e.paid), skip = g.skip || [];
    const taken = at => skip.includes(at) || paid.some(d => d.at === at);
    let left = round2(g.target - g.start - total(paid.map(d => d.e))), last = first + 599;
    if (left <= 0 || (!g.date && !g.monthly)) return [];
    if (g.date) last = Math.max(first, monthAt(g.date));
    let months = Array.from({ length: last - first + 1 }, (_, i) => first + i).filter(at => !taken(at));
    if (!months.length) { do last++; while (taken(last)); months = [last]; }
    const cents = v => Math.ceil(v * 100 - 1e-6) / 100, even = cents(left / months.length), plan = [];
    const step = !g.monthly ? even : g.date && skip.length ? Math.max(g.monthly, Math.min(even, cents(g.monthly * (1 + skip.length / months.length)))) : g.monthly;
    for (const at of months) {
      if (left <= 0) break;
      const amount = Math.min(step, left);
      plan.push({ at, amount });
      left = round2(left - amount);
    }
    return plan;
  }
  function addDeposits(g, plan, undo) {
    const now = new Date(), today = now.getFullYear() * 12 + now.getMonth();
    plan.forEach(({ at, amount }) => {
      const list = data.years[Math.floor(at / 12)]?.expenses[at % 12];
      if (!list) return;
      const item = { id: newId(), name: g.tx, amount, freq: 'monthly', dueDay: at === today ? now.getDate() : 1, paid: false, paidOn: null, every: false };
      list.push(item);
      undo.push(() => { const i = list.indexOf(item); if (i >= 0) list.splice(i, 1); });
    });
  }
  function dropDeposits(items, undo) {
    items.forEach(({ list, e }) => { const i = list.indexOf(e); list.splice(i, 1); undo.push(() => list.splice(i, 0, e)); });
  }
  // Vervangt de geplande stortingen; wat betaald is, blijft staan
  function replan(g, undo) {
    dropDeposits(deposits(g.tx).filter(d => !d.e.paid), undo);
    setCategory(g.tx, 'Sparen');
    addDeposits(g, goalPlan(g), undo);
  }
  // Een maand overslaan: het bedrag wordt verdeeld over de maanden die nog volgen
  function skipMonths(g, months, undo) {
    const before = g.skip || [];
    g.skip = [...new Set([...before, ...months])];
    undo.push(() => { g.skip = before; });
    replan(g, undo);
  }
  const plannedGoal = name => data.goals.find(g => (g.date || g.monthly) && key(g.tx) === key(name));
  // Bij het openen: niet gestorte maanden die voorbij zijn verdelen, en doelen zonder stortingen inplannen
  function syncGoals() {
    const now = new Date(), today = now.getFullYear() * 12 + now.getMonth();
    data.goals.filter(g => g.date || g.monthly).forEach(g => {
      const open = deposits(g.tx).filter(d => !d.e.paid), late = open.filter(d => d.at < today).map(d => d.at);
      if (!late.length && (open.length || !goalPlan(g).some(x => data.years[Math.floor(x.at / 12)]))) return;
      const undo = [];
      skipMonths(g, late, undo);
      const count = deposits(g.tx).filter(d => !d.e.paid).length;
      save(g.name, late.length ? `Niet gestort in ${late.map(atLabel).join(', ')}, verdeeld over de volgende maanden` : `${countText(count)} gepland`, { type: 'info', undo: undoAll(undo) });
    });
  }
  const undoAll = undo => () => { undo.reverse().forEach(f => f()); undo.length = 0; renderAll(); };
  const countText = n => `${n} ${n === 1 ? 'storting' : 'stortingen'}`;
  const wrongMonths = g => !!g.from && !!g.date && g.from > g.date;
  function planText(g) {
    if (wrongMonths(g)) return 'De startmaand moet voor de streefmaand liggen, of dezelfde maand zijn.';
    const plan = goalPlan(g), end = plan[plan.length - 1];
    if (!plan.length) return g.target > 0 && g.start >= g.target ? 'Het doelbedrag is al gespaard, er worden geen stortingen gepland.' : 'Kies een streefmaand of een bedrag per maand, dan komen de stortingen in Transacties en Jaaroverzicht.';
    const short = round2(goalLeft(g) - plan.reduce((t, x) => t + x.amount, 0)), missing = plan.map(x => Math.floor(x.at / 12)).find(y => !data.years[y]);
    return `${countText(plan.length)} van ${euro(plan[0].amount)}${plan.length > 1 ? ` per maand, ${atLabel(plan[0].at)} tot ${atLabel(end.at)}` : ` in ${atLabel(end.at)}`}.${short > 0 ? ` Dat is ${euro(short)} te weinig voor je doel.` : ''}${missing ? ` De stortingen van ${missing} komen erbij als je dat jaar toevoegt.` : ''}`;
  }
  const goalLeft = g => Math.max(0, round2(g.target - g.start - total(deposits(g.tx).map(d => d.e).filter(e => e.paid))));
  function readGoal() {
    const name = $('gName').value.trim();
    return { name, target: parseNum($('gTarget').value), start: Math.max(0, parseNum($('gStart').value)), from: $('gFrom').value, date: $('gDate').value, monthly: round2(Math.max(0, parseNum($('gMonthly').value))), tx: 'Sparen - ' + name };
  }
  function showGoalPlan() {
    const old = data.goals.find(g => g.id === goalEdit), g = readGoal();
    $('goalPlanText').textContent = planText(old ? { ...g, tx: old.tx, skip: old.skip } : g);
  }
  function renderGoalMonths(id, picked, none) {
    const now = new Date();
    const values = Array.from({ length: 36 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; });
    if (picked && !values.includes(picked)) values.unshift(picked);
    $(id).innerHTML = `<option value="">${none}</option>` + values.map(v => `<option value="${esc(v)}" ${v === picked ? 'selected' : ''}>${esc(goalDate(v))}</option>`).join('');
  }
  let depAt = null; // de aangeklikte maand in de tijdlijn: { id, at }
  const goalIcon = name => { const icon = guessIcon(name); return icon === 'tag' ? 'target' : icon; };
  function renderSavings() {
    const y = yr(), sum = list => list.reduce((t, v) => t + v, 0), date = new Date(), today = date.getFullYear() * 12 + date.getMonth();
    const avg = (sum(paidIncome(y)) - total(y.expenses.flat())) / 12;
    // Vrije ruimte zonder de stortingen zelf, om te zien of een doel haalbaar is
    const goalKeys = data.goals.map(g => key(g.tx)), room = avg + total(y.expenses.flat().filter(e => goalKeys.includes(key(e.name)))) / 12;
    const goals = data.goals.map((g, i) => {
      const own = deposits(g.tx).map(d => ({ at: d.at, amount: d.e.amount, paid: d.e.paid })), plan = goalPlan(g);
      // Komende stortingen: wat in Transacties staat, en de planning voor jaren die nog niet bestaan
      const coming = [...own.filter(d => !d.paid && d.at >= today), ...plan.filter(x => !data.years[Math.floor(x.at / 12)])];
      const saved = g.start + total(own.filter(d => d.paid)), left = Math.max(0, round2(g.target - saved));
      const need = left ? own.find(d => !d.paid)?.amount ?? plan[0]?.amount ?? null : null;
      return { ...g, own, plan, coming, saved, left, need, color: `var(--g${i % 8 + 1})` };
    });
    const amountAt = (list, at) => total(list.filter(d => d.at === at));
    const short = at => lower(at % 12).slice(0, 3), whole = v => `€ ${Math.round(v).toLocaleString('nl-BE')}`, cents = v => v.toLocaleString('nl-BE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const tile = g => `<span class="cat-icon" style="--c:${g.color}">${iconSvg(goalIcon(g.name))}</span>`;
    const bar = (part, whole) => `<div class="progress ${whole && part >= whole ? 'done' : ''}"><div style="width:${whole ? Math.min(100, part / whole * 100) : 0}%"></div></div>`;

    const saved = sum(goals.map(g => g.saved)), target = sum(goals.map(g => g.target));
    $('saveKpis').innerHTML = `${[['Totaal gespaard', saved], ['Nog te sparen', sum(goals.map(g => g.left))], ['Nu nodig per maand', sum(goals.filter(g => !g.from || monthAt(g.from) <= today).map(g => g.need || 0))], ['Gemiddeld vrij per maand', avg]].map(([l, v]) => `<div><small>${l}</small><b>${euro(v)}</b></div>`).join('')}
      <div><small>${target ? Math.floor(Math.min(100, saved / target * 100)) : 0}% van ${euro(target)}</small>${bar(saved, target)}</div>`;

    // Tijdlijn: twaalf maanden, een lijn per doel. Een overgeslagen maand is een onderbreking
    const months = Array.from({ length: 12 }, (_, i) => today + i);
    function track(g) {
      // Wat al gestort is, blijft in de lijn staan met een vinkje
      const items = [...g.coming, ...g.own.filter(d => d.paid && d.at >= today)], on = g.coming.some(d => d.at > today + 11), runs = [];
      // Ook in een maand zonder storting kan je storten of er een inplannen
      const blanks = list => !g.left ? '' : list.map(at => { const chosen = depAt?.id === g.id && depAt.at === at, text = `${atLabel(at)}: niets gepland`; return `<button type="button" class="${chosen ? 'on' : ''}" style="grid-column:${months.indexOf(at) + 1}" data-cell="${esc(g.id)}|${at}" aria-expanded="${chosen}" aria-label="${esc(g.name)}, ${text}" title="${text}">+</button>`; }).join('');
      if (!items.length) return `<small class="status ${g.left ? '' : 'good'}" style="grid-column:1 / -1">${g.left ? 'Nog niets gepland, klik op een maand' : 'Doel bereikt'}</small>` + blanks(months);
      months.forEach((at, i) => { if (!items.some(d => d.at === at)) return; const last = runs[runs.length - 1]; if (last?.to === i) last.to++; else runs.push({ from: i, to: i + 1 }); });
      if (!runs.length) return `<small style="grid-column:1 / -1">begint in ${atLabel(Math.min(...items.map(d => d.at)))}</small>` + blanks(months);
      // Elke maand in de lijn toont zijn bedrag en is een knop om te storten
      const cell = at => {
        const v = amountAt(items, at), done = !g.coming.some(d => d.at === at), text = `${atLabel(at)}: ${euro(v)} ${done ? 'gestort' : 'gepland'}`, chosen = depAt?.id === g.id && depAt.at === at;
        return `<button type="button" class="${done ? 'done' : ''} ${chosen ? 'on' : ''}" data-cell="${esc(g.id)}|${at}" aria-expanded="${chosen}" aria-label="${esc(g.name)}, ${text}" title="${text}"><span>${done ? '✓' : '€'} </span>${cents(v)}</button>`;
      };
      return runs.map(r => `<i style="grid-column:${r.from + 1} / ${r.to + 1}" class="${on && r.to === 12 ? 'goes-on' : ''}">${months.slice(r.from, r.to).map(cell).join('')}</i>`).join('') + blanks(months.filter(at => !items.some(d => d.at === at)));
    }
    // De aangeklikte maand: bedrag en Gestort op een regel onder de lijn, zo dicht mogelijk bij die maand
    function payLine(g) {
      const at = depAt?.id === g.id ? depAt.at : -1, i = months.indexOf(at), year = Math.floor(at / 12);
      const next = g.coming.find(d => d.at === at), done = amountAt(g.own.filter(d => d.paid), at), amount = next?.amount ?? g.need;
      if (i < 0 || !next && !done && !g.left) return '';
      const button = (kind, attr, text) => `<button type="button" class="btn ${kind}" data-${attr}="${esc(g.id)}" data-at="${at}">${text}</button>`;
      return `<div class="goal-pay"><div style="--i:${i}"><b>${atLabel(at)}</b>${done ? `<span class="status good">${euro(done)} gestort</span>` : ''}${done && !next ? '' : data.years[year] ? `<input class="field" id="depLine" inputmode="decimal" placeholder="Bedrag" aria-label="Bedrag voor ${esc(g.name)} in ${atLabel(at)}" value="${amount ? fmt(amount) : ''}">${button('primary', 'dep', 'Gestort')}${next ? '' : button('soft', 'plan', 'Inplannen')}` : `<span class="muted">Voeg ${year} toe in Instellingen om te storten</span>`}</div></div>`;
    }
    const row = g => `<div class="goal-row" style="--c:${g.color}"><button type="button" class="goal-name" data-goal="${esc(g.id)}" title="Bewerken">${tile(g)}<span><b>${esc(g.name)}</b><small>${whole(g.saved)} van ${whole(g.target)}${g.coming.length ? `, tot ${atLabel(Math.max(...g.coming.map(d => d.at)))}` : ''}</small></span></button><div class="goal-track">${track(g)}</div>${payLine(g)}</div>`;
    // Samen per maand: het totaal van alle doelen, en eronder wat er gemiddeld vrij blijft
    const sums = months.map(at => sum(goals.map(g => amountAt(g.coming, at) + amountAt(g.own.filter(d => d.paid), at))));
    const amount = v => `${v < 0 ? '-' : ''}<span>€ </span>${cents(Math.abs(v))}`;
    const totals = sums.map((v, i) => `<b class="${v ? '' : 'none'}" title="${atLabel(months[i])}: ${euro(v)}">${v ? amount(v) : '–'}</b>`).join('');
    const free = sums.map((v, i) => { const left = round2(room - v); return `<span class="${left < 0 ? 'over' : ''}" title="${atLabel(months[i])}: ${euro(Math.abs(room - v))} ${left < 0 ? 'te veel' : 'vrij'}">${amount(left)}</span>`; }).join('');
    const timeline = `<div class="card"><div class="head"><div><h2>Komende stortingen</h2><p class="note">${goals.length ? 'Klik op een maand om te storten, of op een doel om het te bewerken' : 'De stortingen komen vanzelf in Transacties en Jaaroverzicht'}</p></div><button type="button" class="btn primary" data-gnew="1">+ Nieuw doel</button></div>
      ${goals.length ? `<div class="goal-row goal-axis" aria-hidden="true"><span></span><span>${months.map(at => `<span>${short(at)}</span>`).join('')}</span></div>${goals.map(row).join('')}
      <div class="goal-row goal-sums"><b>Samen</b><div>${totals}</div><small title="Van wat je gemiddeld per maand overhoudt">Blijft vrij</small><div>${free}</div></div>` : '<p class="empty">Nog geen spaardoelen.</p>'}</div>`;

    $('goalList').innerHTML = timeline;
  }
  function openGoalForm(goal) {
    goalEdit = goal?.id || null;
    $('gName').value = goal?.name || '';
    $('gTarget').value = goal ? fmt(goal.target) : '';
    $('gStart').value = goal?.start ? fmt(goal.start) : '';
    $('gMonthly').value = goal?.monthly ? fmt(goal.monthly) : '';
    renderGoalMonths('gFrom', goal?.from || '', 'Meteen');
    renderGoalMonths('gDate', goal?.date || '', 'Geen streefmaand');
    $('goalHeading').textContent = goal ? 'Spaardoel bewerken' : 'Nieuw spaardoel';
    $('goalDelete').classList.toggle('hidden', !goal);
    $('goalSubmit').textContent = goal ? 'Opslaan' : 'Doel toevoegen';
    showGoalPlan();
    openModal('goalModal', 'gName');
  }

  /* ---------- Instellingen ---------- */
  // Tarieven: standaard leesbaar als tekst, velden pas na 'Bewerken' of zolang het jaar niet bevestigd is
  let rateEdit = false;
  const rateOpen = new Set(['tax']); // opengeklapte onderdelen
  function renderLimits() {
    const L = yr().limits, edit = rateEdit || !L.checked, month = lower(selectedMonth), marital = data.law.marital, kids = data.law.dependents;
    const c = monthSalary(yr().months[selectedMonth], selectedMonth, yr()), split = L.vrijFrom < 12;
    const input = (id, v, label, none) => `<input class="field" id="${id}" inputmode="decimal" aria-label="${label}" ${none ? 'placeholder="geen"' : ''} value="${none && !v ? '' : fmt(v)}">`;
    const whole = v => euro(v).replace(/,00$/, '');
    const cell = (id, v, label, show, none) => edit ? input(id, v, label, none) : none && !v ? '–' : show(v);
    const percent = v => fmt(v) + '%';
    const heads = list => `<thead><tr>${list.map(([t, cls = 'num']) => `<th class="${cls}">${edit ? t : t.replace(/ \([€%]\)$/, '')}</th>`).join('')}</tr></thead>`;
    const table = (cls, head, rows) => `<table class="rate-table ${edit ? 'edit ' + cls : 'read'}">${heads(head)}<tbody>${rows}</tbody></table>`;
    const rowOf = (rows, v) => rows.reduce((found, r, i) => !i || v > r[0] ? i : found, 0);
    const mine = on => on ? ' class="mine"' : '';
    const section = (id, title, note, value, body) => `<details class="rate-card" data-rate="${id}" ${rateOpen.has(id) ? 'open' : ''}>
      <summary><span><h3>${title}</h3><span class="note">${note}</span></span><b>${value}</b></summary><div class="rate-body">${body}</div></details>`;
    const you = text => `<p class="rate-you">${text}</p>`;

    // 1. Bedrijfsvoorheffing op het maandloon
    const taxRow = rowOf([[0], [L.t1], [L.t2], [L.t3]], c.mainIncome);
    const brackets = [1, 2, 3, 4].map(n => `<tr${mine(n - 1 === taxRow)}><th scope="row">Schijf ${n}</th>
        <td class="num from">${whole(n === 1 ? 0 : L['t' + (n - 1)])}</td>
        <td class="num">${n < 4 ? cell('lim_t' + n, L['t' + n], `Schijf ${n} tot`, whole) : '<span class="more">en meer</span>'}</td>
        <td class="num">${cell('lim_r' + n, L['r' + n], `Tarief schijf ${n}`, percent)}</td></tr>`).join('');
    const amount = (label, k, k2) => `<tr><th scope="row">${label}</th><td class="num">${cell('lim_' + k, L[k], label, whole)}</td>${split ? `<td class="num">${k2 ? cell('lim_' + k2, L[k2], `${label}, vanaf ${lower(L.vrijFrom)}`, whole) : edit ? '<span class="more">idem</span>' : whole(L[k])}</td>` : ''}</tr>`;
    const amounts = amount('Belastingvrije som', 'vrij', 'vrij2') + amount('Beroepskosten (30%), maximum', 'kosten') + amount('Huwelijksquotiënt, maximum', 'hq', 'hq2') + amount('Vrij woon-werkverkeer per maand', 'commute');
    const tax = section('tax', 'Belasting op je maandloon', 'Bedrijfsvoorheffing: schijven per jaar, tarieven incl. 7% opcentiemen', `${euro(c.withholding)} in ${month}`,
      you(`Je belastbaar jaarinkomen, berekend op ${month}, is <b>${euro(c.netTaxableAnnual)}</b>. Het hoogste deel valt in <b>schijf ${taxRow + 1}</b>.`)
      + `<div><h3>Belastingschijven</h3>${table('', [['Schijf', ''], ['Van', 'num from'], ['Tot (€)'], ['Tarief (%)']], brackets)}</div>
        <div><h3>Vaste bedragen</h3>${table('', [['', ''], [split ? `Tot ${lower(L.vrijFrom)} (€)` : 'Bedrag (€)'], ...(split ? [[`Vanaf ${lower(L.vrijFrom)} (€)`]] : [])], amounts)}
        ${edit ? `<div class="fields tight"><label><span>Bedragen wijzigen in de loop van het jaar</span><select id="limVrijFrom"><option value="12">Nee</option>${MONTHS.map((n, i) => i ? `<option value="${i}" ${i === L.vrijFrom ? 'selected' : ''}>Vanaf ${n.toLowerCase()}</option>` : '').join('')}</select></label></div>` : ''}
        <p class="note">Het huwelijksquotiënt telt alleen als je partner geen inkomen heeft. Het vrije woon-werkverkeer telt alleen met een bedrijfswagen.</p></div>`);

    // 2. Voorheffing op vakantiegeld en premies
    const extraRow = rowOf(L.extra, c.normalYear);
    const extra = section('extra', 'Belasting op vakantiegeld en premies', 'Eén vast percentage, volgens je normale belastbare jaarloon', `${percent(c.holidayRate)} en ${percent(c.bonusRate)}`,
      you(`Je normale belastbare jaarloon is <b>${euro(c.normalYear)}</b>. Je betaalt <b>${percent(c.holidayRate)}</b> op vakantiegeld en <b>${percent(c.bonusRate)}</b> op premies.`)
      + `<div>${table('', EXTRA_COLS.map(t => [t]), L.extra.map((r, i) => `<tr${mine(i === extraRow)}>${r.map((v, j) => `<td class="num">${i || j ? cell(`ex_${i}_${j}`, v, `Schijf ${i + 1}, ${EXTRA_COLS[j]}`, j ? percent : whole) : whole(0)}</td>`).join('')}</tr>`).join(''))}</div>`);

    // 3. Bijzondere bijdrage: eerst je eigen gezinssituatie
    const wage = c.rszBasis;
    const bbszTable = h => {
      const rows = L.bbsz[h], cols = [0, 1, 2, 3, 4].filter(j => edit || j < 3 || rows.some(r => r[j])), own = h === marital ? rowOf(rows, wage) : -1;
      return `<div><h3>${HOUSEHOLDS[h]}</h3>${table('wide', [['Schijf', ''], ...cols.map(j => [BBSZ_COLS[j]])], rows.map((r, i) => `<tr${mine(i === own)}><th scope="row">${i + 1}</th>${cols.map(j => `<td class="num">${!i && !j ? euro(0) : cell(`bb_${h}_${i}_${j}`, r[j], `${HOUSEHOLDS[h]}, schijf ${i + 1}, ${BBSZ_COLS[j]}`, j === 2 ? percent : euro, j > 2)}</td>`).join('')}</tr>`).join(''))}</div>`;
    };
    const bbsz = section('bbsz', 'Bijzondere bijdrage sociale zekerheid', 'Per maand, volgens je brutoloon en gezinssituatie', `${euro(c.bbsz)} in ${month}`,
      you(`Je RSZ-loon in ${month} is <b>${euro(wage)}</b>: <b>schijf ${rowOf(L.bbsz[marital], wage) + 1}</b>. In de laatste maand van elk kwartaal volgt een afrekening.`)
      + bbszTable(marital)
      + `<div><h3>Zo lees je de tabel</h3><p class="note">Je betaalt het vaste bedrag van je schijf, plus het percentage op het deel van je loon boven 'vanaf'. Vanaf 2028 wordt deze bijdrage hervormd.</p></div>
        <details class="rate-more" data-rate="others" ${rateOpen.has('others') ? 'open' : ''}><summary>Andere gezinssituaties</summary><div class="rate-body">${Object.keys(HOUSEHOLDS).filter(h => h !== marital).map(bbszTable).join('')}</div></details>`);

    // 4. Kinderen ten laste
    const kidTables = [['kids', split ? `Tot ${lower(L.vrijFrom)}` : 'Hele jaar'], ...(split ? [['kids2', `Vanaf ${lower(L.vrijFrom)}`]] : [])];
    const kidCards = section('kids', 'Kinderen ten laste', 'Vermindering van de bedrijfsvoorheffing', kids ? `${kids} ${kids === 1 ? 'kind' : 'kinderen'}` : 'Niet gebruikt',
      you(kids ? `Je hebt <b>${kids} ${kids === 1 ? 'kind' : 'kinderen'}</b> ten laste in je profiel.` : 'Je hebt geen kinderen ten laste in je profiel, dus deze bedragen tellen niet mee in je loon.')
      + kidTables.map(([k, period]) => `<div><h3>${period}</h3>${table('kid-table', [['Kinderen', ''], ...KID_COLS.map(t => [t])], L[k].map((r, i) => `<tr${mine(kids && i === Math.min(kids, 9) - 1)}><th scope="row">${i < 8 ? i + 1 : 'Per extra'}</th>${r.map((v, j) => `<td class="num">${j < 2 || i < 5 ? cell(`${k}_${i}_${j}`, v, `${i < 8 ? `${i + 1} kinderen` : 'Per extra kind'}, ${KID_COLS[j]}`, whole) : ''}</td>`).join('')}</tr>`).join(''))}
        ${edit ? `<div class="fields tight"><label><span>Extra voor een alleenstaande ouder (€)</span>${input(k === 'kids' ? 'lim_single' : 'lim_single2', k === 'kids' ? L.single : L.single2, 'Extra voor een alleenstaande ouder')}</label></div>` : `<p class="note">Extra voor een alleenstaande ouder: <b>${whole(k === 'kids' ? L.single : L.single2)}</b> per jaar</p>`}</div>`).join(''));

    const last = data.years[selectedYear - 1]?.months[11].pay.gross, next = last && indexed(last, L.index, selectedYear), done = next && yr().months.every(m => m.pay.gross === next);
    const showIndex = selectedYear > 2026, official = YEAR_LIMITS[selectedYear];
    $('rateState').className = `status ${L.checked ? 'good' : 'warn'}`;
    $('rateState').textContent = L.checked ? 'Bevestigd' : 'Nog te controleren';
    $('rateStatus').innerHTML = `<p class="note">${L.checked ? (official ? `Officiële bedragen: ${official.source}. De bijzondere bijdrage volgt de RSZ-schalen van 2026.` : 'Je hebt deze waarden als juist gemarkeerd.') : `Hieronder staan nog waarden van een ander jaar. Neem de bedragen over uit de <a href="https://financien.belgium.be/nl/experten_partners/sociale-secretariaten-andere-dienstenbedrijven/bedrijfsvoorheffing/berekening" target="_blank" rel="noopener">sleutelformule ${selectedYear} van de FOD Financiën</a>: de 3 schijfgrenzen, beroepskosten, belastingvrije som, huwelijksquotiënt en de tabel voor vakantiegeld en premies.`}</p>
      ${L.checked && rateEdit ? `<label class="check"><input type="checkbox" id="limitsChecked" checked>Tarieven ${selectedYear} zijn gecontroleerd</label>` : ''}`;
    $('rateEditBtn').className = `btn ${L.checked && !rateEdit ? 'soft' : 'primary'}`;
    $('rateEditBtn').textContent = !L.checked ? 'Bevestigen' : rateEdit ? 'Klaar' : 'Bewerken';
    $('yearPrep').innerHTML = showIndex ? `<h3>Loonindex PC 200 op 1 januari ${selectedYear}</h3>
        <p class="note">${selectedYear === 2027 ? 'Officieel 4,35%. De eerste 2% telt niet voor het deel van je loon boven € 4.000 (centenindex, voltijds).' : 'Vul het percentage in zodra het bekend is.'}</p>
        <div class="fields tight"><label><span>Index (%)</span>${input('lim_index', L.index, 'Index in procent')}</label>
          ${last ? `<button type="button" class="btn ${done ? 'plain' : 'primary'}" id="applyIndex" ${done ? 'disabled' : ''}>${done ? 'Toegepast' : 'Pas toe op alle maanden'}</button>` : ''}</div>
        <p class="note index-line">${last ? `December ${selectedYear - 1}: ${euro(last)} bruto. Na index: <b>${euro(next)}</b>.` : `Voeg ${selectedYear - 1} toe om het loon automatisch te indexeren.`}</p>` : '';
    $('limitCards').innerHTML = tax + extra + bbsz + kidCards;

    $('limitCards').querySelectorAll('details').forEach(d => { d.ontoggle = () => rateOpen[d.open ? 'add' : 'delete'](d.dataset.rate); });
    const confirm = on => { L.checked = on; rateEdit = false; };
    $('rateEditBtn').onclick = () => {
      if (L.checked) { rateEdit = !rateEdit; return renderAll(); }
      confirm(true);
      save(`Tarieven ${selectedYear}`, 'Bevestigd', { undo: () => { confirm(false); renderAll(); } });
    };
    if ($('limitsChecked')) $('limitsChecked').onchange = () => { confirm(false); save(`Tarieven ${selectedYear}`, 'Nog te controleren'); };
    if (showIndex && last) $('applyIndex').onclick = () => { yr().months.forEach(m => { m.pay.gross = next; }); save(`Brutoloon ${selectedYear}`, `${euro(next)} in alle maanden`); };
    // Alleen de velden die nu op het scherm staan
    const bind = (id, put) => { const el = $(id); if (el) bindCommitInput(el, v => { put(v); save(el.getAttribute('aria-label'), `${v.toLocaleString('nl-BE')} in de tarieven van ${selectedYear}`); }); };
    if (edit) $('limVrijFrom').onchange = e => { L.vrijFrom = Number(e.target.value); save('Bedragen in de loop van het jaar', L.vrijFrom < 12 ? `Wijzigen vanaf ${lower(L.vrijFrom)} ${selectedYear}` : `Geen wijziging in ${selectedYear}`); };
    [...TAX_KEYS, 'vrij', 'vrij2', 'hq', 'hq2', 'single', 'single2', 'commute', 'index'].forEach(k => bind('lim_' + k, v => { L[k] = v; }));
    const bindRows = (prefix, rows) => rows.forEach((r, i) => r.forEach((_, j) => bind(`${prefix}_${i}_${j}`, v => { r[j] = v; })));
    bindRows('ex', L.extra);
    kidTables.forEach(([k]) => bindRows(k, L[k]));
    Object.entries(L.bbsz).forEach(([h, rows]) => bindRows('bb_' + h, rows));
  }
  // Categorieën: de lijst links, de namen van de open categorie rechts
  let catOpen = '';
  function renderCats() {
    if (!CATS.includes(catOpen)) catOpen = CATS[0];
    const namesOf = cat => data.catalog.map((c, idx) => ({ ...c, idx })).filter(c => categoryOf(c.name) === cat).sort((a, b) => a.name.localeCompare(b.name));
    const n = CATS.indexOf(catOpen), names = namesOf(catOpen);
    $('catNav').innerHTML = CATS.map((cat, i) => `<button type="button" class="${i === n ? 'on' : ''}" aria-pressed="${i === n}" data-cat="${i}" style="--c:${catColor(cat)}"><span class="cat-icon">${iconSvg(iconOf(cat))}</span><b>${esc(cat)}</b><small>${namesOf(cat).length}</small></button>`).join('');
    $('catDetail').innerHTML = `<header style="--c:${catColor(catOpen)}"><button type="button" class="cat-icon" data-cat-icon="${n}" title="Icoon kiezen" aria-label="Icoon kiezen voor ${esc(catOpen)}" aria-haspopup="listbox" aria-expanded="false">${iconSvg(iconOf(catOpen))}</button><input class="cat-title" data-cat-name="${n}" value="${esc(catOpen)}" aria-label="Naam categorie" ${catOpen === 'Overig' || catOpen === 'Sparen' ? 'readonly' : ''}></header>
      <ul>${names.map(c => `<li draggable="true" data-drag-idx="${c.idx}"><span class="grip" aria-hidden="true">⠿</span><span class="name">${esc(c.name)}</span>${iconBtn('rename-idx', c.idx, 'Hernoemen', 'edit')}${iconBtn('remove-name-idx', c.idx, 'Verwijderen', 'trash', 'del')}</li>`).join('') || '<li class="empty">Nog geen namen in deze categorie.</li>'}</ul>`;
    $('newExpenseNameInput').placeholder = `Nieuwe naam in ${catOpen}`;
    $('newExpenseNameInput').setAttribute('aria-label', `Nieuwe naam in ${catOpen}`);
  }
  function renderSettings() {
    const years = allYears(), next = years[years.length - 1] + 1, { marital, dependents: kids } = data.law;
    const choose = (id, value) => pick($(id), b => b.dataset.v === String(value));
    choose('settingTheme', data.theme);
    choose('settingUpcomingFilter', data.upcomingFilter);
    choose('settingSalaryPayout', data.salaryPayout === 'first' ? 'first' : 'day');
    $('settingAccent').value = data.accent;
    document.querySelectorAll('button.swatch').forEach(b => b.classList.toggle('active', b.dataset.accent === data.accent.toLowerCase()));
    $('settingSalaryDay').value = data.salaryDay;
    $('salaryDayWrap').classList.toggle('hidden', data.salaryPayout === 'first');
    $('settingMarital').value = marital;
    $('settingDependents').value = kids;
    $('settingHolidayCap').value = fmt(yr().vacation.cap, 0);
    $('holidayCapLabel').textContent = `Vakantieplafond ${selectedYear}`;
    $('januaryPayWrap').classList.toggle('hidden', !!data.years[selectedYear - 1]);
    $('januaryPayLabel').textContent = `Loon ontvangen in januari ${selectedYear} (€)`;
    $('januaryPayNote').textContent = `Het loon van december ${selectedYear - 1}`;
    $('settingJanuaryPay').value = yr().januaryPay === null ? '' : fmt(yr().januaryPay);
    [['settingEcoMonth', 'ecocheques'], ['settingPremiumMonth', 'premium']].forEach(([id, k]) => { $(id).innerHTML = MONTHS.map((n, i) => `<option value="${i}" ${i === data.bonusMonths[k] ? 'selected' : ''}>${n}</option>`).join(''); });

    $('yearList').innerHTML = years.map(y => {
      const count = data.years[y].expenses.flat().length, ok = data.years[y].limits.checked;
      return `<div class="year-row"><b>${y}</b><div>${y === new Date().getFullYear() ? 'Dit jaar, ' : ''}${count} ${count === 1 ? 'transactie' : 'transacties'}<small class="status ${ok ? 'good' : 'warn'}">${ok ? 'Tarieven bevestigd' : 'Tarieven nog te controleren'}</small></div>
        <div class="actions"><button type="button" class="btn plain" data-copy-year="${y}" title="Kopieert ${y} met alle transacties">Dupliceer naar ${next}</button><button type="button" class="icon-btn del" data-del-year="${y}" title="Verwijder ${y}" aria-label="Verwijder ${y}" ${years.length > 1 ? '' : 'disabled'}>${ICONS.trash}</button></div></div>`;
    }).join('');
    $('addYearBtn').textContent = `+ ${next} toevoegen`;
    $('limitYear').innerHTML = years.map(y => `<button type="button" data-v="${y}">${y}</button>`).join('');
    choose('limitYear', selectedYear);

    // Wat er nu ingesteld is, onder elke naam in het menu
    const color = document.querySelector('button.swatch.active')?.title.toLowerCase() || 'eigen kleur', open = years.filter(y => !data.years[y].limits.checked);
    const sub = (tab, text) => { document.querySelector(`[data-subtab="${tab}"] small`).textContent = text; };
    sub('defaults', `${data.theme === 'dark' ? 'Donker' : 'Licht'}, ${color}`);
    sub('expenseNames', `${CATS.length} categorieën, ${data.catalog.length} namen`);
    sub('belgianLaw', `${marital === 'single' ? 'Alleenstaand' : 'Met partner'}, ${kids || 'geen'} ${kids === 1 ? 'kind' : 'kinderen'}`);
    sub('years', years.length > 2 ? `${years[0]} tot ${next - 1}` : years.join(' en '));
    sub('limits', open.length > 1 ? `${open.length} jaren nog te controleren` : open.length ? `${open[0]} nog te controleren` : 'Alles bevestigd');
    document.querySelector('[data-subtab="limits"] small').classList.toggle('warn', open.length > 0);
    renderCats();
    renderLimits();
  }
  function applyTheme() {
    document.body.classList.toggle('dark', data.theme === 'dark');
    const accent = [1, 3, 5].map(i => parseInt(data.accent.slice(i, i + 2), 16));
    // Donkere tekst op een lichte accentkleur, anders wit
    const textOn = ([r, g, b]) => r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#10211f' : '#fff', onAccent = textOn(accent);
    // In het donkere thema wordt een te donkere accentkleur lichter, tot ze genoeg opvalt (contrast 3) tegen de achtergrond
    const light = c => c.map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
    let shown = accent;
    if (data.theme === 'dark') for (let mix = 0; mix < 1 && (light(shown) + .05) / (light([35, 39, 50]) + .05) < 3; mix += .02) shown = accent.map(v => Math.round(v + (255 - v) * mix));
    document.documentElement.style.setProperty('--green', `rgb(${shown.join()})`);
    document.documentElement.style.setProperty('--on-green', textOn(shown));
    // Tabicoon: het logo op een vlak in de accentkleur (zelfde vorm als icons/favicon.svg)
    const shape = [...document.querySelectorAll('.logo path')].map(p => p.getAttribute('d')).join('');
    $('favicon').href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="${data.accent}" d="M0 0H64V64H0Z"/><path fill="${onAccent}" transform="translate(6.16 7.68) scale(.76)" d="${shape}"/></svg>`);
    $('themeToggleLabel').textContent = data.theme === 'dark' ? 'Licht' : 'Donker';
  }

  /* ---------- Alles tekenen ---------- */
  function syncCats() {
    data.catList ||= [...DEFAULT_CATS];
    if (!data.catList.includes('Sparen')) data.catList.splice(data.catList.indexOf('Overig'), 0, 'Sparen');
    CATS.splice(0, CATS.length, ...data.catList);
  }
  function renderMonthStrip() {
    const strip = $('monthStrip');
    const extra = document.querySelector('.navbtn.active').dataset.tab === 'payroll' ? bonusMonths() : []; // stip bij een maand met vakantiegeld of een premie
    strip.innerHTML = MONTHS_SHORT.map((m, i) => `<button type="button" data-month="${i}" class="${i === selectedMonth ? 'on' : ''}${extra.includes(i) ? ' has' : ''}" aria-pressed="${i === selectedMonth}" aria-label="${MONTHS[i]}">${m}</button>`).join('');
    // Houd de gekozen maand in beeld op een smal scherm
    const on = strip.children[selectedMonth];
    strip.scrollLeft = on.offsetLeft - strip.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
  }
  // Vorig en volgend jaar; een jaar toevoegen kan alleen in Instellingen
  function renderYearControl() {
    const [before, after] = yearsAround(), arrow = (id, year, none) => { const text = year ? `Naar ${year}` : none; $(id).disabled = !year; $(id).title = text; $(id).setAttribute('aria-label', text); };
    $('yearBtn').textContent = selectedYear;
    $('yearBtn').setAttribute('aria-label', `Jaar ${selectedYear}, kies een ander jaar`);
    arrow('prevYear', before, 'Geen vroeger jaar');
    arrow('nextYear', after, 'Geen later jaar');
  }
  // Knoppen en velden worden vervangen bij het tekenen: zet de focus terug op hetzelfde element
  function keepFocus(draw) {
    const el = document.activeElement, select = el?.matches('.select-trigger') && el.previousElementSibling;
    const attr = el && [...el.attributes].find(a => a.name.startsWith('data-'));
    const id = select ? select.id : el?.id, target = id ? '#' + CSS.escape(id) : attr ? `[${attr.name}="${CSS.escape(attr.value)}"]` : '';
    draw();
    if (!target || el.isConnected) return;
    const found = document.querySelector(target);
    (select ? found?.nextElementSibling : found)?.focus({ preventScroll: true });
  }
  const renderAll = () => keepFocus(drawAll);
  function drawAll() {
    syncCats();
    closeMenu();
    applyTheme();
    renderOverview();
    renderUpcoming();
    renderCalendar();
    renderPayroll();
    renderExpenses();
    renderSavings();
    renderSettings();
    enhanceSelects();
    renderMonthStrip();
    renderYearControl();
    persist();
    keepView();
  }
  function switchTab(tab) {
    document.querySelectorAll('.tabpanel').forEach(p => p.classList.toggle('hidden', p.id !== tab + 'Panel'));
    document.querySelectorAll('.navbtn[data-tab]').forEach(b => { b.classList.toggle('active', b.dataset.tab === tab); b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'); });
    $('yearControl').classList.toggle('hidden', tab === 'settings');
    $('monthStrip').classList.toggle('hidden', ['overview', 'savings', 'settings'].includes(tab));
    $('pageTitle').textContent = PAGES[tab];
    renderAll();
  }

  /* ---------- Bestand laden en opslaan ---------- */
  let fileHandle = null, savedAt = '', lastStored = null, storageOk = true, busy = false, loadArmed = 0;
  let syncing = false; // een wijziging uit een ander tabblad overnemen zonder ze terug te schrijven
  // Compact bestandsformaat (format 2): geen standaardwaarden, maanden als verschil met de vorige maand, tarieven als verschil met de officiële bedragen.
  // Oudere bestanden blijven laden; ontbrekende waarden vult sanitize() aan.
  const ZERO_MONTH = { pay: { gross: 0, phoneEnabled: true, phone: 0, carVaaEnabled: true, carVaa: 0, taxFreeBase: 0 }, activity: { otType: 'gross', otHours: 0, abroadDays: 0, officeDays: 0, holidayHours: 0, km: 0 }, settings: { kmComp: 0, abroadDay: 0, homeOfficeMonth: 0 } };
  const MONTH_PARTS = Object.keys(ZERO_MONTH);
  function packMonths(months) {
    let prev = ZERO_MONTH;
    const out = months.map(m => {
      const o = {};
      MONTH_PARTS.forEach(part => {
        const d = {};
        Object.keys(m[part]).forEach(k => { if (m[part][k] !== prev[part][k]) d[k] = m[part][k]; });
        if (Object.keys(d).length) o[part] = d;
      });
      prev = m;
      return o;
    });
    while (out.length && !Object.keys(out[out.length - 1]).length) out.pop();
    return out;
  }
  function unpackMonths(list) {
    let prev = ZERO_MONTH;
    return Array.from({ length: 12 }, (_, i) => {
      const m = {};
      MONTH_PARTS.forEach(part => { m[part] = { ...prev[part], ...(list[i]?.[part] || {}) }; });
      prev = m;
      return m;
    });
  }
  function packLimits(L, year) {
    const def = makeLimits(null, null, year), out = {}, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    Object.keys(L).forEach(k => {
      if (k !== 'bbsz') { if (!same(L[k], def[k])) out[k] = L[k]; return; }
      const b = {};
      Object.keys(L.bbsz).forEach(h => { if (!same(L.bbsz[h], def.bbsz[h])) b[h] = L.bbsz[h]; });
      if (Object.keys(b).length) out.bbsz = b;
    });
    return out;
  }
  function packYear(y) {
    const out = { months: packMonths(y.months) };
    const expenses = y.expenses.map((list, i) => list.map(e => {
      const o = { id: e.id, name: e.name, amount: e.amount };
      if (e.freq !== 'monthly') o.freq = e.freq;
      if (e.dueDay !== 15) o.dueDay = e.dueDay;
      if (e.every) o.every = true;
      if (e.paid) { o.paid = true; if (e.paidOn !== isoDate(y.year, i, e.dueDay)) o.paidOn = e.paidOn; }
      return o;
    }));
    if (expenses.some(l => l.length)) out.expenses = expenses;
    if (y.abroad.some(l => l.length)) out.abroad = y.abroad;
    if (y.vacation.cap !== 152) out.vacation = { cap: y.vacation.cap };
    if (y.januaryPay !== null) out.januaryPay = y.januaryPay;
    if (y.bonuses.holidayMonths !== 12 || y.bonuses.bonus13Months !== 12 || y.bonuses.bonus13Cut !== null || Object.keys(BONUS_AMOUNTS).some(k => y.bonuses[k] !== BONUS_AMOUNTS[k])) out.bonuses = y.bonuses;
    const limits = packLimits(y.limits, y.year);
    if (Object.keys(limits).length) out.limits = limits;
    return out;
  }
  function pack(d) {
    const years = {};
    Object.entries(d.years).forEach(([k, y]) => { years[k] = packYear(y); });
    const out = { format: 2, theme: d.theme, accent: d.accent, salaryDay: d.salaryDay, salaryPayout: d.salaryPayout, upcomingFilter: d.upcomingFilter, law: d.law, bonusMonths: d.bonusMonths, catalog: d.catalog, catList: d.catList, years };
    if (Object.keys(d.catIcons).length) out.catIcons = d.catIcons;
    if (d.goals.length) out.goals = d.goals.map(g => {
      const o = { id: g.id, name: g.name, target: g.target };
      if (g.start) o.start = g.start;
      if (g.from) o.from = g.from;
      if (g.date) o.date = g.date;
      if (g.monthly) o.monthly = g.monthly;
      if (g.skip?.length) o.skip = g.skip;
      if (g.tx !== 'Sparen - ' + g.name) o.tx = g.tx;
      return o;
    });
    return out;
  }
  const serialize = () => JSON.stringify(pack(data));
  const JSON_TYPES = [{ description: 'JSON', accept: { 'application/json': ['.json'] } }];
  const clock = () => new Date().toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' });
  // Bewaart de gegevens automatisch in deze browser, na elke wijziging
  function persist() {
    const el = $('fileStatus'), json = serialize();
    if (syncing) lastStored = json;
    if (json !== lastStored) {
      try { localStorage.setItem(STORE_KEY, json); lastStored = json; savedAt = clock(); storageOk = true; }
      catch { storageOk = false; }
    }
    el.classList.toggle('dirty', !storageOk);
    el.title = el.textContent = storageOk ? 'Automatisch bewaard in deze browser' : 'Niet bewaard: de browser blokkeert opslag. Maak een back-up via Instellingen.';
    $('savedAt').textContent = storageOk && savedAt ? `Laatste wijziging om ${savedAt}` : '';
  }
  function applyData(parsed) {
    const isObject = v => v && typeof v === 'object' && !Array.isArray(v);
    if (!isObject(parsed) || !isObject(parsed.years) || !Object.keys(parsed.years).length) throw new Error('geen Finora-bestand');
    if (parsed.format === 2) Object.values(parsed.years).forEach(y => { if (isObject(y)) y.months = unpackMonths(Array.isArray(y.months) ? y.months : []); });
    const previous = data;
    try {
      data = sanitize(normalize(Object.assign(defaultData(), parsed, parsed.catalog ? {} : { catalog: null }), parsed));
      const years = Object.keys(data.years).map(Number), now = new Date().getFullYear();
      selectedYear = years.includes(now) ? now : Math.max(...years);
      if (!$('goalModal').classList.contains('hidden')) closeModals();
      renderAll();
      $('toastStack').querySelectorAll('button').forEach(b => b.remove()); // ongedaan maken werkt alleen op de vorige gegevens
    } catch (err) { data = previous; renderAll(); throw err; }
  }
  async function readFile(file, handle) {
    try {
      applyData(JSON.parse(await file.text()));
      fileHandle = handle;
      showToast('Back-up geladen', file.name);
      syncGoals();
    } catch {
      warn('Bestand niet geladen', 'Het is beschadigd of geen Finora-bestand. Er is niets gewijzigd.');
    }
  }
  async function loadFile() {
    if (busy) return;
    if (Date.now() - loadArmed > 5000) {
      loadArmed = Date.now();
      warn('Dit vervangt al je gegevens', 'Klik nogmaals op Back-up laden om door te gaan.');
      return;
    }
    loadArmed = 0;
    if (!window.showOpenFilePicker) return $('importJsonFile').click();
    busy = true;
    try {
      const [handle] = await window.showOpenFilePicker({ types: JSON_TYPES, multiple: false });
      await readFile(await handle.getFile(), handle);
    } catch (err) {
      if (err.name !== 'AbortError') $('importJsonFile').click(); // geblokkeerd, bv. in een iframe
    } finally { busy = false; }
  }
  function stampedName() {
    const d = new Date(), two = n => String(n).padStart(2, '0');
    return `Finora_${two(d.getFullYear() % 100)}${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.json`;
  }
  function downloadFile() {
    const text = serialize(), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = stampedName();
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Back-up gedownload', a.download);
  }
  async function saveFile() {
    if (busy) return;
    busy = true;
    let writable;
    try {
      if (!window.showSaveFilePicker) return downloadFile();
      // Elke keer een nieuw bestand met datum en tijd; vorige versies blijven bestaan
      try {
        fileHandle = await window.showSaveFilePicker({ suggestedName: stampedName(), types: JSON_TYPES, ...(fileHandle ? { startIn: fileHandle } : {}) });
      } catch (err) { if (err.name !== 'AbortError') downloadFile(); return; }
      const text = serialize();
      writable = await fileHandle.createWritable();
      await writable.write(text);
      await writable.close();
      showToast('Back-up opgeslagen', fileHandle.name);
    } catch (err) {
      writable?.abort?.().catch(() => {});
      if (err.name !== 'AbortError') warn('Back-up niet opgeslagen', 'Controleer de toestemming en probeer opnieuw.');
    } finally { busy = false; }
  }

  /* ---------- Bediening ---------- */
  const setYear = year => { selectedYear = Number(year); renderAll(); };
  $('limitYear').onclick = e => { if (e.target.dataset.v) setYear(e.target.dataset.v); };
  ['prevYear', 'nextYear'].forEach((id, i) => { $(id).onclick = () => { setYear(yearsAround()[i]); if ($(id).disabled) $('yearBtn').focus(); }; });
  $('yearBtn').onclick = () => {
    if (openMenu?.trigger === $('yearBtn')) return closeMenu();
    showMenu($('yearBtn'), allYears().reverse().map(y => ({ value: y, text: y, selected: y === selectedYear })), setYear, { anchor: $('yearControl') });
  };
  document.querySelectorAll('.navbtn[data-tab]').forEach(b => b.onclick = () => switchTab(b.dataset.tab));
  $('themeToggle').onclick = () => { data.theme = data.theme === 'dark' ? 'light' : 'dark'; save('Thema', data.theme === 'dark' ? 'Donker' : 'Licht'); };
  $('monthStrip').onclick = e => { if (e.target.dataset.month) { selectedMonth = Number(e.target.dataset.month); renderAll(); } };

  // Open en dicht onthouden, zodat het zo blijft na een wijziging of in een andere maand
  $('salaryRows').addEventListener('toggle', e => {
    openLines[e.target.open ? 'add' : 'delete'](e.target.firstElementChild.dataset.payLine);
    showPayAll();
  }, true);
  $('payAllBtn').onclick = () => {
    const all = payLines(), open = !all.every(l => openLines.has(l.dataset.payLine));
    all.forEach(l => { l.parentElement.open = open; openLines[open ? 'add' : 'delete'](l.dataset.payLine); });
    showPayAll();
  };
  // Het veld ernaast mag niet eerst zelf bewaren: dan wordt de knop vervangen voor de klik er is
  $('activityInputs').onmousedown = e => { if (e.target.closest('[data-step]')) e.preventDefault(); };
  $('activityInputs').onclick = e => {
    const btn = e.target.closest('[data-step]');
    if (!btn) return;
    const [k, by] = btn.dataset.step.split(':'), el = $('act_' + k), v = Math.max(0, round2((validInput(el.value) ? parseNum(el.value) : 0) + Number(by)));
    el.value = el.defaultValue = fmt(v, 0);
    saveActivity(k, v);
  };
  $('rateWarningBtn').onclick = () => { switchTab('settings'); document.querySelector('[data-subtab="limits"]').click(); };
  $('viewAllTransactionsBtn').onclick = () => {
    const at = upcomingMonth();
    if (data.upcomingFilter === 'month' && data.years[at.year]) { selectedYear = at.year; selectedMonth = at.month; }
    switchTab('expenses');
  };
  $('yearBar').onclick = () => { wholeYear = !wholeYear; renderAll(); };
  $('monthBar').onclick = e => {
    const card = e.target.closest('[data-pick-month]');
    if (!card) return;
    selectedMonth = Number(card.dataset.pickMonth);
    wholeYear = false;
    calDay = 0;
    renderAll();
    // Op een smal scherm staat de maand onder de balk, buiten beeld
    if ($('monthView').getBoundingClientRect().top > innerHeight * .7) $('monthView').scrollIntoView({ behavior: 'smooth' });
  };
  $('monthTxBtn').onclick = () => switchTab('expenses');
  // Het loon van een maand is dat van de maand ervoor
  const openPay = () => { if (!selectedMonth) selectedYear--; selectedMonth = (selectedMonth + 11) % 12; switchTab('payroll'); };
  const openJanuaryPay = () => { switchTab('settings'); document.querySelector('[data-subtab="belgianLaw"]').click(); $('settingJanuaryPay').focus(); };
  $('monthFlow').onclick = $('yearStats').onclick = e => { if (e.target.closest('[data-open-pay]')) openPay(); else if (e.target.closest('[data-january-pay]')) openJanuaryPay(); };
  $('calendarGrid').onclick = e => { const btn = e.target.closest('[data-cal-day]'); if (btn) { calDay = Number(btn.dataset.calDay); keepFocus(renderCalendar); } };
  // Betaald aan of uit, vandaag als betaaldatum
  const togglePaid = (item, before) => {
    item.paid = !item.paid;
    item.paidOn = item.paid ? todayIso() : null;
    before?.(item);
    save(item.name, `${item.paid ? 'Betaald' : 'Weer te betalen'}, ${euro(item.amount)}`);
  };
  $('calDayInfo').onclick = e => {
    if (e.target.closest('[data-cal-abroad]')) return toggleAbroad();
    const btn = e.target.closest('[data-day-paid]');
    if (!btn) return;
    // Een betaalde transactie staat op de dag van betaling: de kalender gaat mee
    togglePaid(yr().expenses[selectedMonth].find(x => x.id === btn.dataset.dayPaid), item => { calDay = calendarDay(item, selectedYear, selectedMonth); });
  };
  $('monthTx').onclick = $('upcomingList').onclick = e => {
    const btn = e.target.closest('[data-pay]');
    if (!btn) return;
    const [year, month, ...id] = btn.dataset.pay.split(':');
    togglePaid(data.years[year].expenses[month].find(x => x.id === id.join(':')));
  };

  $('newPaymentBtn').onclick = () => openExpenseModal();
  $('expenseNamesList').onclick = e => {
    const chip = e.target.closest('[data-suggestion-name]');
    if (chip) addSuggestion(chip.dataset.suggestionName);
  };
  $('expenseNamesList').addEventListener('dragstart', e => {
    const chip = e.target.closest('[data-suggestion-name]');
    if (chip) e.dataTransfer.setData('text/plain', chip.dataset.suggestionName);
  });
  const dueCard = $('dueCard');
  dueCard.addEventListener('dragover', e => { e.preventDefault(); dueCard.classList.add('drag-over'); });
  dueCard.addEventListener('dragleave', e => { if (!dueCard.contains(e.relatedTarget)) dueCard.classList.remove('drag-over'); });
  dueCard.addEventListener('drop', e => {
    e.preventDefault();
    dueCard.classList.remove('drag-over');
    const name = e.dataTransfer.getData('text/plain');
    if (findName(name)) addSuggestion(name);
  });
  // Muisknop ingedrukt: een open veld bewaart pas als de klik er is, zodat die klik niet verloren gaat
  let pressing = false;
  let closedCell = false; // deze klik sloot een open veld of lijst en doet dan verder niets op de rij
  const release = () => { pressing = false; if (cellEdit && !document.activeElement?.matches('.tl-edit')) { cellEdit.close(true); closedCell = true; } };
  document.addEventListener('mousedown', () => { pressing = true; closedCell = false; }, true);
  document.addEventListener('mouseup', () => setTimeout(release), true);
  document.addEventListener('click', release, true);
  $('txList').onclick = e => {
    const btn = e.target.closest('button');
    if (!btn) {
      // De rij zelf opent het venster met alles van de transactie
      const id = e.target.closest('.tl-row')?.dataset.id;
      if (!id || closedCell || openMenu || e.target.closest('input')) return;
      const exp = yr().expenses[selectedMonth].find(x => x.id === id);
      return void (exp && openExpenseModal(exp));
    }
    const { delExp, cell } = btn.dataset;
    if (cell) {
      if (btn.isConnected) return editCell(btn);
      // De klik bewaarde net een ander veld: de rijen zijn opnieuw getekend
      return void setTimeout(() => { const now = cellOf(cell); if (now) editCell(now); });
    }
    const list = yr().expenses[selectedMonth], item = list.find(x => x.id === (btn.dataset.togglePaid || delExp));
    if (!item) return;
    if (!delExp) return togglePaid(item);
    const at = list.indexOf(item), year = selectedYear, month = selectedMonth, goal = plannedGoal(item.name);
    if (goal) {
      const undo = [];
      dropDeposits([{ list, e: item }], undo);
      skipMonths(goal, [year * 12 + month], undo);
      save(item.name, `Overgeslagen in ${lower(month)} ${year}, verdeeld over de volgende maanden`, { type: 'del', undo: undoAll(undo) });
      return;
    }
    list.splice(at, 1);
    save(item.name, `Verwijderd uit ${lower(month)} ${year}`, { type: 'del', undo: () => { data.years[year]?.expenses[month].splice(at, 0, item); renderAll(); } });
  };
  $('txStatus').onclick = e => {
    if (!e.target.dataset.status) return;
    pick($('txStatus'), b => b === e.target);
    renderExpenses();
  };
  $('expenseFreq').innerHTML = Object.entries(FREQ_LABELS).map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  $('expenseMonth').innerHTML = MONTHS.map((m, i) => `<option value="${i}">${m}</option>`).join('');
  $('expenseFreq').onchange = fillScope;
  $('expensePaid').onchange = e => { if (e.target.checked && !$('expensePaidOn').value) $('expensePaidOn').value = todayIso(); };
  $('expenseForm').addEventListener('change', showScope);
  $('expenseForm').addEventListener('input', showScope);
  $('expenseName').onchange = e => { $('expenseCat').value = categoryOf(e.target.value); enhanceSelects(); };
  $('expenseName').oninput = e => { if (key(e.target.value)) showNames(e.target.value, false); else closeMenu(); };
  $('expenseName').onkeydown = e => {
    if (e.key === 'Tab') closeMenu();
    if (e.key !== 'ArrowDown') return;
    e.preventDefault();
    if (openMenu) focusMenu(); else showNames('', true);
  };
  $('expenseNameBtn').onclick = () => { if (openMenu?.trigger === $('expenseName')) closeMenu(true); else showNames('', true); };
  $('expenseForm').onsubmit = e => {
    e.preventDefault();
    const form = readExpense(), { old, entry, month } = form, name = entry.name, list = yr().expenses[selectedMonth], target = yr().expenses[month];
    if (!name) return warn('Vul een naam in');
    if (!validInput($('expenseAmount').value)) return warnNumber($('expenseAmount').value);
    if (editedId && !old) { closeModals(); return warn(name, 'Deze transactie is intussen verwijderd in een ander tabblad'); }
    const plan = repeatPlan(form), undo = [], catalog = structuredClone(data.catalog);
    undo.push(() => { data.catalog = catalog; });
    if (old && target === list) plan.change.unshift([old, entry]);
    else { if (old) plan.remove.unshift([list, old]); plan.add.unshift([target, entry]); }
    runPlan(plan, undo);
    setCategory(name, $('expenseCat').value);
    closeModals();
    const count = planSize(plan), wide = count > 1 || plan.remove.length;
    save(name, `${old ? 'Bijgewerkt' : 'Toegevoegd'}${count > 1 ? `, ${count} transacties` : ` in ${lower(month)} ${selectedYear}`}`, { undo: wide && undoAll(undo) })
      || showToast(name, 'Niets gewijzigd', { type: 'info' });
  };

  $('goalForm').onsubmit = e => {
    e.preventDefault();
    const wrong = ['gTarget', 'gStart', 'gMonthly'].map(id => $(id).value).find(v => !validInput(v));
    if (wrong !== undefined) return warnNumber(wrong);
    const values = readGoal(), { name, target, tx } = values;
    if (!name || target <= 0 || data.goals.some(g => g.id !== goalEdit && key(g.name) === key(name))) return warn('Kies een unieke naam en een doelbedrag');
    if (wrongMonths(values)) return warn('Kies een latere streefmaand', 'De startmaand ligt erna');
    const old = data.goals.find(g => g.id === goalEdit), goal = old || { id: 'g' + Date.now() }, before = { ...goal }, catalog = structuredClone(data.catalog);
    const undo = [() => { data.catalog = catalog; }];
    if (old && key(tx) !== key(old.tx)) {
      deposits(old.tx).forEach(({ e: x }) => { const was = x.name; x.name = tx; undo.push(() => { x.name = was; }); });
      data.catalog = data.catalog.filter(c => key(c.name) !== key(old.tx));
      setCategory(tx, 'Sparen');
    }
    Object.assign(goal, values);
    if (old) undo.push(() => { Object.keys(goal).forEach(k => delete goal[k]); Object.assign(goal, before); });
    else { data.goals.push(goal); undo.push(() => { data.goals = data.goals.filter(g => g !== goal); }); }
    // Zelf aangepaste stortingen blijven staan zolang het bedrag en de datum niet wijzigen
    const again = !old || ['target', 'start', 'from', 'date', 'monthly'].some(k => (before[k] || '') !== (values[k] || '')) || !deposits(tx).some(d => !d.e.paid);
    if (again) replan(goal, undo);
    const count = deposits(tx).filter(d => !d.e.paid).length;
    closeModals();
    save(name, `${old ? 'Spaardoel bijgewerkt' : 'Spaardoel toegevoegd'}, ${count ? `${countText(count)} gepland` : 'nog geen stortingen gepland'}`, { undo: undoAll(undo) });
  };
  $('goalForm').addEventListener('input', showGoalPlan);
  $('goalForm').addEventListener('change', showGoalPlan);
  // Een doel verwijderen met zijn geplande stortingen, en als dat gekozen is ook de betaalde
  let goalToDelete = null;
  function deleteGoal(g, withPaid) {
    const catalog = structuredClone(data.catalog), at = data.goals.indexOf(g), undo = [() => { data.catalog = catalog; }], items = deposits(g.tx).filter(d => withPaid || !d.e.paid);
    dropDeposits(items, undo);
    data.goals.splice(at, 1);
    undo.push(() => data.goals.splice(at, 0, g));
    if (!deposits(g.tx).length) data.catalog = data.catalog.filter(c => key(c.name) !== key(g.tx));
    save(g.name, `Spaardoel verwijderd${items.length ? `, met ${countText(items.length)}` : ''}`, { type: 'del', undo: undoAll(undo) });
  }
  $('goalDelete').onclick = () => {
    const g = data.goals.find(x => x.id === goalEdit), paid = g ? deposits(g.tx).filter(d => d.e.paid) : [];
    closeModals();
    if (!g) return;
    if (!paid.length) return deleteGoal(g);
    goalToDelete = g.id;
    $('deleteGoalText').textContent = `${g.name} heeft ${paid.length} betaalde ${paid.length === 1 ? 'storting' : 'stortingen'}, samen ${euro(total(paid.map(d => d.e)))}. Wil je die ook uit Transacties en Jaaroverzicht halen? Geplande stortingen verdwijnen altijd.`;
    openModal('deleteGoalModal');
  };
  const confirmGoal = withPaid => () => { const g = data.goals.find(x => x.id === goalToDelete); closeModals(); if (g) deleteGoal(g, withPaid); };
  $('deleteGoalAll').onclick = confirmGoal(true);
  $('deleteGoalKeep').onclick = confirmGoal(false);
  $('goalList').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const { dep, plan, goal, gnew, cell } = b.dataset;
    if (gnew) return openGoalForm(null);
    if (cell) {
      const [id, at] = cell.split('|');
      depAt = depAt?.id === id && depAt.at === Number(at) ? null : { id, at: Number(at) };
      keepFocus(renderSavings);
      if ($('depLine') && matchMedia('(pointer:fine)').matches) $('depLine').select();
      return;
    }
    const g = data.goals.find(x => x.id === (dep || plan || goal));
    if (!g) return;
    if (goal) return openGoalForm(g);
    const at = Number(b.dataset.at);
    if (plan && plannedGoal(g.tx) && g.skip?.includes(at)) {
      // Een overgeslagen maand telt weer mee
      const undo = [], before = g.skip || [];
      g.skip = before.filter(x => x !== at);
      depAt = null;
      undo.push(() => { g.skip = before; });
      replan(g, undo);
      save(g.name, `${countText(deposits(g.tx).filter(d => !d.e.paid).length)} gepland`, { undo: undoAll(undo) }) || showToast(g.name, planText(g), { type: 'info' });
    } else {
      const input = $('depLine').value, amount = round2(parseNum(input)), list = data.years[Math.floor(at / 12)].expenses[at % 12];
      if (!validInput(input)) return warnNumber(input);
      if (amount <= 0) return warn('Vul een bedrag in');
      if (plan && list.some(x => key(x.name) === key(g.tx))) return warn(g.name, 'Deze maand staat er al een storting');
      const catalog = structuredClone(data.catalog), undo = [() => { data.catalog = catalog; }];
      setCategory(g.tx, 'Sparen');
      const paidOn = dep ? todayIso() : null, planned = dep && list.find(x => !x.paid && key(x.name) === key(g.tx));
      const other = dep && plannedGoal(g.tx) && planned?.amount !== amount;
      if (planned) {
        const { amount: a, paid: p, paidOn: o } = planned;
        Object.assign(planned, { amount, paid: true, paidOn });
        undo.push(() => Object.assign(planned, { amount: a, paid: p, paidOn: o }));
      } else {
        const item = { id: newId(), name: g.tx, amount, freq: 'onetime', dueDay: 1, paid: !!dep, paidOn, every: false };
        list.push(item);
        undo.push(() => { const i = list.indexOf(item); if (i >= 0) list.splice(i, 1); });
      }
      if (other) replan(g, undo); // meer of minder gestort dan gepland: de volgende maanden volgen
      depAt = null;
      save(g.name, `${euro(amount)} ${dep ? 'gestort' : 'ingepland'} in ${lower(at % 12)}`, { undo: undoAll(undo) });
    }
  };

  $('goalList').onkeydown = e => {
    if (!e.target.matches('.field')) return;
    if (e.key === 'Enter') { e.preventDefault(); e.target.parentElement.querySelector('[data-dep]')?.click(); }
    if (e.key === 'Escape' && e.target.id === 'depLine') { const cell = `${depAt.id}|${depAt.at}`; depAt = null; renderSavings(); document.querySelector(`[data-cell="${CSS.escape(cell)}"]`)?.focus(); }
  };

  $('settingsTabs').onclick = e => {
    const btn = e.target.closest('[data-subtab]');
    if (!btn) return;
    pick($('settingsTabs'), b => b === btn);
    document.querySelectorAll('.subpanel').forEach(p => p.classList.toggle('hidden', p.id !== 'subtab-' + btn.dataset.subtab));
    $('page').scrollTop = 0;
    btn.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // op een telefoon schuift het menu opzij
  };
  // Een instelling bewaren; de melding toont de naam en de nieuwe waarde zoals ze op het scherm staan
  function bindSetting(id, put, title, text = v => v) {
    const el = $(id);
    el.onchange = () => { if (el.inputMode && !validInput(el.value)) { warnNumber(el.value); return renderAll(); } put(el.value); save(title || el.closest('label').querySelector('span').textContent.replace(/ \(.*\)/, ''), () => el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : text(el.value)); };
  }
  // Hetzelfde voor een keuze met knoppen naast elkaar
  function bindChoice(id, put) {
    $(id).onclick = e => { const { v } = e.target.dataset; if (v) { put(v); save($(id).getAttribute('aria-label'), e.target.textContent); } };
  }
  bindChoice('settingTheme', v => { data.theme = v; });
  $('settingAccent').oninput = e => { data.accent = e.target.value; applyTheme(); persist(); };
  // Tijdens het kiezen is de kleur al bewaard, dus altijd melden
  $('settingAccent').onchange = e => { data.accent = e.target.value; save('Accentkleur', 'Aangepast') || showToast('Accentkleur', 'Aangepast'); };
  document.querySelectorAll('button.swatch').forEach(b => b.onclick = () => { data.accent = b.dataset.accent; save('Accentkleur', 'Aangepast'); });
  bindChoice('settingUpcomingFilter', v => { data.upcomingFilter = v; });
  bindChoice('settingSalaryPayout', v => { data.salaryPayout = v; });
  bindSetting('settingSalaryDay', v => { data.salaryDay = Math.min(31, Math.max(1, parseInt(v, 10) || 1)); }, 'Betaaldag loon', v => `Dag ${v} van de maand`);
  bindSetting('settingMarital', v => { data.law.marital = v; });
  bindSetting('settingEcoMonth', v => { data.bonusMonths.ecocheques = Number(v); });
  bindSetting('settingPremiumMonth', v => { data.bonusMonths.premium = Number(v); });
  bindSetting('settingDependents', v => { data.law.dependents = Math.min(20, Math.max(0, parseInt(v, 10) || 0)); });
  bindSetting('settingJanuaryPay', v => { yr().januaryPay = v.trim() ? round2(parseNum(v)) : null; }, '', v => v ? `€ ${v}` : 'Niet ingevuld');
  bindSetting('settingHolidayCap', v => { yr().vacation.cap = Math.max(0, parseNum(v) || 152); }, '', v => `${v} uur`);

  // Tarieven voor een nieuw jaar: laatste bedragen overnemen, nog te bevestigen
  const nextLimits = (L, year) => YEAR_LIMITS[year] ? makeLimits({ bbsz: structuredClone(L.bbsz) }, null, year) : makeLimits({ ...structuredClone(L), vrij: taxFree(L, 11), hq: L.vrijFrom < 12 ? L.hq2 : L.hq, ...(L.vrijFrom < 12 ? { kids: structuredClone(L.kids2), single: L.single2 } : {}), vrijFrom: 12, index: undefined, checked: undefined }, null, year);
  // Zet wat elk jaar terugkomt in het nieuwe jaar, als het aan het einde van het vorige jaar nog liep
  function carryOver(from, to) {
    from.expenses.forEach((list, m) => list.filter(e => e.every && m + STEPS[e.freq] > 11).forEach(e => monthsOf(e.freq, m).forEach(i => {
      if (!to.expenses[i].some(x => key(x.name) === key(e.name))) to.expenses[i].push({ ...e, id: newId(), paid: false, paidOn: null });
    })));
  }
  // Voegt het volgende jaar toe op basis van het jaar from
  function addYear(from, make, text) {
    const next = Math.max(...allYears()) + 1, year = make(next, from), back = selectedYear;
    carryOver(from, year);
    data.years[next] = year;
    // Spaardoelen die doorlopen: de stortingen van het nieuwe jaar
    data.goals.forEach(g => addDeposits(g, goalPlan(g).filter(x => Math.floor(x.at / 12) === next && !deposits(g.tx).some(d => d.at === x.at)), []));
    selectedYear = next;
    save(`Jaar ${next}`, text, { undo: () => { delete data.years[next]; if (selectedYear === next) selectedYear = back; renderAll(); } });
  }
  $('addYearBtn').onclick = () => addYear(data.years[Math.max(...allYears())], (next, last) => {
    const year = newYear(next, data.defaults), december = last.months[11];
    year.limits = nextLimits(last.limits, next);
    year.months.forEach(m => { m.pay = { ...december.pay, taxFreeBase: 0, gross: indexed(december.pay.gross, year.limits.index, next) }; m.settings = { ...december.settings }; });
    year.vacation.cap = last.vacation.cap;
    Object.keys(BONUS_AMOUNTS).forEach(k => { year.bonuses[k] = last.bonuses[k]; });
    return year;
  }, 'Toegevoegd');
  const copyYear = from => addYear(from, (next, from) => {
    const copy = structuredClone(from);
    copy.year = next;
    copy.januaryPay = null;
    copy.limits = nextLimits(copy.limits, next);
    copy.abroad = copy.abroad.map(() => []); // de datums gelden niet voor het nieuwe jaar, het aantal dagen blijft
    const planned = data.goals.filter(g => g.date || g.monthly).map(g => key(g.tx)); // die stortingen worden opnieuw berekend
    copy.expenses = copy.expenses.map(list => list.filter(e => !planned.includes(key(e.name))));
    copy.expenses.flat().forEach(e => Object.assign(e, { id: newId(), paid: false, paidOn: null }));
    return copy;
  }, 'Gedupliceerd');
  $('yearList').onclick = e => {
    const { copyYear: copy, delYear: del } = e.target.closest('button')?.dataset || {};
    if (copy) copyYear(data.years[copy]);
    if (del) { $('deleteYearTargetLabel').textContent = del; openModal('deleteYearModal'); }
  };
  $('deleteYearConfirm').onclick = () => {
    const year = Number($('deleteYearTargetLabel').textContent);
    if (allYears().length <= 1 || !data.years[year]) return closeModals();
    // Wat dat jaar voor een spaardoel gestort is, blijft gespaard: het telt voortaan mee als beginbedrag
    data.goals.forEach(g => { g.start = round2(g.start + total(deposits(g.tx).filter(d => d.e.paid && Math.floor(d.at / 12) === year).map(d => d.e))); });
    // Het loon van december is in januari van het volgende jaar ontvangen en blijft daar meetellen
    if (data.years[year + 1]) data.years[year + 1].januaryPay = laterPay(data.years[year], 11);
    delete data.years[year];
    if (selectedYear === year) selectedYear = Math.max(...allYears());
    closeModals();
    save(`Jaar ${year}`, 'Verwijderd', { type: 'del' });
  };

  $('addNameForm').onsubmit = e => {
    e.preventDefault();
    const name = $('newExpenseNameInput').value.trim();
    if (!name) return;
    if (findName(name)) return warn(name, `Deze naam bestaat al in ${categoryOf(name)}`);
    setCategory(name, catOpen);
    $('newExpenseNameInput').value = '';
    save(name, `Toegevoegd aan ${categoryOf(name)}`);
  };
  $('addCatForm').onsubmit = e => {
    e.preventDefault();
    const name = $('newCatInput').value.trim();
    if (!name) return;
    if (data.catList.some(c => key(c) === key(name))) return warn(name, 'Deze categorie bestaat al');
    data.catList.splice(data.catList.indexOf('Overig'), 0, name);
    $('newCatInput').value = '';
    catOpen = name;
    save(name, 'Categorie toegevoegd');
  };
  const catPanel = $('subtab-expenseNames');
  // Een titel die nog open staat eerst bewaren: dan wordt de lijst vervangen, en dat mag niet voor de klik er is
  catPanel.onmousedown = e => { if (e.target.closest('#catNav button, #catDetail button')) e.preventDefault(); };
  catPanel.onclick = e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (document.activeElement.matches('.cat-title')) document.activeElement.blur();
    if (btn.dataset.cat) {
      catOpen = CATS[btn.dataset.cat];
      return keepFocus(renderCats);
    }
    if (btn.dataset.catIcon) {
      const picker = catPanel.querySelector('[data-cat-icon]'), cat = catOpen;
      if (openMenu?.trigger === picker) return closeMenu();
      return showMenu(picker, Object.entries(CAT_ICONS).map(([k, [text]]) => ({ value: k, text, icon: k, selected: k === iconOf(cat) })), k => { setIcon(cat, k); save(cat, `Icoon: ${CAT_ICONS[k][0]}`); });
    }
    const item = data.catalog[btn.dataset.renameIdx ?? btn.dataset.removeNameIdx];
    if (!item) return;
    if (btn.dataset.renameIdx) {
      renameTarget = item.name;
      $('renameNameInput').value = item.name;
      return openModal('renameNameModal', 'renameNameInput');
    }
    if (Object.values(data.years).some(y => y.expenses.flat().some(x => key(x.name) === key(item.name)))) return warn(item.name, 'Deze naam is nog in gebruik');
    data.catalog.splice(data.catalog.indexOf(item), 1);
    save(item.name, 'Naam verwijderd', { type: 'del' });
  };
  $('renameNameConfirm').onclick = () => {
    const next = $('renameNameInput').value.trim(), before = renameTarget, old = key(before), item = findName(before);
    if (!next) return warn('Vul een naam in');
    if (!item) { closeModals(); return warn(before, 'Deze naam is intussen gewijzigd in een ander tabblad'); }
    if (findName(next) && findName(next) !== item) return warn(next, 'Deze naam bestaat al');
    Object.values(data.years).forEach(y => y.expenses.flat().forEach(e => { if (key(e.name) === old) e.name = next; }));
    data.goals.forEach(g => { if (key(g.tx) === old) g.tx = next; });
    item.name = next;
    closeModals();
    save(next, `Hernoemd, was ${before}`);
  };
  catPanel.addEventListener('change', e => {
    const from = CATS[e.target.dataset.catName], to = e.target.value.trim();
    if (!to || data.catList.some(c => key(c) === key(to) && c !== from)) {
      renderAll();
      return to ? warn(to, 'Deze categorie bestaat al') : warn('Vul een naam in');
    }
    data.catalog.filter(c => categoryOf(c.name) === from).forEach(c => { c.category = to; });
    const icon = iconOf(from);
    delete data.catIcons[from];
    setIcon(to, icon);
    catOpen = to;
    data.catList[data.catList.indexOf(from)] = to;
    save(to, `Categorie hernoemd, was ${from}`);
  });
  let dragIdx = null;
  const markDrop = cat => $('catNav').querySelectorAll('button').forEach(b => b.classList.toggle('over', b === cat));
  catPanel.addEventListener('dragstart', e => {
    const li = e.target.closest('[data-drag-idx]');
    if (!li) return;
    dragIdx = Number(li.dataset.dragIdx);
    e.dataTransfer?.setData('text/plain', '');
  });
  catPanel.addEventListener('dragover', e => {
    const cat = e.target.closest('[data-cat]');
    if (!cat || dragIdx === null) return;
    e.preventDefault();
    markDrop(cat);
  });
  catPanel.addEventListener('drop', e => {
    const cat = e.target.closest('[data-cat]');
    if (!cat || dragIdx === null) return;
    e.preventDefault();
    const item = data.catalog[dragIdx];
    item.category = CATS[cat.dataset.cat];
    dragIdx = null;
    save(item.name, `Verplaatst naar ${item.category}`);
  });
  catPanel.addEventListener('dragend', () => { dragIdx = null; markDrop(null); });

  $('importJsonBtn').onclick = loadFile;
  $('exportJsonBtn').onclick = saveFile;
  $('importJsonFile').onchange = e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) readFile(file, null);
  };

  // Buiten een venster klikken sluit het. De muisknop moet ook daar ingedrukt zijn: tekst selecteren tot buiten het venster telt niet
  let pressedOn = null, menuAtPress = false;
  document.addEventListener('mousedown', e => { pressedOn = e.target; menuAtPress = !!openMenu; }, true);
  document.addEventListener('click', e => {
    if (openMenu && !openMenu.menu.contains(e.target) && !openMenu.anchor.contains(e.target)) closeMenu();
    if (e.target.closest('[data-close]')) return closeModals();
    if (e.target.matches('.modalbg')) { if (pressedOn === e.target && !menuAtPress) closeModals(); return; }
    // Hetzelfde voor de regel van een maand in Spaardoelen
    const keep = '.goal-pay, [data-cell], .toast';
    if (depAt && !e.target.closest(keep) && !pressedOn?.closest?.(keep) && !document.querySelector('.modalbg:not(.hidden)')) { depAt = null; keepFocus(renderSavings); }
  });
  document.addEventListener('change', e => { if (e.target.tagName === 'SELECT') enhanceSelects(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (openMenu) return closeMenu(true);
    closeModals();
  });
  // Lijsten in Jaaroverzicht mogen doorlopen tot onderaan het scherm; pas als dat niet volstaat, schuiven ze
  const lists = [$('monthTx'), $('upcomingList')], px = v => parseFloat(v) || 0;
  const fit = new ResizeObserver(() => lists.filter(el => el.offsetParent).forEach(el => {
    const page = $('page'), top = el.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop;
    const under = px(getComputedStyle(el.closest('.card')).paddingBottom) + px(getComputedStyle(el.closest('main')).paddingBottom) + 2;
    el.style.setProperty('--fit', `${Math.floor(page.clientHeight - top - under)}px`);
  }));
  [$('page'), $('overviewPanel'), ...lists].forEach(el => fit.observe(el));

  // Scrollen met het toetsenbord, ook als de focus in de balk bovenaan staat
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || openMenu || e.target.closest('#page, input, .modalbg') || document.querySelector('.modalbg:not(.hidden)')) return;
    const page = $('page'), step = page.clientHeight * .9;
    const top = { ArrowDown: 60, ArrowUp: -60, PageDown: step, PageUp: -step, Home: -page.scrollHeight, End: page.scrollHeight, ' ': e.target === document.body && (e.shiftKey ? -step : step) }[e.key];
    if (!top) return;
    e.preventDefault();
    page.scrollBy({ top });
  });
  window.addEventListener('resize', () => { if (openMenu) positionMenu(); });
  window.addEventListener('scroll', e => { if (openMenu && !openMenu.menu.contains(e.target)) positionMenu(); }, true);
  // Een wijziging in een ander tabblad of venster van dezelfde browser overnemen
  window.addEventListener('storage', e => {
    if (e.key !== STORE_KEY || !e.newValue || e.newValue === lastStored) return;
    const year = selectedYear, month = selectedMonth;
    try {
      syncing = true;
      applyData(JSON.parse(e.newValue));
      if (data.years[year]) selectedYear = year;
      selectedMonth = month;
      renderAll();
      showToast('Bijgewerkt', 'Gewijzigd in een ander tabblad', { type: 'info' });
    } catch { /* ongeldige waarde: negeren */ } finally { syncing = false; }
  });

  // Vegen naar links of rechts wisselt van pagina (tablet en telefoon)
  let swipe = null;
  function ignoreSwipe(el) {
    if (el.closest('input, canvas, .modalbg, .select-menu, [draggable="true"]')) return true;
    for (; el && el !== document.body; el = el.parentElement)
      if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
    return false;
  }
  document.addEventListener('touchstart', e => {
    const t = e.touches[0];
    swipe = e.touches.length === 1 && !ignoreSwipe(e.target) ? { x: t.clientX, y: t.clientY, at: Date.now() } : null;
  }, { passive: true });
  document.addEventListener('touchcancel', () => { swipe = null; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!swipe) return;
    const t = e.changedTouches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y, quick = Date.now() - swipe.at < 700;
    swipe = null;
    if (!quick || Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2) return;
    const tabs = Object.keys(PAGES), next = tabs[tabs.findIndex(n => !$(n + 'Panel').classList.contains('hidden')) + (dx < 0 ? 1 : -1)];
    if (next) { switchTab(next); $('page').scrollTo(0, 0); }
  }, { passive: true });

  /* ---------- Start ---------- */
  let stored = null, lastView = {};
  try { lastView = JSON.parse(sessionStorage.getItem(VIEW_KEY)) || {}; } catch { /* begin op vandaag */ }
  try { stored = localStorage.getItem(STORE_KEY); } catch { storageOk = false; }
  if (stored) {
    lastStored = stored;
    try {
      const parsed = JSON.parse(stored);
      // Eenmalige kopie van de gegevens van vóór de vaste id's en volledige betaaldatums
      if (Object.values(parsed.years || {}).some(y => y?.expenses?.flat().some(e => e && !e.id))) {
        try { if (!localStorage.getItem(STORE_KEY + '_vorige')) localStorage.setItem(STORE_KEY + '_vorige', stored); } catch { /* opslag vol of geblokkeerd */ }
      }
      applyData(parsed);
    }
    catch {
      // Niets overschrijven zonder kopie
      try { localStorage.setItem(STORE_KEY + '_beschadigd', stored); } catch { /* opslag vol of geblokkeerd */ }
      warn('Gegevens niet gelezen', 'Een kopie is apart bewaard in deze browser.');
    }
  }
  document.querySelectorAll('.seg').forEach(g => pick(g, b => b.classList.contains('on')));
  // De app begint altijd in de huidige maand; alleen de pagina wordt onthouden
  switchTab(PAGES[lastView.tab] ? lastView.tab : 'overview');
  syncGoals();
  // Eenmalig overnemen van gegevens uit de vorige versie (alleen lezen, nooit schrijven)
  try {
    const old = localStorage.getItem(OLD_STORE_KEY);
    if (old && !stored) {
      $('oldDataBtn').classList.remove('hidden');
      $('oldDataBtn').onclick = () => {
        try { applyData(JSON.parse(old)); $('oldDataBtn').classList.add('hidden'); showToast('Gegevens overgenomen', 'Bewaard in deze browser'); }
        catch { warn('Oude gegevens konden niet worden gelezen'); }
      };
    }
  } catch { /* opslag niet beschikbaar */ }
})();
