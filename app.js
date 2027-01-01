/* ===== شركة النور — تطبيق الفواتير ===== */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function r2(n) { n = Number(n); if (!isFinite(n)) n = 0; return Math.round(n * 100) / 100; }
  function fmt(n) { var v = r2(n); return v.toLocaleString('en-US', { minimumFractionDigits: (v % 1 === 0 ? 0 : 2), maximumFractionDigits: 2 }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function todayStr() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  /* تاريخ مكتوب يوم/شهر/سنة -> ISO */
  function parseDmy(v) {
    var s = String(v == null ? '' : v)
      .replace(/[\u0660-\u0669]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x06F0 + 48); })
      .replace(/[^\d]/g, '/').replace(/\/+$/g, '').replace(/\/{2,}/g, '/');
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(s);
    if (!m) return '';
    var d = +m[1], mo = +m[2], y = +m[3];
    if (y < 100) y += 2000;
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
  }
  function dmy(iso) { if (!iso) return ''; var p = String(iso).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso); }
  function numOr(v, d) { var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : (d || 0); }
  function nz(v) {
    if (v === '' || v == null) return '';
    var n = parseFloat(String(v).replace(/[^\d.\-]/g, ''));
    if (!isFinite(n) || n === 0) return '';
    return v;
  }
  /* خانة أرقام: الصفر بيظهر مكتوب وهي فاضية، وأول ما تدوس عليها بيتشال */
  function zv(v) {
    if (v === '' || v == null) return '0';
    var n = parseFloat(String(v).replace(/[^\d.\-]/g, ''));
    if (!isFinite(n) || n === 0) return '0';
    return v;
  }

  /* ---------- tafqeet (رقم بالحروف) ---------- */
  var ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  var TEENS = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  var TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var HUND = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  function under100(x) {
    if (!x) return '';
    if (x < 10) return ONES[x];
    if (x < 20) return TEENS[x - 10];
    var t = Math.floor(x / 10), o = x % 10;
    return o ? ONES[o] + ' و' + TENS[t] : TENS[t];
  }
  function under1000(x) {
    var h = Math.floor(x / 100), rest = x % 100, p = [];
    if (h) p.push(HUND[h]);
    if (rest) p.push(under100(rest));
    return p.join(' و');
  }
  function groupWord(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return under1000(n) + ' ' + few;
    return under1000(n) + ' ' + many;
  }
  function tafqeet(v) {
    var num = Math.abs(Number(v) || 0);
    var whole = Math.floor(num);
    var piasters = Math.round((num - whole) * 100);
    if (piasters === 100) { whole += 1; piasters = 0; }
    var parts = [];
    var millions = Math.floor(whole / 1000000);
    var thousands = Math.floor((whole % 1000000) / 1000);
    var units = whole % 1000;
    if (millions) parts.push(groupWord(millions, 'مليون', 'مليونان', 'ملايين', 'مليون'));
    if (thousands) parts.push(groupWord(thousands, 'ألف', 'ألفان', 'آلاف', 'ألف'));
    if (units) parts.push(under1000(units));
    var words = parts.length ? parts.join(' و') : 'صفر';
    var out = 'فقط ' + words + ' جنيه مصري';
    if (piasters) out += ' و' + under100(piasters) + ' قرشًا';
    return out + ' لا غير';
  }

  /* ---------- state ---------- */
  var KEY = 'nour_pv1', DKEY = 'nour_pv1_draft';
  /* معاينة: بيانات تجريبية مرة واحدة عشان الشكل يبان (مش بيانات العميل الحقيقية) */
  (function seedPreview() {
    try {
      if (localStorage.getItem(KEY)) return;
      function dk(n) { var t = new Date(); t.setDate(t.getDate() - n); return String(t.getFullYear()) + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
      var st = {
        items: [
          { id: 'p1', name: 'HL200', cat: 'ايروزيل', units: [{ name: 'شيكارة', kg: 25 }], sale: 20, cost: 15, received: 400, min: 80 },
          { id: 'p2', name: 'تركي', cat: 'بوليستر', units: [{ name: 'كيلو', kg: 1 }], sale: 50, cost: 40, received: 200, min: 50 },
          { id: 'p3', name: 'فيبر', cat: 'فيبرجلاس', units: [{ name: 'كيلو', kg: 1 }], sale: 70, cost: 55, received: 20, min: 10 }
        ],
        customers: [
          { id: 'k1', name: 'ورشة النصر', phone: '01001234567', area: 'المرج - القاهرة', note: '' },
          { id: 'k2', name: 'مصنع الأمل', phone: '01111111111', area: 'شبرا الخيمة', note: '' },
          { id: 'k3', name: 'الحاج سيد', phone: '01222222222', area: 'المرج', note: '' }
        ],
        suppliers: [],
        invoices: [
          { id: 'v1', no: 1, date: dk(0), customerId: 'k1', cName: 'ورشة النصر', cPhone: '01001234567', cArea: 'المرج - القاهرة', lines: [{ itemId: 'p1', name: 'HL200', unit: 'شيكارة', kg: 25, qty: 2, price: 21 }], vat: false, paid: 0 },
          { id: 'v2', no: 2, date: dk(2), customerId: 'k2', cName: 'مصنع الأمل', cPhone: '01111111111', cArea: 'شبرا الخيمة', lines: [{ itemId: 'p2', name: 'تركي', unit: 'كيلو', kg: 1, qty: 68, price: 50 }], vat: false, paid: 3400 },
          { id: 'v3', no: 3, date: dk(3), customerId: 'k3', cName: 'الحاج سيد', cPhone: '01222222222', cArea: 'المرج', lines: [{ itemId: 'p3', name: 'فيبر', unit: 'كيلو', kg: 1, qty: 10, price: 70 }], vat: false, paid: 0 },
          { id: 'v4', no: 4, date: dk(4), customerId: 'k2', cName: 'مصنع الأمل', cPhone: '01111111111', cArea: 'شبرا الخيمة', lines: [{ itemId: 'p1', name: 'HL200', unit: 'شيكارة', kg: 25, qty: 10, price: 20.8 }], vat: false, paid: 5200 },
          { id: 'v5', no: 5, date: dk(5), customerId: 'k1', cName: 'ورشة النصر', cPhone: '01001234567', cArea: 'المرج - القاهرة', lines: [{ itemId: 'p2', name: 'تركي', unit: 'كيلو', kg: 1, qty: 37, price: 50 }], vat: false, paid: 0 }
        ],
        stock: {},
        settings: { bizName: 'شركة النور', bizPhone: '01142608041', bizAddr: '٣ ش العدل - المرج الغربية - القاهرة', nextNo: 6, sound: false, itemSeed: 'v2' },
        quote: { date: dk(0), rows: [{ n: '', t: '', w: '', p: '' }] },
        plist: null
      };
      localStorage.setItem(KEY, JSON.stringify(st));
    } catch (e) { }
  })();
  var ui = { search: '', dataTab: 'items' };
  /* رقم الفاتورة الجديد = أعلى رقم موجود + ١ (لو مفيش فواتير يبدأ من ١) */
  function maxInvNo() {
    var mx = 0;
    (S.invoices || []).forEach(function (x) {
      if (!x || x.draft) return;
      var n = parseInt(x.no, 10);
      if (isFinite(n) && n > mx) mx = n;
    });
    return mx;
  }
  function nextInvNo() { return maxInvNo() + 1; }
  function defaults() { return { items: [], customers: [], suppliers: [], invoices: [], cats: [], stock: {}, quote: null, plist: null, settings: { bizName: 'شركة النور', bizPhone: '01142608041', bizAddr: '٣ ش العدل، المرج الغربية، القاهرة', nextNo: 1, lastBackup: '', sound: true, bizLegal: 'شركة النور لتوريد خامات ومنتجات البوليستر والفيبرجلاس', bizLegalEn: 'AL NOOR COMPANY FOR POLYESTER & FIBERGLASS', bizTax: '291353355', bizCR: '24672', bizPhone2: '01111255531', bizAddrLegal: '٣ ش العدل، المرج الغربية، القاهرة' } }; }
  function load() {
    try {
      var raw = localStorage.getItem(KEY), base = defaults();
      if (!raw) return base;
      var d = JSON.parse(raw);
      base.items = d.items || []; base.customers = d.customers || []; base.suppliers = d.suppliers || []; base.stock = d.stock || {}; base.invoices = d.invoices || [];
      base.cats = d.cats || [];
      base.settings = Object.assign(base.settings, d.settings || {});
      base.quote = d.quote || null;
      base.plist = d.plist || null;
      return base;
    } catch (e) {
      /* البيانات الأساسية بايظة — بنجرب آخر نسخة سليمة بدل ما نبدأ فاضي */
      try {
        var bk = localStorage.getItem('nour_bak_v1');
        if (bk) {
          var b2 = defaults(), d2 = JSON.parse(bk);
          b2.items = d2.items || []; b2.customers = d2.customers || []; b2.suppliers = d2.suppliers || [];
          b2.stock = d2.stock || {}; b2.invoices = d2.invoices || []; b2.cats = d2.cats || [];
          b2.settings = Object.assign(b2.settings, d2.settings || {});
          b2.quote = d2.quote || null; b2.plist = d2.plist || null;
          recovered = true;
          return b2;
        }
      } catch (e3) { }
      return defaults();
    }
  }
  var S = load();
  (function migratePur() {
    if (S.settings && S.settings.purMig === 'v1') return;
    var ch = false;
    Object.keys(S.stock || {}).forEach(function (m) {
      var rec = S.stock[m] || {};
      Object.keys(rec).forEach(function (id) {
        var r = rec[id] || {};
        var list = r.pur || [];
        if (!list.length) return;
        list.forEach(function (p) {
          var sp = findSup(p.supId);
          if (!sp) return;
          var it = findItem(id);
          sp.items = sp.items || [];
          sp.items.push({ itemId: id, name: (it && it.name) || '', unit: p.unit || '', qty: r2(p.qty), date: p.date || (m + '-01') });
          ch = true;
        });
        delete r.pur;
        delete r.in;
      });
    });
    if (S.settings) S.settings.purMig = 'v1';
    if (ch) save();
  })();
  (function mergeOldInvoices() {
    var ch = false;
    (S.invoices || []).forEach(function (iv) { if (mergeDupLines(iv.lines)) ch = true; });
    if (ch) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  })();
  var BAK_KEY = 'nour_bak_v1', PREV_KEY = 'nour_prev_v1', bakDone = false, recovered = false;
  var LINK_PREV_KEY = 'nour_prelink_v1';
  function save() {
    try {
      if (!bakDone) {
        bakDone = true;
        try { var old = localStorage.getItem(KEY); if (old) localStorage.setItem(BAK_KEY, old); } catch (e2) { }
      }
      localStorage.setItem(KEY, JSON.stringify(S));
      stockClearCache();
    } catch (e) { toast('المساحة اتملت — اعمل نسخة احتياطية'); }
  }

  /* الأنواع الأساسية — تتضاف مرة واحدة، ومبتلمسش أي نوع موجود */
  function seedCoreItems() {
    var VER = 'v2';
    if (S.settings.itemSeed === VER) return;
    var defs = [
      { name: 'ايروزيل HIFULL HL200', cat: 'ايروزيل', units: [{ name: 'شيكارة', kg: 10 }, { name: 'كيلو', kg: 1 }] },
      { name: 'كوبالت', cat: 'كوبالت', units: [{ name: 'كيلو', kg: 1 }] },
      { name: 'بوليستر تركي', cat: 'بوليستر', units: [{ name: 'كيلو', kg: 1 }] },
      { name: 'بوليستر سعودي', cat: 'بوليستر', units: [{ name: 'كيلو', kg: 1 }] },
      { name: 'شمع مصري', cat: 'شمع', units: [{ name: 'كيلو', kg: 1 }] },
      { name: 'شمع امريكي', cat: 'شمع', units: [{ name: 'كيلو', kg: 1 }] },
      { name: 'سيليكون', cat: 'سيليكون', units: [{ name: 'كيلو', kg: 1 }] },
      { name: 'فايبر', cat: 'فايبر', units: [{ name: 'كيلو', kg: 1 }] }
    ];
    var norm = function (v) { return String(v == null ? '' : v).toLowerCase().replace(/[\s\-_]+/g, ''); };
    defs.forEach(function (d) {
      var key = norm(d.name);
      var hit = null;
      for (var i = 0; i < S.items.length; i++) { if (norm(S.items[i].name) === key) { hit = S.items[i]; break; } }
      if (hit) { if (!String(hit.cat || '').trim()) hit.cat = d.cat; return; }
      S.items.push({ id: uid(), name: d.name, cat: d.cat, unit: d.units[0].name, units: d.units, sale: 0, cost: 0 });
    });
    S.settings.itemSeed = VER;
    save();
  }
  seedCoreItems();

  /* ربط سطور الفواتير والموردين القديمة بالأنواع: مرة واحدة بس،
     وبس لما المطابق يبقى واحد بالظبط (الاسم، وبعدين الوحدة لو الاسم متكرر).
     الأرقام ما بتتغيرش — ده بيثبّت الربط بدل مطابقة الاسم وقت العرض.
     الترتيب: نسخة احتياطية الأول، وبعد كده الربط، والعلامة تتكتب في الآخر خالص. */
  var LINK_V = 'v1';
  /* فهرس الربط الحالي: اللي بيتغير في الترحيل بس (itemId لكل سطر) */
  function linkIndexOf(st) {
    var inv = {}, sup = {};
    ((st && st.invoices) || []).forEach(function (v) {
      inv[v.id] = (v.lines || []).map(function (l) { return l.itemId || ''; });
    });
    ((st && st.suppliers) || []).forEach(function (sp) {
      sup[sp.id] = (sp.items || []).map(function (l) { return l.itemId || ''; });
    });
    return { inv: inv, sup: sup };
  }
  /* يرجع الحالة زي ما كانت قبل الربط (بس حقول الربط) — بيسيب أي شغل بعد كده زي ما هو */
  function restoreLinkIndex(ids) {
    if (!ids) return false;
    ((S.invoices) || []).forEach(function (v) {
      var a = ids.inv && ids.inv[v.id];
      if (!a) return;
      (v.lines || []).forEach(function (l, i) { l.itemId = a[i] || ''; });
    });
    ((S.suppliers) || []).forEach(function (sp) {
      var a = ids.sup && ids.sup[sp.id];
      if (!a) return;
      (sp.items || []).forEach(function (l, i) { l.itemId = a[i] || ''; });
    });
    return true;
  }
  function migrateLineItemIds() {
    if (S.settings && S.settings.lineLinkV === LINK_V) return;
    S.settings = S.settings || {};
    var byName = {};
    (S.items || []).forEach(function (it) {
      var k = normName(it.name);
      if (!k) return;
      (byName[k] = byName[k] || []).push(it);
    });
    var unitFits = function (it, u) {
      var un = normName(u);
      if (!un) return false;
      var us = itemUnits(it);
      for (var i = 0; i < us.length; i++) { if (normName(us[i].name) === un) return true; }
      return false;
    };
    var pickFor = function (l) {
      var cand = byName[normName(l.name)] || [];
      if (cand.length === 1) return cand[0];
      if (cand.length > 1) {
        var cu = cand.filter(function (it) { return unitFits(it, l.unit); });
        if (cu.length === 1) return cu[0];
      }
      return null;
    };
    /* ١) نسخة محفوظة قبل أي لمسة — لو مفيش مكان نحفظها، الترحيل ما يشتغلش خالص */
    var before = linkIndexOf(S);
    try {
      localStorage.setItem(LINK_PREV_KEY, JSON.stringify({ ts: Date.now(), ids: before, full: S }));
    } catch (e) {
      try { localStorage.setItem(LINK_PREV_KEY, JSON.stringify({ ts: Date.now(), ids: before })); }
      catch (e2) { return; }
    }
    /* ٢) الربط — لو حصل أي خطأ في النص، نرجّع زي ما كان */
    try {
      (S.invoices || []).forEach(function (inv) {
        (inv.lines || []).forEach(function (l) {
          if (!l || l.itemId) return;
          var pick = pickFor(l);
          if (pick) l.itemId = pick.id;
        });
      });
      (S.suppliers || []).forEach(function (sp) {
        (sp.items || []).forEach(function (l) {
          if (!l || l.itemId) return;
          var pick = pickFor(l);
          if (pick) l.itemId = pick.id;
        });
      });
    } catch (e) {
      restoreLinkIndex(before);
      return;
    }
    /* ٣) العلامة تتكتب بعد ما الربط خلص، وفي نفس الحفظة — يا الاتنين يا ولا حاجة */
    S.settings.lineLinkV = LINK_V;
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {
      delete S.settings.lineLinkV;
      toast('المساحة اتملت — اعمل نسخة احتياطية');
    }
  }
  migrateLineItemIds();

  /* تراجع بضغطة: بيرجّع حقول الربط بس لحالتها قبل الترحيل، وبيسيب أي شغل بعده */
  function undoRelink() {
    var raw = null;
    try { raw = localStorage.getItem(LINK_PREV_KEY); } catch (e) { }
    if (!raw) { toast('مفيش حاجة أرجّعها'); return; }
    var ids = null;
    try { ids = (JSON.parse(raw) || {}).ids; } catch (e) { }
    if (!ids) { toast('مش عارف أرجّعها'); return; }
    restoreLinkIndex(ids);
    S.settings = S.settings || {};
    S.settings.lineLinkV = LINK_V; /* ما نعيدهوش تاني */
    save(); stockClearCache(); render();
    toast('رجعت زي ما كانت قبل الربط');
  }

  /* الأصناف اللي ليها سطور قديمة ملتبسة: اسم + وحدة + عدد السطور */
  function staleList() {
    var byName = {}, rows = {};
    (S.items || []).forEach(function (it) {
      var k = normName(it.name);
      if (!k) return;
      (byName[k] = byName[k] || []).push(it);
    });
    var add = function (l) {
      if (!l || l.itemId) return;
      var c = byName[normName(l.name)];
      if (!c || c.length < 2) return;
      c.forEach(function (it) {
        var k = it.id;
        if (!rows[k]) rows[k] = { name: it.name, cat: catOf(it), unit: '', n: 0 };
        rows[k].n++;
      });
    };
    (S.invoices || []).forEach(function (inv) { (inv.lines || []).forEach(add); });
    (S.suppliers || []).forEach(function (sp) { (sp.items || []).forEach(add); });
    return Object.keys(rows).map(function (k) {
      var it = findItem(k), u = it ? itemUnits(it)[0] : null;
      var r = rows[k];
      r.unit = u ? unitLbl(u.name, u.kg) : '';
      return r;
    }).sort(function (a, b) { return b.n - a.n || String(a.name).localeCompare(String(b.name), 'ar'); });
  }

  /* الأنواع اللي ليها سطور قديمة ملتبسة (اسم متكرر) — علامة صغيرة في شاشة الحركة */
  function staleLineMap() {
    var byName = {}, out = {};
    (S.items || []).forEach(function (it) {
      var k = normName(it.name);
      if (!k) return;
      (byName[k] = byName[k] || []).push(it);
    });
    var add = function (l) {
      if (!l || l.itemId) return;
      var c = byName[normName(l.name)];
      if (!c || c.length < 2) return;
      c.forEach(function (it) { out[it.id] = (out[it.id] || 0) + 1; });
    };
    (S.invoices || []).forEach(function (inv) { (inv.lines || []).forEach(add); });
    (S.suppliers || []).forEach(function (sp) { (sp.items || []).forEach(add); });
    return out;
  }

  /* سطور عرض السعر القديمة: الكمية كانت بتتكتب بالكيلو (25 كجم) والوزن بيتضرب تاني — بنحوّلها لوحدات */
  (function migrateQuoteQty() {
    if (S.settings && S.settings.quoteQtyV === 'v1') return;
    var ch = false;
    ((S.quote && S.quote.rows) || []).forEach(function (r) {
      if (!r) return;
      var m = /^([\d.]+)\s*(كجم|كيلو)/.exec(String(r.w || '').trim());
      if (!m) return;
      var kg = r2(r.kg);
      if (!(kg > 1)) return;
      var units = Math.round((Number(m[1]) / kg) * 100) / 100;
      if (!(units > 0)) return;
      r.w = String(units) + (r.u ? ' ' + r.u : '');
      ch = true;
    });
    if (S.settings) S.settings.quoteQtyV = 'v1';
    if (ch) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  })();

  /* ترحيل المخزون للمعادلة: أول المدة + الوارد − المبيعات.
     أول المدة = اللي كان متسجل كـ«مخزون» ناقص الوارد المسجل، عشان رقم كل نوع يفضل زي ما هو */
  (function migrateStockFormula() {
    var VER = 'v1';
    if (S.settings && S.settings.stockV === VER) return;
    var ch = false;
    (S.items || []).forEach(function (it) {
      if (it.opening == null || it.opening === '') {
        it.opening = legacyOpening(it);
        ch = true;
      }
    });
    if (S.settings) S.settings.stockV = VER;
    if (ch) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  })();

  /* أي أرقام عربية تتكتب في أي خانة تتحول انجليزي على طول */
  var AR_DIG = /[\u0660-\u0669\u06F0-\u06F9]/;
  function latDigits(str) {
    return String(str == null ? '' : str)
      .replace(/[\u0660-\u0669]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x06F0 + 48); });
  }
  function onlyNum(str) {
    var v = latDigits(str).replace(/[,\u066B\u066C]/g, '.').replace(/[^\d.]/g, '');
    var i = v.indexOf('.');
    if (i >= 0) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/\./g, '');
    return v;
  }
  function isNumField(t) { return !!(t && t.hasAttribute && t.hasAttribute('data-qnum') && !t.hasAttribute('data-dshow')); }
  document.addEventListener('focusin', function (e) {
    var t = e.target; if (!isNumField(t)) return;
    var v = String(t.value == null ? '' : t.value).trim();
    if (v === '' || parseFloat(v.replace(/[^\d.\-]/g, '')) === 0) { try { t.value = ''; } catch (err) { } }
  }, true);
  document.addEventListener('focusout', function (e) {
    var t = e.target; if (!isNumField(t)) return;
    if (String(t.value == null ? '' : t.value).trim() !== '') return;
    t.value = '0';
    try { t.dispatchEvent(new Event('input', { bubbles: true })); } catch (err) { }
  }, true);
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || typeof t.value !== 'string') return;
    if (t.hasAttribute && t.hasAttribute('data-qnum')) {
      var cv = onlyNum(t.value);
      if (cv !== t.value) {
        var a2 = null, b2 = null;
        try { a2 = t.selectionStart; b2 = t.selectionEnd; } catch (err0) { }
        t.value = cv;
        try { if (a2 != null) t.setSelectionRange(Math.max(0, a2 - 1), Math.max(0, b2 - 1)); } catch (err1) { }
      }
      return;
    }
    if (!AR_DIG.test(t.value)) return;
    var a = null, b = null;
    try { a = t.selectionStart; b = t.selectionEnd; } catch (err) { }
    t.value = latDigits(t.value);
    try { if (a != null) t.setSelectionRange(a, b); } catch (err2) { }
  }, true);

  function findItem(id) { return S.items.filter(function (x) { return x.id === id; })[0]; }
  function findCust(id) { return S.customers.filter(function (x) { return x.id === id; })[0]; }
  function findInv(id) { return S.invoices.filter(function (x) { return x.id === id; })[0]; }

  /* اسم الوحدة + وزنها في نفس المكان: «شيكارة 25 كجم» */
  function unitLbl(name, kg) {
    var n = String(name == null ? '' : name).trim();
    var k = r2(kg);
    if (!n) return '';
    return k > 1 ? n + ' ' + fmt(k) + ' كجم' : n;
  }
  /* ---------- المخزون: وارد / مخزون / مبيعات ---------- */
  function normName(v) { return String(v == null ? '' : v).toLowerCase().replace(/\s+/g, ' ').trim(); }
  /* سطر فاتورة أو سطر مورد بيخص النوع؟ بالـid الأول وبعدها بالاسم */
  function lineIsItem(it, l) {
    if (!it || !l) return false;
    var iid = String(it.id || '');
    /* السطر مربوط بنوع معيّن: نطابقه بالـid بس، عشان الأنواع اللي بنفس الاسم ميتلخبطوش */
    if (l.itemId) return !!iid && String(l.itemId) === iid;
    if (iid && l.iid) return String(l.iid) === iid;
    var a = normName(it.name), b = normName(l.name);
    return !!a && a === b;
  }
  function itemSales(itOrName, upToMonth) {
    var it = (itOrName && typeof itOrName === 'object') ? itOrName : null;
    var key = normName(it ? it.name : itOrName), qty = 0, val = 0;
    (S.invoices || []).forEach(function (inv) {
      if (inv.draft) return;
      if (upToMonth != null && String(inv.date || '').slice(0, 7) > upToMonth) return;
      (inv.lines || []).forEach(function (l) {
        if (it ? !lineIsItem(it, l) : normName(l.name) !== key) return;
        var kg = lineKg(l);
        var q = r2(r2(l.qty) * kg);
        qty = r2(qty + q);
        val = r2(val + r2(q * r2(l.price)));
      });
    });
    return { qty: qty, value: val };
  }
  /* الوارد: سطور الموردين للنوع — بالكيلو. month = شهر معين، أو null لكل الشهور */
  function itemIncoming(it, month) {
    var t = 0;
    (S.suppliers || []).forEach(function (sp) {
      (sp.items || []).forEach(function (l) {
        if (!lineIsItem(it, l)) return;
        if (month != null && String(l.date || '').slice(0, 7) !== month) return;
        var kg = unitKg(it, l.unit); if (!(kg > 0)) kg = 1;
        t = r2(t + r2(r2(l.qty) * kg));
      });
    });
    return t;
  }
  /* سطور موردين قديمة من غير تاريخ — بتتحسب في أول شهر */
  function itemIncomingUndated(it) {
    var t = 0;
    (S.suppliers || []).forEach(function (sp) {
      (sp.items || []).forEach(function (l) {
        if (!lineIsItem(it, l)) return;
        if (String(l.date || '').trim()) return;
        var kg = unitKg(it, l.unit); if (!(kg > 0)) kg = 1;
        t = r2(t + r2(r2(l.qty) * kg));
      });
    });
    return t;
  }
  function itemReceived(it) { return r2(it && it.received); }
  /* أول المدة: الرصيد اللي كان قبل ما الأبلكشن يتابع الوارد */
  function itemOpening(it) {
    if (it && it.opening != null && it.opening !== '') return r2(it.opening);
    return legacyOpening(it);
  }
  /* أول المدة للبيانات القديمة: الرصيد اللي كان متسجل ناقص الوارد المسجل، ومش بينزل تحت الصفر */
  function legacyOpening(it) {
    var rec = r2(it && it.received), inc = itemIncoming(it);
    var op = r2(rec - inc);
    return op > 0 ? op : 0;
  }
  /* ---------- المخزون = أول المدة + الوارد − المبيعات ---------- */
  var __stkSer = {};
  var __staleMap = null;
  function stockClearCache() { __stkSer = {}; }
  function stockMonths(it) {
    var set = {};
    (S.suppliers || []).forEach(function (sp) {
      (sp.items || []).forEach(function (l) {
        if (!lineIsItem(it, l)) return;
        var m = String(l.date || '').slice(0, 7);
        if (m) set[m] = 1;
      });
    });
    (S.invoices || []).forEach(function (inv) {
      if (inv.draft) return;
      var m = String(inv.date || '').slice(0, 7);
      if (!m) return;
      (inv.lines || []).forEach(function (l) { if (lineIsItem(it, l)) set[m] = 1; });
    });
    Object.keys(S.stock || {}).forEach(function (m) { if (S.stock[m] && S.stock[m][it.id] != null) set[m] = 1; });
    set[rpThisMonth()] = 1;
    return Object.keys(set).sort();
  }
  function stockSeries(it) {
    var key = String(it.id || it.name || '');
    if (__stkSer[key]) return __stkSer[key];
    var months = stockMonths(it), out = {}, prev = null;
    months.forEach(function (m, idx) {
      var rec = stockRecRaw(m, it.id) || {};
      var hasOpen = (rec.open != null && rec.open !== '');
      var open = hasOpen ? r2(rec.open) : (idx === 0 ? itemOpening(it) : prev);
      var inn = itemIncoming(it, m);
      if (idx === 0) inn = r2(inn + itemIncomingUndated(it));
      var sold = itemSales(it, m).qty;
      out[m] = { open: open, in: inn, sold: sold, rem: r2(open + inn - sold), hasOpen: hasOpen };
      prev = out[m].rem;
    });
    __stkSer[key] = out;
    return out;
  }
  function stockCalc(m, it) {
    var ser = stockSeries(it);
    if (ser[m]) return ser[m];
    var open = itemOpening(it), prevM = null;
    Object.keys(ser).forEach(function (mm) { if (mm < m) prevM = mm; });
    if (prevM != null) open = ser[prevM].rem;
    var inn = itemIncoming(it, m), sold = itemSales(it, m).qty;
    return { open: open, in: inn, sold: sold, rem: r2(open + inn - sold), hasOpen: false };
  }
  /* المخزون الحالي: آخر رصيد لحد الشهر ده */
  function itemStock(it) {
    var ser = stockSeries(it), cur = rpThisMonth(), last = null;
    Object.keys(ser).forEach(function (m) { if (m <= cur) last = m; });
    if (!last) return r2(itemOpening(it) + itemIncomingUndated(it));
    return ser[last].rem;
  }
  function itemMin(it) { return r2(it && it.min); }
  function itemLow(it) { var mn = itemMin(it); return mn > 0 && itemStock(it) <= mn; }
  function lowItems() { return (S.items || []).filter(itemLow); }
  var DAILYKEY = 'nour_dailyrep';
  function dailyRepShow() {
    var now = new Date();
    if (now.getDay() === 5) return false;
    if (now.getHours() < 17) return false;
    try { if (localStorage.getItem(DAILYKEY) === todayStr()) return false; } catch (e) { }
    return true;
  }
  function dailyRepDone() { try { localStorage.setItem(DAILYKEY, todayStr()); } catch (e) { } }

  var VAT_RATE = 0.14; /* نسبة ضريبة القيمة المضافة — مكان واحد بس */
var UNITS = ['علبة', 'لتر', 'شيكارة', 'جالون', 'صفيحة', 'برميل', 'متر', 'كرتونة'];
  /* الوزن الافتراضي المرتبط بالوحدة (كجم) — الوزن يفضل قابل للتعديل بعد كده */
  var UNIT_WEIGHT = { 'شيكارة': 10, 'كيلو': 1, 'كجم': 1 };
  /* وحدات النوع: [{name:'شيكارة', kg:10}, ...] */
  function itemUnits(it) {
    if (!it) return [];
    if (it.units && it.units.length) {
      return it.units.map(function (u) { return { name: String(u.name || '').trim(), kg: r2(u.kg), price: r2(u.price) }; }).filter(function (u) { return u.name; });
    }
    if (it.unit) return [{ name: it.unit, kg: (UNIT_WEIGHT[it.unit] != null ? UNIT_WEIGHT[it.unit] : 1) }];
    return [];
  }
  /* سعر الكيلو للوحدة: سعر الوحدة لو متحدد، وإلا سعر بيع النوع */
  function unitSale(it, unitName) {
    /* السعر دايماً من البيع/كجم — مفيش سعر وحدة */
    return r2(it && it.sale);
  }
  function unitKg(it, unitName) {
    var us = itemUnits(it);
    for (var i = 0; i < us.length; i++) if (us[i].name === unitName) return us[i].kg;
    return UNIT_WEIGHT[unitName];
  }
  var SHOW_PAID_BADGE = true; /* شارة «مدفوعة» الخضرا — خليها false تشيلها من كل الأبلكشن */
  /* كمية × وزن الوحدة × السعر — السطور القديمة اللي ملهاش وزن تتحسب كمية × سعر زي الأول */
  function lineKg(l) {
    if (!l || l.kg == null || l.kg === '') return 1;
    var k = r2(l.kg);
    return k > 0 ? k : 1;
  }
  function lineAmt(l) { return r2(r2(l.qty) * lineKg(l) * r2(l.price)); }
  function invTotals(inv) {
    var sub = 0;
    (inv.lines || []).forEach(function (l) { sub = r2(sub + lineAmt(l)); });
    var disc = r2(inv.discount || 0), ship = r2(inv.shipping || 0);
    var base = r2(sub - disc);
    var vatOn = !!inv.vat;
    var vat = vatOn ? r2(base * VAT_RATE) : 0;
    var total = r2(base + vat + ship);
    var paid = (inv.paid == null || inv.paid === '') ? total : r2(inv.paid);
    return { sub: sub, disc: disc, ship: ship, base: base, vat: vat, vatOn: vatOn, rate: VAT_RATE, total: total, paid: paid, rem: r2(total - paid) };
  }
  /* المستحقات القديمة على العميل قبل الفاتورة الحالية */
  function custDue(cust, excludeInvId) {
    var cid = cust && cust.id ? String(cust.id) : '';
    var nm = normName(cust && cust.name);
    var due = 0, n = 0;
    (S.invoices || []).forEach(function (inv) {
      if (!inv || inv.draft) return;
      if (excludeInvId && inv.id === excludeInvId) return;
      var sameId = cid && inv.customerId && String(inv.customerId) === cid;
      var sameNm = nm && normName(inv.cName) === nm;
      if (!sameId && !sameNm) return;
      var t = invTotals(inv);
      if (t.rem > 0) { due = r2(due + t.rem); n++; }
    });
    return { due: due, count: n };
  }

  /* ---------- phones ---------- */
  function normPhone(v) {
    var raw = String(v == null ? '' : v).trim();
    if (!raw) return '';
    raw = raw.replace(/[\u0660-\u0669]/g, function (ch) { return String(ch.charCodeAt(0) - 0x0660); })
             .replace(/[\u06F0-\u06F9]/g, function (ch) { return String(ch.charCodeAt(0) - 0x06F0); })
             .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '');
    var d = raw.replace(/[^\d]/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.charAt(0) === '0') d = '20' + d.slice(1);
    else if (d.length === 10 && d.charAt(0) === '1') d = '20' + d;
    if (d.indexOf('20') === 0 && d.length >= 11 && d.length <= 12) return '+' + d;
    if (d.length >= 11) return '+' + d;
    return d;
  }
  function showPhone(v) {
    var p = String(v == null ? '' : v);
    if (p.indexOf('+20') === 0) return '0' + p.slice(3);
    return p;
  }

  window.Bebo = { fmt: fmt, r2: r2, esc: esc, dmy: dmy, todayStr: todayStr, invTotals: invTotals, tafqeet: tafqeet, normPhone: normPhone, showPhone: showPhone, VAT_RATE: VAT_RATE };


  /* ---------- icons ---------- */
  var ICONS = {
    receipt: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1z"/><path d="M9 8h6M9 12h6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h3l2.4 12.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21 7H6"/>',
    eye: '<path d="M2 12s3.6-6.4 10-6.4S22 12 22 12s-3.6 6.4-10 6.4S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v9"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    wa: '<path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20zm4.4-5.9c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.1-.2 0-.4.1-.5l.5-.6c.1-.2.2-.3.1-.5l-.7-1.7c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.4-.3.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.8 4.4 3.8 1.6.6 2.3.7 3.1.6.5-.1 1.4-.6 1.6-1.2.2-.6.2-1.1.1-1.2z"/>',
    arrow: '<path d="M4 12h15"/><path d="M13 6l6 6-6 6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M4.5 18l5-5 4 4 3-3 3 3"/>',
    sheet: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    alert: '<path d="M12 3 2.6 20h18.8L12 3z"/><path d="M12 9.4v4.6"/><path d="M12 17.2v.1"/>',
    truck: '<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7 12.8 12.8 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4 12.8 12.8 0 0 0 2.8.7A2 2 0 0 1 22 16.9z"/>',
    down: '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20.5 20.5l-4.2-4.2"/>',
    reportSearch: '<path d="M10.6 2.6h5.6L20.4 6.8v11a1.2 1.2 0 0 1-1.2 1.2h-8.6a1.2 1.2 0 0 1-1.2-1.2V3.8a1.2 1.2 0 0 1 1.2-1.2z"/><path d="M16.2 2.6v4.2h4.2"/><path d="M12.6 11.4h5.2"/><circle cx="8.2" cy="15.6" r="5.5" fill="#344D65" stroke="none"/><circle cx="8.2" cy="15.6" r="4.1"/><path d="M11.2 18.6l3.6 3.6"/>',
  };
  function ic(name, size, fill) {
    var p = ICONS[name] || '';
    return '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="' + (fill ? 'currentColor' : 'none') + '" stroke="' + (fill ? 'none' : 'currentColor') + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:block">' + p + '</svg>';
  }

  /* ---------- toast ---------- */
  var toastT = null;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.hidden = false; el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove('show'); el.hidden = true; }, 2400);
  }

  /* ---------- sound (اتشال — مفيش صوت تأكيد) ---------- */
  function playSfx() { return; }

  /* ---------- قفل الخلفية لما أي بوب-أب مفتوح ---------- */
  var scrollLocked = false, scrollLockY = 0;
  function anyOverlayOpen() {
    var p = $('#popWrap'), s = $('#sheetWrap');
    return !!((p && !p.hidden) || (s && !s.hidden));
  }
  function syncScrollLock() { return; }

  /* ---------- sheet ---------- */
  var sheetPushed = false;
  function sheetVisible() {
    var w = $('#sheetWrap');
    return !!(w && !w.hidden && w.classList.contains('open'));
  }
  function panelHost() {
    var h = $('#inlineSec .inl-b');
    if (h) return h;
    return $('#view');
  }
  function parkPanel(el) {
    var app = $('#app');
    if (el && app && el.parentNode !== app) app.appendChild(el);
  }
  function openSheet(html, noClose) {
    var tst = $('#toast');
    if (tst) { tst.classList.remove('show'); tst.hidden = true; }
    if (popVisible()) closePop(true);
    var w = $('#sheetWrap');
    var host = panelHost();
    if (host && w.parentNode !== host) host.appendChild(w);
    w.hidden = false;
    w.classList.add('inline');
    w.innerHTML = (noClose ? '' : '<div class="inl-panel-h"><button type="button" class="inl-close" id="sheetX">إغلاق</button></div>') + '<div class="sheet">' + html + '</div>';
    var sx = w.querySelector('#sheetX'); if (sx) sx.addEventListener('click', function () { closeSheet(); });
    requestAnimationFrame(function () { w.classList.add('open'); });
    setTimeout(function () { try { w.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } }, 70);
    return w;
  }
  function closeSheet(skipHistory) {
    quoteNewItemRow = -1;
    var w = $('#sheetWrap'); if (!w) return;
    w.classList.remove('open'); w.hidden = true; w.innerHTML = '';
    sheetPushed = false;
  }
  function popVisible() { var p = $('#popWrap'); return !!(p && !p.hidden); }
  var popPushed = false;
  function openPop(html, noX) {
    var p = $('#popWrap'); if (!p) return null;
    var tst = $('#toast'); if (tst) { tst.classList.remove('show'); tst.hidden = true; }
    var host = panelHost();
    if (host && p.parentNode !== host) host.appendChild(p);
    p.hidden = false;
    p.classList.add('inline');
    p.innerHTML = (noX ? '' : '<div class="inl-panel-h"><button type="button" class="inl-close" id="popX">إغلاق</button></div>') + '<div class="pop-sheet pop-plain">' + html + '</div>';
    var px = p.querySelector('#popX'); if (px) px.onclick = function () { closePop(); };
    requestAnimationFrame(function () { p.classList.add('open'); });
    setTimeout(function () { try { p.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } }, 70);
    return p;
  }
  function closePop(skipHistory) {
    var p = $('#popWrap'); if (!p) return;
    p.classList.remove('open'); p.hidden = true; p.innerHTML = '';
  }
  function closeTop(skipHistory) { if (popVisible()) closePop(); else closeSheet(skipHistory); }
  window.addEventListener('popstate', function () {
    if (popVisible()) {
      if (typeof ipBackOne === 'function' && ipBackOne()) {
        /* فضلنا جوه صفحة الاختيار — نرجّع الحالة عشان زر الباك يفضل شغال */
        try { history.pushState({ beboSheet: 1 }, ''); sheetPushed = true; } catch (e) { }
        return;
      }
      closePop(true);
      if (sheetVisible()) { try { history.pushState({ beboSheet: 1 }, ''); sheetPushed = true; } catch (e) { } }
      else { sheetPushed = false; }
      return;
    }
    if (sheetVisible()) { sheetPushed = false; closeSheet(true); render(); }
  });
  function confirmSheet(text, onYes, onCancel, opts) {
    opts = opts || {};
    var title = opts.title || text;
    var sub = opts.title ? text : (opts.sub || '');
    var yes = opts.yes || 'أيوة';
    var no = opts.no || 'رجوع';
    var html = '<div class="cf">' +
      '<div class="cf-ic' + (opts.ok ? ' ok' : '') + '">' + (opts.ok ? '&#10003;' : '!') + '</div>' +
      '<div class="cf-t">' + esc(title) + '</div>' +
      (sub ? '<div class="cf-s">' + esc(sub) + '</div>' : '') +
      '<div class="cf-acts">' +
      '<button class="btn ' + (opts.ok ? '' : 'danger') + ' wide" id="cfYes">' + esc(yes) + '</button>' +
      '<button class="btn ghost wide" data-cancel>' + esc(no) + '</button>' +
      '</div></div>';
    if (sheetVisible()) openPop(html, true); else openSheet(html, true);
    $('#cfYes').onclick = function () { closeTop(true); onYes(); };
    $('[data-cancel]').onclick = function () { closeTop(true); if (onCancel) onCancel(); };
  }

  /* ---------- draft ---------- */
  var MIN_LINES = 5;
  function blankLine() { return { itemId: '', name: '', unit: '', qty: '', price: '' }; }
  function padLines(d) {
    if (!d || !d.lines) return;
    d.lines = d.lines.filter(function (l) { return String((l && l.name) || '').trim(); });
  }
  function emptyDraft() {
    var ls = [];
    return {
      id: '', no: nextInvNo(), date: todayStr(), customerId: '', cName: '', cPhone: '', cArea: '',
      lines: ls, discount: '', shipping: '', paid: '', note: '', vat: false
    };
  }
  var draft = null;
  function saveDraft() { try { localStorage.setItem(DKEY, JSON.stringify(draft)); } catch (e) { } }
  function clearDraft() { draft = null; try { localStorage.removeItem(DKEY); } catch (e) { } }
  function draftHasContent(d) {
    if (!d) return false;
    if (String(d.cName || '').trim()) return true;
    var ls = d.lines || [];
    for (var i = 0; i < ls.length; i++) { if (String(ls[i].name || '').trim()) return true; }
    return false;
  }
  /* الفاتورة اللي لسه مكتوبة بتتحفظ كمسودة في قايمة الفواتير بدل ما نسأل */
  function parkDraft() {
    var d = draft;
    if (!d) { try { d = JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch (e) { d = null; } }
    if (!draftHasContent(d)) return false;
    if (d.id) { var cur = findInv(d.id); if (cur && !cur.draft) return false; }
    padLines(d);
    if (!d.id) d.id = uid();
    d.draft = true;
    d.no = parseInt(d.no, 10) || (nextInvNo());
    d.date = d.date || todayStr();
    d.createdAt = d.createdAt || new Date().toISOString();
    d.savedAt = new Date().toISOString();
    var ex = findInv(d.id);
    if (ex) Object.assign(ex, d); else S.invoices.push(d);
    save();
    clearDraft();
    return true;
  }
  function parkedDraft() {
    var ds = S.invoices.filter(function (x) { return x.draft; });
    ds.sort(function (a, b) { return String(b.savedAt || b.createdAt || '').localeCompare(String(a.savedAt || a.createdAt || '')); });
    return ds[0] || null;
  }
  function askResume(onResume, onFresh) {
    openSheet('<div class="sheet-h">فيه فاتورة لسه مخلصتش — نكملها ولا نبدأ واحدة جديدة؟</div>' +
      '<div class="resume-acts">' +
      '<button class="btn wide" id="rsResume">كمّل الفاتورة</button>' +
      '<button class="btn ghost wide" id="rsFresh">امسحها وابدأ جديدة</button>' +
      '</div>');
    var a = $('#rsResume'), b = $('#rsFresh');
    if (a) a.onclick = function () { onResume(); };
    if (b) b.onclick = function () { onFresh(); };
  }
  function newInvoiceFlow() {
    if (!draft) ensureDraft();
    if (!draft) { toast('مش لاقي'); return; }
    customerPickerSheet();
    return;
    var mem = draft;
    if (!mem) { try { mem = JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch (e) { mem = null; } }
    var parked = parkedDraft();
    var memOpen = !!(mem && !mem.id && draftHasContent(mem));
    if (!parked && !memOpen) { clearDraft(); openInvoiceSheet(''); return; }
    askResume(function () {
      if (parked) { clearDraft(); openInvoiceSheet(parked.id); }
      else { openInvoiceSheet('', true); }
    }, function () {
      if (parked) { S.invoices = S.invoices.filter(function (x) { return x.id !== parked.id; }); save(); }
      clearDraft();
      openInvoiceSheet('');
    });
  }
  function ensureDraft() {
    if (draft) return draft;
    try {
      var raw = localStorage.getItem(DKEY);
      if (raw) {
        draft = JSON.parse(raw);
        if (draft && typeof draft === 'object') {
          if (draft.lines) { mergeDupLines(draft.lines); padLines(draft); }
          return draft;
        }
      }
    } catch (e) { }
    draft = emptyDraft(); saveDraft(); return draft;
  }
  function draftFromInvoice(id) {
    var inv = findInv(id); if (!inv) return null;
    draft = {
      id: inv.id, no: inv.no, date: inv.date, customerId: inv.customerId || '', cName: inv.cName || '',
      cPhone: inv.cPhone || '', cArea: inv.cArea || '',
      vat: !!inv.vat,
      lines: (inv.lines || []).map(function (l) { var it = l.itemId ? findItem(l.itemId) : S.items.filter(function (x) { return x.name === l.name; })[0]; return { itemId: it ? it.id : '', name: l.name, unit: l.unit, kg: l.kg, qty: l.qty, price: l.price }; }),
      discount: inv.discount || '', shipping: inv.shipping || '', paid: inv.paid, note: inv.note || '',
      draft: !!inv.draft, createdAt: inv.createdAt || ''
    };
    mergeDupLines(draft.lines);
    padLines(draft);
    saveDraft(); return draft;
  }
  function draftTotals(d) { return invTotals({ lines: d.lines, discount: d.discount, shipping: d.shipping, paid: d.paid, vat: d.vat }); }

  /* ---------- آخر شاشة — البرنامج يفتح على نفس المكان ---------- */
  var UIKEY = 'bebo_ui_v1';
  function readUI() {
    try { var u = JSON.parse(localStorage.getItem(UIKEY) || 'null'); return (u && u.name) ? u : null; } catch (e) { return null; }
  }
  function saveUI(patch) {
    try {
      var u = readUI() || { name: 'invoices', id: '' };
      for (var k in patch) { if (Object.prototype.hasOwnProperty.call(patch, k)) u[k] = patch[k]; }
      u.at = Date.now();
      localStorage.setItem(UIKEY, JSON.stringify(u));
    } catch (e) { }
  }
  function clearUI() { try { localStorage.removeItem(UIKEY); } catch (e) { } }

  /* ---------- صفحة واحدة: مفيش مسارات ولا URL بيتغير ---------- */
  var route = { name: 'home', id: '' };
  var inline = null;
  var TITLES = { home: 'الرئيسية', invoices: 'الفواتير', new: 'فاتورة جديدة', edit: 'تعديل فاتورة', invoice: 'فاتورة', data: 'التقارير', more: 'المزيد', quote: 'عرض سعر', plist: 'قائمة المنتجات', report: 'التقرير', sup: 'الموردين', cust: 'العملاء', stock: 'حركة المخزون', form: 'فاتورة جديدة' };

  function hrefToInline(href) {
    var h = String(href || '').replace(/^#\/?/, '');
    var p = h.split('/').filter(Boolean);
    return { name: p[0] || 'home', id: p[1] || '' };
  }
  function cleanUrl() { try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) { } }
  var inlineAnchor = '';
  var inlineAnchorIdx = 0;
  var inlineIsTile = false;
  function anchorEl() {
    if (!inlineAnchor) return null;
    var list = [];
    try { list = document.querySelectorAll('#view a[href="' + String(inlineAnchor).replace(/["\\]/g, '\\$&') + '"]'); } catch (e) { list = []; }
    if (!list.length) return null;
    return list[Math.min(inlineAnchorIdx, list.length - 1)] || list[0];
  }
  function scrollToInline() {
    var go = function () {
      var s = $('#inlineSec'); if (!s) return;
      var sy = window.scrollY || window.pageYOffset || 0;
      var top = s.getBoundingClientRect().top + sy - 88;
      /* دوسة على أيقونة: نسيب صف الأيقونات كله ظاهر فوق */
      if (inlineIsTile) {
        var grp = document.querySelector('#view .g3-grp');
        if (grp) top = Math.min(top, grp.getBoundingClientRect().top + sy - 88);
      } else {
        var a = anchorEl();
        var box = null;
        try { box = a ? (a.closest('.g3-grp, .g3-last, .g3-row, .g3-stats, .g3-low, .card') || a) : null; } catch (e) { box = null; }
        if (box) top = Math.min(top, box.getBoundingClientRect().top + sy - 88);
      }
      try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
      catch (e) { window.scrollTo(0, Math.max(0, top)); }
    };
    setTimeout(go, 140);
    setTimeout(go, 420);
    setTimeout(go, 780);
  }
  /* القسم بيتحط تحت الأيقونة اللي اتضغطت على طول */
  function placeSection() {
    var s = $('#inlineSec'); if (!s) return;
    var a = anchorEl();
    if (!a) return;
    var isTile = !!(a.classList && a.classList.contains('g3-act'));
    var box = null;
    if (isTile) {
      /* أيقونة: القسم يفتح تحت صف الأيقونات كله عشان الأيقونات تفضل ظاهرة فوق */
      var grps = document.querySelectorAll('#view .g3-grp');
      if (grps.length) box = grps[grps.length - 1];
    }
    if (!box) { try { box = a.closest('.g3-grp, .g3-last, .g3-row, .g3-stats, .g3-low, .card'); } catch (e) { box = null; } }
    if (!box) box = a;
    if (box && box.parentNode) box.parentNode.insertBefore(s, box.nextSibling);
    if (isTile) a.classList.add('g3-on');
  }
  function scrollAnchorBack(href) {
    if (!href) return;
    setTimeout(function () {
      var a = null;
      try { a = document.querySelector('#view a[href="' + String(href).replace(/["\\]/g, '\\$&') + '"]'); } catch (e) { a = null; }
      if (!a) return;
      var box = null;
      try { box = a.closest('.g3-grp, .g3-last, .g3-row, .g3-stats, .g3-low, .card'); } catch (e) { box = null; }
      if (!box) box = a;
      var top = box.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0) - 88;
      try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { window.scrollTo(0, Math.max(0, top)); }
    }, 150);
  }
  function closeInline() { var h = inlineAnchor; inline = null; invSheetOpen = false; inlineAnchor = ''; inlineAnchorIdx = 0; inlineIsTile = false; render(); scrollAnchorBack(h); }
  function openInline(href, el) {
    var t = hrefToInline(href);
    if (t.name === 'home') { closeInline(); return; }
    var idx = 0, isTile = false;
    try {
      var list = document.querySelectorAll('#view a[href="' + String(href).replace(/["\\]/g, '\\$&') + '"]');
      var target = el || null;
      if (target) { for (var i = 0; i < list.length; i++) { if (list[i] === target) { idx = i; break; } } }
      isTile = !!(target && target.classList && target.classList.contains('g3-act'));
    } catch (e) { idx = 0; isTile = false; }
    if (t.name === 'new' || t.name === 'edit') {
      /* نفس الأيقونة تاني = تقفل */
      if (inline && inline.name === 'form') { inlineAnchor = ''; closeInvoiceSheet(); return; }
      inlineAnchor = href; inlineAnchorIdx = idx; inlineIsTile = isTile;
      openInvoiceSheet(t.name === 'edit' ? t.id : ''); return;
    }
    if (inline && inline.name === t.name && String(inline.id || '') === String(t.id || '')) { closeInline(); return; }
    inline = t;
    inlineAnchor = href; inlineAnchorIdx = idx; inlineIsTile = isTile;
    invSheetOpen = false;
    render();
    scrollToInline();
  }

  function render() {
    stockClearCache();
    route = { name: 'home', id: '' };
    renderBase();
  }

  function sectionHtml() {
    if (!inline) return '';
    var n = inline.name, title = TITLES[n] || '', body = '';
    if (n === 'form') {
      title = (draft && draft.id) ? (draft.draft ? 'مسودة — لسه ما اتحفظتش' : 'تعديل فاتورة رقم ' + draft.no) : 'فاتورة جديدة';
      body = '<div id="invSheetBody" class="inv-inline">' + newView() + '</div>';
    }
    else if (n === 'invoice') { body = invoiceView(inline.id); title = 'فاتورة'; }
    else if (n === 'data') body = dataView();
    else if (n === 'more') body = moreView();
    else if (n === 'quote') body = quoteView();
    else if (n === 'plist') body = plistView();
    else if (n === 'report') body = reportView();
    else if (n === 'sup') body = supView();
    else if (n === 'cust') body = custView();
    else if (n === 'stock') body = stockView();
    else if (n === 'invoices') body = invoicesView();
    else return '';
    /* عرض سعر وقائمة منتجات بيتنقلوا من الأيقونات اللي فوق — مفيش شريط تاني مكرر */
    var head;
    if (n === 'quote' || n === 'plist') {
      head = '<div class="inl-h inl-min"><button type="button" class="inl-x" id="inlClose">إغلاق</button></div>';
    } else {
      head = '<div class="inl-h"><b>' + esc(title) + '</b>' +
        '<button type="button" class="inl-x" id="inlClose">إغلاق</button></div>';
    }
    return '<div class="inl" id="inlineSec" data-inl="' + esc(n) + '">' +
      head +
      '<div class="inl-b">' + body + '</div></div>';
  }

  function wireSection() {
    if (!inline) return;
    var n = inline.name;
    if (n === 'form') { wireNew(); syncHdrCount(); }
    else if (n === 'invoice') wireInvoice();
    else if (n === 'data') wireData();
    else if (n === 'more') wireMore();
    else if (n === 'quote') wireQuote();
    else if (n === 'plist') wirePlist();
    else if (n === 'report') wireReport();
    else if (n === 'sup') wireSup();
    else if (n === 'cust') wireCust();
    else if (n === 'stock') wireStock();
    else if (n === 'invoices') wireInvoices();
    var x = $('#inlClose');
    if (x) x.onclick = function () { if (inline && inline.name === 'form') closeInvoiceSheet(); else closeInline(); };
  }

  var lastRouteKey = '';
  var navStack = [];
  function pushNav(k) { if (navStack[navStack.length - 1] !== k) navStack.push(k); }
  function barBackGo() { closeInline(); }
  function syncBackBtn() { var b = $('#barBack'); if (b) b.hidden = true; }
  function renderBase() {
    var v = $('#view'); if (!v) return;
    parkPanel($('#sheetWrap')); parkPanel($('#popWrap'));
    v.innerHTML = homeView();
    placeSection();
    wireHome();
    wireSection();
    var t = $('#barTitle'); if (t) t.textContent = 'الرئيسية';
    syncBackBtn();
    setTabs();
    var fb = $('#fabBar'); if (fb) fb.classList.remove('show');
    v.classList.remove('has-fab');
    v.classList.remove('has-bar');
  }

  /* ---------- invoice sheet ---------- */
  var invSheetOpen = false;
  function placeInvFoot(sheet) { return; }

  function syncHdrCount() {
    var b = document.getElementById('hdrItems'); if (!b) return;
    var n = (draft && draft.lines) ? draft.lines.filter(function (l) { return String(l.name || '').trim(); }).length : 0;
    var p = b.querySelector('.hdr-plus'); if (!p) return;
    p.textContent = n > 0 ? n : '+';
    p.classList.toggle('is-cnt', n > 0);
  }

  function openInvoiceSheet(id, keep) {
    if (id) {
      draftFromInvoice(id);
      if (!draft) { toast('مش لاقي الفاتورة'); return; }
    } else if (!keep) { ensureDraft(); }
    if (!draft) ensureDraft();
    inline = { name: 'form', id: id || '' };
    invSheetOpen = true;
    render();
    scrollToInline();
  }
  function refreshInvoiceSheet() {
    if (!invSheetOpen || !inline || inline.name !== 'form') return false;
    var body = $('#invSheetBody'); if (!body) return false;
    var y = window.scrollY;
    body.innerHTML = newView();
    body.classList.add('inv-empty');
    wireNew();
    syncHdrCount();
    var hb = $('#inlineSec .inl-h b');
    if (hb) hb.textContent = (draft && draft.id) ? (draft.draft ? 'مسودة — لسه ما اتحفظتش' : 'تعديل فاتورة رقم ' + draft.no) : 'فاتورة جديدة';
    applyDupFlash();
    window.scrollTo(0, y);
    return true;
  }
  function redrawForm() { if (!refreshInvoiceSheet()) render(); }
  function maybeGrowLines() {
    if (!draft) return false;
    var last = draft.lines[draft.lines.length - 1];
    if (last && String(last.name || '').trim()) { draft.lines.push(blankLine()); saveDraft(); return true; }
    return false;
  }
  function reopenInvoiceSheet() { openInvoiceSheet('', true); }
  function closeInvoiceSheet() {
    if (draft && !draft.id) parkDraft();
    var h = inlineAnchor;
    invSheetOpen = false; inline = null; inlineAnchor = ''; inlineAnchorIdx = 0; inlineIsTile = false;
    render();
    scrollAnchorBack(h);
  }
  function confirmDeleteInvoice() {
    if (!draft || !draft.id) return;
    var id = draft.id, no = draft.no;
    confirmSheet('الفاتورة رقم ' + no + ' هتتشال من السجل ومش هينفع ترجع تاني.', function () {
      S.invoices = S.invoices.filter(function (x) { return x.id !== id; });
      save(); clearDraft(); toast('اتحذفت');
      invSheetOpen = false; inline = { name: 'invoices', id: '' };
      renderBase();
      scrollToInline();
    }, function () { reopenInvoiceSheet(); }, { title: 'مسح الفاتورة؟', yes: 'مسح الفاتورة', no: 'رجوع' });
  }
  function setTabs() {
    var map = { home: 'home', invoices: 'invoices', invoice: 'invoices', data: 'home', more: 'more' };
    $$('.tab').forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-r') === map[route.name]); });
    /* الرئيسية صفحة واحدة — من غير شريط تحت */
    var nav = $('#tabs'); if (nav) nav.style.display = (route.name === 'home') ? 'none' : '';
  }
  /* أي لينك جوّه الصفحة بيفتح قسمه في نفس الصفحة — من غير ما الـURL يتغير */
  document.addEventListener('click', function (e) {
    var a = (e.target && e.target.closest) ? e.target.closest('a[href^="#/"]') : null;
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    openInline(a.getAttribute('href'), a);
  }, true);
  /* أي لينك قديم بيحط # في العنوان: نرجّعه للرئيسية ونفتح القسم جواها */
  window.addEventListener('hashchange', function () {
    var h = location.hash;
    cleanUrl();
    if (!h || h === '#/' ) { closeInline(); return; }
    openInline(h);
  });

  /* ---------- invoices list ---------- */
  /* ---------- الرئيسية: أرقام + مخزون ---------- */
  /* ---------- الرئيسية: صفحة واحدة ---------- */
  function g3Plural(n) {
    n = Math.abs(n) || 0;
    if (n === 1) return 'فاتورة';
    if (n === 2) return 'فاتورتين';
    if (n >= 3 && n <= 10) return 'فواتير';
    return 'فاتورة';
  }
  function g3Stat(label, val, sub, cls, href) {
    return '<a class="g3-st' + (cls ? ' ' + cls : '') + '" href="' + href + '">' +
      '<span>' + label + '</span><b class="num">' + val + '</b><i>' + sub + '</i></a>';
  }
  function g3Act(href, icon, label, pri) {
    return '<a class="g3-act' + (pri ? ' pri' : '') + '" href="' + href + '">' +
      '<i>' + ic(icon, 17) + '</i><b>' + label + '</b></a>';
  }
  function homeView() {
    var realInvs = S.invoices.filter(function (x) { return !x.draft; });
    var today = todayStr(), mon = rpThisMonth();
    var todayTotal = 0, todayCount = 0, remTotal = 0, remCount = 0, monthCount = 0;
    realInvs.forEach(function (x) {
      var t = invTotals(x);
      if (x.date === today) { todayTotal = r2(todayTotal + t.total); todayCount++; }
      if (String(x.date || '').slice(0, 7) === mon) monthCount++;
      var r = Math.max(0, t.rem);
      if (r > 0) { remTotal = r2(remTotal + r); remCount++; }
    });
    var rm = rpMonthData(mon);
    var lows = lowItems().sort(function (a, b) { return itemStock(a) - itemStock(b); });
    var low = lows.length ? lows[0] : null;
    var lowHtml = low ? '<a class="g3-low" href="#/stock">' +
      '<i>' + ic('alert', 15) + '</i>' +
      '<div class="l"><b>' + esc(low.name) + (low.cat ? ' · ' + esc(low.cat) : '') + '</b>' +
      '<span>باقي ' + fmt(itemStock(low)) + ' كجم' + (itemMin(low) > 0 ? ' — الحد ' + fmt(itemMin(low)) + ' كجم' : '') +
      (lows.length > 1 ? ' · و' + (lows.length - 1) + ' كمان' : '') + '</span></div>' +
      '<em>قرب يخلص</em></a>' : '';
    var last = realInvs.slice().sort(function (a, b) {
      var da = String(a.date || ''), db = String(b.date || '');
      if (da !== db) return da < db ? 1 : -1;
      return (b.no || 0) - (a.no || 0);
    }).slice(0, 3);
    var lastHtml = last.map(function (x) {
      var t = invTotals(x), rem = Math.max(0, t.rem);
      return '<a class="g3-inv" href="#/invoice/' + esc(x.id) + '">' +
        '<div class="w"><b>' + esc(x.cName || 'عميل نقدي') + '</b><span>فاتورة ' + esc(String(x.no)) + ' · ' + dmy(x.date) + '</span></div>' +
        '<div class="a num">' + fmt(t.total) + '</div>' +
        '<em class="' + (rem > 0 ? 'due' : 'ok') + '">' + (rem > 0 ? 'غير مدفوعة' : 'مدفوعة') + '</em>' +
        '<svg class="ch" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l-6 6 6 6"/></svg></a>';
    }).join('');
    return '<div class="g3">' +
      '<div class="g3-stats">' +
      g3Stat('مبيعات اليوم', fmt(todayTotal), todayCount + ' ' + g3Plural(todayCount), '', '#/report') +
      g3Stat('مبيعات الشهر', fmt(rm.sales), monthCount + ' ' + g3Plural(monthCount), '', '#/report') +
      g3Stat('فلوس عند العملاء', fmt(remTotal), remCount + ' ' + g3Plural(remCount), 'due', '#/invoices') +
      '</div>' +
      lowHtml +
      '<div class="g3-grp sell"><div class="g3-h"><i></i><b>المبيعات</b></div><div class="g3-row3">' +
      g3Act('#/new', 'receipt', 'فاتورة') +
      g3Act('#/quote', 'sheet', 'عرض سعر') +
      g3Act('#/plist', 'box', 'قائمة منتجات') +
      '</div></div>' +
      '<div class="g3-grp work"><div class="g3-h"><i></i><b>المخزون</b></div><div class="g3-row3">' +
      g3Act('#/stock', 'box', 'المخزون') +
      g3Act('#/sup', 'truck', 'الموردين') +
      g3Act('#/cust', 'person', 'العملاء') +
      '</div></div>' +
      '<div class="card g3-last"><div class="g3-lh"><b>آخر الفواتير</b><a href="#/invoices">الكل</a></div>' +
      (lastHtml || '<div class="g3-none">لسه مفيش فواتير</div>') + '</div>' +
      '<a class="g3-row" href="#/report"><i>' + ic('chart', 17) + '</i><b>التقارير</b>' +
      '<svg class="ch" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l-6 6 6 6"/></svg></a>' +
      sectionHtml() +
      '</div>';
  }
  function wireHome() { }

  /* ---------- تحويل عرض السعر لفاتورة ---------- */
  function quoteLines() {
    var q = ensureQuote(), out = [];
    (q.rows || []).forEach(function (r) {
      var nm = String((r && r.t) || '').trim();
      if (!nm) return;
      var it = r.iid ? findItem(r.iid) : null;
      if (!it) { for (var k = 0; k < S.items.length; k++) { if (S.items[k].name === nm) { it = S.items[k]; break; } } }
      var unit = quoteRowUnit(r) || (it && itemUnits(it)[0] ? itemUnits(it)[0].name : '') || '';
      var kg = it ? (unitKg(it, unit) || 1) : 1;
      out.push({
        itemId: it ? it.id : '', name: nm, unit: unit, kg: kg,
        qty: r2(quoteQtyOnly(r)) || 1, price: r2(r.p)
      });
    });
    return out;
  }
  function quoteToInvoice() {
    var lines = quoteLines();
    if (!lines.length) { toast('عرض السعر مفيهوش أنواع'); return; }
    var go = function () {
      draft = emptyDraft();
      draft.lines = lines;
      draft.date = todayStr();
      draft.no = nextInvNo();
      saveDraft();
      openInvoiceSheet('', true);
      toast('جاهزة كفاتورة — اختار العميل واحفظ');
    };
    var d = draft;
    if (!d) { try { d = JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch (e) { d = null; } }
    if (d && draftHasContent(d)) {
      confirmSheet('عندك فاتورة مفتوحة لسه ما اتحفظتش. نحوّلها لعرض السعر ده ونمسحها؟',
        go, function () { }, { title: 'تحويل لفاتورة؟', yes: 'حوّل وامسح', no: 'رجوع' });
      return;
    }
    go();
  }

  /* ---------- التقرير الشهري ---------- */
  var RP_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var reportMonth = '';
  function rpThisMonth() { return String(todayStr() || '').slice(0, 7); }
  function rpLabel(m) {
    var y = +String(m).slice(0, 4), mo = +String(m).slice(5, 7);
    return (RP_MONTHS[mo - 1] || '') + ' ' + y;
  }
  function rpShift(m, d) {
    var y = +String(m).slice(0, 4), mo = +String(m).slice(5, 7) + d;
    while (mo < 1) { mo += 12; y--; }
    while (mo > 12) { mo -= 12; y++; }
    return y + '-' + (mo < 10 ? '0' + mo : '' + mo);
  }
  function rpCostOf(l) {
    var it = null;
    for (var i = 0; i < S.items.length; i++) { if (S.items[i].name === l.name) { it = S.items[i]; break; } }
    return it ? r2(r2(l.qty) * lineKg(l) * r2(it.cost || 0)) : 0;
  }
  function rpMonthData(m) {
    var invs = S.invoices.filter(function (x) { return !x.draft && String(x.date || '').slice(0, 7) === m; });
    var sales = 0, cost = 0, byName = {}, keys = [];
    invs.forEach(function (inv) {
      (inv.lines || []).forEach(function (l) {
        var nm = String(l.name || '').trim(); if (!nm) return;
        var amt = lineAmt(l), cAmt = rpCostOf(l);
        sales = r2(sales + amt); cost = r2(cost + cAmt);
        if (!byName[nm]) { byName[nm] = { name: nm, qty: 0, unit: l.unit || '', amt: 0, profit: 0 }; keys.push(nm); }
        byName[nm].qty = r2(byName[nm].qty + r2(l.qty));
        byName[nm].amt = r2(byName[nm].amt + amt);
        byName[nm].profit = r2(byName[nm].profit + r2(amt - cAmt));
      });
    });
    return { m: m, count: invs.length, sales: sales, cost: cost, profit: r2(sales - cost), items: keys.map(function (k) { return byName[k]; }) };
  }
  function reportView() {
    var m = reportMonth || rpThisMonth();
    var d = rpMonthData(m);
    var top = d.items.slice().sort(function (a, b) { return b.amt - a.amt; }).slice(0, 6);
    var topRows = top.length ? top.map(function (x) {
      return '<div class="li"><div class="li-main"><div class="li-t">' + esc(x.name) + '</div>' +
        '<div class="li-s">' + fmt(x.qty) + ' ' + esc(x.unit || '') + ' · ربح ' + fmt(x.profit) + ' ج.م</div></div>' +
        '<div class="li-end"><div class="amt"><b class="num">' + fmt(x.amt) + '</b><span class="egp">ج.م</span></div></div></div>';
    }).join('') : '<div class="empty"><div class="empty-t">مفيش مبيعات في الشهر ده</div></div>';

    var months = [];
    for (var i = 5; i >= 0; i--) months.push(rpShift(m, -i));
    var vals = months.map(function (mm) { return rpMonthData(mm).sales; });
    var mx = Math.max.apply(null, vals.concat([1]));
    var bars = months.map(function (mm, i) {
      var w = Math.round((vals[i] / mx) * 100);
      return '<div class="rp-bar-row"><span class="rp-bar-m">' + esc(rpLabel(mm)) + '</span>' +
        '<span class="rp-bar-track"><i style="width:' + w + '%"></i></span>' +
        '<b class="num rp-bar-v">' + (vals[i] ? fmt(vals[i]) : '0') + '</b></div>';
    }).join('');

    var isNow = (m === rpThisMonth());
    return '' +
      '<div class="card rp-head">' +
      '<div class="rp-mo">' +
      '<button class="rp-ar" id="rpPrev" aria-label="الشهر اللي فات">&#8249;</button>' +
      '<div class="rp-mlabel"><b>' + esc(rpLabel(m)) + '</b><em>' + (isNow ? 'الشهر الحالي · ' : '') + fmt(d.count) + (d.count === 1 ? ' فاتورة' : ' فواتير') + '</em></div>' +
      '<button class="rp-ar" id="rpNext" aria-label="الشهر اللي جاي">&#8250;</button>' +
      '</div>' +
      '</div>' +
      '<section class="rp-kpis">' +
      '<div class="kpi"><div class="kpi-l">المبيعات<em>قبل الخصم والضريبة</em></div><div class="kpi-v"><b class="num">' + fmt(d.sales) + '</b><i>ج.م</i></div></div>' +
      '<div class="kpi"><div class="kpi-l">التكلفة<em>من سعر التكلفة في المخزون</em></div><div class="kpi-v"><b class="num">' + fmt(d.cost) + '</b><i>ج.م</i></div></div>' +
      '<div class="kpi rp-profit"><div class="kpi-l">الربح<em>' + (d.sales > 0 ? Math.round((d.profit / d.sales) * 100) + '% من المبيعات' : 'مفيش مبيعات') + '</em></div><div class="kpi-v"><b class="num">' + fmt(d.profit) + '</b><i>ج.م</i></div></div>' +
      '</section>' +
      '<div class="card"><div class="card-h"><span class="t">أكتر الأنواع مبيعًا</span></div>' +
      '<div class="home-list">' + topRows + '</div></div>' +
      '<div class="card"><div class="card-h"><span class="t">آخر 6 شهور</span></div>' + bars + '</div>' +
      '<div class="rp-exp">' +
      '<button class="btn ghost" id="rpPng">' + ic('image', 17) + '<span>صورة</span></button>' +
      '<button class="btn ghost" id="rpPdf">' + ic('sheet', 17) + '<span>PDF</span></button>' +
      '</div>' +
      '<div class="tiny muted center" style="margin:2px 0 18px;line-height:1.7">الربح = سعر البيع − سعر التكلفة اللي في المخزون. الخصم والضريبة مش محسوبين هنا.</div>';
  }
  /* تصدير التقرير نفسه صورة أو PDF */
  function exportReport(kind) {
    var el = document.getElementById('view');
    if (!el || !window.html2canvas) { toast('مش عارف أطلع التقرير — جرب تاني'); return; }
    toast(kind === 'png' ? 'بجهّز صورة التقرير…' : 'بجهّز PDF التقرير…');
    var w = Math.max(el.scrollWidth, 360), h = el.scrollHeight;
    var name = 'Nour-Report-' + todayStr();
    window.html2canvas(el, { scale: 2, backgroundColor: '#EEF3F9', useCORS: true, width: w, height: h, windowWidth: w, windowHeight: h, scrollX: 0, scrollY: -window.scrollY })
      .then(function (canvas) {
        if (kind === 'png') {
          canvas.toBlob(function (b) { if (b) { download(b, name + '.png'); playSfx(); toast('صورة التقرير اتحفظت'); } }, 'image/png');
          return;
        }
        var jsPDF = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
        var pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
        var iw = 210, ih = canvas.height * iw / canvas.width;
        if (ih <= 297) {
          pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, iw, ih, undefined, 'FAST');
        } else {
          var pages = Math.ceil(ih / 297), pageH = Math.ceil(canvas.height / pages);
          for (var i = 0; i < pages; i++) {
            var c2 = document.createElement('canvas');
            c2.width = canvas.width; c2.height = pageH;
            c2.getContext('2d').drawImage(canvas, 0, -i * pageH);
            if (i) pdf.addPage();
            pdf.addImage(c2.toDataURL('image/png'), 'PNG', 0, 0, iw, pageH * iw / canvas.width, undefined, 'FAST');
          }
        }
        download(pdf.output('blob'), name + '.pdf');
        playSfx(); toast('PDF التقرير اتحفظ');
      }).catch(function (e) { console.error(e); toast('مش عارف أطلع التقرير — جرب تاني'); });
  }
  function wireReport() {
    var pv = $('#rpPrev'), nx = $('#rpNext');
    if (pv) pv.onclick = function () { reportMonth = rpShift(reportMonth || rpThisMonth(), -1); render(); };
    if (nx) nx.onclick = function () { reportMonth = rpShift(reportMonth || rpThisMonth(), 1); render(); };
    var ep = $('#rpPng'); if (ep) ep.onclick = function () { exportReport('png'); };
    var ed = $('#rpPdf'); if (ed) ed.onclick = function () { exportReport('pdf'); };
  }

  function invoicesView() {
    var invs = S.invoices.slice().sort(function (a, b) {
      var da = a.draft ? 1 : 0, db = b.draft ? 1 : 0;
      if (da !== db) return db - da;
      return (b.no || 0) - (a.no || 0) || String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
    var realInvs = invs.filter(function (x) { return !x.draft; });
    var q = ui.search.trim().toLowerCase();
    var list = q ? invs.filter(function (x) { return String(x.no).indexOf(q) >= 0 || String(x.cName || '').toLowerCase().indexOf(q) >= 0 || String(x.cPhone || '').indexOf(q) >= 0; }) : invs;
    /* فلترة بالفترة: من تاريخ / إلى تاريخ */
    var fromD = ui.from || '', toD = ui.to || '';
    if (fromD || toD) {
      list = list.filter(function (x) {
        if (x.draft) return false;
        var d = String(x.date || '');
        if (fromD && d < fromD) return false;
        if (toD && d > toD) return false;
        return true;
      });
    }
    var rangeSum = 0;
    list.forEach(function (x) { if (!x.draft) rangeSum = r2(rangeSum + invTotals(x).total); });
    var totalSales = 0, totalRem = 0;
    realInvs.forEach(function (x) { var t = invTotals(x); totalSales = r2(totalSales + t.total); totalRem = r2(totalRem + Math.max(0, t.rem)); });

    var rows = list.map(function (x) {
      var t = invTotals(x);
      if (x.draft) {
        return '<a class="li" href="#/edit/' + x.id + '">' +
          '<div class="li-main"><div class="li-t">' + esc(x.cName || 'بدون عميل') + '</div>' +
          '<div class="li-s">' + (x.lines || []).length + ' نوع · ' + dmy(x.date) + ' · كمّل واطلب حفظ</div></div>' +
          '<div class="li-end"><div class="amt"><b class="num">' + fmt(t.total) + '</b><span class="egp">ج.م</span></div><span class="chip draft">مسودة</span></div></a>';
      }
      var st = t.rem <= 0 ? '<span class="chip ok">مدفوعة</span>' : (t.paid > 0 ? '<span class="chip part">متبقي ' + fmt(t.rem) + '</span>' : '<span class="chip no">غير مدفوعة</span>');
      return '<a class="li" href="#/invoice/' + x.id + '">' +
        '<div class="li-main"><div class="li-t">' + esc(x.cName || 'بدون عميل') + '</div>' +
        '<div class="li-s">فاتورة رقم ' + x.no + ' · ' + (x.lines || []).length + ' نوع · ' + dmy(x.date) + '</div></div>' +
        '<div class="li-end"><div class="amt"><b class="num">' + fmt(t.total) + '</b><span class="egp">ج.م</span></div>' + st + '</div></a>';
    }).join('');

    var tblRows = list.map(function (x) {
      var t = invTotals(x);
      var st = x.draft
        ? '<span class="chip draft">مسودة</span>'
        : (t.rem <= 0 ? '<span class="chip ok">مدفوعة</span>' : (t.paid > 0 ? '<span class="chip part">متبقي ' + fmt(t.rem) + '</span>' : '<span class="chip no">غير مدفوعة</span>'));
      var href = x.draft ? '#/edit/' + x.id : '#/invoice/' + x.id;
      return '<tr data-href="' + href + '">' +
        '<td class="n">' + (x.draft ? '—' : x.no) + '</td>' +
        '<td class="c">' + esc(x.cName || 'بدون عميل') + '</td>' +
        '<td class="n">' + dmy(x.date) + '</td>' +
        '<td class="n tot"><b>' + fmt(t.total) + '</b><span class="cur">ج.م</span></td>' +
        '<td class="st">' + st + '</td></tr>';
    }).join('');
    var invTable = '<div class="card inv-table"><table class="inv-tbl"><thead><tr><th>رقم</th><th>العميل</th><th>التاريخ</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>' + tblRows + '</tbody></table></div>';

    return '' +
      '<div class="stats">' +
      '<div class="stat"><span>فواتير</span><b class="num">' + realInvs.length + '</b></div>' +
      '<div class="stat"><span>إجمالي المبيعات</span><b class="num">' + fmt(totalSales) + '</b></div>' +
      '<div class="stat"><span>متبقي على العملاء</span><b class="num ' + (totalRem > 0 ? 'red' : '') + '">' + fmt(totalRem) + '</b></div>' +
      '</div>' +
      '<div class="search"><input class="inp" id="q" placeholder="دوّر برقم الفاتورة أو اسم العميل" value="' + esc(ui.search) + '"></div>' +
      '<div class="dateflt">' +
      '<label class="fld df"><span>من تاريخ</span><input class="inp num" id="dFrom" inputmode="numeric" placeholder="يوم/شهر/سنة" value="' + esc(fromD ? dmy(fromD) : '') + '"></label>' +
      '<label class="fld df"><span>إلى تاريخ</span><input class="inp num" id="dTo" inputmode="numeric" placeholder="يوم/شهر/سنة" value="' + esc(toD ? dmy(toD) : '') + '"></label>' +
      (fromD || toD ? '<button class="btn ghost dfx" id="dClear">مسح الفلتر</button>' : '') +
      '</div>' +
      ((fromD || toD) ? '<div class="dsum">الفترة: <b class="num">' + fmt(list.length) + '</b> فاتورة · إجمالي <b class="num">' + fmt(rangeSum) + '</b> ج.م</div>' : '') +
      (invs.length === 0
        ? '<div class="empty"><div class="empty-ic">' + ic('receipt', 52) + '</div><div class="empty-t">لسه مفيش فواتير</div><div class="empty-s">ابدأ أول فاتورة لشركة النور</div></div>'
        : (list.length === 0 ? '<div class="empty"><div class="empty-t">مفيش نتايج للبحث</div></div>' : '<div class="card list inv-cards">' + rows + '</div>' + invTable));
  }
  function wireInvoices() {
    var tbl = $('#invTblBox') || document.querySelector('.inv-tbl');
    if (tbl) tbl.addEventListener('click', function (e) {
      var tr = e.target && e.target.closest ? e.target.closest('tr[data-href]') : null;
      if (tr) openInline(tr.getAttribute('data-href'));
    });
    var q = $('#q');
    if (q) q.addEventListener('input', function () { ui.search = this.value; var v = $('#inlineSec .inl-b') || $('#view'); v.innerHTML = invoicesView(); wireInvoices(); var n = $('#q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
    var df = $('#dFrom'), dt = $('#dTo');
    var repaint = function (keep) {
      var v = $('#inlineSec .inl-b') || $('#view'); v.innerHTML = invoicesView(); wireInvoices();
      var el = $('#' + keep); if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { } }
    };
    if (df) df.addEventListener('change', function () { ui.from = parseDmy(this.value) || ''; repaint('dFrom'); });
    if (dt) dt.addEventListener('change', function () { ui.to = parseDmy(this.value) || ''; repaint('dTo'); });
    var dc = $('#dClear'); if (dc) dc.addEventListener('click', function () { ui.from = ''; ui.to = ''; repaint('q'); });
  }

  /* ---------- new / edit invoice ---------- */
  function lineHtml(l, i) {
    var qty = r2(l.qty) > 0 ? r2(l.qty) : 1;
    var kg = lineKg(l);
    var tot = lineAmt(l);
    var hasPrice = r2(l.price) > 0;
    var unitTxt = (l.unit || '—') + (kg > 1 ? ' · ' + fmt(kg) + ' كجم' : '');
    var lit = l.itemId ? findItem(l.itemId) : null;
    if (!lit) { for (var lk = 0; lk < S.items.length; lk++) { if (S.items[lk].name === l.name) { lit = S.items[lk]; break; } } }
    var lw = '', lstk = lit ? itemStock(lit) : 0, need = r2(qty * kg);
    if (lit && itemLow(lit)) {
      lw += '<div class="ln-warn">' + ic('alert', 15) + '<span>قرب يخلص — باقي ' + fmt(lstk) + ' كجم (الحد ' + fmt(itemMin(lit)) + ')</span></div>';
    }
    if (lit && need > lstk) {
      lw += '<div class="ln-warn ln-warn-2">' + ic('alert', 15) + '<span>الكمية أكتر من المتبقي — زيادة ' + fmt(r2(need - lstk)) + ' كجم</span></div>';
    }
    return '<div class="line" data-line="' + i + '">' +
      '<div class="ln-top">' +
      '<div class="ln-name">' + esc(l.name) + '</div>' +
      '<div class="ln-amt"><b class="num" data-lt="' + i + '">' + (hasPrice ? fmt(tot) : '—') + '</b><span class="ln-cur">ج.م</span></div>' +
      '</div>' +
      '<div class="ln-mid">' +
      '<button type="button" class="ln-unit" data-lunit="' + i + '" aria-label="تغيير الوحدة">' + esc(unitTxt) +
      '<svg class="ln-caret" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<div class="qty-step">' +
      '<button type="button" class="qs-btn" data-qminus="' + i + '" aria-label="أقل">−</button>' +
      '<b class="num" data-qv="' + i + '">' + fmt(qty) + '</b>' +
      '<button type="button" class="qs-btn" data-qplus="' + i + '" aria-label="أكتر">+</button>' +
      '</div>' +
      '<label class="ln-price"><input class="num price-in" type="text" data-qnum inputmode="decimal" min="0" step="any" aria-label="السعر" placeholder="السعر" data-price="' + i + '" value="' + esc(zv(l.price)) + '"></label>' +
      '<button class="line-del" data-rm="' + i + '" aria-label="مسح النوع">' + ic('trash', 19) + '</button>' +
      '</div>' +
      lw +
      '</div>';
  }

  function newView() {
    var d = draft, t = draftTotals(d);
    var nItems = (d.lines || []).filter(function (l) { return String(l.name || '').trim(); }).length;
    var PL = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
    var h = '<div class="nva">';
    h += '<button type="button" class="nva-cust' + (d.cName ? '' : ' is-empty') + '" id="pickCust">' +
      '<span class="nva-av">' + (d.cName ? esc(String(d.cName).trim().charAt(0)) : ic('person', 21)) + '</span>' +
      '<span class="nva-ci">' +
        '<span class="nva-cn">' + (d.cName ? esc(d.cName) : 'اختار العميل') + '</span>' +
        '<span class="nva-cs">' + (d.cName ? ((d.cPhone ? showPhone(d.cPhone) : '') + (d.cArea ? (d.cPhone ? ' · ' : '') + esc(d.cArea) : '')) : 'دوس تختار من عملاءك') + '</span>' +

      '</span>' +
      '<span class="nva-cx">' + (d.cName ? 'تغيير' : 'اختار') + '</span>' +
      '</button>';
    h += '<div class="nva-sec">' +
      '<div class="nva-h"><span>الأنواع</span>' + (nItems ? '<span class="nva-n">' + nItems + '</span>' : '') + '</div>';
    if (nItems) {
      h += '<div class="ir-h"><span>النوع / الوحدة</span><span>الكمية</span><span>السعر</span><span>الإجمالي</span><span></span></div>' +
        d.lines.map(function (l, i) {
          if (!String(l.name || '').trim()) return '';
          var kg = lineKg(l);
          var q = r2(l.qty);
          var hasPrice = r2(l.price) > 0;
          return '<div class="ir">' +
            '<div class="ir-nm"><b>' + esc(l.name) + '</b><i>' + esc(unitLbl(l.unit, kg)) + '</i></div>' +
            '<div class="ir-step">' +
            '<button type="button" data-lstep="' + i + '" data-d="-1" aria-label="أقل">−</button>' +
            '<input class="num" type="text" data-qnum data-lq="' + i + '" value="' + esc(zv(q)) + '" aria-label="الكمية">' +
            '<button type="button" data-lstep="' + i + '" data-d="1" aria-label="أكتر">+</button>' +
            '</div>' +
            '<input class="ir-p num" type="text" data-qnum data-lp="' + i + '" value="' + esc(zv(r2(r2(l.price) * kg))) + '" aria-label="السعر">' +
            '<span class="ir-t num" data-lt="' + i + '">' + (hasPrice ? fmt(lineAmt(l)) : '—') + '</span>' +
            '<button type="button" class="ir-x" data-rm="' + i + '" aria-label="مسح النوع">&times;</button>' +
            '</div>';
        }).join('');
    } else {
      h += '<div class="nva-none">لسه مفيش أنواع في الفاتورة</div>';
    }
    h += '<button type="button" class="nva-add" id="pickItems"><i class="nva-ic">' + PL + '</i><span>إضافة نوع</span></button></div>';
    h += '<div class="card money extras">' +
      '<div class="x-row">' +
      '<div class="x-vat' + (t.vatOn ? '' : ' is-off') + '" id="tVatRow"><label class="vat-pill">' +
        '<input type="checkbox" id="fVat"' + (d.vat ? ' checked' : '') + '>' +
        '<span class="vp-off">' + ic('plus', 14) + '<b>إضافة ضريبة ' + Math.round(VAT_RATE * 100) + '٪</b></span>' +
        '<span class="vp-on">' + ic('check', 14) + '<b>الضريبة مضافة ' + Math.round(VAT_RATE * 100) + '٪</b></span>' +
        '</label></div>' +
      '<div class="x-ship"><span>الشحن</span><label class="t-inp"><input class="num" id="fShip" type="text" data-qnum inputmode="decimal" min="0" step="any" value="' + esc(zv(d.shipping)) + '"><i>ج.م</i></label></div>' +
      '</div>' +
      '</div>';
    h += '</div>';
    h += '<div class="actions">' +
      '<div class="act2">' +
      '<button class="btn solid" id="pvBtn">' + ic('eye', 18) + '<span>عرض</span></button>' +
      (d.id ? '<button class="btn danger solid" id="delInvBtn">مسح الفاتورة</button>' : '<button class="btn danger solid" id="clearBtn">مسح الفاتورة</button>') +
      '</div>' +
      '</div>';
    return h;
  }

  function syncTotals() {
    var t = draftTotals(draft);
    var el;
    if ((el = $('#tSub'))) el.textContent = fmt(t.sub);
    if ((el = $('#tDisc'))) el.textContent = fmt(t.disc);
    if ((el = $('#tShip'))) el.textContent = fmt(t.ship);
    if ((el = $('#tVat'))) el.textContent = fmt(t.vat);
    if ((el = $('#tVatRow'))) el.classList.toggle('is-off', !t.vatOn);
    if ((el = $('#tTotal'))) el.textContent = fmt(t.total);
    if ((el = $('#footTotal'))) el.textContent = fmt(t.total);
    if ((el = $('#paidInp'))) el.placeholder = fmt(t.total);
    if ((el = $('#remOut'))) {
      el.textContent = t.rem <= 0 ? 'مدفوعة بالكامل' : fmt(t.rem) + ' ج.م';
      el.className = 'rem-chip ' + (t.rem <= 0 ? 'ok' : 'due');
      var rr = el.parentNode;
      if (rr && rr.classList) rr.classList.toggle('due', t.rem > 0);
    }
    draft.lines.forEach(function (l, i) {
      var e = $('[data-lt="' + i + '"]');
      if (e) e.textContent = r2(l.price) > 0 ? fmt(lineAmt(l)) : '—';
    });
  }

  function wireNew() {
    var d = draft;

    var mto = $('#metaToggle');
    if (mto) mto.addEventListener('click', function () {
      S.settings.hideMeta = !S.settings.hideMeta; save();
      var bar = $('#metaBar'); if (bar) bar.classList.toggle('hidden', !!S.settings.hideMeta);
    });
    var fde = $('#fDate'); if (fde) fde.addEventListener('change', function () { d.date = this.value || todayStr(); saveDraft(); });
    var fno = $('#fNo'); if (fno) fno.addEventListener('input', function () { d.no = this.value; saveDraft(); });

    var lcBody = $('#invSheetBody');
    if (lcBody && !lcBody.__lcWired) {
      lcBody.__lcWired = true;
      lcBody.addEventListener('input', function (e) {
        var el = e.target; if (!el || !el.getAttribute) return;
        var qi = el.getAttribute('data-lq'), pi = el.getAttribute('data-lp');
        if (qi != null) { var l1 = d.lines[+qi]; if (!l1) return; l1.qty = el.value; saveDraft(); syncTotals(); return; }
        if (pi != null) { var l2 = d.lines[+pi]; if (!l2) return; var kg2 = lineKg(l2); var uv = numOr(el.value); l2.price = (kg2 > 0 ? r2(uv / kg2) : el.value); saveDraft(); syncTotals(); }
      });
      lcBody.addEventListener('click', function (e) {
        var b = (e.target && e.target.closest) ? e.target.closest('[data-lstep]') : null;
        if (!b) return;
        var i = +b.getAttribute('data-lstep'), dd = +b.getAttribute('data-d'), l = d.lines[i];
        if (!l) return;
        var q = Math.max(1, r2(l.qty) + dd);
        l.qty = q;
        var inp = lcBody.querySelector('[data-lq="' + i + '"]'); if (inp) inp.value = q;
        saveDraft(); syncTotals();
      });
    }
    var aib = $('#addItemsBtn'); if (aib) aib.onclick = function () { itemsSheet(); };
    var pc = $('#pickCust'); if (pc) pc.onclick = function () { customerPickerSheet(); };
    var pi2 = $('#pickItems'); if (pi2) pi2.onclick = function () { itemsSheet(); };
    var pv = $('#pvBtn'); if (pv) pv.onclick = function () { previewDraftSheet(); };

    var sb = $('#saveBtn'); if (sb) sb.addEventListener('click', function () { saveInvoice(false); });
    var spb = $('#savePdfBtn'); if (spb) spb.addEventListener('click', function () { saveInvoice(true); });
    var cb = $('#clearBtn'); if (cb) cb.addEventListener('click', function () {
      confirmSheet('اللي كتبته في الفاتورة دي هيتشال، وتبدأ فاتورة جديدة من الأول.', function () { clearDraft(); toast('مسحناها'); openInvoiceSheet(''); }, function () { reopenInvoiceSheet(); }, { title: 'مسح الفاتورة؟', yes: 'مسح الفاتورة', no: 'رجوع' });
    });
    var dv = $('#delInvBtn'); if (dv) dv.addEventListener('click', function () { confirmDeleteInvoice(); });
  }

  function commitDraft() {
    var d = draft;
    if (!d) return null;
    if (!d.cName && !d.customerId) { customerPickerSheet(true); return null; }
    var noPrice = [];
    d.lines.forEach(function (l, i) {
      if (String(l.name || '').trim() && !(r2(l.price) > 0)) noPrice.push(i);
    });
    if (noPrice.length) {
      Array.prototype.forEach.call(document.querySelectorAll('.line'), function (el) {
        var i = parseInt(el.getAttribute('data-line'), 10);
        el.classList.toggle('bad', noPrice.indexOf(i) >= 0);
      });
      var bad = document.querySelector('.line.bad');
      if (bad && bad.scrollIntoView) { try { bad.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { bad.scrollIntoView(); } }
      var pi = document.querySelector('[data-price="' + noPrice[0] + '"]');
      if (pi) { try { pi.focus(); } catch (e) { } }
      toast(noPrice.length === 1 ? 'السطر ' + (noPrice[0] + 1) + ': اكتب سعر النوع' : 'في ' + noPrice.length + ' سطور من غير سعر — اكتب السعر');
      return null;
    }
    var lines = d.lines.filter(function (l) { return String(l.name || '').trim() && r2(l.qty) > 0; });
    if (!lines.length) { toast('زوّد نوع واحد على الأقل'); return null; }
    var t = draftTotals(d);
    var inv = {
      id: d.id || uid(),
      no: parseInt(d.no, 10) || (nextInvNo()),
      vat: !!d.vat,
      date: d.date || todayStr(),
      customerId: d.customerId || '', cName: d.cName || '', cPhone: d.cPhone || '', cArea: d.cArea || '',
      lines: lines.map(function (l) { return { itemId: l.itemId || '', name: String(l.name).trim(), unit: l.unit || '', kg: lineKg(l), qty: r2(l.qty), price: r2(l.price) }; }),
      discount: r2(d.discount), shipping: r2(d.shipping),
      paid: (d.paid === '' || d.paid == null) ? t.total : r2(d.paid),
      note: String(d.note || '').trim(),
      createdAt: d.id && findInv(d.id) ? findInv(d.id).createdAt : new Date().toISOString(),
      draft: false
    };
    var ex = findInv(inv.id);
    if (ex) Object.assign(ex, inv); else S.invoices.push(inv);
    if (inv.no >= (nextInvNo())) S.settings.nextNo = inv.no + 1;
    save(); clearDraft();
    playSfx();
    toast('اتحفظت ✓');
    invSheetOpen = false;
    inline = { name: 'invoice', id: inv.id };
    renderBase();
    scrollToInline();
    return inv;
  }
  function saveInvoice(goPdf) {
    var inv = commitDraft();
    if (inv && goPdf) setTimeout(function () { doPdf(inv.id); }, 500);
  }
  /* إرسال من شاشة العرض: بيحفظ لوحده الأول وبعدين يبعت */
  function sendDraft(kind) {
    if (!draft) return;
    noAutoPreview = true;
    var inv = commitDraft();
    if (!inv) { noAutoPreview = false; return; }
    try { if (typeof closePop === 'function') closePop(); } catch (e) { }
    setTimeout(function () {
      if (kind === 'wa') doWaLink(inv.id);
      else if (kind === 'both') doBoth(inv.id);
      else if (kind === 'save') doSaveImg(inv.id);
      else if (kind === 'dl') downloadBoth(inv.id);
      else doSend(inv.id, kind);
    }, 500);
  }

  /* ---------- single invoice ---------- */
  var INV_STYLE = (function () {
    var m = /[?&]style=([ab])/.exec(location.search || '');
    return m ? m[1] : 'a';
  })();

  function statusChip(t) {
    return t.rem <= 0 ? '<span class="chip ok">مدفوعة</span>'
      : (t.paid > 0 ? '<span class="chip part">متبقي ' + fmt(t.rem) + '</span>' : '<span class="chip no">غير مدفوعة</span>');
  }

  function custBlock(inv, cls) {
    var ph = waPhone(inv.cPhone);
    return '<div class="' + cls + '">' +
      '<div class="cb-name">' + esc(inv.cName || 'بدون عميل') + '</div>' +
      '<div class="cb-meta">' +
      (inv.cPhone ? '<span class="cb-ph num">' + esc(showPhone(inv.cPhone)) + '</span>' : '') +
      (inv.cArea ? '<span class="cb-area">' + esc(inv.cArea) + '</span>' : '') +
      (ph ? '<a class="wa-chip" href="https://wa.me/' + ph + '" target="_blank" rel="noopener" aria-label="واتساب العميل">' + ic('wa', 15, true) + '</a>' : '') +
      '</div></div>';
  }

  function itemsRows(inv, cls) {
    return (inv.lines || []).map(function (l) {
      return '<div class="' + cls + '">' +
        '<div class="ir-n"><b>' + (function () { var c = invLineCat(l); return (c && normName(c) !== normName(l.name)) ? '<i class="lc-cat">' + esc(c) + '</i> ' : ''; })() + esc(l.name) + '</b><span>' + esc(l.unit || '') + (l.unit ? ' · ' : '') + (lineKg(l) > 1 ? fmt(lineKg(l)) + ' كجم · ' : '') + fmt(l.qty) + ' × ' + fmt(l.price) + '</span></div>' +
        '<div class="ir-v num">' + fmt(lineAmt(l)) + '</div></div>';
    }).join('');
  }

  function totalsRows(t, cls) {
    return '<div class="' + cls + '">' +
      '<div class="tr"><span>الإجمالي الفرعي</span><b class="num">' + fmt(t.sub) + '</b></div>' +
      (t.disc ? '<div class="tr"><span>الخصم</span><b class="num">&minus; ' + fmt(t.disc) + '</b></div>' : '') +
      (t.vatOn ? '<div class="tr"><span>ضريبة القيمة المضافة ' + Math.round(t.rate * 100) + '٪</span><b class="num">' + fmt(t.vat) + '</b></div>' : '') +
      (t.ship ? '<div class="tr"><span>الشحن</span><b class="num">' + fmt(t.ship) + '</b></div>' : '') +
      '<div class="tr grand"><span>الإجمالي</span><b class="num">' + fmt(t.total) + ' <em>ج.م</em></b></div>' +
      '<div class="tr"><span>المدفوع</span><b class="num">' + fmt(t.paid) + '</b></div>' +
      '<div class="tr' + (t.rem > 0 ? ' rem' : '') + '"><span>المتبقي</span><b class="num">' + fmt(t.rem) + '</b></div>' +
      '</div>';
  }

  function invoiceViewA(inv) {
    var t = invTotals(inv);
    return '' +
      '<div class="inv-doc">' +
      '<div class="doc-head"><div><div class="doc-t">فاتورة رقم ' + inv.no + '</div><div class="doc-d">' + dmy(inv.date) + '</div></div>' +
      '<div class="dh-end"><button class="dh-edit" id="editBtn" aria-label="تعديل الفاتورة">' + ic('edit', 18) + '</button>' + statusChip(t) + '</div></div>' +
      '<div class="doc-body">' +
      custBlock(inv, 'doc-cust') +
      '<div class="doc-sec">الأنواع<em>' + (inv.lines || []).length + '</em></div>' +
      '<div class="doc-items">' + itemsRows(inv, 'doc-row') + '</div>' +
      totalsRows(t, 'doc-tr-wrap') +
      '</div></div>' +
      '<div class="actions">' +
      '<button class="btn ghost wide" id="pvInvBtn">' + ic('eye', 18) + '<span>عرض وإرسال الفاتورة</span></button>' +
      '</div>';
  }

  function invoiceViewB(inv) {
    var t = invTotals(inv);
    return '' +
      '<div class="b-sum">' +
      '<div class="b-top"><div><div class="b-no">فاتورة رقم ' + inv.no + '</div><div class="b-d">' + dmy(inv.date) + ' · ' + (inv.lines || []).length + ' نوع</div></div>' +
      '<a class="icon-btn b-edit" href="#/edit/' + inv.id + '" aria-label="تعديل">' + ic('edit') + '</a></div>' +
      '<div class="b-amt"><span class="num">' + fmt(t.total) + '</span><em>ج.م</em></div>' +
      '<div class="b-chips">' + statusChip(t) + '<span class="chip soft">المدفوع ' + fmt(t.paid) + '</span></div>' +
      '<div class="b-acts">' +
      '<button class="b-act pv" id="pvInvBtn">عرض وإرسال</button>' +
      '</div>' +
      '</div>' +
      '<div class="card">' + custBlock(inv, 'cb') + '</div>' +
      '<div class="card"><div class="card-h"><span class="t">الأنواع</span><span class="tiny muted">' + (inv.lines || []).length + '</span></div>' + itemsRows(inv, 'b-row') + '</div>' +
      '<div class="card b-tot">' + totalsRows(t, 'doc-tr-wrap') + '</div>' +
      '';
  }

  function invoiceView(id) {
    var inv = findInv(id);
    if (!inv) return '<div class="empty"><div class="empty-t">الفاتورة مش موجودة</div><a class="btn" href="#/invoices">رجوع</a></div>';
    return INV_STYLE === 'b' ? invoiceViewB(inv) : invoiceViewA(inv);
  }

  function wireInvoice() {
    var id = (inline && inline.id) || '';
    var eb = $('#editBtn'); if (eb) eb.onclick = function () { openInvoiceSheet(id); };
    var pb = $('#pvInvBtn'); if (pb) pb.onclick = function () { previewInvoiceSheet(id); };
    if (noAutoPreview) { noAutoPreview = false; return; }
    /* مفيش معاينة منبثقة لوحدها — الفاتورة بتفتح على شاشتها، والمعاينة بزر «عرض وإرسال» */
  }

  /* ---------- data (items + customers) ---------- */
  function itemCardHtml(x) {
    var sold = itemSales(x), stk = itemStock(x), inn = itemIncoming(x), op = itemOpening(x);
    var unitTxt = itemUnits(x).map(function (u) { return esc(unitLbl(u.name, u.kg)); }).join(' · ');
    var metaTxt = [unitTxt, (r2(x.sale) > 0 ? 'سعر البيع ' + fmt(x.sale) + ' ج.م' : 'بدون سعر'), (x.cost ? 'تكلفة ' + fmt(x.cost) + ' ج.م' : '')].filter(Boolean).join(' · ');
    return '<div class="li item-card"><div class="li-main">' +
      '<div class="ic-head">' +
      '<div class="li-t">' + esc(x.name) + (itemLow(x) ? ' <span class="low-chip">قرب يخلص</span>' : '') + '</div>' +
      '<div class="ic-right">' +
      (r2(x.sale) > 0 ? '<span class="ic-price"><b class="num">' + fmt(x.sale) + '</b><span>ج.م</span></span>' : '') +
      '</div></div>' +
      (metaTxt ? '<div class="ic-meta">' + metaTxt + '</div>' : '') +
      '<div class="stk-grid g4">' +
      '<div class="stk-cell"><span>أول المدة</span><b class="num">' + fmt(op) + '</b><i>كجم</i></div>' +
      '<div class="stk-cell"><span>الوارد</span><b class="num">' + fmt(inn) + '</b><i>كجم</i></div>' +
      '<div class="stk-cell"><span>المبيعات</span><b class="num">' + fmt(sold.qty) + '</b><i>كجم</i></div>' +
      '<div class="stk-cell on"><span>المخزون</span><b class="num' + (stk < 0 ? ' neg' : '') + '">' + fmt(stk) + '</b><i>كجم</i></div>' +
      '</div></div></div>';
  }
  function dataView() {
    var items = S.items.slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
    var groups = allCats().map(function (c) {
      return { cat: c, list: items.filter(function (x) { return catOf(x) === c; }) };
    });
    groups.sort(function (a, b) { return String(a.cat).localeCompare(String(b.cat), 'ar'); });
    var body = groups.length ? '<div class="inv-grid">' + groups.map(function (g) {
      return '<button class="sec-card" data-edit-cat="' + esc(g.cat) + '">' +
        '<span class="sc-h"><span class="sc-n">' + esc(g.cat) + '</span></span>' +
        '<span class="sc-c">' + esc(g.list.length ? typesLabel(g.list.length) : 'فاضي') + '</span>' +
        '</button>';
    }).join('') + '</div>'
      : '<div class="empty"><div class="empty-ic">' + ic('box', 52) + '</div><div class="empty-t">لسه مفيش أنواع</div><div class="empty-s">زوّد أنواعك وأسعارها مرة واحدة وهتظهر في كل فاتورة</div></div>';
    body = '<button type="button" class="mv-entry" id="mvOpen">' +
      '<span class="mv-e-ic">' + ic('sheet', 19) + '</span>' +
      '<span class="mv-e-t"><b>حركة الشهر</b></span>' +
      '<span class="rp-row-ar">&#8250;</span></button>' + body;
    return body + '<button class="newsec" id="newCat"><span class="ns-plus">+</span><span>اسم صنف جديد</span></button>';
  }
  function custView() {
    var cs = S.customers.slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
    var CUST_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="8" r="3.1"/><path d="M3.8 19.5c0-3.2 2.6-5.3 5.7-5.3 1.5 0 2.8.4 3.8 1.2"/><path d="M17.5 8.5v5M15 11h5"/></svg>';
    var impBar = '<div class="imp-bar imp3">' +
      '<button class="btn ghost imp" id="impXls">' + ic('sheet', 18) + '<span>من Excel</span></button>' +
      '<button class="btn ghost imp" id="impVcf">' + ic('person', 18) + '<span>ملف جهات</span></button>' +
      '<button class="btn ghost imp" id="impContacts">' + ic('person', 18) + '<span>من الموبايل</span></button>' +
      '<input type="file" id="impXlsFile" accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" hidden>' +
      '<input type="file" id="impVcfFile" accept=".vcf,text/vcard,text/x-vcard,text/directory" hidden>' +
      '</div>';
    var invBy = {};
    (S.invoices || []).forEach(function (x) {
      if (x.draft) return;
      var k = x.customerId || '';
      if (!k) { var nm = String(x.cName || '').trim(); k = nm ? 'n:' + nm : ''; }
      if (!k) return;
      var b = invBy[k] || (invBy[k] = { n: 0, tot: 0, last: '' });
      var tt = invTotals(x);
      b.n++; b.tot = r2(b.tot + tt.total);
      if (String(x.date || '') > b.last) b.last = String(x.date || '');
    });
    function custMeta(c) {
      var b = invBy[c.id] || invBy['n:' + String(c.name || '').trim()];
      if (!b || !b.n) return '<span class="li-meta-e">لسه مفيش فواتير</span>';
      var head = b.n === 2 ? 'فاتورتين' : ('<b class="num">' + b.n + '</b> ' + (b.n === 1 || b.n > 10 ? 'فاتورة' : 'فواتير'));
      return head + ' <i>·</i> <b class="num">' + fmt(b.tot) + '</b> ج.م' +
        (b.last ? ' <i>·</i> آخر تعامل <b class="num">' + dmy(b.last) + '</b>' : '');
    }

    var body = impBar + (cs.length ? '<div class="card list">' + cs.map(function (c) {
      var ph = waPhone(c.phone);
      return '<div class="li"><button type="button" class="li-main li-btn" data-edit-cust="' + c.id + '"><div class="li-t">' + esc(c.name) + '</div>' +
        '<div class="li-s">' + esc(c.phone ? showPhone(c.phone) : 'بدون تليفون') + (c.area ? ' · ' + esc(c.area) : '') + '</div>' +
        '<div class="li-meta">' + custMeta(c) + '</div></button>' +
        '<button type="button" class="icon-btn sm" data-stmt="' + c.id + '" aria-label="كشف حساب">' + ic('sheet', 18) + '</button>' +
        (c.phone ? '<a class="icon-btn sm" href="tel:' + esc(String(c.phone).replace(/[^0-9+]/g, '')) + '" aria-label="اتصال">' + ic('phone') + '</a>' : '') +
        (ph ? '<a class="icon-btn sm" href="https://wa.me/' + ph + '" target="_blank" rel="noopener">' + ic('wa', 18, true) + '</a>' : '') + '</div>';
    }).join('') + '</div>'
      : '<div class="empty"><div class="empty-ic">' + ic('person', 52) + '</div><div class="empty-t">لسه مفيش عملاء</div><div class="empty-s">زوّد عملاءك مرة واحدة، أو استوردهم كلهم من ملف أو من جهات الاتصال</div>' +
        ((S.invoices || []).filter(function (x) { return !x.draft; }).length ? '<button type="button" class="btn wide rc2-btn" id="rcFromInv">رجّع العملاء من الفواتير</button>' : '') +
        '</div>');
    return body + '<div class="cust-fab-pad" aria-hidden="true"></div>' + '<button type="button" class="cust-fab" id="addCustFab" aria-label="إضافة عميل">' + CUST_SVG + '</button>';
  }
  function wireData() {
    var mv = $('#mvOpen'); if (mv) mv.onclick = function () { openInline('#/stock'); };
    var ai = $('#addItem'); if (ai) ai.onclick = function () { itemSheet(''); };
    var nc = $('#newCat'); if (nc) nc.onclick = function () { catNewSheet(); };
    $$('[data-edit-item]').forEach(function (b) { b.onclick = function () { itemSheet(b.getAttribute('data-edit-item')); }; });
    $$('[data-edit-cat]').forEach(function (b) { b.onclick = function () { catSheet(b.getAttribute('data-edit-cat')); }; });
  }
  function wireCust() {
    var cf = $('#addCustFab'); if (cf) cf.onclick = function () { customerSheet(''); };
    var ix = $('#impXls'); if (ix) ix.onclick = function () { $('#impXlsFile').click(); };
    var ixf = $('#impXlsFile'); if (ixf) ixf.onchange = function () {
      var f = this.files && this.files[0]; this.value = '';
      if (f && window.BeboImport) window.BeboImport.fromFile(f);
    };
    var ict = $('#impContacts'); if (ict) ict.onclick = function () { if (window.BeboImport) window.BeboImport.fromContacts(); };
    var iv = $('#impVcf'); if (iv) iv.onclick = function () { var f = $('#impVcfFile'); if (f) f.click(); };
    var ivf = $('#impVcfFile'); if (ivf) ivf.onchange = function () {
      var f = this.files && this.files[0]; this.value = '';
      if (f && window.BeboImport) window.BeboImport.fromFile(f);
    };
    $$('[data-edit-cust]').forEach(function (b) { b.onclick = function () { customerSheet(b.getAttribute('data-edit-cust')); }; });
    $$('[data-stmt]').forEach(function (b) { b.onclick = function () { statementSheet(b.getAttribute('data-stmt')); }; });
    var rci = $('#rcFromInv'); if (rci) rci.onclick = rebuildCustSheet;
  }

  function allCats() {
    var out = [], add = function (c) { c = String(c || '').trim(); if (c && out.indexOf(c) < 0) out.push(c); };
    ((S.cats) || []).forEach(add);
    S.items.forEach(function (x) { add(catOf(x)); });
    return out;
  }
  function catNewSheet() {
    openPop('<div class="sheet-h">اسم صنف جديد</div>' +
      '<label class="fld"><span>اسم الصنف</span><input class="inp" id="newCatName" placeholder="مثال: سيليكون" autocomplete="off"></label>' +
      '<div class="sheet-actions"><button class="btn ghost" id="ncCancel">رجوع</button><button class="btn" id="ncSave">حفظ</button></div>');
    var inp = $('#newCatName');
    if (inp) { try { inp.focus(); } catch (e) { } }
    $('#ncCancel').onclick = function () { closePop(); };
    $('#ncSave').onclick = function () {
      var nm = String($('#newCatName').value || '').trim();
      if (!nm) { toast('اكتب اسم الصنف'); return; }
      var hit = null;
      allCats().forEach(function (c) { if (c === nm) hit = c; });
      if (hit) { closePop(); toast('اسم الصنف ده موجود بالفعل'); return; }
      S.cats = S.cats || [];
      S.cats.push(nm);
      save(); closePop(); render();
      catSheet(nm, 0);
      toast('اتعمل اسم صنف \u00ab' + nm + '\u00bb');
    };
  }
  function catSheet(cat, keepScroll) {
    var its = S.items.filter(function (x) { return catOf(x) === cat; }).sort(byNameAr);
    var rows = its.map(function (x) {
      var u = itemUnits(x)[0];
      var sub = [u ? esc(unitLbl(u.name, u.kg)) : '',
        (r2(x.sale) > 0 ? 'بيع ' + fmt(x.sale) + '/ك' : 'بدون سعر'),
        (r2(x.cost) > 0 ? 'تكلفة ' + fmt(x.cost) + '/ك' : '')].filter(Boolean).join(' · ');
      return '<button class="cs-row" data-cs-edit="' + esc(x.id) + '">' +
        '<div class="cs-t"><b>' + esc(x.name) + (itemLow(x) ? ' <span class="low-chip">قرب يخلص</span>' : '') + '</b><span>' + sub + '</span></div>' +
        '</button>';
    }).join('');
    openPop('<div class="sheet-h cs-head">' +
      '<span class="cs-title">الأنواع</span>' +
      '<span class="cs-acts">' +
      '<button class="cs-pen" id="catPen" aria-label="تعديل اسم الصنف">' + ic('edit', 15) + '</button>' +
      '<button class="cs-plus" id="catAddItem" aria-label="إضافة نوع لاسم الصنف">+</button>' +
      '</span>' +
      '</div>' +
      (its.length ? '<div class="cs-list">' + rows + '</div>' : '<div class="empty-s" style="color:#1B3A5A;margin-bottom:8px">مفيش أنواع تحت اسم الصنف ده.</div>'));
    if (keepScroll) {
      var psw = document.querySelector('#popWrap .pop-sheet');
      if (psw) psw.scrollTop = keepScroll;
    }
    $('#catPen').onclick = function () { catRenameSheet(cat, keepScroll || 0); };
    $('#catAddItem').onclick = function () {
      var psw = document.querySelector('#popWrap .pop-sheet');
      catScrollY = psw ? psw.scrollTop : 0;
      closePop(true); itemSheet('', cat);
    };
    $$('[data-cs-edit]').forEach(function (b) {
      b.onclick = function () {
        var psw = document.querySelector('#popWrap .pop-sheet');
        catScrollY = psw ? psw.scrollTop : 0;
        closePop(true); itemSheet(b.getAttribute('data-cs-edit'), cat);
      };
    });
    $$('[data-cs-del]').forEach(function (b) {
      b.onclick = function () {
        var psw = document.querySelector('#popWrap .pop-sheet');
        catScrollY = psw ? psw.scrollTop : 0;
        var id = b.getAttribute('data-cs-del');
        var x = findItem(id);
        if (!x) return;
        openPop('<div class="sheet-h">تحذف النوع \u00ab' + esc(x.name) + '\u00bb؟</div>' +
          '<div class="cf-s" style="margin:2px 0 16px;line-height:1.8">هيتشال من المخزون. الفواتير القديمة مش هتتأثر.</div>' +
          '<div class="sheet-actions"><button class="btn ghost" id="csNo">رجوع</button><button class="btn danger solid" id="csYes">امسح</button></div>');
        $('#csNo').onclick = function () { catSheet(cat, catScrollY); };
        $('#csYes').onclick = function () {
          S.items = S.items.filter(function (y) { return y.id !== id; });
          save();
          var left = S.items.filter(function (y) { return catOf(y) === cat; }).length;
          render();
          if (left) catSheet(cat, catScrollY); else closePop();
          toast('اتحذف');
        };
      };
    });
  }
  function catRenameSheet(cat, backScroll) {
    var its = S.items.filter(function (x) { return catOf(x) === cat; });
    openPop('<div class="sheet-h">تعديل اسم الصنف</div>' +
      '<label class="fld"><span>اسم الصنف</span><input class="inp" id="catName" value="' + esc(cat) + '" autocomplete="off"></label>' +
      '<div class="sheet-actions"><button class="btn ghost" id="catCancel">رجوع</button><button class="btn" id="catSave">حفظ</button></div>' +
      '<button class="btn link danger wide" id="catDel">حذف اسم الصنف</button>');
    $('#catCancel').onclick = function () { catSheet(cat, backScroll || 0); };
    $('#catSave').onclick = function () {
      var nm = String($('#catName').value || '').trim();
      if (!nm) { toast('اكتب اسم الصنف'); return; }
      if (nm === cat) { catSheet(cat, backScroll || 0); return; }
      S.items.forEach(function (x) { if (catOf(x) === cat) x.cat = nm; });
      if (S.cats && S.cats.indexOf(cat) >= 0) { S.cats[S.cats.indexOf(cat)] = nm; }
      if (S.quote && S.quote.rows) S.quote.rows.forEach(function (r) { if (r && r.n === cat) r.n = nm; });
      save(); render(); catSheet(nm, 0); toast('اتغيّر اسم الصنف \u2713');
    };
    $('#catDel').onclick = function () {
      var n = its.length;
      var msg = n
        ? 'هتحذف اسم صنف \u00ab' + cat + '\u00bb. ال' + esc(typesLabel(n)) + ' اللي جواه هيتحولوا لاسم صنف \u00abأخرى\u00bb — الأنواع نفسها مش هتتمسح.'
        : 'هتحذف اسم صنف \u00ab' + cat + '\u00bb.';
      confirmSheet(msg, function () {
        S.items.forEach(function (x) { if (catOf(x) === cat) x.cat = ''; });
        if (S.cats) { var ci = S.cats.indexOf(cat); if (ci >= 0) S.cats.splice(ci, 1); }
        save(); closePop(); render(); toast('اتحذف اسم الصنف');
      }, function () { catRenameSheet(cat, backScroll || 0); }, { title: 'حذف اسم الصنف؟', yes: 'احذف اسم الصنف', no: 'رجوع' });
    };
  }
  var backCat = null, catScrollY = 0;
  function unitOptions() {
    var out = [], add = function (u) { u = String(u || '').trim(); if (u && out.indexOf(u) < 0) out.push(u); };
    UNITS.forEach(add);
    ((S.settings && S.settings.units) || []).forEach(add);
    S.items.forEach(function (x) { itemUnits(x).forEach(function (u) { add(u.name); }); });
    return out;
  }
  function urKgHint(row) {
    if (!row) return;
    var kg = numOr((row.querySelector('.u-kg') || {}).value);
    var pr = numOr((row.querySelector('.u-price') || {}).value);
    var h = row.querySelector('.ur-hint');
    if (!h) return;
    if (kg > 0 && pr > 0) { h.textContent = 'سعر الكيلو: ' + fmt(r2(pr / kg)); h.style.display = 'block'; }
    else { h.textContent = ''; h.style.display = 'none'; }
  }
  function unitRowHtml(u) {
    u = u || { name: '', kg: '', price: '' };
    return '<div class="unit-row">' +
      '<div class="ur-top">' +
      '<button type="button" class="u-pick" data-upick>' +
      '<span class="u-pick-t' + (u.name ? '' : ' ph') + '">' + (u.name ? esc(u.name) : 'الوحدة') + '</span>' +
      '<svg class="u-caret" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<input type="hidden" class="u-name" value="' + esc(u.name) + '">' +
      '<button class="icon-x sm" data-urm aria-label="مسح الوحدة">&times;</button></div>' +
      '<div class="ur-bot">' +
      '<label class="ur-f"><span>الوزن (كجم)</span>' +
      '<input class="inp num u-kg" type="text" data-qnum inputmode="decimal" min="0" step="any" value="' + esc(zv(u.kg)) + '"></label>' +
      '</div>' +
      '<div class="ur-hint" style="display:none"></div></div>';
  }
  function setRowUnit(row, name) {
    var h = row.querySelector('.u-name'); if (h) h.value = name || '';
    var t = row.querySelector('.u-pick-t');
    if (t) { t.textContent = name || 'الوحدة'; t.className = 'u-pick-t' + (name ? '' : ' ph'); }
  }
  function unitPickSheet(btn) {
    var row = btn.closest ? btn.closest('.unit-row') : null;
    if (!row) return;
    var cur = (row.querySelector('.u-name') || {}).value || '';
    var list = unitOptions();
    openPop('<div class="sheet-h">الوحدة</div>' +
      '<div class="unit-grid">' + list.map(function (u) {
        return '<button class="unit-opt' + (u === cur ? ' on' : '') + '" data-uopt="' + esc(u) + '">' + esc(u) + '</button>';
      }).join('') + '</div>' +
      '<div class="unit-new">' +
      '<input class="inp" id="uNew" placeholder="وحدة جديدة (اكتبها)" autocomplete="off">' +
      '<button class="btn" id="uNewAdd">إضافة</button>' +
      '</div>');
    $$('[data-uopt]').forEach(function (b) {
      b.onclick = function () { setRowUnit(row, b.getAttribute('data-uopt')); closePop(); };
    });
    $('#uNewAdd').onclick = function () {
      var v = String($('#uNew').value || '').trim();
      if (!v) { toast('اكتب اسم الوحدة'); return; }
      S.settings = S.settings || {};
      var arr = S.settings.units || (S.settings.units = []);
      if (UNITS.indexOf(v) < 0 && arr.indexOf(v) < 0) { arr.push(v); save(); }
      setRowUnit(row, v); closePop();
    };
  }
  /* ---------- تغيير وحدة السطر (فاتورة / عرض سعر) ---------- */
  function lineUnitPicker(cur, item, onPick) {
    var list = [], seen = {};
    var add = function (name, kg) {
      name = String(name || '').trim();
      if (!name || seen[name]) return;
      seen[name] = 1; list.push({ name: name, kg: kg });
    };
    itemUnits(item).forEach(function (u) { add(u.name, u.kg); });
    unitOptions().forEach(function (n) { add(n, null); });
    openPop('<div class="sheet-h">الوحدة</div>' +
      '<div class="unit-grid">' + list.map(function (u) {
        return '<button class="unit-opt' + (u.name === String(cur || '') ? ' on' : '') + '" data-lu="' + esc(u.name) + '">' +
          esc(u.name) + (u.kg ? '<em class="uo-kg">' + fmt(u.kg) + ' كجم</em>' : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="unit-new">' +
      '<input class="inp" id="luNew" placeholder="وحدة جديدة (اكتبها)" autocomplete="off">' +
      '<button class="btn" id="luNewAdd">إضافة</button>' +
      '</div>');
    Array.prototype.forEach.call(document.querySelectorAll('[data-lu]'), function (b) {
      b.onclick = function () { onPick(b.getAttribute('data-lu')); closePop(); };
    });
    $('#luNewAdd').onclick = function () {
      var v = String($('#luNew').value || '').trim();
      if (!v) { toast('اكتب اسم الوحدة'); return; }
      S.settings = S.settings || {};
      var arr = S.settings.units || (S.settings.units = []);
      if (UNITS.indexOf(v) < 0 && arr.indexOf(v) < 0) { arr.push(v); save(); }
      onPick(v); closePop();
    };
  }
  function invoiceLineUnit(i) {
    var l = draft && draft.lines[i]; if (!l) return;
    var it = l.itemId ? findItem(l.itemId) : null;
    lineUnitPicker(l.unit || '', it, function (name) {
      l.unit = name;
      var kg = unitKg(it, name);
      l.kg = (kg != null && r2(kg) > 0) ? r2(kg) : 1;
      var sp = unitSale(it, name);
      if (sp > 0) l.price = sp;
      saveDraft(); redrawForm();
    });
  }

  /* ---------- حركة المخزون الشهرية ---------- */
  function stockRecRaw(m, id) { return (S.stock && S.stock[m] && S.stock[m][id]) || null; }
  function mvRowHtml(it, m) {
    var s = stockCalc(m, it);
    var amb = (__staleMap && __staleMap[it.id]) ? '<i class="mv-amb" title="فيه سطور قديمة مش متأكدين من نوعها"></i>' : '';
    var cost = r2(it.cost);
    var val = r2(s.rem * cost);
    return '<button type="button" class="mv-row" data-mv="' + esc(it.id) + '">' +
      '<div class="mv-n"><b>' + esc(it.name) + '</b>' + amb + (function () { var u = itemUnits(it)[0]; return u ? '<i class="mv-u">' + esc(unitLbl(u.name, u.kg)) + '</i>' : ''; })() + (itemLow(it) ? '<span class="low-chip">قرب يخلص</span>' : '') + '</div>' +
      '<div class="mv-g">' +
      '<div class="mv-c"><span>أول المدة</span><b class="num">' + fmt(s.open) + '</b></div>' +
      '<div class="mv-c"><span>الوارد</span><b class="num">' + fmt(s.in) + '</b></div>' +
      '<div class="mv-c"><span>المبيعات</span><b class="num">' + fmt(s.sold) + '</b></div>' +
      '<div class="mv-c mv-rem"><span>المتبقي</span><b class="num' + (s.rem < 0 ? ' neg' : '') + '">' + fmt(s.rem) + '</b></div>' +
      '</div>' +
      (cost > 0 ? '<div class="mv-meta">تكلفة الكيلو ' + fmt(cost) + ' · قيمة المتبقي ' + fmt(val) + ' ج.م</div>' : '') +
      '</button>';
  }
  function stockCatStats(m, list) {
    var inn = 0, rem = 0, val = 0;
    list.forEach(function (it) {
      var s = stockCalc(m, it);
      inn = r2(inn + s.in); rem = r2(rem + s.rem); val = r2(val + r2(s.rem * r2(it.cost)));
    });
    return { inn: inn, rem: rem, val: val };
  }
  function stockMonthBar(m) {
    return '<div class="mv-month">' +
      '<div class="mv-tools">' +
      '<button type="button" class="mv-add" id="stkAdd" aria-label="إضافة نوع">+</button>' +
      '<button type="button" class="mv-prev" id="stkPrev" aria-label="تقرير المخزون">' + ic('reportSearch', 21) + '</button>' +
      '</div>' +
      '<div class="mv-mid">' +
      '<button type="button" class="mv-nav" id="mvPrev" aria-label="الشهر اللي فات">&rsaquo;</button>' +
      '<b class="mv-lbl">' + esc(rpLabel(m)) + '</b>' +
      '<button type="button" class="mv-nav" id="mvNext" aria-label="الشهر الجاي">&lsaquo;</button>' +
      '</div>' +
      '<div class="mv-spacer"></div>' +
      '</div>';
  }
  function stockView() {
    var m = ui.stockMonth || rpThisMonth();
    ui.stockMonth = m;
    var items = S.items.slice();
    if (!items.length) return       '<div class="empty"><div class="empty-ic">' + ic('box', 52) + '</div><div class="empty-t">لسه مفيش أنواع</div><div class="empty-s">زوّد أنواعك الأول من شاشة المخزون</div></div>' ;
    var groups = allCats().map(function (c) {
      return { cat: c, list: items.filter(function (x) { return catOf(x) === c; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); }) };
    });
    groups.sort(function (a, b) { return String(a.cat).localeCompare(String(b.cat), 'ar'); });
    ui.stockSecs = ui.stockSecs || {};
    __staleMap = staleLineMap();
    var secs = groups.map(function (g, gi) {
      var st = stockCatStats(m, g.list);
      var open = ui.stockSecs[g.cat] != null ? !!ui.stockSecs[g.cat] : gi === 0;
      return '<div class="stk-sec' + (open ? ' open' : '') + '">' +
        '<div class="stk-sech">' +
        '<button type="button" class="stk-sech-t" data-sec="' + esc(g.cat) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        '<span class="stk-secn">' + esc(g.cat) + '</span>' +
        '<span class="stk-secc">' + esc(g.list.length ? typesLabel(g.list.length) : 'فاضي') + '</span>' +
        '<span class="stk-secr"><b class="num">' + fmt(st.rem) + '</b> كجم</span>' +
        '</button>' +
        '<button type="button" class="stk-pen" data-edit-cat="' + esc(g.cat) + '" aria-label="تعديل اسم الصنف">' + ic('edit', 16) + '</button>' +
        '</div>' +
        '<div class="mv-list stk-secb"' + (open ? '' : ' hidden') + '>' + g.list.map(function (it) { return mvRowHtml(it, m); }).join('') +
        '</div>' +
        '</div>';
    }).join('');
    return stockMonthBar(m) + secs +
      '<button class="newsec" id="newCat"><span class="ns-plus">+</span><span>اسم صنف جديد</span></button>';
  }
  function wireStock() {
    $$('.stk-sech-t[data-sec]').forEach(function (b) {
      b.onclick = function () {
        var cat = b.getAttribute('data-sec');
        var sec = b.closest('.stk-sec');
        if (!sec) return;
        var box = sec.querySelector('.stk-secb');
        if (!box) return;
        var open = box.hasAttribute('hidden');
        if (open) box.removeAttribute('hidden'); else box.setAttribute('hidden', '');
        ui.stockSecs = ui.stockSecs || {};
        ui.stockSecs[cat] = open;
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        sec.classList.toggle('open', open);
      };
    });
    var pv = $('#mvPrev'), nx = $('#mvNext');
    if (pv) pv.onclick = function () { ui.stockMonth = rpShift(ui.stockMonth || rpThisMonth(), -1); render(); };
    if (nx) nx.onclick = function () { ui.stockMonth = rpShift(ui.stockMonth || rpThisMonth(), 1); render(); };
    $$('[data-mv]').forEach(function (b) { b.onclick = function () { itemSheet(b.getAttribute('data-mv')); }; });
    var nc = $('#newCat'); if (nc) nc.onclick = function () { catNewSheet(); };
    $$('[data-edit-cat]').forEach(function (b) { b.onclick = function () { catSheet(b.getAttribute('data-edit-cat')); }; });
    $$('[data-add-item]').forEach(function (b) { b.onclick = function () { quickAddSheet(b.getAttribute('data-add-item')); }; });
    var sa = $('#stkAdd'); if (sa) sa.onclick = function () { stockAddSheet(); };
    var sp = $('#stkPrev'); if (sp) sp.onclick = function () { stockPreviewSheet(); };
  }
  function stockSheet(id) {
    var it = findItem(id); if (!it) return;
    var m = ui.stockMonth || rpThisMonth();
    var s = stockCalc(m, it), r = stockRecRaw(m, it.id) || {};
    var hasRec = !!stockRecRaw(m, it.id);
    openSheet('<div class="sheet-h">حركة النوع</div>' +
      '<div class="le-nm">' + esc(it.name) + '</div>' +
      '<div class="tiny muted" style="margin:-4px 0 10px">' + esc(rpLabel(m)) + '</div>' +
      '<div class="three">' +
      '<label class="fld"><span>أول المدة (كجم)</span><input class="inp num" id="mvOpenIn" type="text" data-qnum inputmode="decimal" min="0" step="any" value="' + esc(hasRec && r.open != null && r.open !== '' ? fmt(r2(r.open)) : fmt(s.open)) + '"></label>' +
      '<div class="fld"><span>الوارد</span><div class="mv-tot num" id="mvInTot">' + fmt(s.in) + '</div></div>' +
      '</div>' +

      (itemLow(it) ? '<div class="low-line">المخزون ' + fmt(itemStock(it)) + ' كجم — قرب يخلص (الحد ' + fmt(itemMin(it)) + ')</div>' : '') +
      '<div class="mv-sum">' +
      '<div class="mv-c"><span>المبيعات (من الفواتير)</span><b class="num">' + fmt(s.sold) + '</b></div>' +
      '<div class="mv-c mv-rem"><span>المتبقي</span><b class="num" id="mvRemOut">' + fmt(s.rem) + '</b></div>' +
      '</div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-cancel>إلغاء</button><button class="btn" id="mvSave">حفظ</button></div>');
    var recalc = function () {
      var o = numOr($('#mvOpenIn').value);
      var out = $('#mvRemOut'); if (out) out.textContent = fmt(r2(r2(o) + r2(s.in) - s.sold));
    };
    var oi = $('#mvOpenIn');
    if (oi) oi.addEventListener('input', recalc);

    $('#mvSave').onclick = function () {
      S.stock = S.stock || {};
      S.stock[m] = S.stock[m] || {};
      var rec = S.stock[m][it.id] || {};
      rec.open = numOr($('#mvOpenIn').value);
      S.stock[m][it.id] = rec;
      save(); closeSheet(); render(); toast('اتحفظ \u2713');
    };
    var cn = $('[data-cancel]'); if (cn) cn.onclick = closeSheet;
  }

  /* ---------- إضافة نوع سريعة لاسم صنف ---------- */
  var qaUnit = null;
  function qaUnits(cat) {
    var seen = {}, out = [];
    var addU = function (u) {
      if (!u || !u.name) return;
      var k = u.name + '|' + r2(u.kg);
      if (seen[k]) return; seen[k] = 1;
      out.push({ name: u.name, kg: r2(u.kg) });
    };
    S.items.forEach(function (x) { if (catOf(x) !== cat) return; itemUnits(x).forEach(addU); });
    if (!out.length) S.items.forEach(function (x) { addU(itemUnits(x)[0]); });
    if (!out.length) out.push({ name: 'كجم', kg: 1 });
    return out.slice(0, 4);
  }
  /* معاينة: كل اسم صنف بعنوانه الكبير، وتحته أنواعه أبجديًا بكل حركة المخزون */
  function stockPreviewSheet() {
    var m = ui.stockMonth || rpThisMonth();
    var groups = allCats().map(function (c) {
      return { cat: c, list: S.items.filter(function (x) { return catOf(x) === c; }).sort(byNameAr) };
    }).sort(function (a, b) { return String(a.cat).localeCompare(String(b.cat), 'ar'); });
    var body = groups.map(function (g) {
      var itemsHtml = g.list.map(function (it) {
        var st = stockCalc(m, it);
        var u = itemUnits(it)[0];
        return '<div class="pv-it">' +
          '<div class="pv-it-h"><b>' + esc(it.name) + '</b>' +
          '<span>' + (u ? esc(unitLbl(u.name, u.kg)) : '') + '</span></div>' +
          '<div class="pv-stk-g">' +
          '<div class="pv-stk-c"><span>أول المدة</span><b class="num">' + fmt(st.open) + '</b></div>' +
          '<div class="pv-stk-c"><span>الوارد</span><b class="num">' + fmt(st.in) + '</b></div>' +
          '<div class="pv-stk-c"><span>المبيعات</span><b class="num">' + fmt(st.sold) + '</b></div>' +
          '<div class="pv-stk-c pv-rem"><span>المتبقي</span><b class="num' + (st.rem < 0 ? ' neg' : '') + '">' + fmt(st.rem) + '</b></div>' +
          '</div></div>';
      }).join('');
      return '<div class="pv-sec">' +
        '<div class="pv-sec-h"><b>' + esc(g.cat) + '</b><em>' + (g.list.length ? fmt(g.list.length) + (g.list.length === 1 ? ' نوع' : ' أنواع') : 'فاضي') + '</em></div>' +
        (itemsHtml || '<div class="q-hint">مفيش أنواع في اسم الصنف ده.</div>') +
        '</div>';
    }).join('');
    var stales = staleList();
    var staleHtml = stales.length ? ('<div class="pv-sec"><div class="pv-sec-h"><b>محتاج ضبط</b><em>' + fmt(stales.length) + '</em></div>' +
      stales.map(function (r) {
        return '<div class="pv-it"><div class="pv-it-h"><b>' + esc(r.name) + '</b><span>' + esc(r.cat || '') + '</span></div>' +
          '<div class="pv-stk-g"><div class="pv-stk-c"><span>الوحدة</span><b>' + esc(r.unit || '—') + '</b></div>' +
          '<div class="pv-stk-c"><span>سطور قديمة</span><b class="num">' + fmt(r.n) + '</b></div></div></div>';
      }).join('') + '</div>') : '';
    openPop('<div class="ip-sheet">' +
      '<div class="ip-bar"><div class="ip-title"><span>معاينة حركة المخزون — ' + esc(rpLabel(m)) + '</span></div>' +
      '<button class="sheet-x" id="spClose">إغلاق</button></div>' +
      '<div class="ip-body">' +
      (groups.length ? body : '<div class="q-hint">لسه مفيش أنواع.</div>') + staleHtml +
      '</div></div>', true);
    $('#spClose').onclick = function () { closePop(); };
    try { document.querySelector('#popWrap .pop-sheet').classList.add('pop-full'); } catch (e) { }
  }
  /* زر + في حركة المخزون: اسم صنف موجود → أنواعه → نوع جديد، أو اسم صنف جديد */
  function stockAddSheet(cat) {
    var cats = allCats().slice().sort(function (a, b) { return String(a).localeCompare(String(b), 'ar'); });
    var close = function () { closePop(); };
    if (!cat) {
      var grid = cats.map(function (c) {
        var n = S.items.filter(function (x) { return catOf(x) === c; }).length;
        return '<button type="button" class="unit-opt item-opt" data-sa-cat="' + esc(c) + '">' +
          '<span class="io-n">' + esc(c) + '</span>' +
          '<em class="uo-kg">' + (n ? fmt(n) + ' نوع' : 'فاضي') + '</em></button>';
      }).join('');
      openPop('<div class="ip-sheet">' +
        '<div class="ip-bar"><div class="ip-title"><span>إضافة نوع</span></div>' +
        '<button class="sheet-x" id="saClose">إغلاق</button></div>' +
        '<div class="ip-body">' +
        (cats.length
          ? '<div class="lst lst-plain"><div class="unit-grid">' + grid + '</div></div>'
          : '<div class="q-hint">لسه مفيش أصناف — ابدأ باسم صنف جديد.</div>') +
        '<button type="button" class="btn ghost wide" id="saNewCat" style="margin-top:12px">+ اسم صنف جديد</button>' +
        '</div></div>', true);
      $('#saClose').onclick = close;
      $('#saNewCat').onclick = function () { closePop(true); catNewSheet(); };
      Array.prototype.forEach.call(document.querySelectorAll('[data-sa-cat]'), function (b) {
        b.onclick = function () { stockAddSheet(b.getAttribute('data-sa-cat')); };
      });
      return;
    }
    var rows = S.items.filter(function (x) { return catOf(x) === cat; }).sort(byNameAr);
    var list = rows.length ? rows.map(function (x) {
      var u = itemUnits(x)[0];
      return '<div class="li"><div class="li-main"><div class="li-t">' + esc(x.name) + '</div>' +
        '<div class="li-s">' + esc(u ? unitLbl(u.name, u.kg) : 'بدون وحدة') + '</div></div></div>';
    }).join('') : '<div class="q-hint">مفيش أنواع في اسم الصنف ده لسه.</div>';
    openPop('<div class="ip-sheet">' +
      '<div class="ip-bar"><div class="ip-title"><span>إضافة نوع — ' + esc(cat) + '</span></div>' +
      '<button class="sheet-x" id="saClose">إغلاق</button></div>' +
      '<div class="ip-body">' +
      '<button type="button" class="btn wide" id="saAddHere">+ نوع جديد في «' + esc(cat) + '»</button>' +
      '<div class="lst lst-plain" style="margin-top:12px">' + list + '</div>' +
      '<button type="button" class="btn ghost wide" id="saBack" style="margin-top:12px">رجوع للأصناف</button>' +
      '</div></div>', true);
    $('#saClose').onclick = close;
    $('#saAddHere').onclick = function () { close(); quickAddSheet(cat); };
    $('#saBack').onclick = function () { stockAddSheet(); };
  }
  function quickAddSheet(cat) {
    cat = String(cat || '').trim() || 'أخرى';
    var us = qaUnits(cat);
    var pick = us[0];
    us.forEach(function (u) { if (qaUnit && u.name === qaUnit.name && r2(u.kg) === r2(qaUnit.kg)) pick = u; });
    var rows = S.items.filter(function (x) { return catOf(x) === cat; }).sort(byNameAr);
    var chips = us.map(function (u, i) {
      var on = (u.name === pick.name && r2(u.kg) === r2(pick.kg));
      return '<button type="button" class="qa-chip' + (on ? ' on' : '') + '" data-qa-u="' + i + '">' +
        esc(unitLbl(u.name, u.kg)) + '</button>';
    }).join('');
    var list = rows.length ? rows.map(function (x) {
      var u = itemUnits(x)[0];
      var sub = [u ? esc(unitLbl(u.name, u.kg)) : '', r2(x.sale) > 0 ? 'بيع ' + fmt(x.sale) : 'بدون سعر'].filter(Boolean).join(' · ');
      return '<div class="qa-row"><b>' + esc(x.name) + '</b><i>' + sub + '</i></div>';
    }).join('') : '<div class="qa-empty">لسه مفيش أنواع في اسم الصنف ده</div>';
    openPop('<div class="sheet-h qa-h">نوع جديد <em>' + esc(cat) + '</em></div>' +
      '<label class="fld"><span>النوع</span><input class="inp" id="qaName" placeholder="النوع" autocomplete="off"></label>' +
      '<div class="qa-line"><span class="qa-lb">الوحدة</span><div class="qa-chips" id="qaUnits">' + chips + '</div></div>' +
      '<label class="fld"><span id="qaSaleLb">البيع/كجم</span><input class="inp num" id="qaSale" type="text" data-qnum inputmode="decimal" value="0"></label>' +
      '<button class="btn wide" id="qaAdd">إضافة</button>' +
      '<button class="qa-more" id="qaMore">تفاصيل أكتر</button>' +
      '<div class="qa-list"><div class="qa-list-h"><span>الأنواع</span><span>' + rows.length + '</span></div>' + list + '</div>');
    var nm = $('#qaName'); if (nm) { try { nm.focus(); } catch (e) { } }
    Array.prototype.forEach.call(document.querySelectorAll('[data-qa-u]'), function (b) {
      b.onclick = function () {
        pick = us[+b.getAttribute('data-qa-u')] || us[0];
        qaUnit = pick;
        Array.prototype.forEach.call(document.querySelectorAll('[data-qa-u]'), function (o) { o.classList.remove('on'); });
        b.classList.add('on');
        var lb = $('#qaSaleLb'); if (lb) lb.textContent = 'البيع/كجم';
      };
    });
    $('#qaMore').onclick = function () {
      var typed = String(($('#qaName') || {}).value || '').trim();
      closePop(true); itemSheet('', cat, typed);
    };
    $('#qaAdd').onclick = function () {
      var name = String(($('#qaName') || {}).value || '').trim();
      if (!name) { toast('اكتب النوع'); return; }
      var dup = S.items.filter(function (x) { return catOf(x) === cat && normName(x.name) === normName(name); })[0];
      if (dup) { toast('النوع ده موجود في اسم الصنف'); return; }
      var sale = numOr(($('#qaSale') || {}).value);
      qaUnit = pick;
      S.items.push({ id: uid(), name: name, cat: cat, unit: pick.name, units: [{ name: pick.name, kg: r2(pick.kg) || 1 }], sale: sale, cost: 0, received: 0, min: 0 });
      save(); render(); toast('اتضاف \u2713');
      quickAddSheet(cat);
    };
  }
  function itemSheet(id, presetCat, prefill) {
    backCat = presetCat || null;
    var it = id ? findItem(id) : { id: '', name: prefill || '', cat: presetCat || '', units: [{ name: '', kg: '' }], sale: '', cost: '' };
    if (!it) return;
    var catsNow = [];
    S.items.forEach(function (x) { var c = String(x.cat || '').trim(); if (c && catsNow.indexOf(c) < 0) catsNow.push(c); });
    catsNow.sort(function (a, b) { return String(a).localeCompare(String(b), 'ar'); });
    var catFixed = !id && !!presetCat;
    var us = itemUnits(it);
    var mBase = us[0] || { name: '', kg: 1 };
    var mExtra = us[1] || null;
    var mBkg = r2(mBase.kg) > 0 ? r2(mBase.kg) : 1;
    var mFac = mExtra && r2(mExtra.kg) > 0 ? r2(r2(mExtra.kg) / mBkg) : 1;
    var mStk = id ? r2(itemStock(it)) : r2(it.received);
    var bName = mBase.name || '';
    var eqText = function (stk, fac, bn, en) {
      if (en && fac > 0) return fmt(stk) + ' ' + (bn || '') + ' = ' + fmt(r2(stk / fac)) + ' ' + en;
      return fmt(stk) + ' ' + (bn || '');
    };
    var selCell = function (idx, label, val) {
      return '<div class="u3-cell"><span>' + label + '</span>' +
        '<button type="button" class="u3-box u3-sel" data-msel="' + idx + '"><span class="u3-t">' + esc(val || 'اختار') + '</span>' +
        '<svg class="u-caret" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></div>';
    };
    var mvM = ui.stockMonth || rpThisMonth();
    var mvRec = id ? stockRecRaw(mvM, id) : null;
    var mvS = id ? stockCalc(mvM, it) : null;
    var mvOpenVal = (mvRec && mvRec.open != null && mvRec.open !== '') ? r2(mvRec.open) : (mvS ? mvS.open : 0);
    var mvBlk = id ? ('<div class="mvb">' +
      '<div class="mvb-h">حركة ' + esc(rpLabel(mvM)) + '</div>' +
      '<div class="mvb-g">' +
      '<label class="mvb-c mvb-open"><span>أول المدة (كجم)</span><input class="inp num" id="mvOpenIn" type="text" data-qnum inputmode="decimal" value="' + esc(fmt(mvOpenVal)) + '"></label>' +
      '<div class="mvb-c"><span>الوارد</span><b class="num">' + fmt(mvS.in) + '</b></div>' +
      '<div class="mvb-c"><span>المبيعات</span><b class="num">' + fmt(mvS.sold) + '</b></div>' +
      '<div class="mvb-c mvb-rem"><span>المتبقي</span><b class="num" id="mvRemOut">' + fmt(mvS.rem) + '</b></div>' +
      '</div>' +
      '</div>') : '';
    openSheet('<div class="sheet-h">' + (id ? 'النوع' : 'نوع جديد') + '</div>' +
      mvBlk +
      '<div class="slist">' +
      '<div class="srow"><span class="slab">النوع</span><input class="sinp" id="fName" value="' + esc(it.name) + '" placeholder="النوع" autocomplete="off"></div>' +
      (catFixed
        ? '<div class="srow"><span class="slab">اسم الصنف</span><span class="sval">' + esc(presetCat) + '</span></div>' +
          '<input type="hidden" id="fCat" value="' + esc(presetCat) + '">'
        : '<div class="srow"><span class="slab">اسم الصنف</span>' +
          '<button type="button" class="sval" id="catRowBtn"><span id="catRowVal">' + esc(it.cat || 'بدون اسم صنف') + '</span>' +
          '<svg class="s-caret" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div>' +
          '<input type="hidden" id="fCat" value="' + esc(it.cat || '') + '">') +
      '</div>' +
      '<div class="sblk">' +
      '<div class="u3-row four">' +
      selCell(0, 'الأساسية', bName || 'اختار') +
      selCell(1, 'إضافية', mExtra ? mExtra.name : 'بدون') +
      '<div class="u3-cell"><span>المعامل</span><input class="inp num" id="fFactor" type="text" data-qnum inputmode="numeric" value="' + esc(zv(mFac)) + '"></div>' +
      '<div class="u3-cell"><span id="lbStock">المخزون</span><div class="u3-box u3-ro num" id="fStockOut">' + fmt(mStk) + '</div></div>' +
      '</div>' +
      '<div class="avail-line" id="fAvail">المتاح: ' + eqText(mStk, mFac, bName, mExtra ? mExtra.name : '') + '</div>' +
      '</div>' +
      '<div class="slist">' +
      '<div class="srow"><span class="slab" id="lbCost">التكلفة/كجم</span><input class="sinp num" id="fCost" type="text" data-qnum inputmode="decimal" value="' + esc(zv(it.cost)) + '"></div>' +
      '<div class="srow"><span class="slab" id="lbSale">البيع/كجم</span><input class="sinp num" id="fSale" type="text" data-qnum inputmode="decimal" value="' + esc(zv(it.sale)) + '"></div>' +
      '<div class="srow"><span class="slab" id="lbMin">حد التنبيه (كجم)</span><input class="sinp num" id="fMin" type="text" data-qnum inputmode="decimal" value="' + esc(zv(it.min)) + '"></div>' +
      '</div>' +
      (id ? (function () {
        var sl = itemSales(it), stk = itemStock(it);
        return '<div class="stk-line">' +
          '<span>مخزون <b class="num' + (stk < 0 ? ' neg' : '') + '">' + fmt(stk) + '</b> ' + esc(bName || '') + '</span>' +
          '<span>مبيعات <b class="num">' + fmt(sl.qty) + '</b> · <b class="num">' + fmt(sl.value) + '</b> ج.م</span>' +
          '</div>';
      })() : '') +
      '<div class="sheet-actions"><button class="btn ghost" data-cancel>إلغاء</button><button class="btn" id="fSave">حفظ</button></div>' +
      (id ? '<button class="btn link danger wide" id="fDel">حذف النوع</button>' : ''));

    var selText = function (idx) {
      var b = document.querySelector('[data-msel="' + idx + '"] .u3-t');
      return b ? String(b.textContent || '').trim() : '';
    };
    var refreshAvail = function () {
      var bn = selText(0), en = selText(1);
      if (bn === 'اختار') bn = '';
      if (en === 'بدون') en = '';
      var fac = numOr(($('#fFactor') || {}).value);
      var stk = mStk;
      var el = $('#fAvail'); if (el) el.textContent = 'المتاح: ' + eqText(stk, fac, bn, en);
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-msel]'), function (b) {
      b.onclick = function () {
        var idx = parseInt(b.getAttribute('data-msel'), 10) || 0;
        var cur = (b.querySelector('.u3-t') || {}).textContent || '';
        var list = unitOptions();
        if (idx === 1) list = ['بدون'].concat(list);
        openPop('<div class="sheet-h">' + (idx === 0 ? 'الوحدة الأساسية' : 'الوحدة الإضافية') + '</div>' +
          '<div class="unit-grid">' + list.map(function (u) {
            return '<button type="button" class="unit-opt' + (u === cur ? ' on' : '') + '" data-msel-opt="' + esc(u) + '">' + esc(u) + '</button>';
          }).join('') + '</div>');
        Array.prototype.forEach.call(document.querySelectorAll('[data-msel-opt]'), function (o) {
          o.onclick = function () {
            var v = o.getAttribute('data-msel-opt');
            var t = b.querySelector('.u3-t'); if (t) t.textContent = v;
            if (idx === 0 && v !== 'بدون') {
              var st = $('#lbStock'); if (st) st.textContent = 'المخزون';
              var l1 = $('#lbCost'); if (l1) l1.textContent = 'التكلفة/كجم';
              var l2 = $('#lbSale'); if (l2) l2.textContent = 'البيع/كجم';
              var l3 = $('#lbMin'); if (l3) l3.textContent = 'حد التنبيه (كجم)';
            }
            closePop();
            refreshAvail();
          };
        });
      };
    });
    ['fFactor'].forEach(function (fid) {
      var el = $('#' + fid);
      if (el) { el.addEventListener('input', refreshAvail); el.addEventListener('blur', refreshAvail); }
    });
    var crb = $('#catRowBtn');
    if (crb) crb.onclick = function () {
      openPop('<div class="sheet-h">اسم الصنف</div>' +
        '<div class="unit-grid">' + catsNow.map(function (c) {
          return '<button type="button" class="unit-opt' + (String(it.cat || '').trim() === c ? ' on' : '') + '" data-catopt="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('') +
        '<button type="button" class="unit-opt" data-catopt-new="1">+ اسم صنف جديد</button></div>' +
        '<div class="unit-new" id="catNewBox" style="display:none">' +
        '<input class="inp" id="fCatNew" placeholder="اسم الصنف الجديد" autocomplete="off">' +
        '<button class="btn" id="catNewOk">إضافة</button></div>');
      var setCat = function (v) {
        var f = $('#fCat'); if (f) f.value = v;
        var lbl = $('#catRowVal'); if (lbl) lbl.textContent = v;
        closePop();
      };
      Array.prototype.forEach.call(document.querySelectorAll('[data-catopt]'), function (o) {
        o.onclick = function () { setCat(o.getAttribute('data-catopt')); };
      });
      var cn = document.querySelector('[data-catopt-new]');
      if (cn) cn.onclick = function () {
        var box = $('#catNewBox'); if (box) box.style.display = 'flex';
        var inp = $('#fCatNew'); if (inp) { try { inp.focus(); } catch (e) { } }
      };
      var ok = $('#catNewOk');
      if (ok) ok.onclick = function () {
        var inp = $('#fCatNew'); var v = inp ? String(inp.value || '').trim() : '';
        if (!v) { toast('اكتب اسم الصنف'); return; }
        setCat(v);
      };
    };
    if (id) $('#fDel').onclick = function () {
      var nm = $('#fName').value.trim() || it.name;
      confirmSheet('تحذف النوع «' + nm + '»؟', function () {
        S.items = S.items.filter(function (x) { return x.id !== id; });
        save(); closeSheet(true); render(); toast('اتحذف');
      }, function () { itemSheet(id); });
    };
    var mvOi = $('#mvOpenIn');
    if (mvOi) mvOi.addEventListener('input', function () {
      var out = $('#mvRemOut');
      if (out) out.textContent = fmt(r2(r2(numOr(mvOi.value)) + r2(mvS.in) - mvS.sold));
    });
    $('#fSave').onclick = function () {
      var name = $('#fName').value.trim();
      if (!name) { toast('اكتب النوع'); return; }
      var bn = selText(0), en = selText(1);
      if (bn === 'اختار' || !bn) { toast('اختار الوحدة الأساسية'); return; }
      if (en === 'بدون') en = '';
      var fac = numOr(($('#fFactor') || {}).value);
      if (en && !(fac > 0)) { toast('اكتب معامل التحويل'); return; }
      var units = [{ name: bn, kg: (us[0] && us[0].name === bn && r2(us[0].kg) > 0) ? r2(us[0].kg) : 1 }];
      var keepPrice = function (nm) {
        var old = us.filter(function (u) { return u.name === nm; })[0];
        return old && old.price ? old.price : 0;
      };
      units[0].price = keepPrice(bn);
      if (en) units.push({ name: en, kg: r2(fac), price: keepPrice(en) });
      us.slice(2).forEach(function (u) { if (u.name && u.name !== bn && u.name !== en) units.push({ name: u.name, kg: u.kg, price: u.price }); });
      var obj = {
        name: name,
        cat: String(($('#fCat') || {}).value || '').trim() || (presetCat || ''),
        unit: units[0].name,
        units: units,
        sale: numOr(($('#fSale') || {}).value),
        cost: numOr(($('#fCost') || {}).value),
        opening: id ? r2(itemOpening(it)) : 0,
        min: ($('#fMin') ? numOr($('#fMin').value) : 0)
      };
      var forQuote = quoteNewItemRow; quoteNewItemRow = -1;
      if (id) Object.assign(findItem(id), obj); else S.items.push(Object.assign({ id: uid() }, obj));
      if (id) {
        S.stock = S.stock || {};
        S.stock[mvM] = S.stock[mvM] || {};
        var mrec = S.stock[mvM][id] || {};
        mrec.open = numOr(($('#mvOpenIn') || {}).value);
        S.stock[mvM][id] = mrec;
      }
      save(); closeSheet(); render(); toast('اتحفظ ✓');
      if (backCat) { var bc = backCat; backCat = null; setTimeout(function () { catSheet(bc, catScrollY); }, 180); }
      if (forQuote >= 0 && !id) {
        var ni = S.items[S.items.length - 1];
        var qq = ensureQuote();
        var rr = qq.rows[forQuote] || (qq.rows[forQuote] = { n: '', t: '', w: '', p: '' });
        rr.n = catOf(ni); rr.iid = ni.id; rr.t = ni.name; rr.w = quoteWeight(ni);
        if (r2(ni.sale) > 0) rr.p = String(r2(ni.sale));
        save(); render(); toast('اتضاف للمخزون وللعرض ✓');
      }
    };
    $('[data-cancel]').onclick = closeSheet;
  }

  function unitPickerSheet(idx) {
    var l = draft && draft.lines[idx]; if (!l) return;
    var it = l.itemId ? findItem(l.itemId) : null;
    var us = itemUnits(it);
    var body;
    if (us.length) {
      body = '<div class="pick-list">' + us.map(function (u) {
        return '<button class="pick-row" data-upick-name="' + esc(u.name) + '"><span class="pr-n">' + esc(u.name) + '</span>' +
          '<span class="pr-p num">' + (r2(u.kg) > 1 ? fmt(u.kg) + ' كجم' : '') + '</span></button>';
      }).join('') + '</div>';
    } else {
      body = '<div class="empty-s" style="color:#1B3A5A">النوع ده مش متسجل له وحدات. زوّدها من «التقارير».</div>';
    }
    var inSheet = sheetVisible();
    var head = '<div class="sheet-h">وحدة النوع</div>' + body;
    if (inSheet) openPop(head); else openSheet(head);
    Array.prototype.forEach.call(document.querySelectorAll('[data-upick-name]'), function (b) {
      b.onclick = function () {
        var nm = b.getAttribute('data-upick-name');
        l.unit = nm;
        var kg = unitKg(it, nm);
        if (kg != null) l.qty = kg;
        saveDraft();
        maybeGrowLines();
        if (inSheet) { closePop(); if (!refreshInvoiceSheet()) openInvoiceSheet('', true); }
        else openInvoiceSheet('', true);
      };
    });
  }

  function unitsLabel(n) {
    if (n <= 0) return 'بدون وحدات';
    if (n === 1) return 'وحدة واحدة';
    if (n === 2) return 'وحدتان';
    return n + ' وحدات';
  }
  function typesLabel(n) {
    if (n === 1) return 'نوع واحد';
    if (n === 2) return 'نوعان';
    return n + ' أنواع';
  }
  function catOf(it) { return String((it && it.cat) || '').trim() || 'أخرى'; }

  var dupFlash = null;
  function applyDupFlash() {
    if (!dupFlash) return;
    var key = dupFlash; dupFlash = null;
    var idx = -1;
    (draft && draft.lines || []).forEach(function (l, i) {
      if (idx < 0 && l && l.itemId === key.itemId && String(l.unit || '').trim() === String(key.unit || '').trim()) idx = i;
    });
    if (idx < 0) return;
    var el = document.querySelector('#lines .line[data-line="' + idx + '"]');
    if (!el) return;
    el.classList.add('dup-flash');
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
    setTimeout(function () { el.classList.remove('dup-flash'); }, 1800);
  }

  function mergeDupLines(lines) {
    if (!Array.isArray(lines) || lines.length < 2) return false;
    var changed = false, out = [];
    lines.forEach(function (l) {
      if (!l) return;
      var nm = String(l.name || '').trim();
      if (!nm) { out.push(l); return; }
      var key = (l.itemId ? 'id:' + l.itemId : 'n:' + nm.toLowerCase()) + '|' + String(l.unit || '').trim() + '|' + r2(l.price);
      var hit = null;
      for (var i = 0; i < out.length; i++) { if (out[i].__k === key) { hit = out[i]; break; } }
      if (hit) { hit.qty = (r2(hit.qty) || 1) + (r2(l.qty) || 1); changed = true; }
      else { l.__k = key; out.push(l); }
    });
    if (changed) { lines.length = 0; Array.prototype.push.apply(lines, out); }
    for (var j = 0; j < lines.length; j++) { try { delete lines[j].__k; } catch (e) { } }
    return changed;
  }

  function linesCountLabel(n) {
    n = Number(n) || 0;
    if (n === 0) return 'مفيش أنواع';
    if (n === 1) return 'نوع واحد';
    if (n === 2) return 'نوعين';
    if (n <= 10) return n + ' أنواع';
    return n + ' نوع';
  }

  function addPickedLine(it, unitName) {
    var pu = itemUnits(it);
    var u = null;
    if (unitName) { for (var i = 0; i < pu.length; i++) if (pu[i].name === unitName) { u = pu[i]; break; } }
    if (!u) u = pu[0] || null;
    var uName = u ? u.name : (it.unit || '');
    /* نفس النوع بنفس الوحدة موجود؟ مفيش سطر جديد ومفيش زيادة كمية — نبرز السطر بس */
    for (var j = 0; j < draft.lines.length; j++) {
      var L = draft.lines[j];
      if (L && L.itemId && L.itemId === it.id && String(L.unit || '').trim() === String(uName || '').trim()) {
        dupFlash = { itemId: it.id, unit: uName };
        return 'dup';
      }
    }
    draft.lines.push({
      itemId: it.id, name: it.name,
      unit: u ? u.name : (it.unit || ''),
      kg: (u && r2(u.kg) > 0) ? r2(u.kg) : 1,
      qty: 1,
      price: (function () { var sp = unitSale(it, uName); return sp > 0 ? sp : ''; })()
    });
    saveDraft();
  }


  function byNameAr(a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); }
  function ipEmpty(msg) { return '<div class="lst-empty">' + esc(msg) + '</div>'; }
  function draftPickedIds() {
    var m = {};
    if (draft && draft.lines) draft.lines.forEach(function (l) { if (l && l.itemId) m[l.itemId] = 1; });
    return m;
  }
  function typeCardHtml(x) {
    var n = itemUnits(x).length;
    var meta = r2(x.sale) > 0 ? fmt(x.sale) + ' ج.م' : 'بدون سعر';
    if (n > 1) meta += ' · ' + n + ' وحدات';
    var on = !!draftPickedIds()[x.id];
    var lock = on && n <= 1;
    return '<button class="cat-card type-card' + (on ? ' picked' : '') + '" data-pick-id="' + esc(x.id) + '"' + (lock ? ' disabled' : '') + '>' +
      '<span class="cc-n">' + esc(x.name) + '</span>' +
      (on ? '<span class="picked-chip">مضاف ✓</span>' : '<span class="cc-c">' + esc(meta) + '</span>') + '</button>';
  }

  /* شيب نوع — نفس شكل اختيار الوحدة */
  function itemChipHtml(x, extra) {
    var price = r2(x.sale) > 0 ? fmt(x.sale) + ' ج.م' : 'بدون سعر';
    var sub = extra != null ? extra : price;
    var u0 = itemUnits(x)[0];
    var stkTxt = 'متاح ' + fmt(itemStock(x)) + (u0 ? ' ' + u0.name : '');
    return '<button class="unit-opt item-opt' + (extra != null ? ' added' : '') + '" data-pick-id="' + esc(x.id) + '">' +
      '<span class="io-n">' + esc(x.name) + '</span>' +
      '<em class="uo-kg' + (extra != null ? ' added' : '') + '">' + sub + '</em>' +
      '<em class="uo-stk">' + esc(stkTxt) + '</em></button>';
  }
  function itemRowHtml(x, withCat) {
    var n = itemUnits(x).length;
    var meta = r2(x.sale) > 0 ? fmt(x.sale) + ' ج.م' : 'بدون سعر';
    var uu0 = itemUnits(x)[0];
    meta += ' · متاح ' + fmt(itemStock(x)) + (uu0 ? ' ' + uu0.name : '');
    if (n > 1) meta += ' · ' + n + ' وحدات';
    var on = !!draftPickedIds()[x.id];
    var lock = on && n <= 1;
    return '<button class="lrow' + (on ? ' picked' : '') + '" data-pick-id="' + esc(x.id) + '"' + (lock ? ' disabled' : '') + '>' +
      '<span class="lr-main"><span class="lr-n">' + esc(x.name) + '</span>' +
      (withCat ? '<span class="lr-sub">' + esc(catOf(x)) + '</span>' : '') + '</span>' +
      (on ? '<span class="picked-chip">مضاف ✓</span>' : '<span class="lr-meta num">' + esc(meta) + '</span>') +
      '<span class="lr-arrow">&rsaquo;</span></button>';
  }

  function draftAsInv() {
    var d = draft || ensureDraft(), t = draftTotals(d);
    var lines = (d.lines || []).filter(function (l) { return String(l.name || '').trim() && r2(l.qty) > 0; });
    return {
      no: parseInt(d.no, 10) || (nextInvNo()), date: d.date || todayStr(),
      cName: d.cName || '', cPhone: d.cPhone || '', cArea: d.cArea || '',
      due: d.cName ? custDue({ id: d.customerId, name: d.cName }, d.id).due : 0,
      vat: !!d.vat, lines: lines,
      discount: r2(d.discount), shipping: r2(d.shipping),
      paid: (d.paid === '' || d.paid == null) ? t.total : r2(d.paid),
      note: String(d.note || '').trim()
    };
  }

  function pvLineHtml(l, i) {
    var q = r2(l.qty) > 0 ? r2(l.qty) : 1, kg = lineKg(l);
    var sub = (l.unit || '') + (kg > 1 ? ' · ' + fmt(kg) + ' كجم' : '') + ' · ' + fmt(q) + ' × ' + fmt(l.price);
    var lwchip = '';
    var lwIt = lineItemOf(l);
    if (lwIt && (itemLow(lwIt) || r2(r2(l.qty) * lineKg(l)) > itemStock(lwIt))) lwchip = '<span class="low-chip">قرب يخلص</span>';
    return '<button type="button" class="pv-line" data-pv="' + i + '">' +
      '<span class="pv-n"><b>' + esc(l.name) + '</b>' + lwchip + '<em>' + esc(sub) + '</em></span>' +
      '<span class="pv-v num">' + fmt(lineAmt(l)) + '</span>' +
      '<span class="pv-pen">' + ic('edit', 15) + '</span></button>';
  }

  function lineItemOf(l) {
    var it = l && l.itemId ? findItem(l.itemId) : null;
    if (!it && l) { for (var k = 0; k < S.items.length; k++) { if (S.items[k].name === l.name) { it = S.items[k]; break; } } }
    return it;
  }
  function lineWarnHtml(l, qty) {
    var it = lineItemOf(l); if (!it) return '';
    var stk = itemStock(it), need = r2(r2(qty) * lineKg(l)), out = '';
    if (itemLow(it)) out += '<div class="ln-warn">' + ic('alert', 15) + '<span>قرب يخلص — باقي ' + fmt(stk) + ' كجم (الحد ' + fmt(itemMin(it)) + ')</span></div>';
    if (need > stk) out += '<div class="ln-warn ln-warn-2">' + ic('alert', 15) + '<span>الكمية أكتر من المتبقي — زيادة ' + fmt(r2(need - stk)) + ' كجم</span></div>';
    return out;
  }
  function lineEditPop(i) {
    var l = draft && draft.lines[i]; if (!l) return;
    var kg = lineKg(l);
    var qn = r2(l.qty) > 0 ? r2(l.qty) : 1;
    var html = '<div class="sheet-h">تعديل النوع</div>' +
      '<div class="le-nm">' + esc(l.name) + '</div>' +
      '<div class="le-3">' +
      '<label class="fld"><span>الكمية</span>' +
      '<div class="le-qty"><button type="button" class="qs-btn" id="leMinus" aria-label="أقل">−</button>' +
      '<b class="num le-qv" id="leQv">' + esc(fmt(qn)) + '</b>' +
      '<button type="button" class="qs-btn" id="lePlus" aria-label="أكتر">+</button></div></label>' +
      (kg > 0 ? '<label class="fld"><span>وزن الوحدة</span><b class="inp num le-ro" id="leKg"><span>' + esc(fmt(kg)) + '</span><i>كجم</i></b></label>' : '') +
      '<label class="fld"><span>السعر' + (kg > 1 ? ' للوحدة' : '') + '</span><input class="inp num" id="lePrice" type="text" data-qnum inputmode="decimal" min="0" step="any" value="' + esc(zv(r2(r2(l.price) * (kg > 0 ? kg : 1)))) + '"></label>' +
      '</div>' +
      '<div id="leWarn"></div>' +
      '<div class="sheet-actions"><button class="btn ghost" id="leDel">مسح النوع</button><button class="btn" id="leOk">تم</button></div>';
    openPop(html);
    var qv = $('#leQv'), pr = $('#lePrice');
    var mn = $('#leMinus'), pl = $('#lePlus');
    var paintQ = function () { if (qv) qv.textContent = fmt(qn); var wb = $('#leWarn'); if (wb) wb.innerHTML = lineWarnHtml(l, qn); };
    paintQ();
    if (mn) mn.onclick = function () { qn = Math.max(1, r2(qn) - 1); paintQ(); };
    if (pl) pl.onclick = function () { qn = r2(qn) + 1; paintQ(); };
    var commit = function () {
      var uvp = numOr(pr.value);
      l.qty = qn; l.price = (kg > 0 ? r2(uvp / kg) : pr.value);
      saveDraft();
      previewDraftSheet();
    };
    $('#leOk').onclick = commit;
    var dl = $('#leDel');
    if (dl) dl.onclick = function () {
      draft.lines.splice(i, 1); saveDraft(); previewDraftSheet();
    };
  }

  /* موديل ورقة الفاتورة — نفس شكل ورقة عرض السعر */
  function invLineCat(l) {
    var it = lineItemOf(l);
    if (it) return catOf(it);
    var k = normName(l.name);
    for (var i = 0; i < (S.items || []).length; i++) if (normName(S.items[i].name) === k) return catOf(S.items[i]);
    return '';
  }
  function invDocModel(inv) {
    var t = invTotals(inv), rows = [];
    (inv.lines || []).forEach(function (l, i) {
      if (!String(l.name || '').trim()) return;
      var lc = invLineCat(l);
      /* العمود الأول اسم الصنف (القسم) والتاني النوع (الصنف نفسه) */
      var qn = r2(l.qty), amt = r2(lineAmt(l));
      rows.push({ li: i, t: lc || '', ty: l.name, u: unitLbl(l.unit, lineKg(l)), qty: qn, p: l.price, up: qn > 0 ? r2(amt / qn) : r2(l.price), amt: amt });
    });
    return { no: inv.no, date: inv.date, cust: { name: inv.cName || '', phone: showPhone(inv.cPhone), due: inv.due != null ? r2(inv.due) : (inv.cName ? custDue({ id: inv.customerId, name: inv.cName }, inv.id).due : 0) }, rows: rows, tot: t, note: String(inv.note || '').trim() };
  }
  function renderInvPreview() {
    var host = $('#pvPage'), frame = $('#pvFrame');
    if (!host || !frame || !window.BeboQuote || !draft) return;
    window.BeboQuote.injectStyle();
    var inv = draftAsInv();
    host.innerHTML = window.BeboQuote.invoiceSheet(invDocModel(inv), S.settings);
    var w = frame.clientWidth || 320;
    var sc = Math.min(1, w / 794);
    host.style.transform = 'scale(' + sc + ')';
    host.style.right = Math.max(0, Math.round((w - 794 * sc) / 2)) + 'px';
    frame.style.height = Math.round(1123 * sc) + 'px';
    /* مش بنجهّز الملفات غير لما تطلبها — التجهيز في الخلفية بيعلّق الشاشة مع بيانات كتير */
    Array.prototype.forEach.call(host.querySelectorAll('[data-pv]'), function (tr) {
      tr.onclick = function () { lineEditPop(+tr.getAttribute('data-pv')); };
    });
  }
  function previewDraftSheet() {
    if (!draft) return;
    var inv = draftAsInv();
    var hasLines = (inv.lines || []).some(function (l) { return String(l.name || '').trim(); });
    var html = '' +
      (hasLines
        ? '<div class="qs-frame" id="pvFrame"><div class="qs-scale" id="pvPage"></div></div>' +
          '<div class="pv-hint">دوس على أي نوع تعدّل الكمية أو السعر</div>'
        : '<div class="pv-empty">مفيش أنواع لسه</div>') +
      (hasLines ? pvSendRow() : '');
    openPop(html);
    renderInvPreview();
    var ps = $('#pvSend'); if (ps) ps.onclick = function () { sendDraft('both'); };
    var ppng = $('#pvSendPng'); if (ppng) ppng.onclick = function () { sendDraft('png'); };
    var ppdf = $('#pvSendPdf'); if (ppdf) ppdf.onclick = function () { sendDraft('pdf'); };
    var pdl = $('#pvDl'); if (pdl) pdl.onclick = function () { sendDraft('dl'); };
  }

  /* عرض فاتورة محفوظة + أزرار الإرسال (واتساب / PDF / صورة) */
  var noAutoPreview = false;
  function doWaLink(id) {
    var inv = findInv(id);
    if (!inv) return;
    var t = invTotals(inv);
    var msg = 'فاتورة شركة النور رقم ' + inv.no + ' — ' + fmt(t.total) + ' ج.م';
    playSfx();
    window.open('https://wa.me/' + (waPhone(inv.cPhone) || '') + '?text=' + encodeURIComponent(msg), '_blank');
  }
  function pvSendRow() {
    return '<div class="pv-acts">' +
      '<button class="btn ghost pv-act" id="pvSendPng">' + ic('image', 19) + '<span>صورة</span></button>' +
      '<button class="btn ghost pv-act" id="pvSendPdf">' + ic('sheet', 19) + '<span>PDF</span></button>' +
      '<button class="btn ghost pv-act" id="pvDl">' + ic('down', 19) + '<span>تنزيل</span></button>' +
      '</div>';
  }
  function renderInvPage(inv) {
    var host = $('#pvPage'), frame = $('#pvFrame');
    if (!host || !frame || !window.BeboQuote) return;
    window.BeboQuote.injectStyle();
    host.innerHTML = window.BeboQuote.invoiceSheet(invDocModel(inv), S.settings);
    var w = frame.clientWidth || 320;
    var sc = Math.min(1, w / 794);
    host.style.transform = 'scale(' + sc + ')';
    host.style.right = Math.max(0, Math.round((w - 794 * sc) / 2)) + 'px';
    frame.style.height = Math.round(1123 * sc) + 'px';
  }
  function previewInvoiceSheet(id) {
    var inv = findInv(id);
    if (!inv) return;
    if (sheetVisible()) closeSheet(true);
    openPop('<div class="qs-frame" id="pvFrame"><div class="qs-scale" id="pvPage"></div></div>' +
      pvSendRow());
    renderInvPage(inv);
    var sb = $('#pvSend'); if (sb) sb.onclick = function () { doBoth(id); };
    var spng = $('#pvSendPng'); if (spng) spng.onclick = function () { shareOne(id, 'png'); };
    var spdf = $('#pvSendPdf'); if (spdf) spdf.onclick = function () { shareOne(id, 'pdf'); };
    var sdl = $('#pvDl'); if (sdl) sdl.onclick = function () { downloadBoth(id); };
    /* مش بنجهّز الملفات غير لما تطلبها */
  }
  /* ---------- كشف حساب العميل ---------- */
  function stModel(custId) {
    var c = findCust(custId) || {};
    var nm = String(c.name || '').trim();
    var rows = [];
    (S.invoices || []).forEach(function (x) {
      if (x.draft) return;
      var same = custId ? (x.customerId === custId) : false;
      if (!same && !x.customerId && nm && String(x.cName || '').trim() === nm) same = true;
      if (!same) return;
      var t = invTotals(x);
      /* «المدفوع» فاضي = الفاتورة مدفوعة بالكامل (نفس قاعدة الفاتورة نفسها) */
      var paid = (x.paid == null || x.paid === '') ? r2(t.total) : r2(Number(String(x.paid).replace(/[^\d.]/g, '')) || 0);
      rows.push({ date: x.date || '', no: x.no, total: r2(t.total), paid: paid, due: r2(Math.max(0, r2(t.total - paid))) });
    });
    rows.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || ((a.no || 0) - (b.no || 0)); });
    var tot = 0, paidT = 0;
    rows.forEach(function (r) { tot = r2(tot + r.total); paidT = r2(paidT + r.paid); });
    return { date: todayStr(), cust: { name: c.name || nm, phone: c.phone || '' }, rows: rows, tot: { total: tot, paid: paidT, due: r2(tot - paidT) } };
  }
  function stSendRow() {
    return '<div class="pv-acts">' +
      '<button class="btn ghost pv-act" id="stPng">' + ic('image', 19) + '<span>صورة</span></button>' +
      '<button class="btn ghost pv-act" id="stPdf">' + ic('sheet', 19) + '<span>PDF</span></button>' +
      '<button class="btn ghost pv-act" id="stDl">' + ic('down', 19) + '<span>تنزيل</span></button>' +
      '</div>';
  }
  function renderStPage(m) {
    var host = $('#stPage'), frame = $('#stFrame');
    if (!host || !frame || !window.BeboQuote || !window.BeboQuote.statementSheet) return;
    window.BeboQuote.injectStyle();
    host.innerHTML = window.BeboQuote.statementSheet(m, S.settings);
    var w = frame.clientWidth || 320;
    var sc = Math.min(1, w / 794);
    host.style.transform = 'scale(' + sc + ')';
    host.style.right = Math.max(0, Math.round((w - 794 * sc) / 2)) + 'px';
    frame.style.height = Math.round(1123 * sc) + 'px';
  }
  function statementSheet(custId) {
    var m = stModel(custId);
    if (!m.rows.length) { toast('العميل ده لسه مفيش له فواتير'); return; }
    if (sheetVisible()) closeSheet(true);
    openPop('<div class="qs-frame" id="stFrame"><div class="qs-scale" id="stPage"></div></div>' + stSendRow());
    renderStPage(m);
    var a = $('#stPng'); if (a) a.onclick = function () { shareStmt(custId, 'png'); };
    var b = $('#stPdf'); if (b) b.onclick = function () { shareStmt(custId, 'pdf'); };
    var d = $('#stDl'); if (d) d.onclick = function () { stDownload(custId); };
  }
  function buildStmt(custId, kind) {
    if (!window.BeboQuote || !window.BeboQuote.buildStatement) return Promise.reject(new Error('no stmt'));
    return window.BeboQuote.buildStatement(stModel(custId), S.settings, kind);
  }
  function stMsg(m) {
    return 'كشف حساب ' + (m.cust.name || '') + ' — المتبقي ' + fmt(m.tot.due) + ' ج.م';
  }
  function shareStmt(custId, kind) {
    var m = stModel(custId);
    toast(kind === 'png' ? 'بجهّز الصورة…' : 'بجهّز الـPDF…');
    buildStmt(custId, kind).then(function (r) {
      var f = null;
      try { f = new File([r.blob], r.name, { type: kind === 'png' ? 'image/png' : 'application/pdf' }); } catch (e) { }
      var save = function () { download(r.blob, r.name); playSfx(); toast('الملف اتحفظ في التنزيلات'); };
      if (nativeWa(r, kind === 'png' ? 'image/png' : 'application/pdf', 'اختار العميل من واتساب وابعت')) return;
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], title: r.name, text: stMsg(m) }).then(function () { playSfx(); })
          .catch(function (err) { if (err && err.name === 'AbortError') return; save(); });
        return;
      }
      save();
    }).catch(function (e) { console.error(e); toast('مش عارف أطلع الملف' + whyFail(e) + ' — جرب تاني'); });
  }
  function stDownload(custId) {
    var m = stModel(custId);
    toast('بجهّز كشف الحساب…');
    buildStmt(custId, 'pdf').then(function (r) { download(r.blob, r.name); playSfx(); toast('كشف الحساب اتحفظ في التنزيلات'); })
      .catch(function (e) { console.error(e); toast('مش عارف أطلع الملف' + whyFail(e) + ' — جرب تاني'); });
  }

  function customerPickerSheet(hint) {
    if (!draft) return;
    var inSheet = sheetVisible();
    var head = '<div class="sheet-h">اختر العميل</div>' +
      (hint ? '<div class="cp-hint">اختار عميل عشان تسجّل الفاتورة</div>' : '') +
      '<input class="inp" id="cpSearch" placeholder="دوّر بالاسم أو التليفون" autocomplete="off">' +
      '<div class="pick-list" id="cpList" style="margin-top:10px"></div>' +
      '<button class="btn ghost wide" id="cpNew" style="margin-top:10px">+ عميل جديد</button>';
    if (inSheet) openPop(head); else openSheet(head);
    var paint = function (q) {
      q = String(q || '').trim().toLowerCase();
      var list = S.customers.slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); })
        .filter(function (c) {
          return !q || String(c.name || '').toLowerCase().indexOf(q) >= 0 ||
            String(c.phone || '').indexOf(q) >= 0 || String(c.area || '').toLowerCase().indexOf(q) >= 0;
        });
      var box = $('#cpList'); if (!box) return;
      box.innerHTML = list.length ? list.map(function (c) {
        return '<button class="pick-row" data-cpid="' + esc(c.id) + '"><span class="pr-n">' + esc(c.name) + '</span>' +
          '<span class="pr-p num">' + esc(showPhone(c.phone) || c.area || '') + '</span></button>';
      }).join('') : '<div class="empty-s" style="color:#1B3A5A">مفيش عميل بالاسم ده.</div>';
      Array.prototype.forEach.call(box.querySelectorAll('[data-cpid]'), function (b) {
        b.onclick = function () {
          var c = findCust(b.getAttribute('data-cpid'));
          if (c) {
            draft.customerId = c.id; draft.cName = c.name;
            draft.cPhone = c.phone || ''; draft.cArea = c.area || '';
            saveDraft();
          }
          if (inSheet) { closePop(); if (!refreshInvoiceSheet()) openInvoiceSheet('', true); }
          else { closeSheet(); setTimeout(function () { openInvoiceSheet('', true); }, 80); }
        };
      });
    };
    paint('');
    var se = $('#cpSearch'); if (se) se.addEventListener('input', function () { paint(this.value); });
    var nb = $('#cpNew'); if (nb) nb.onclick = function () { if (inSheet) closePop(true); customerSheet('', true, true); };
  }

  /* ---------- الموردين ---------- */
  function itemPickSheet(cb) {
    var list = S.items.slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
    openPop('<div class="sp-xrow"><button type="button" class="sheet-x" id="spCloseX">إغلاق</button></div>' +
      '<div class="sheet-h">اختار النوع</div><div class="lst lst-plain" id="spItemList"></div>');
    try { var ps = document.querySelector('#popWrap .pop-sheet'); if (ps) ps.classList.add('pop-full'); } catch (e) { }
    var cx0 = $('#spCloseX'); if (cx0) cx0.onclick = function () { closePop(); };
    var pickItem = function (id) { var it = findItem(id); closePop(); if (it) cb(it); };
    var paintCats = function () {
      var box = $('#spItemList'); if (!box) return;
      var cats = [];
      list.forEach(function (x) { var c = catOf(x); if (cats.indexOf(c) < 0) cats.push(c); });
      cats.sort(function (a, b) { return String(a).localeCompare(String(b), 'ar'); });
      box.innerHTML = cats.length ? '<div class="cat-grid">' + cats.map(function (c) {
        var n = list.filter(function (x) { return catOf(x) === c; }).length;
        return '<button type="button" class="cat-card" data-spcat="' + esc(c) + '">' +
          '<span class="cc-n">' + esc(c) + '</span><span class="cc-c">' + esc(typesLabel(n)) + '</span></button>';
      }).join('') + '</div>' : '<div class="lst-empty">لسه مفيش أنواع</div>';
      Array.prototype.forEach.call(box.querySelectorAll('[data-spcat]'), function (b) {
        b.onclick = function () { paintItems(b.getAttribute('data-spcat')); };
      });
    };
    var paintItems = function (cat) {
      var box = $('#spItemList'); if (!box) return;
      var arr = list.filter(function (x) { return catOf(x) === cat; });
      box.innerHTML = '<button type="button" class="sp-back" id="spBack">رجوع للأصناف</button>' +
        (arr.length ? '<div class="unit-grid">' + arr.map(function (x) {
          return '<button type="button" class="unit-opt item-opt" data-spi="' + esc(x.id) + '">' +
            '<span class="io-n">' + esc(x.name) + '</span></button>';
        }).join('') + '</div>' : '<div class="lst-empty">مفيش أنواع في اسم الصنف ده</div>');
      Array.prototype.forEach.call(box.querySelectorAll('[data-spi]'), function (b) {
        b.onclick = function () { pickItem(b.getAttribute('data-spi')); };
      });
      var bk = $('#spBack'); if (bk) bk.onclick = paintCats;
    };
    paintCats();
  }
  function spRowHtml(r) {
    r = r || { itemId: '', name: '', unit: '', qty: '' };
    return '<div class="unit-row sp-row">' +
      '<div class="ur-top">' +
      '<button type="button" class="u-pick" data-spick>' +
      '<span class="u-pick-t' + (r.name ? '' : ' ph') + '">' + (r.name ? esc(r.name) : 'اختار النوع') + '</span>' +
      '<svg class="u-caret" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<input type="hidden" class="sp-iid" value="' + esc(r.itemId) + '">' +
      '<input type="hidden" class="sp-name" value="' + esc(r.name) + '">' +
      '<button class="icon-x sm" data-spdel aria-label="مسح">&times;</button></div>' +
      '<div class="ur-bot">' +
      '<div class="ur-f"><span>الوحدة</span>' +
      '<button type="button" class="u-pick sp-unit-btn" data-spunit>' +
      '<span class="u-pick-t' + (r.unit ? '' : ' ph') + '">' + (r.unit ? esc(r.unit) : 'الوحدة') + '</span>' +
      '<svg class="u-caret" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<input type="hidden" class="sp-unit" value="' + esc(r.unit) + '"></div>' +
      '<div class="ur-f"><span>الكمية</span>' +
      '<input class="inp num sp-qty" type="text" data-qnum inputmode="decimal" min="0" step="any" value="' + esc(zv(r.qty)) + '"></div>' +
      '<div class="ur-f sp-dcol"><span>التاريخ</span>' +
      '<input class="inp sp-date num" type="text" data-qnum inputmode="numeric" placeholder="يوم/شهر/سنة" value="' + esc(dmy(r.date || '')) + '" data-dshow="' + esc(r.date || '') + '"></div>' +
      '</div></div>';
  }
  function wireSpRows() {
    Array.prototype.forEach.call(document.querySelectorAll('#spItems .sp-row'), function (row) {
      var pick = row.querySelector('[data-spick]');
      if (pick) pick.onclick = function () {
        itemPickSheet(function (it) {
          var dEl0 = row.querySelector('.sp-date');
          if (dEl0 && !dEl0.value) dEl0.value = dmy(todayStr());
          row.querySelector('.sp-iid').value = it.id;
          row.querySelector('.sp-name').value = it.name;
          var t = row.querySelector('.u-pick-t'); if (t) { t.textContent = it.name; t.className = 'u-pick-t'; }
          var us = itemUnits(it);
          var un = us[0] ? us[0].name : '';
          row.querySelector('.sp-unit').value = un;
          var ut = row.querySelector('.sp-unit-btn .u-pick-t');
          if (ut) { ut.textContent = un || 'الوحدة'; ut.className = 'u-pick-t' + (un ? '' : ' ph'); }
        });
      };
      var ub = row.querySelector('[data-spunit]');
      if (ub) ub.onclick = function () {
        var it = findItem(row.querySelector('.sp-iid').value);
        var cur = row.querySelector('.sp-unit').value;
        if (!it) { toast('اختار النوع الأول'); return; }
        lineUnitPicker(cur, it, function (name) {
          row.querySelector('.sp-unit').value = name || '';
          var ut = row.querySelector('.sp-unit-btn .u-pick-t');
          if (ut) { ut.textContent = name || 'الوحدة'; ut.className = 'u-pick-t' + (name ? '' : ' ph'); }
        });
      };
      var del = row.querySelector('[data-spdel]');
      if (del) del.onclick = function () { var box = $('#spItems'); if (box && box.querySelectorAll('.sp-row').length <= 1) { box.innerHTML = spRowHtml(null); wireSpRows(); return; } row.parentNode.removeChild(row); };
    });
  }
  function findSup(id) { return (S.suppliers || []).filter(function (x) { return x.id === id; })[0] || null; }
  function supView() {
    var list = (S.suppliers || []).slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
    var body = list.length
      ? '<div class="card list">' + list.map(function (x) {
          var ph = waPhone(x.phone);
          return '<div class="li"><div class="li-main"><div class="li-t">' + esc(x.name) + '</div>' +
            '<div class="li-s">' + esc(x.phone ? showPhone(x.phone) : 'بدون تليفون') + (x.note ? ' · ' + esc(x.note) : '') + ((x.items && x.items.length) ? ' · ' + x.items.length + ' نوع' : '') + '</div></div>' +
            (ph ? '<a class="icon-btn sm" href="https://wa.me/' + ph + '" target="_blank" rel="noopener">' + ic('wa', 18, true) + '</a>' : '') +
            '<button class="icon-btn sm" data-edit-sup="' + esc(x.id) + '">' + ic('edit') + '</button></div>';
        }).join('') + '</div>'
      : '<div class="empty"><div class="empty-ic">' + ic('truck', 52) + '</div><div class="empty-t">لسه مفيش موردين</div><div class="empty-s">زوّد موردينك مرة واحدة — الاسم والتليفون — وهيظهروا هنا.</div></div>';
    return body + '<button class="btn wide" id="addSup2">+ مورد جديد</button>';
  }
  function wireSup() {
    var a = $('#addSup2'); if (a) a.onclick = function () { supSheet(''); };
    $$('[data-edit-sup]').forEach(function (b) { b.onclick = function () { supSheet(b.getAttribute('data-edit-sup')); }; });
  }
  function supSheet(id) {
    var x = id ? findSup(id) : { id: '', name: '', phone: '', note: '' };
    if (!x) return;
    openSheet('<div class="sheet-h">' + (id ? 'تعديل مورد' : 'مورد جديد') + '</div>' +
      '<label class="fld"><span>الاسم</span><input class="inp" id="spName" value="' + esc(x.name) + '" placeholder="اسم المورد"></label>' +
      '<label class="fld"><span>التليفون</span><input class="inp num" id="spPhone" type="tel" inputmode="tel" value="' + esc(showPhone(x.phone)) + '" placeholder="01xxxxxxxxx"></label>' +
      '<div class="fld"><span class="sp-fld-h"><span>الأنواع اللي بيوردها</span></span>' +
      '<div id="spItems">' + ((x.items && x.items.length) ? x.items.map(spRowHtml).join('') : spRowHtml(null)) + '</div>' +
      '<div class="unit-add-wrap"><button type="button" class="unit-add" id="spAddItem" aria-label="زوّد نوع">' + ic('plus', 19) + '</button></div></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-cancel>إلغاء</button><button class="btn" id="spSave">حفظ</button></div>' +
      (id ? '<button class="btn link danger wide" id="spDel">حذف المورد</button>' : ''));
    wireSpRows();
    var spAdd = $('#spAddItem');
    if (spAdd) spAdd.onclick = function () {
      var box = $('#spItems'); if (!box) return;
      box.insertAdjacentHTML('beforeend', spRowHtml(null));
      var rowsN = box.querySelectorAll('.sp-row');
      var lastRow = rowsN[rowsN.length - 1];
      var dEl = lastRow && lastRow.querySelector('.sp-date');
      if (dEl && !dEl.value) dEl.value = dmy(todayStr());
      wireSpRows();
    };
    var dl = $('#spDel');
    if (dl) dl.onclick = function () {
      var nm = $('#spName').value.trim() || x.name;
      confirmSheet('تحذف المورد «' + nm + '»؟', function () {
        S.suppliers = (S.suppliers || []).filter(function (y) { return y.id !== id; });
        save(); closeSheet(true); render(); toast('اتحذف');
      }, function () { supSheet(id); });
    };
    $('#spSave').onclick = function () {
      var name = $('#spName').value.trim();
      if (!name) { toast('اكتب اسم المورد'); return; }
      var its = [];
      Array.prototype.forEach.call(document.querySelectorAll('#spItems .sp-row'), function (r) {
        var iid = (r.querySelector('.sp-iid') || {}).value || '';
        var nm = (r.querySelector('.sp-name') || {}).value || '';
        var un = (r.querySelector('.sp-unit') || {}).value || '';
        var qy = numOr((r.querySelector('.sp-qty') || {}).value);
        var dtEl = r.querySelector('.sp-date');
        var dt = parseDmy(dtEl ? dtEl.value : '');
        if (iid && nm) its.push({ itemId: iid, name: nm, unit: un, qty: qy, date: dt || todayStr() });
      });
      var obj = { name: name, phone: normPhone($('#spPhone').value), note: (x.note || ''), items: its };
      S.suppliers = S.suppliers || [];
      if (id) Object.assign(findSup(id), obj); else S.suppliers.push(Object.assign({ id: uid() }, obj));
      save(); closeSheet(); render(); toast('اتحفظ \u2713');
    };
    var cn = $('[data-cancel]'); if (cn) cn.onclick = closeSheet;
  }
  function customerSheet(id, pickAfter, asPop) {
    var c = id ? findCust(id) : { id: '', name: '', phone: '', area: '', note: '' };
    if (!c) return;
    var inPop = !!asPop;
    var cform = '<div class="sheet-h">' + (id ? 'تعديل عميل' : 'عميل جديد') + '</div>' +
      '<label class="fld"><span>الاسم</span><input class="inp" id="cName" value="' + esc(c.name) + '" placeholder="شركة النور للبوليستر"></label>' +
      '<label class="fld"><span>التليفون</span><input class="inp num" id="cPhone" type="tel" inputmode="tel" value="' + esc(showPhone(c.phone)) + '" placeholder="01xxxxxxxxx"></label>' +
      '<label class="fld"><span>المنطقة</span><input class="inp" id="cArea" value="' + esc(c.area) + '" placeholder="المرج - القاهرة"></label>' +

      '<div class="sheet-actions"><button class="btn ghost" data-cancel>إلغاء</button><button class="btn" id="cSave">حفظ</button></div>' +
      ((id && !inPop) ? '<button class="btn link danger wide" id="cDel">حذف العميل</button>' : '');
    if (inPop) openPop(cform); else openSheet(cform);
    if (id) $('#cDel').onclick = function () {
      var nm = $('#cName').value.trim() || c.name;
      confirmSheet('تحذف العميل «' + nm + '»؟ الفواتير القديمة مش هتتأثر.', function () {
        S.customers = S.customers.filter(function (x) { return x.id !== id; });
        save(); closeSheet(true); render(); toast('اتحذف');
      }, function () { customerSheet(id, pickAfter, inPop); });
    };
    $('#cSave').onclick = function () {
      var name = $('#cName').value.trim();
      if (!name) { toast('اكتب اسم العميل'); return; }
      var obj = { name: name, phone: normPhone($('#cPhone').value), area: $('#cArea').value.trim(), note: (c.note || '') };
      var saved;
      if (id) { saved = findCust(id); Object.assign(saved, obj); }
      else { saved = Object.assign({ id: uid() }, obj); S.customers.push(saved); }
      save();
      if (pickAfter && draft) {
        draft.customerId = saved.id; draft.cName = saved.name; draft.cPhone = saved.phone; draft.cArea = saved.area; saveDraft();
        if (inPop) { closePop(); if (!refreshInvoiceSheet()) openInvoiceSheet('', true); }
        else openInvoiceSheet('', true);
        toast('اتحفظ ✓'); return;
      }
      if (inPop) { closePop(); render(); toast('اتحفظ ✓'); return; }
      closeSheet();
      render(); toast('اتحفظ ✓');
    };
    $('[data-cancel]').onclick = function () {
      if (inPop) { closePop(); if (pickAfter && draft) refreshInvoiceSheet(); return; }
      if (pickAfter && draft) { openInvoiceSheet('', true); } else { closeSheet(); }
    };
  }

  /* ---------- more / settings / backup ---------- */
  function storageInfo() {
    var bytes = 0;
    try { for (var k in localStorage) { if (Object.prototype.hasOwnProperty.call(localStorage, k)) bytes += (localStorage[k].length + k.length) * 2; } } catch (e) { }
    var quota = 5 * 1024 * 1024;
    var pct = Math.min(100, Math.round(bytes / quota * 100));
    if (bytes > 0 && pct < 1) pct = 1;
    return { kb: Math.round(bytes / 1024), pct: pct };
  }
  /* ---------- عرض سعر ---------- */
  function ensureQuote() {
    if (!S.quote || !S.quote.rows || !S.quote.rows.length) {
      S.quote = { date: todayStr(), rows: [{ n: '', t: '', w: '', p: '' }] };
    }
    if (!S.quote.date) S.quote.date = todayStr();
    /* وزن الوحدة على السطر — عشان إجمالي العرض يتحسب زي الفاتورة (كمية × وزن × سعر) */
    S.quote.rows.forEach(function (r) {
      if (!r) return;
      var it = r.iid ? findItem(r.iid) : null;
      if (!it && r.t) { for (var k = 0; k < S.items.length; k++) { if (S.items[k].name === r.t) { it = S.items[k]; break; } } }
      if (!it) return;
      var un = quoteRowUnit(r);
      var kg = un ? unitKg(it, un) : null;
      if (!(kg > 0)) { var u0 = itemUnits(it)[0]; kg = u0 ? r2(u0.kg) : 1; }
      r.kg = kg > 0 ? r2(kg) : 1;
    });
    return S.quote;
  }
  /* ---------- اختيار النوع في عرض السعر — نفس شكل اختيار الفاتورة ---------- */
  var qip = { mode: 'cats', cat: '', itemId: '', target: -1, edit: -1 };
  var qipScroll = 0;
  function quoteItemsSheet(target) { qipOpen('quote', target); }
  function itemsSheet() { if (!draft) return; qipOpen('invoice', -1); }

  /* ---------- منتقي الأنواع: نفس الشكل بالظبط في عرض السعر والفاتورة ---------- */
  var qip = { mode: 'cats', cat: '', itemId: '', target: -1, edit: -1 };
  var qipScroll = 0;
  var qipKind = 'quote';
  function qipIsInv() { return qipKind === 'invoice'; }
  function qipOpen(kind, target) {
    qipKind = kind;
    qip = { mode: 'cats', cat: '', itemId: '', target: (typeof target === 'number' ? target : -1), edit: -1 };
    drawQuoteItems();
  }
  /* سطور المنتقي: [{i, name, unit, kg, qty, price, amt}] */
  function qipRows() {
    var out = [];
    if (qipIsInv()) {
      ((draft && draft.lines) || []).forEach(function (l, i) {
        if (!l || !String(l.name || '').trim()) return;
        var kgl = lineKg(l);
        out.push({ i: i, name: l.name, unit: l.unit || '', kg: kgl, qty: r2(l.qty), price: r2(l.price), kmul: kgl, up: r2(r2(l.price) * kgl), amt: lineAmt(l) });
      });
      return out;
    }
    var q = ensureQuote();
    (q.rows || []).forEach(function (r, i) {
      if (!r || !String(r.t || '').trim()) return;
      var qn = Number(String(quoteQtyOnly(r)).replace(/[^\d.]/g, '')) || 0;
      var kg = r2(r.kg) > 0 ? r2(r.kg) : 1;
      var km2 = (window.BeboQuote && window.BeboQuote.qKgMul) ? window.BeboQuote.qKgMul(r) : kg;
      out.push({ i: i, name: r.t, unit: quoteRowUnit(r), kg: kg, qty: qn, price: r2(r.p), kmul: km2, up: r2(r2(r.p) * km2), amt: quoteLineAmt(r) });
    });
    return out;
  }
  function qipAdd(it, unit) {
    var rr = qipIsInv() ? addPickedLine(it, unit) : quotePickItem(it, unit);
    if (qipIsInv()) { try { redrawForm(); } catch (e) { } }
    else { try { refreshQuoteBits(); } catch (e) { } }
    return rr;
  }
  /* عرض السعر: نحدّث العدّاد والمعاينة من غير ما نقفل المنتقي */
  function refreshQuoteBits() {
    if (!inline || inline.name !== 'quote') return;
    var q = ensureQuote(), n = 0;
    (q.rows || []).forEach(function (r) {
      if (r && String(r.t || '').trim() && Number(String(quoteQtyOnly(r)).replace(/[^\d.]/g, '')) > 0) n++;
    });
    var cnt = document.querySelector('#qHdrItems .qib-n');
    if (cnt) { cnt.textContent = n ? n : 'فاضي'; cnt.classList.toggle('off', !n); }
    var hint = document.querySelector('#inlineSec .q-hint');
    if (hint) hint.style.display = n ? 'none' : '';
    try { renderQuotePreview(); } catch (e) { }
  }
  function qipRemoveAt(i) {
    if (qipIsInv()) { if (draft && draft.lines[i]) { draft.lines.splice(i, 1); saveDraft(); redrawForm(); } return; }
    var q = ensureQuote();
    if (q.rows.length <= 1) q.rows[0] = { n: '', t: '', w: '', p: '' };
    else q.rows.splice(i, 1);
    save();
  }
  function qipSetQty(i, qty) {
    if (qipIsInv()) { var l = draft && draft.lines[i]; if (l) { l.qty = qty; saveDraft(); } return; }
    var q = ensureQuote(), r = q.rows[i]; if (!r) return;
    var un = quoteRowUnit(r);
    r.w = qty + (un ? ' ' + un : '');
    save();
  }
  function qipSetPrice(i, p) {
    if (qipIsInv()) { var l = draft && draft.lines[i]; if (l) { l.price = p; saveDraft(); } return; }
    var q = ensureQuote(), r = q.rows[i]; if (r) { r.p = p; save(); }
  }
  function qipLineOf(i) {
    if (qipIsInv()) return (draft && draft.lines[i]) || null;
    var q = ensureQuote();
    return (q.rows || [])[i] || null;
  }
  function qipPickedOf(it) {
    var out = [];
    if (!it) return out;
    if (qipIsInv()) {
      ((draft && draft.lines) || []).forEach(function (l) {
        if (!l) return;
        var same = (l.itemId && l.itemId === it.id) || (!l.itemId && normName(l.name) === normName(it.name));
        if (same) out.push({ qty: r2(l.qty), unit: l.unit || '' });
      });
      return out;
    }
    var q = ensureQuote();
    (q.rows || []).forEach(function (r) {
      if (!r || !String(r.t || '').trim()) return;
      var same = (r.iid && r.iid === it.id) || (!r.iid && normName(r.t) === normName(it.name));
      if (same) out.push({ qty: quoteQtyOnly(r), unit: quoteRowUnit(r) });
    });
    return out;
  }
  function qipRemoveAllOf(it, onlyUnit) {
    var n = 0;
    var sameAs = function (x, nm) {
      var same = (x.itemId && x.itemId === it.id) || (x.iid && x.iid === it.id) || normName(nm) === normName(it.name);
      if (!same) return false;
      if (onlyUnit != null && String(x.unit || x.u || '').trim() !== String(onlyUnit || '').trim()) return false;
      return true;
    };
    if (qipIsInv()) {
      draft.lines = (draft.lines || []).filter(function (l) {
        if (!l) return false;
        if (!sameAs(l, l.name)) return true;
        n++; return false;
      });
      saveDraft();
      try { redrawForm(); } catch (e) { }
      return n;
    }
    var q = ensureQuote();
    q.rows = (q.rows || []).filter(function (r) {
      if (!r || !String(r.t || '').trim()) return false;
      if (!sameAs(r, r.t)) return true;
      n++; return false;
    });
    if (!q.rows.length) q.rows = [{ n: '', t: '', w: '', p: '' }];
    save();
    return n;
  }
  function qipFinish() {
    closePop();
    if (qipIsInv()) { if (!refreshInvoiceSheet()) openInvoiceSheet('', true); }
    else render();
  }
  function ipToCats() { qip.mode = 'cats'; qip.cat = ''; qip.itemId = ''; drawQuoteItems(); }
  function ipBackOne() {
    if (!$('#popWrap') || $('#popWrap').hidden) return false;
    if (qip.edit >= 0) { qip.edit = -1; drawQuoteItems(); return true; }
    if (qip.mode === 'units') { qip.mode = qip.cat ? 'types' : 'cats'; qip.itemId = ''; drawQuoteItems(); return true; }
    if (qip.mode === 'types') { qip.mode = 'cats'; qip.cat = ''; drawQuoteItems(); return true; }
    return false;
  }

  function quotePickItem(it, unitName) {
    if (!it) return 'none';
    var q = ensureQuote();
    var us = itemUnits(it), u = null;
    if (unitName) { for (var k = 0; k < us.length; k++) { if (us[k].name === unitName) { u = us[k]; break; } } }
    if (!u) u = us[0] || null;
    var uName = u ? (u.name || '') : (it.unit || '');
    var cat = String(it.cat || '').trim() || catOf(it);
    var upS = unitSale(it, uName);
    var price = upS > 0 ? String(upS) : '';
    var tgt = qip.target;
    if (tgt >= 0 && tgt < q.rows.length) {
      var R = q.rows[tgt] || (q.rows[tgt] = { n: '', t: '', w: '', p: '' });
      R.iid = it.id; R.t = it.name; R.n = cat; R.u = uName; R.w = '1'; R.kg = u ? r2(u.kg) : 1;
      if (price) R.p = price;
      qip.target = -1;
      save();
      return 'ok';
    }
    for (var j = 0; j < q.rows.length; j++) {
      var L = q.rows[j];
      if (L && L.iid === it.id && String(quoteRowUnit(L)).trim() === String(uName).trim()) return 'dup';
    }
    q.rows.push({ n: cat, t: it.name, iid: it.id, u: uName, w: '1', p: price, kg: u ? r2(u.kg) : 1 });
    save();
    return 'ok';
  }

  function drawQuoteItems() {
    var q = qipIsInv() ? null : ensureQuote();
    if (qip.edit >= 0) { drawQuoteLineEdit(q); return; }
    var picked = qipRows();
    var sumHtml = '';
    if (picked.length) {
      var grand = 0;
      sumHtml = '<div class="ps-wrap">' + picked.map(function (p) {
        grand = r2(grand + r2(p.amt));
        var metaTxt = [p.unit, p.qty ? ('كمية ' + fmt(p.qty)) : 'بدون كمية'].filter(Boolean).join(' · ');
        return '<div class="ps-row ps-edit" data-qedit="' + p.i + '" role="button" tabindex="0">' +
          '<div class="ps-l1"><b>' + esc(p.name) + '</b>' +
          '<span class="ps-tot num">' + (r2(p.amt) ? fmt(p.amt) : '—') + '</span></div>' +
          '<div class="ps-l2"><span class="ps-meta">' + esc(metaTxt) + '</span>' +
          '<div class="ql-step">' +
          '<button type="button" data-qpsminus="' + p.i + '" aria-label="قلّل الكمية">−</button>' +
          '<span class="ql-q num">' + esc(String(r2(p.qty))) + '</span>' +
          '<button type="button" data-qpsplus="' + p.i + '" aria-label="زوّد الكمية">+</button>' +
          '</div>' +
          '<button type="button" class="icon-x sm" data-qpsdel="' + p.i + '" aria-label="شيل">&times;</button></div></div>';
      }).join('') + '<div class="ps-sum"><span>إجمالي الأنواع</span><b class="num">' + fmt(grand) + ' ج.م</b></div></div>';
    }
    var body = '';
    if (qip.mode === 'units') {
      var itU = findItem(qip.itemId), usU = itemUnits(itU);
      var pkU = qipPickedOf(itU);
      body = '<div class="ip-head"><button class="ip-back" id="qipBack">الرجوع للأنواع</button></div>' +
        '<div class="ip-name">' + esc(itU ? itU.name : '') + '</div>' +
        '<div class="lst lst-plain" id="qipGrid"><div class="unit-grid">' + usU.map(function (u) {
          var usedP = null;
          pkU.forEach(function (pp) { if (String(pp.unit || '').trim() === String(u.name || '').trim()) usedP = pp; });
          var onU = !!usedP;
          return '<button class="unit-opt item-opt' + (onU ? ' added' : '') + '" data-qunitpick="' + esc(u.name) + '"' + (onU ? ' data-picked="1"' : '') + '>' +
            '<span class="io-n">' + esc(u.name) + '</span>' +
            (onU
              ? '<em class="uo-kg added">✓ ' + esc(((usedP.qty ? usedP.qty + ' ' : '') + u.name).trim()) + '</em>'
              : (u.kg ? '<em class="uo-kg">' + fmt(u.kg) + ' كجم</em>' : '')) + '</button>';
        }).join('') + '</div></div>';
    } else if (qip.mode === 'types') {
      body = '<div class="ip-head"><button class="ip-back" id="qipBack">الرجوع لكل الأصناف</button></div>' +
        '<div class="ip-name">' + esc(qip.cat) + '</div>' +
        '<input class="inp" id="qipSearch" placeholder="دوّر في ' + esc(qip.cat) + '" autocomplete="off" style="margin-top:10px">' +
        '<div class="lst" id="qipGrid" style="margin-top:6px"></div>';
    } else {
      body = '<input class="inp" id="qipSearch" placeholder="دوّر على نوع أو اسم صنف" autocomplete="off">' +
        '<div class="lst" id="qipGrid" style="margin-top:6px"></div>';
    }
    openPop('<div class="ip-sheet">' +
      '<div class="ip-bar">' +
      '<div class="ip-title"><span>إضافة نوع</span>' + (picked.length ? '<span class="badge">' + picked.length + ' نوع</span>' : '') + '</div>' +
      '<button class="sheet-x" id="qipClose">إغلاق</button>' +
      '</div>' +
      '<div class="ip-body">' + body + '</div>' +
      sumHtml +
      (picked.length ? '<button class="btn wide ip-done" id="qipDone">' + (qipIsInv() ? 'تم — رجوع للفاتورة' : 'تم — رجوع للعرض') + '</button>' : '') + '</div>');

    var sheetEl = document.querySelector('#popWrap .pop-sheet');
    if (sheetEl) {
      sheetEl.classList.add('sheet-tall'); sheetEl.classList.add('pop-full');
      if (qipScroll) { sheetEl.scrollTop = qipScroll; qipScroll = 0; }
    }

    var xb = $('#qipClose'); if (xb) xb.onclick = function () { qipFinish(); };
    var dn = $('#qipDone'); if (dn) dn.onclick = function () { qipFinish(); };
    var bk = $('#qipBack'); if (bk) bk.onclick = function () { ipBackOne(); };

    Array.prototype.forEach.call(document.querySelectorAll('[data-qedit]'), function (b) {
      b.onclick = function (e) {
        if (e && e.target && e.target.closest && e.target.closest('[data-qpsdel],[data-qpsplus],[data-qpsminus]')) return;
        qip.edit = +b.getAttribute('data-qedit');
        drawQuoteItems();
      };
      b.onkeydown = function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); qip.edit = +b.getAttribute('data-qedit'); drawQuoteItems(); }
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-qpsplus],[data-qpsminus]'), function (b) {
      b.onclick = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        var isPlus = b.hasAttribute('data-qpsplus');
        var i = +(isPlus ? b.getAttribute('data-qpsplus') : b.getAttribute('data-qpsminus'));
        var row = qipRows().filter(function (x) { return x.i === i; })[0];
        if (!row) return;
        var cur = r2(row.qty) || 0;
        var next = isPlus ? cur + 1 : Math.max(1, cur - 1);
        var sh = document.querySelector('#popWrap .pop-sheet');
        qipScroll = sh ? sh.scrollTop : 0;
        qipSetQty(i, next);
        drawQuoteItems();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-qpsdel]'), function (b) {
      b.onclick = function () {
        qipRemoveAt(+b.getAttribute('data-qpsdel'));
        drawQuoteItems();
      };
    });

    function quoteChipHtml(x) {
      var us = itemUnits(x), pk2 = qipPickedOf(x), on = pk2.length > 0;
      var sub = '';
      if (on) {
        sub = pk2.map(function (pp) { return ((pp.qty ? pp.qty + ' ' : '') + (pp.unit || '')).trim(); }).filter(Boolean).join(' · ');
      } else if (us.length === 1) {
        sub = us[0].name + (r2(us[0].kg) > 1 ? ' ' + fmt(us[0].kg) + ' كجم' : '');
      } else if (us.length > 1) {
        sub = us.length + ' وحدات';
      }
      var priceTxt = r2(x.sale) > 0 ? fmt(x.sale) + ' ج.م' : 'بدون سعر';
      return '<button class="unit-opt item-opt' + (on ? ' added' : '') + '" data-pick-id="' + esc(x.id) + '"' + (on ? ' data-picked="1"' : '') + '>' +
        '<span class="io-n">' + esc(x.name) + '</span>' +
        (sub ? '<em class="uo-kg' + (on ? ' added' : '') + '">' + (on ? '✓ ' : '') + esc(sub) + '</em>' : '') +
        '<span class="io-p num' + (on ? ' on' : '') + '">' + esc(priceTxt) + '</span></button>';
    }
    function paintCats(v) {
      var box = $('#qipGrid'); if (!box) return;
      var qq = String(v || '').trim().toLowerCase();
      var all = S.items.slice().sort(byNameAr);
      if (qq) {
        var hits = all.filter(function (x) {
          return String(x.name || '').toLowerCase().indexOf(qq) >= 0 || catOf(x).toLowerCase().indexOf(qq) >= 0;
        });
        box.innerHTML = hits.length ? '<div class="unit-grid">' + hits.map(function (x) { return quoteChipHtml(x); }).join('') + '</div>'
          : '<div class="empty-s" style="color:#1B3A5A">مفيش نوع بالاسم ده.</div>';
        wireChips(box);
        return;
      }
      if (!all.length) { box.innerHTML = ''; return; }
      var cats = [];
      all.forEach(function (x) { var c = catOf(x); if (cats.indexOf(c) < 0) cats.push(c); });
      cats.sort(function (a, b) { return String(a).localeCompare(String(b), 'ar'); });
      box.innerHTML = '<div class="cat-grid">' + cats.map(function (c) {
        var n = all.filter(function (x) { return catOf(x) === c; }).length;
        return '<button class="cat-card" data-qcat="' + esc(c) + '"><span class="cc-n">' + esc(c) + '</span>' +
          '<span class="cc-c">' + esc(typesLabel(n)) + '</span></button>';
      }).join('') + '</div>';
      Array.prototype.forEach.call(box.querySelectorAll('[data-qcat]'), function (b) {
        b.onclick = function () {
          qip.mode = 'types'; qip.cat = b.getAttribute('data-qcat'); drawQuoteItems();
        };
      });
    }
    function paintTypes(v) {
      var box = $('#qipGrid'); if (!box) return;
      var qq = String(v || '').trim().toLowerCase();
      var list = S.items.filter(function (x) { return catOf(x) === qip.cat; }).sort(byNameAr)
        .filter(function (x) { return !qq || String(x.name || '').toLowerCase().indexOf(qq) >= 0; });
      box.innerHTML = list.length ? '<div class="unit-grid">' + list.map(function (x) { return quoteChipHtml(x); }).join('') + '</div>'
        : '<div class="empty-s" style="color:#1B3A5A">مفيش نوع بالاسم ده.</div>';
      wireChips(box);
    }
    function wireChips(box) {
      Array.prototype.forEach.call(box.querySelectorAll('[data-pick-id]'), function (b) {
        b.onclick = function () {
          var it = findItem(b.getAttribute('data-pick-id'));
          if (!it) return;
          if (b.getAttribute('data-picked') && itemUnits(it).length <= 1) {
            var rmN = qipRemoveAllOf(it, null);
            drawQuoteItems();
            toast(rmN ? (qipIsInv() ? 'اتشال من الفاتورة' : 'اتشال من العرض') : 'مفيش حاجة تتشال');
            return;
          }
          if (itemUnits(it).length >= 1) { qip.mode = 'units'; qip.cat = qip.cat || catOf(it); qip.itemId = it.id; drawQuoteItems(); return; }
          var res = qipAdd(it, '');
          qip.mode = 'cats'; qip.cat = '';
          drawQuoteItems();
          toast(res === 'dup' ? 'النوع موجود — عدّل الكمية من السطر' : 'اتضاف ✓');
        };
      });
    }
    if (qip.mode === 'cats') {
      paintCats('');
      var sc = $('#qipSearch'); if (sc) sc.addEventListener('input', function () { paintCats(this.value); });
    } else if (qip.mode === 'types') {
      paintTypes('');
      var st2 = $('#qipSearch'); if (st2) st2.addEventListener('input', function () { paintTypes(this.value); });
    } else {
      Array.prototype.forEach.call(document.querySelectorAll('[data-qunitpick]'), function (b) {
        b.onclick = function () {
          if (b.getAttribute('data-picked')) {
            var itRm = findItem(qip.itemId);
            var uRm = b.getAttribute('data-qunitpick');
            if (itRm) { qipRemoveAllOf(itRm, uRm); qip.mode = 'cats'; qip.cat = ''; qip.itemId = ''; drawQuoteItems(); toast(qipIsInv() ? 'اتشال من الفاتورة' : 'اتشال من العرض'); }
            return;
          }
          var it = findItem(qip.itemId);
          var res = qipAdd(it, b.getAttribute('data-qunitpick'));
          qip.mode = 'cats'; qip.cat = ''; qip.itemId = '';
          drawQuoteItems();
          toast(res === 'dup' ? 'النوع موجود — عدّل الكمية من السطر' : 'اتضاف ✓');
        };
      });
    }
  }

  /* شاشة تعديل كمية وسعر السطر جوه «إضافة نوع» */
  function drawQuoteLineEdit(q) {
    var i = qip.edit;
    var row = qipRows().filter(function (x) { return x.i === i; })[0] || { name: '', unit: '', qty: 0, price: 0 };
    openPop('<div class="ip-sheet">' +
      '<div class="ip-bar">' +
      '<div class="ip-title"><span>تعديل السطر</span></div>' +
      '<button class="sheet-x" id="qipClose">إغلاق</button>' +
      '</div>' +
      '<div class="ip-body">' +
      '<div class="qedit-n">' + esc(row.name || '') + (row.unit ? ' <em>· ' + esc(row.unit) + '</em>' : '') + '</div>' +
      '<div class="qedit-2">' +
      '<label class="fld"><span>الكمية</span><input class="inp num" id="qEw" data-qnum inputmode="decimal" autocomplete="off" value="' + esc(zv(row.qty)) + '"></label>' +
      '<label class="fld"><span>السعر</span><input class="inp num" id="qEp" data-qnum inputmode="decimal" autocomplete="off" value="' + esc(zv(row.up != null ? row.up : row.price)) + '"></label>' +
      '</div>' +
      '</div>' +
      '<div class="qedit-acts">' +
      '<button class="btn ghost" id="qEdBack">رجوع</button>' +
      '<button class="btn" id="qEdSave">حفظ</button>' +
      '</div></div>', true);
    var wEl = $('#qEw');
    if (wEl) { try { wEl.focus(); wEl.select(); } catch (e) { } }
    $('#qipClose').onclick = function () { qip.edit = -1; qipFinish(); };
    $('#qEdBack').onclick = function () { qip.edit = -1; drawQuoteItems(); };
    $('#qEdSave').onclick = function () {
      var wv = onlyNum($('#qEw').value), pv = onlyNum($('#qEp').value);
      var km = row.kmul > 0 ? row.kmul : 1;
      qipSetQty(i, wv || 1);
      qipSetPrice(i, r2(pv / km));
      qip.edit = -1; drawQuoteItems(); toast('اتحفظ ✓');
    };
  }

  /* ---------- قائمة المنتجات: أنواع بس، من غير أسعار ---------- */
  function ensurePlist() {
    if (!S.plist || !S.plist.rows) S.plist = { date: todayStr(), rows: [] };
    if (!S.plist.date) S.plist.date = todayStr();
    /* الكمية بتتخزن في qty وبتتعرض من w (نفس شكل سطور عرض السعر) */
    S.plist.rows.forEach(function (r) {
      if (!r) return;
      if (r.w == null || String(r.w) === '') r.w = String(r.qty == null || r.qty === '' ? 1 : r.qty);
      if (r.qty == null || r.qty === '') r.qty = Number(String(r.w).replace(/[^\d.]/g, '')) || 1;
    });
    return S.plist;
  }
  function plistView() {
    var L = ensurePlist();
    var n = L.rows.filter(function (r) { return r && String(r.t || '').trim(); }).length;
    return '' +
      '<button type="button" class="btn wide q-items-btn" id="pItems">' +
      '<span class="qib-ic">' + ic('cart', 19) + '</span>' +
      '<span>الأنواع</span>' +
      (n ? '<em class="qib-n">' + n + '</em>' : '<em class="qib-n off">فاضي</em>') +
      '</button>' +
      (n ? '' : '<div class="q-hint">دوس على «الأنواع» وزوّد اللي هتحطه في القائمة.</div>') +
      '<div class="actions">' +
      '<div class="act3" style="grid-template-columns:1fr 1fr 1fr">' +
      '<button class="btn ghost" id="pSendPng">' + ic('image', 17) + '<span>صورة</span></button>' +
      '<button class="btn ghost" id="pSendPdf">' + ic('sheet', 17) + '<span>PDF</span></button>' +
      '<button class="btn ghost" id="pDl">' + ic('down', 17) + '<span>تنزيل</span></button>' +
      '</div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><span class="t">معاينة</span></div>' +
      '<div class="qs-frame" id="psFrame"><div class="qs-scale" id="psPrev"></div></div></div>';
  }
  function renderPlistPreview() {
    var host = $('#psPrev'), frame = $('#psFrame');
    if (!host || !frame || !window.BeboQuote) return;
    window.BeboQuote.injectStyle();
    host.innerHTML = window.BeboQuote.sheet(ensurePlist(), S.settings, 'list');
    var w = frame.clientWidth || 320;
    var sc = Math.min(1, w / 794);
    host.style.transform = 'scale(' + sc + ')';
    host.style.right = Math.max(0, Math.round((w - 794 * sc) / 2)) + 'px';
    frame.style.height = Math.round(1123 * sc) + 'px';
    /* مش بنجهّز الملفات غير لما تطلبها */
  }
  var plCache = null;
  function plistSig(L) {
    L = L || ensurePlist();
    return (L.date || '') + '|' + (L.rows || []).map(function (r) { return (r && r.t || '') + ':' + (r && r.qty || 1); }).join(',');
  }
  function prebuildPlist() {
    if (!window.BeboQuote) return;
    var L = ensurePlist(), st = S.settings, sig = plistSig(L);
    if (plCache && plCache.sig === sig && plCache.png && plCache.pdf) return;
    if (plCache && plCache.busy && plCache.sig === sig) return;
    plCache = { sig: sig, busy: true };
    window.BeboQuote.build(L, st, 'png', 'list').then(function (a) {
      return window.BeboQuote.build(L, st, 'pdf', 'list').then(function (b) { return [a, b]; });
    }).then(function (rs) { plCache = { sig: sig, png: rs[0], pdf: rs[1] }; })
      .catch(function (e) { console.error(e); plCache = null; });
  }
  function plistShare(kind) {
    if (!window.BeboQuote) return;
    var L = ensurePlist(), st = S.settings;
    try { save(); } catch (e) { }
    var wantBoth = kind === 'both';
    var sig = plistSig(L);
    var shareIt = function (png, pdf) {
      var msg = 'قائمة منتجات — شركة النور';
      var f1 = null, f2 = null;
      try {
        f1 = new File([png.blob], png.name, { type: 'image/png' });
        f2 = new File([pdf.blob], pdf.name, { type: 'application/pdf' });
      } catch (e) { }
      var saveAll = function () {
        download(png.blob, png.name);
        setTimeout(function () { download(pdf.blob, pdf.name); }, 1400);
        playSfx();
        toast('الصورة والـPDF اتحفظوا في التنزيلات — ارفقهم في واتساب');
      };
      var canTwo = !!(f1 && f2 && navigator.canShare && navigator.canShare({ files: [f1, f2] }));
      var canOne = !!(f1 && navigator.canShare && navigator.canShare({ files: [f1] }));
      if (wantBoth) {
        if (canTwo) {
          navigator.share({ files: [f1, f2], title: png.name, text: msg }).then(function () { playSfx(); })
            .catch(function (err) { if (err && err.name === 'AbortError') return; saveAll(); });
          return;
        }
        saveAll();
        return;
      }
      var isPng = kind === 'png';
      var one = isPng ? f1 : f2;
      var r = isPng ? png : pdf;
      var saveOne = function () { download(r.blob, r.name); playSfx(); toast(isPng ? 'الصورة اتحفظت' : 'الـPDF اتحفظ'); };
      if (nativeWa(r, isPng ? 'image/png' : 'application/pdf', 'اختار اللي تبعتهوله من واتساب')) return;
      if (one && navigator.canShare && navigator.canShare({ files: [one] })) {
        navigator.share({ files: [one], title: r.name, text: msg }).then(function () { playSfx(); })
          .catch(function (err) { if (err && err.name === 'AbortError') return; saveOne(); });
        return;
      }
      saveOne();
    };
    var c = plCache;
    if (c && c.png && c.pdf && c.sig === sig) {
      if (kind === 'png') { var f = null; try { f = new File([c.png.blob], c.png.name, { type: 'image/png' }); } catch (e) { } }
      shareIt(c.png, c.pdf);
      return;
    }
    toast('بجهّز الملف…');
    var b1 = window.BeboQuote.build(L, st, 'png', 'list');
    b1.then(function (a) {
      return window.BeboQuote.build(L, st, 'pdf', 'list').then(function (b) {
        plCache = { sig: sig, png: a, pdf: b };
        shareIt(a, b);
      });
    }).catch(function (e) { console.error(e); toast('مش عارف أطلع الملف — جرب تاني'); });
  }
  function plistDownloadBoth() {
    if (!window.BeboQuote) return;
    var L = ensurePlist(), st = S.settings;
    try { save(); } catch (e) { }
    var go = function (png, pdf) {
      download(png.blob, png.name);
      setTimeout(function () { download(pdf.blob, pdf.name); }, 1500);
      playSfx();
      toast('الصورة والـPDF اتحفظوا في التنزيلات');
    };
    var c = plCache;
    if (c && c.png && c.pdf && c.sig === plistSig(L)) { go(c.png, c.pdf); return; }
    toast('بجهّز الملفين…');
    window.BeboQuote.build(L, st, 'png', 'list').then(function (a) {
      return window.BeboQuote.build(L, st, 'pdf', 'list').then(function (b) { return [a, b]; });
    }).then(function (rs) { plCache = { sig: plistSig(L), png: rs[0], pdf: rs[1] }; go(rs[0], rs[1]); })
      .catch(function (e) { console.error(e); toast('مش عارف أطلع الملف — جرب تاني'); });
  }
  function plistItemsSheet() {
    var L = ensurePlist();
    var rowsHtml = L.rows.map(function (r, i) {
      var meta = [r.u || '', (r2(r.kg) > 1 ? fmt(r2(r.kg)) + ' كجم' : '')].filter(Boolean).join(' · ');
      return '<div class="ps-row ps-edit">' +
        '<div class="ps-l1"><b>' + esc(r.t || '') + '</b></div>' +
        '<div class="ps-l2"><span class="ps-meta">' + esc(meta) + '</span>' +
        '<div class="ql-step">' +
        '<button type="button" data-plminus="' + i + '" aria-label="قلّل">−</button>' +
        '<span class="ql-q num">' + esc(String(Number(String(r.qty || 1).replace(/[^\d.]/g, '')) || 1)) + '</span>' +
        '<button type="button" data-plplus="' + i + '" aria-label="زوّد">+</button>' +
        '</div>' +
        '<button type="button" class="icon-x sm" data-pldel="' + i + '" aria-label="شيل">&times;</button></div></div>';
    }).join('');
    var itemsHtml = (S.items || []).map(function (it) {
      var on = L.rows.some(function (r) { return r && r.iid === it.id; });
      var u = itemUnits(it)[0];
      return '<button type="button" class="unit-opt item-opt' + (on ? ' added' : '') + '" data-pladd="' + esc(it.id) + '">' +
        '<span class="io-n">' + esc(it.name) + '</span>' +
        (on ? '<em class="uo-kg added">✓</em>' : (u && u.kg ? '<em class="uo-kg">' + fmt(r2(u.kg)) + ' كجم</em>' : '')) + '</button>';
    }).join('');
    openPop('<div class="ip-sheet">' +
      '<div class="ip-bar"><div class="ip-title"><span>أنواع القائمة</span></div>' +
      '<button class="sheet-x" id="plClose">إغلاق</button></div>' +
      '<div class="ip-body">' +
      (rowsHtml ? '<div class="ps-wrap">' + rowsHtml + '</div>' : '') +
      '<div class="ip-name">الأنواع</div>' +
      '<div class="lst lst-plain"><div class="unit-grid">' + (itemsHtml || '<div class="q-hint">مفيش أنواع في المخزون لسه.</div>') + '</div></div>' +
      '</div>' +
      '<div class="qedit-acts"><button class="btn" id="plDone">تم</button></div></div>', true);
    var close = function () { closePop(); render(); };
    $('#plClose').onclick = close;
    $('#plDone').onclick = close;
    Array.prototype.forEach.call(document.querySelectorAll('[data-pladd]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-pladd');
        var it = findItem(id); if (!it) return;
        var at = -1;
        L.rows.forEach(function (r, i) { if (r && r.iid === id) at = i; });
        if (at >= 0) { L.rows.splice(at, 1); }
        else {
          var u = itemUnits(it)[0];
          L.rows.push({ iid: id, t: it.name, n: String(it.cat || '').trim() || catOf(it), u: u ? (u.name || '') : (it.unit || ''), kg: u ? r2(u.kg) : 1, qty: 1, w: '1' });
        }
        save(); plistItemsSheet();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-plplus]'), function (b) {
      b.onclick = function () { var i = +b.getAttribute('data-plplus'); var r = L.rows[i]; if (!r) return; r.qty = (Number(String(r.qty || 1).replace(/[^\d.]/g, '')) || 1) + 1; r.w = String(r.qty); save(); plistItemsSheet(); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-plminus]'), function (b) {
      b.onclick = function () { var i = +b.getAttribute('data-plminus'); var r = L.rows[i]; if (!r) return; var v = (Number(String(r.qty || 1).replace(/[^\d.]/g, '')) || 1) - 1; if (v < 1) { L.rows.splice(i, 1); } else { r.qty = v; r.w = String(v); } save(); plistItemsSheet(); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pldel]'), function (b) {
      b.onclick = function () { var i = +b.getAttribute('data-pldel'); L.rows.splice(i, 1); save(); plistItemsSheet(); };
    });
  }
  function wirePlist() {
    Array.prototype.forEach.call(document.querySelectorAll('#swList [data-sw]'), function (b) {
      b.onclick = function () { if (b.getAttribute('data-sw') === 'quote') openInline('#/quote'); };
    });
    var b = $('#pItems'); if (b) b.onclick = function () { plistItemsSheet(); };
    var s2 = $('#pSendPng'); if (s2) s2.onclick = function () { plistShare('png'); };
    var s3 = $('#pSendPdf'); if (s3) s3.onclick = function () { plistShare('pdf'); };
    var s4 = $('#pDl'); if (s4) s4.onclick = function () { plistDownloadBoth(); };
    renderPlistPreview();
  }
  function quoteView() {
    var q = ensureQuote();
    var picked = [];
    q.rows.forEach(function (r, i) {
      if (!r || !String(r.t || '').trim()) return;
      if (!(Number(String(quoteQtyOnly(r)).replace(/[^\d.]/g, '')) > 0)) return;
      picked.push({ r: r, i: i });
    });
    return '' +
      '<button type="button" class="btn wide q-items-btn" id="qHdrItems">' +
      '<span class="qib-ic">' + ic('cart', 19) + '</span>' +
      '<span>الأنواع</span>' +
      (picked.length ? '<em class="qib-n">' + picked.length + '</em>' : '<em class="qib-n off">فاضي</em>') +
      '</button>' +
      (picked.length ? '' : '<div class="q-hint">دوس على «الأنواع» وزوّد اللي هتعرضه.</div>') +
      '<div class="actions">' +
      '<div class="act3" style="grid-template-columns:1fr 1fr 1fr 1fr">' +
      '<button class="btn ghost" id="qToInv">' + ic('arrow', 17) + '<span>تحويل</span></button>' +
      '<button class="btn ghost" id="qSendPng">' + ic('image', 17) + '<span>صورة</span></button>' +
      '<button class="btn ghost" id="qSendPdf">' + ic('sheet', 17) + '<span>PDF</span></button>' +
      '<button class="btn ghost" id="qDl">' + ic('down', 17) + '<span>تنزيل</span></button>' +
      '</div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><span class="t">معاينة</span></div>' +
      '<div class="qs-frame" id="qsFrame"><div class="qs-scale" id="qsPrev"></div></div></div>';
  }
  function renderQuotePreview() {
    var host = $('#qsPrev'), frame = $('#qsFrame');
    if (!host || !frame || !window.BeboQuote) return;
    window.BeboQuote.injectStyle();
    host.innerHTML = window.BeboQuote.sheet(ensureQuote(), S.settings);
    var w = frame.clientWidth || 320;
    var sc = Math.min(1, w / 794);
    host.style.transform = 'scale(' + sc + ')';
    host.style.right = Math.max(0, Math.round((w - 794 * sc) / 2)) + 'px';
    frame.style.height = Math.round(1123 * sc) + 'px';
  }
  function exportQuote(kind) {
    if (!window.BeboQuote) return;
    toast(kind === 'png' ? 'بجهّز الصورة…' : 'بجهّز الـPDF…');
    window.BeboQuote.build(ensureQuote(), S.settings, kind).then(function (r) {
      shareOrDownload(r.blob, r.name, 'عرض سعر — شركة النور');
    }).catch(function (e) { console.error(e); toast('مش عارف أطلع الملف — جرب تاني'); });
  }
  /* حفظ صورة عرض السعر في الموبايل */
  function quoteSaveImg() {
    if (!window.BeboQuote) return;
    var q = ensureQuote(), st = S.settings;
    try { save(); } catch (e) { }
    toast('بجهّز الصورة…');
    window.BeboQuote.build(q, st, 'png').then(function (r) { download(r.blob, r.name); playSfx(); toast('الصورة اتحفظت'); })
      .catch(function (e) { console.error(e); toast('مش عارف أطلع الصورة' + whyFail(e) + ' — جرب تاني'); });
  }
  /* إرسال عرض السعر: صورة + PDF في إرسال واحد، والحفظ أوتوماتيك */
  var qSendCache = null;
  function quoteSig(q) {
    var rows = (q && q.rows) || [];
    return (q && q.date || '') + '|' + rows.length + '|' + rows.map(function (r) { return (r && (r.p || '')) + ':' + (r && (r.w || '')); }).join(',');
  }
  function prebuildQuote() {
    if (!window.BeboQuote) return;
    var q = ensureQuote(), st = S.settings, sig = quoteSig(q);
    if (qSendCache && qSendCache.sig === sig && qSendCache.png && qSendCache.pdf) return;
    if (qSendCache && qSendCache.busy && qSendCache.sig === sig) return;
    qSendCache = { sig: sig, busy: true };
    window.BeboQuote.build(q, st, 'png').then(function (a) {
      return window.BeboQuote.build(q, st, 'pdf').then(function (b) { return [a, b]; });
    }).then(function (rs) { qSendCache = { sig: sig, png: rs[0], pdf: rs[1] }; })
      .catch(function (e) { console.error(e); qSendCache = null; });
  }
  function quoteSharePair(png, pdf) {
    var msg = 'عرض سعر — شركة النور';
    var f1 = null, f2 = null;
    try { f1 = new File([png.blob], png.name, { type: 'image/png' }); f2 = new File([pdf.blob], pdf.name, { type: 'application/pdf' }); } catch (e) { }
    var canTwo = !!(f1 && f2 && navigator.canShare && navigator.canShare({ files: [f1, f2] }));
    var canOne = !!(f1 && navigator.canShare && navigator.canShare({ files: [f1] }));
    var saveAll = function () {
      download(png.blob, png.name);
      setTimeout(function () { download(pdf.blob, pdf.name); }, 1400);
      playSfx();
      toast(inAppBrowser()
        ? 'مشاركة الملفات مش شغالة جوه متصفح واتساب — الصورة والـPDF اتحفظوا في التنزيلات. افتح الأبلكيشن من كروم أو من الأيقونة على الشاشة'
        : 'الصورة والـPDF اتحفظوا في التنزيلات — ارفقهم في واتساب');
    };
    if (canTwo) {
      navigator.share({ files: [f1, f2], title: png.name, text: msg }).then(function () { playSfx(); })
        .catch(function (err) {
          if (err && err.name === 'AbortError') return;
          if (canOne) { navigator.share({ files: [f1], title: png.name, text: msg }).then(function () { playSfx(); download(pdf.blob, pdf.name); }).catch(function (e2) { if (e2 && e2.name === 'AbortError') return; saveAll(); }); return; }
          saveAll();
        });
      return;
    }
    if (canOne) {
      navigator.share({ files: [f1], title: png.name, text: msg }).then(function () { playSfx(); download(pdf.blob, pdf.name); })
        .catch(function (err) { if (err && err.name === 'AbortError') return; saveAll(); });
      return;
    }
    saveAll();
  }
  function quoteShareOne(kind) {
    if (!window.BeboQuote) return;
    var q = ensureQuote(), st = S.settings, isPng = kind === 'png';
    try { save(); } catch (e) { }
    var use = function (r) {
      var f = null;
      try { f = new File([r.blob], r.name, { type: isPng ? 'image/png' : 'application/pdf' }); } catch (e) { }
      var saveIt = function () { download(r.blob, r.name); playSfx(); toast(isPng ? 'الصورة اتحفظت' : 'الـPDF اتحفظ'); };
      if (nativeWa(r, isPng ? 'image/png' : 'application/pdf', 'اختار اللي تبعتهوله من واتساب')) return;
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], title: r.name, text: 'عرض سعر — شركة النور' }).then(function () { playSfx(); })
          .catch(function (err) { if (err && err.name === 'AbortError') return; saveIt(); });
        return;
      }
      saveIt();
    };
    var c = qSendCache;
    if (c && c.sig === quoteSig(q) && ((isPng && c.png) || (!isPng && c.pdf))) { use(isPng ? c.png : c.pdf); return; }
    toast(isPng ? 'بجهّز الصورة…' : 'بجهّز الـPDF…');
    window.BeboQuote.build(q, st, kind).then(use).catch(function (e) { console.error(e); toast('مش عارف أطلع الملف — جرب تاني'); });
  }
  function quoteDownloadBoth() {
    if (!window.BeboQuote) return;
    var q = ensureQuote(), st = S.settings;
    try { save(); } catch (e) { }
    var go = function (png, pdf) {
      download(png.blob, png.name);
      setTimeout(function () { download(pdf.blob, pdf.name); }, 1500);
      playSfx();
      toast('الصورة والـPDF اتحفظوا في التنزيلات');
    };
    var c = qSendCache;
    if (c && c.png && c.pdf && c.sig === quoteSig(q)) { go(c.png, c.pdf); return; }
    toast('بجهّز الملفين…');
    window.BeboQuote.build(q, st, 'png').then(function (a) {
      return window.BeboQuote.build(q, st, 'pdf').then(function (b) { return [a, b]; });
    }).then(function (rs) { qSendCache = { sig: quoteSig(q), png: rs[0], pdf: rs[1] }; go(rs[0], rs[1]); })
      .catch(function (e) { console.error(e); toast('مش عارف أطلع الملف — جرب تاني'); });
  }
  function exportQuoteBoth() {
    if (!window.BeboQuote) return;
    var q = ensureQuote(), st = S.settings;
    try { save(); } catch (e) { }
    var c = qSendCache;
    if (c && c.png && c.pdf && c.sig === quoteSig(q)) { quoteSharePair(c.png, c.pdf); return; }
    toast('بجهّز الصورة والـPDF…');
    window.BeboQuote.build(q, st, 'png').then(function (a) {
      return window.BeboQuote.build(q, st, 'pdf').then(function (b) { return [a, b]; });
    }).then(function (rs) {
      qSendCache = { sig: quoteSig(q), png: rs[0], pdf: rs[1] };
      quoteSharePair(rs[0], rs[1]);
    }).catch(function (e) { console.error(e); toast('مش عارف أطلع الملف — جرب تاني'); });
  }
  function quoteWeight(it) {
    var u = itemUnits(it)[0];
    if (!u) return '';
    var kg = r2(u.kg);
    if (u.name && kg && kg !== 1) return u.name + ' ' + fmt(kg) + ' كجم';
    return u.name || (kg ? fmt(kg) + ' كجم' : '');
  }
  var quoteNewItemRow = -1;
  function quoteCats() {
    var cats = [];
    S.items.forEach(function (x) { var c = catOf(x); if (cats.indexOf(c) < 0) cats.push(c); });
    cats.sort(function (a, b) { return String(a).localeCompare(String(b), 'ar'); });
    return cats;
  }
  function quoteItemsOf(cat) {
    return S.items.filter(function (x) { return catOf(x) === cat; }).sort(byNameAr);
  }
  /* قيمة سطر عرض السعر — نفس حساب الفاتورة: الكمية × وزن الوحدة × سعر الكيلو */
  function quoteLineAmt(r) {
    if (window.BeboQuote && window.BeboQuote.lineAmt) return r2(window.BeboQuote.lineAmt(r));
    var raw = String(quoteQtyOnly(r) == null ? '' : quoteQtyOnly(r)).replace(/[^\d.]/g, '');
    var qv = raw === '' ? 1 : Number(raw);
    var w = String((r && r.w) || '');
    var kg = /كجم|كيلو/.test(w) ? 1 : (r2(r && r.kg) > 0 ? r2(r.kg) : 1);
    return r2(qv * kg * r2(r && r.p));
  }
  function quoteQty(it) {
    var u = itemUnits(it)[0];
    if (!u) return '';
    var kg = r2(u.kg);
    return kg > 1 ? fmt(kg) + ' كجم' : '';
  }
  function quoteRowUnit(r) {
    if (!r) return '';
    if (r.u) return String(r.u);
    var it = r.iid ? findItem(r.iid) : null;
    if (it) { var u = itemUnits(it)[0]; if (u) return u.name || ''; }
    var w = String(r.w || '').trim();
    var m = w.match(/^([^\d]+?)\s+[\d]/);
    return m ? m[1].trim() : '';
  }
  function quoteSetType(i, it) {
    var q = ensureQuote();
    var r = q.rows[i] || (q.rows[i] = { n: '', t: '', w: '', p: '' });
    var u0 = itemUnits(it)[0];
    r.iid = it.id; r.t = it.name; r.u = u0 ? (u0.name || '') : ''; r.w = '1';
    if (r2(it.sale) > 0) r.p = String(r2(it.sale));
    save(); render();
  }
  function quoteQtyNum(r) {
    var w = String((r && r.w) || '').trim();
    var m = w.match(/^([\d.]+)/);
    if (m) return m[1];
    return w ? '' : '1';
  }
  function quoteQtyOnly(r) {
    if (!r) return '';
    var w = String(r.w || '').trim();
    var m = w.match(/^([\d.]+)/);
    return m ? m[1] : w;
  }
  function quoteUnitPicker(i) {
    var q = ensureQuote();
    var r = q.rows[i] || (q.rows[i] = { n: '', t: '', w: '', p: '' });
    var it = r.iid ? findItem(r.iid) : null;
    if (!it && r.t) {
      for (var k = 0; k < S.items.length; k++) { if (S.items[k].name === r.t) { it = S.items[k]; break; } }
    }
    lineUnitPicker(quoteRowUnit(r), it, function (name) {
      var qty = quoteQtyNum(r);
      r.u = name;
      r.w = (qty ? qty + ' ' : '') + name;
      var kk = it ? unitKg(it, name) : null;
      r.kg = (kk > 0) ? r2(kk) : 1;
      save(); render();
    });
  }
  function quoteCatPicker(i) {
    var q = ensureQuote();
    var row = q.rows[i] || {};
    openPop('<div class="sheet-h">اختر النوع</div>' +
      '<input class="inp" id="qpSearch" placeholder="دوّر في الأنواع" autocomplete="off">' +
      '<div id="qpHead"></div>' +
      '<div class="pick-list" id="qpList" style="margin-top:10px"></div>' +
      '<button class="btn ghost wide" id="qpNew" style="margin-top:10px"><span>إضافة نوع جديد</span><span class="ai-plus">+</span></button>');
    var modeCat = '';
    var nb = $('#qpNew');
    if (nb) nb.onclick = function () { quoteNewItemRow = i; var mc = modeCat; closePop(true); itemSheet('', mc || undefined); };

    var paintCats = function (v) {
      var box = $('#qpList'); if (!box) return;
      var qq = String(v || '').trim().toLowerCase();
      var cats = quoteCats().filter(function (c) { return !qq || c.toLowerCase().indexOf(qq) >= 0; });
      if (!cats.length) {
        box.innerHTML = '<div class="empty-s" style="color:#1B3A5A">' + (S.items.length ? 'مفيش اسم صنف بالاسم ده.' : 'لسه مفيش أنواع — زوّد أنواعك من «التقارير» الأول.') + '</div>';
        return;
      }
      box.className = 'unit-grid';
      box.innerHTML = cats.map(function (c) {
        var on = row.n === c;
        return '<button class="unit-opt item-opt' + (on ? ' done' : '') + '" data-qcat="' + esc(c) + '">' +
          '<span class="io-n">' + esc(c) + '</span>' +
          '<em class="uo-kg">' + (on ? 'مختار ✓' : esc(typesLabel(quoteItemsOf(c).length))) + '</em></button>';
      }).join('');
      Array.prototype.forEach.call(box.querySelectorAll('[data-qcat]'), function (b) {
        b.onclick = function () {
          modeCat = b.getAttribute('data-qcat');
          var se = $('#qpSearch'); if (se) se.value = '';
          paint();
        };
      });
    };

    var paintItems = function (cat, v) {
      var box = $('#qpList'), head = $('#qpHead'); if (!box) return;
      var its = quoteItemsOf(cat);
      var qq = String(v || '').trim().toLowerCase();
      if (qq) its = its.filter(function (x) { return String(x.name).toLowerCase().indexOf(qq) >= 0; });
      var used = {};
      q.rows.forEach(function (r, k) { if (r && r.iid && k !== i) used[r.iid] = 1; });
      if (head) head.innerHTML = '<div class="qp-head">' +
        '<button type="button" class="qp-back" data-qback>&rsaquo; كل الأصناف</button>' +
        '<b class="qp-cat">' + esc(cat) + '</b>' +
        '<span class="qp-cnt">' + esc(typesLabel(quoteItemsOf(cat).length)) + '</span></div>';
      var bk = head && head.querySelector('[data-qback]');
      if (bk) bk.onclick = function () { modeCat = ''; var se = $('#qpSearch'); if (se) se.value = ''; paint(); };
      if (!its.length) {
        box.innerHTML = '<div class="empty-s" style="color:#1B3A5A">مفيش أنواع في اسم الصنف ده.</div>';
        return;
      }
      box.className = 'unit-grid';
      box.innerHTML = its.map(function (x) {
        return itemChipHtml(x, used[x.id] ? 'مضاف ✓' : null).replace('data-pick-id', 'data-qtypeid');
      }).join('');
      Array.prototype.forEach.call(box.querySelectorAll('[data-qtypeid]'), function (b) {
        b.onclick = function () {
          var it = findItem(b.getAttribute('data-qtypeid'));
          if (!it) return;
          var qq = ensureQuote();
          var rr = qq.rows[i] || (qq.rows[i] = { n: '', t: '', w: '', p: '' });
          rr.n = cat;
          closePop();
          quoteSetType(i, it);
        };
      });
    };

    var paint = function () {
      var se = $('#qpSearch');
      var v = se ? se.value : '';
      var head = $('#qpHead');
      if (!modeCat && head) head.innerHTML = '';
      if (modeCat) paintItems(modeCat, v); else paintCats(v);
    };
    paint();
    var se2 = $('#qpSearch'); if (se2) se2.addEventListener('input', function () { paint(); });
  }
  function quoteTypePicker(i) {
    var q = ensureQuote();
    var row = q.rows[i] || {};
    var cat = row.n || '';
    var its = cat ? quoteItemsOf(cat) : S.items.slice().sort(byNameAr);
    openPop('<div class="sheet-h">' + (cat ? ('أنواع ' + esc(cat)) : 'اختر النوع') + '</div>' +
      '<div class="pick-list" id="qpList"></div>' +
      (cat ? '<button class="btn ghost wide" id="qpNewType" style="margin-top:10px"><span>إضافة نوع جديد</span><span class="ai-plus">+</span></button>' : '<div class="tiny muted" style="margin-top:10px">اختار النوع الأول عشان تشوف وحداته.</div>'));
    var ntp = $('#qpNewType');
    if (ntp) ntp.onclick = function () { closePop(true); quoteNewTypePop(i); };
    var used = {};
    q.rows.forEach(function (r, k) { if (r && r.iid && k !== i) used[r.iid] = 1; });
    var box = $('#qpList');
    if (!its.length) {
      box.innerHTML = '<div class="empty-s" style="color:#1B3A5A">مفيش أنواع تحت اسم الصنف ده — زوّد نوع من «التقارير».</div>';
      return;
    }
    box.className = 'unit-grid';
    box.innerHTML = its.map(function (x) {
      return itemChipHtml(x, used[x.id] ? 'مضاف ✓' : null).replace('data-pick-id', 'data-qtypeid');
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-qtypeid]'), function (b) {
      b.onclick = function () {
        var it = findItem(b.getAttribute('data-qtypeid'));
        if (!it) return;
        closePop();
        quoteSetType(i, it);
      };
    });
  }
  function quoteNewTypePop(i) {
    var q = ensureQuote();
    var row = q.rows[i] || {};
    var cat = row.n || '';
    if (!cat) { toast('اختار النوع الأول'); quoteCatPicker(i); return; }
    var sib = quoteItemsOf(cat)[0];
    var u0 = sib ? itemUnits(sib)[0] : null;
    var uName = (u0 && u0.name) ? u0.name : 'كيلو';
    var uKg = (u0 && u0.kg) ? u0.kg : 1;
    openPop('<div class="sheet-h">نوع جديد في «' + esc(cat) + '»</div>' +
      '<label class="fld"><span>اسم النوع</span><input class="inp" id="ntName" placeholder="فايبر جلاس HL-300" autocomplete="off"></label>' +
      '<div class="two">' +
      '<label class="fld"><span>الوحدة</span><input class="inp" id="ntUnit" value="' + esc(uName) + '" autocomplete="off"></label>' +
      '<label class="fld"><span>الوزن (كجم)</span><input class="inp num" id="ntKg" type="text" data-qnum inputmode="decimal" min="0" step="any" value="' + esc(zv(uKg)) + '"></label>' +
      '</div>' +
      '<label class="fld"><span>سعر البيع <em class="tiny muted">(اختياري)</em></span><input class="inp num" id="ntSale" type="text" data-qnum inputmode="decimal" min="0" step="any"></label>' +
      '<button class="btn wide" id="ntSave">حفظ وإضافته للعرض</button>');
    var nmf = $('#ntName'); if (nmf) nmf.focus();
    $('#ntSave').onclick = function () {
      var name = $('#ntName').value.trim();
      if (!name) { toast('اكتب اسم النوع'); return; }
      var un = $('#ntUnit').value.trim() || 'كيلو';
      var kg = numOr($('#ntKg').value);
      var it = { id: uid(), name: name, cat: cat, unit: un, units: [{ name: un, kg: kg }], sale: numOr($('#ntSale').value), cost: 0, received: 0, min: 0 };
      S.items.push(it);
      var rr = q.rows[i] || (q.rows[i] = { n: '', t: '', w: '', p: '' });
      rr.n = cat; rr.iid = it.id; rr.t = it.name; rr.w = quoteWeight(it);
      if (r2(it.sale) > 0) rr.p = String(r2(it.sale));
      save(); closePop(); render(); toast('اتضاف النوع للعرض وللمخزون ✓');
    };
  }
  function wireQuote() {
    Array.prototype.forEach.call(document.querySelectorAll('#swQuote [data-sw]'), function (b) {
      b.onclick = function () { if (b.getAttribute('data-sw') === 'list') openInline('#/plist'); };
    });
    var q = ensureQuote();
    var box = $('#qRows');
    if (box) {
      box.addEventListener('input', function (e) {
        var t = e.target;
        if (!t || !t.getAttribute) return;
        var row = t.closest ? t.closest('.qrow') : null;
        if (!row) return;
        var i = +row.getAttribute('data-qi'), f = t.getAttribute('data-qf');
        if (!f || isNaN(i)) return;
        q.rows[i] = q.rows[i] || {};
        q.rows[i][f] = t.value;
        if (f === 'w') {
          var un = quoteRowUnit(q.rows[i]);
          if (un) q.rows[i].w = (String(t.value || '').trim() ? String(t.value).trim() + ' ' : '') + un;
        }
        save();
        renderQuotePreview();
      });
      box.addEventListener('click', function (e) {
        var nt = e.target.closest ? e.target.closest('[data-qnewtype]') : null;
        if (nt) { quoteNewTypePop(+nt.getAttribute('data-qnewtype')); return; }
        var qu = e.target.closest ? e.target.closest('[data-qunit]') : null;
        if (qu) { quoteUnitPicker(+qu.getAttribute('data-qunit')); return; }
        qu = e.target.closest ? e.target.closest('.qu') : null;
        if (qu) {
          var qrow = qu.closest ? qu.closest('.qrow') : null;
          if (qrow) { quoteUnitPicker(+qrow.getAttribute('data-qi')); return; }
        }
        var pt = e.target.closest ? e.target.closest('[data-qtype]') : null;
        if (pt) { quoteItemsSheet(+pt.getAttribute('data-qtype')); return; }
        var pk = e.target.closest ? e.target.closest('[data-qpick]') : null;
        if (pk) { quoteItemsSheet(+pk.getAttribute('data-qpick')); return; }
        var b = e.target.closest ? e.target.closest('[data-qdel]') : null;
        if (!b) return;
        var i = +b.getAttribute('data-qdel');
        if (q.rows.length <= 1) q.rows = [{ n: '', t: '', w: '', p: '' }];
        else q.rows.splice(i, 1);
        save(); render();
      });
    }
    var qhi = $('#qHdrItems'); if (qhi) qhi.onclick = function () {
      var li = q.rows.length - 1, last = q.rows[li];
      var blank = last && !String(last.t || '').trim() && !String(last.w || '').trim() && !String(last.p || '').trim();
      quoteItemsSheet(blank ? li : q.rows.length);
    };
    var addB = $('#qAdd'); if (addB) addB.onclick = function () {
      /* «إضافة منتج» يفتح اختيار النوع على طول — والسطر بيتضاف لما يختار */
      var li = q.rows.length - 1, last = q.rows[li];
      var blank = last && !String(last.t || '').trim() && !String(last.w || '').trim() && !String(last.p || '').trim();
      quoteItemsSheet(blank ? li : q.rows.length);
    };
    var dt = $('#qDate'); if (dt) dt.onchange = function () { q.date = dt.value; save(); renderQuotePreview(); };
    var convB = $('#qToInv'); if (convB) convB.onclick = function () { quoteToInvoice(); };
    var qpng = $('#qSendPng'); if (qpng) qpng.onclick = function () { quoteShareOne('png'); };
    var qpdf = $('#qSendPdf'); if (qpdf) qpdf.onclick = function () { quoteShareOne('pdf'); };
    var qdl = $('#qDl'); if (qdl) qdl.onclick = function () { quoteDownloadBoth(); };
    renderQuotePreview();
  }

  function moreView() {
    var st = S.settings, si = storageInfo();
    var build = (document.querySelector('meta[name="build"]') || {}).content || 'v1';
    return '' +
      '<div class="card upd-card">' +
      '<div class="card-h"><span class="t">تحديث التطبيق</span></div>' +
      '<button type="button" class="upd-big" id="updBtn">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>' +
      '<span>ابحث عن تحديث</span></button>' +
      '<div class="upd-ver">الإصدار الحالي <b class="num">' + esc(build) + '</b></div>' +
      '<div id="updWrap" hidden style="margin-top:10px">' +
      '<div class="bar upd-bar"><i id="updFill" style="width:0%"></i></div>' +
      '<div class="upd-meta"><span id="updPct">0%</span><span id="updLeft"></span></div>' +
      '</div>' +
      '<div class="tiny muted" id="updMsg" style="margin-top:8px;line-height:1.6"></div>' +
      '</div>' +

      '<div class="card bk-card">' +
      '<div class="card-h"><span class="t">نسخة احتياطية</span></div>' +
      '<button class="bk-big" id="expBtn">' + ic('down', 20) + '<span>نزّل نسخة احتياطية</span></button>' +
      '<div class="bk-note">بيتحفظ ملفين في مجلد <b>التنزيلات (Download)</b> على تليفونك:<br><b class="num">Nour-Backup-' + todayStr() + '.json</b> و<b class="num">Nour-Backup-' + todayStr() + '.xlsx</b></div>' +
      '<div class="bk-last' + (st.lastBackup ? '' : ' bk-due') + '">' + (st.lastBackup ? ('آخر نسخة: <b class="num">' + dmy(st.lastBackup) + '</b>') : 'لسه مفيش نسخة محفوظة') + '</div>' +
      '<label class="bk-rem"><input type="checkbox" id="bkRem"' + (st.backupRemind === false ? '' : ' checked') + '><span>فكّرني كل أسبوع</span></label>' +
      '<button class="btn ghost wide bk-imp" id="impBtn" style="margin-top:10px">' + ic('sheet', 18) + '<span>استرجاع نسخة احتياطية (ملف json)</span></button>' +
      (localStorage.getItem('nour_prev_v1') ? '<button class="btn ghost wide" id="undoImp" style="margin-top:8px">تراجع عن آخر استيراد</button>' : '') +
      (localStorage.getItem(LINK_PREV_KEY) ? '<button class="btn ghost wide" id="undoRelink" style="margin-top:8px">تراجع عن ربط الأنواع القديمة</button>' : '') +
      '<input type="file" id="impFile" accept="application/json,.json" hidden>' +
      '</div>';
  }
  function wireMore() {
    var ss = $('#sSave'); if (ss) ss.onclick = function () {
      S.settings.bizName = $('#sName').value.trim() || 'شركة النور';
      S.settings.bizPhone = $('#sPhone').value.trim();
      S.settings.bizAddr = $('#sAddr').value.trim();
      save(); toast('اتحفظ ✓');
    };

    $('#expBtn').onclick = backupNow;
    var rm = $('#bkRem'); if (rm) rm.onchange = function () { S.settings.backupRemind = !!this.checked; save(); toast(this.checked ? 'هفكّرك كل أسبوع' : 'قفلت التذكير'); };
    $('#impBtn').onclick = function () { $('#impFile').click(); };
    $('#impFile').onchange = function () {
      var f = this.files && this.files[0]; this.value = '';
      importBackupFile(f);
    };
    var ui2 = $('#undoImp'); if (ui2) ui2.onclick = undoImport;
    var ur = $('#undoRelink'); if (ur) ur.onclick = undoRelink;
    $('#updBtn').onclick = function () { runUpdateCheck(); };
  }

  function runUpdateCheck() {
    var wrap = $('#updWrap'), fill = $('#updFill'), pct = $('#updPct'),
      left = $('#updLeft'), msg = $('#updMsg'), btn = $('#updBtn');
    if (!wrap || !fill || btn.disabled) return;
    var BUILD = (document.querySelector('meta[name="build"]') || {}).content || '';
    btn.disabled = true;
    wrap.hidden = false;
    fill.style.width = '0%';
    fill.parentNode.classList.remove('ok');
    pct.textContent = '0%';
    left.textContent = '';
    msg.textContent = 'بندوّر على تحديث…';
    var DUR = 4200, t0 = Date.now();
    var iv = setInterval(function () {
      var el = Date.now() - t0;
      var p = Math.min(100, Math.round(el / DUR * 100));
      fill.style.width = p + '%';
      pct.textContent = p + '%';
      var rem = Math.max(0, Math.ceil((DUR - el) / 1000));
      left.textContent = rem > 0 ? ('فاضل ' + rem + ' ثانية') : 'خلصنا';
      if (p >= 100) clearInterval(iv);
    }, 100);

    var fresh = fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { return String((j && j.build) || ''); })
      .catch(function () { return ''; });

    var sw = (navigator.serviceWorker && navigator.serviceWorker.getRegistrations)
      ? navigator.serviceWorker.getRegistrations().then(function (rs) {
        return Promise.all(rs.map(function (r) { return r.update().catch(function () { }); }));
      }).catch(function () { })
      : Promise.resolve();

    Promise.all([fresh, sw]).then(function (res) {
      var nv = res[0];
      var waited = Math.max(0, DUR - (Date.now() - t0));
      setTimeout(function () {
        fill.style.width = '100%';
        pct.textContent = '100%';
        left.textContent = 'خلصنا';
        btn.disabled = false;
        if (nv && BUILD && nv !== BUILD) {
          fill.parentNode.classList.add('ok');
          msg.textContent = 'فيه نسخة جديدة (' + nv + ') — بنحدّث التطبيق دلوقتي…';
          setTimeout(function () { if (window.beboCheckUpdate) window.beboCheckUpdate(true); }, 900);
          return;
        }
        if (!nv) {
          msg.textContent = 'مش قادر أوصل للسيرفر — اتأكد من النت وجرب تاني.';
          return;
        }
        fill.parentNode.classList.add('ok');
        msg.textContent = 'أنت على أحدث إصدار (' + (BUILD || nv) + ') ✓';
        if (window.__bebotoast) window.__bebotoast('أحدث نسخة ✓');
      }, waited);
    });
  }

  function backupDays() {
    if (S.settings.backupRemind === false) return -1;
    var lb = String(S.settings.lastBackup || '');
    if (!lb) return 0;
    var t = Date.parse(lb + 'T00:00:00');
    if (!isFinite(t)) return 0;
    var n = Date.parse(todayStr() + 'T00:00:00');
    var d = Math.floor((n - t) / 86400000);
    return d >= 7 ? d : -1;
  }
  function backupNow() {
    var d = todayStr();
    var payload = { app: 'bebo', version: 1, exportedAt: new Date().toISOString(), data: S };
    download(new Blob([JSON.stringify(payload)], { type: 'application/json' }), 'Nour-Backup-' + d + '.json');
    playSfx();
    S.settings.lastBackup = d; save();
    toast('بيتحفظ في التنزيلات — ملف النسخة وملف Excel');
    setTimeout(function () {
      try {
        if (!window.SheetGen) return;
        var bytes = window.SheetGen.build({ sheets: xlSheets() });
        download(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Nour-Backup-' + d + '.xlsx');
      } catch (e) { console.error(e); }
    }, 1600);
  }
  /* عملاء من الفواتير: كل فاتورة محفوظة فيها اسم العميل وتليفونه — نرجّعهم منها */
  function custFromInvoices() {
    var havePhone = {}, haveName = {};
    (S.customers || []).forEach(function (c) {
      var p = normPhone(c.phone); if (p) havePhone[p] = 1;
      var n = String(c.name || '').trim(); if (n) haveName[n] = 1;
    });
    var map = {}, order = [];
    (S.invoices || []).forEach(function (x) {
      if (x.draft) return;
      var nm = String(x.cName || '').trim();
      var ph = normPhone(x.cPhone || '');
      if (!nm && !ph) return;
      if ((ph && havePhone[ph]) || (nm && haveName[nm])) return;
      var key = ph ? ('p:' + ph) : ('n:' + nm);
      if (!map[key]) { map[key] = { name: nm || showPhone(ph), phone: ph, area: String(x.cArea || '').trim() }; order.push(key); }
      else {
        if (!map[key].phone && ph) map[key].phone = ph;
        if (!map[key].area && x.cArea) map[key].area = String(x.cArea).trim();
      }
    });
    return order.map(function (k) { return map[k]; });
  }
  function rebuildCustSheet() {
    var list = custFromInvoices();
    if (!list.length) { toast('مفيش عملاء جداد في الفواتير'); return; }
    var withPhone = list.filter(function (c) { return c.phone; }).length;
    var rows = list.slice(0, 6).map(function (c) {
      return '<div class="pv-row"><span class="pv-n">' + esc(c.name) + '</span><span class="pv-p num">' + esc(c.phone ? showPhone(c.phone) : 'بدون رقم') + '</span></div>';
    }).join('');
    openSheet('<div class="sheet-h">رجّع العملاء من الفواتير</div>' +
      '<div class="pv-stats">' +
      '<div class="pv-s ok"><b>' + list.length + '</b><span>عميل هيرجع</span></div>' +
      '<div class="pv-s"><b>' + withPhone + '</b><span>منهم برقم</span></div>' +
      '</div>' +
      '<div class="pv-list">' + rows + (list.length > 6 ? '<div class="pv-more tiny muted">و' + (list.length - 6) + ' كمان…</div>' : '') + '</div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-cancel>إلغاء</button><button class="btn" id="rcDo">رجّع ' + list.length + ' عميل</button></div>');
    var cn = document.querySelector('#sheetWrap [data-cancel]'); if (cn) cn.onclick = closeSheet;
    var ok = $('#rcDo');
    if (ok) ok.onclick = function () {
      list.forEach(function (c) { S.customers.push({ id: uid(), name: c.name, phone: c.phone, area: c.area || '', note: '' }); });
      save(); closeSheet(true); render();
      toast('رجّعت ' + list.length + ' عميل ✓');
    };
  }

  function importBackupFile(f) {
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var j = null;
      try { j = JSON.parse(rd.result); } catch (e) { toast('الملف مش نسخة شركة النور'); return; }
      var d = j && (j.data || j);
      if (!d || !d.invoices) { toast('الملف مش نسخة شركة النور'); return; }
      var nc = (d.customers || []).length, ni = (d.invoices || []).length, nit = (d.items || []).length;
      var when = (j && j.exportedAt) ? dmy(String(j.exportedAt).slice(0, 10)) : '';
      confirmSheet('النسخة' + (when ? (' بتاعة ' + when) : '') + ' فيها ' + nc + ' عميل و' + ni + ' فاتورة و' + nit + ' نوع. هتستبدل اللي على الجهاز دلوقتي — وتقدر ترجّع اللي كان موجود بعدها.',
        function () {
          try { localStorage.setItem(PREV_KEY, JSON.stringify(S)); } catch (e) { }
          S.items = d.items || []; S.customers = d.customers || []; S.suppliers = d.suppliers || [];
          S.invoices = d.invoices || []; S.cats = d.cats || []; S.stock = d.stock || {};
          S.quote = d.quote || null; S.plist = d.plist || null;
          S.settings = Object.assign(S.settings, d.settings || {});
          save(); render(); toast('تم الاستيراد — ' + nc + ' عميل');
        }, function () { }, { title: 'استرجاع نسخة', yes: 'استرجع النسخة', no: 'إلغاء', ok: true });
    };
    rd.readAsText(f);
  }
  function undoImport() {
    var raw = localStorage.getItem(PREV_KEY);
    if (!raw) { toast('مفيش حاجة أرجّعها'); return; }
    confirmSheet('أرجّع البيانات اللي كانت على الجهاز قبل آخر استيراد؟', function () {
      try {
        var pv = JSON.parse(raw);
        S.items = pv.items || []; S.customers = pv.customers || []; S.suppliers = pv.suppliers || [];
        S.invoices = pv.invoices || []; S.cats = pv.cats || []; S.stock = pv.stock || {};
        S.quote = pv.quote || null; S.plist = pv.plist || null;
        S.settings = Object.assign(S.settings, pv.settings || {});
        save(); localStorage.removeItem(PREV_KEY); render(); toast('رجعت البيانات اللي كانت قبل الاستيراد');
      } catch (e) { toast('مش عارف أرجّعها'); }
    }, function () { }, { title: 'تراجع', yes: 'رجّع', no: 'سيبها' });
  }

  function exportBackup() {
    var payload = { app: 'bebo', version: 1, exportedAt: new Date().toISOString(), data: S };
    var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    /* اسم لاتيني: كروم أندرويد بيسقط الأسماء العربية وبيحفظ الملف باسم «download» من غير امتداد */
    var name = 'Nour-Backup-' + todayStr() + '.json';
    shareOrDownload(blob, name, 'نسخة احتياطية — شركة النور');
    S.settings.lastBackup = todayStr(); save();
  }

  /* ---------- تصدير Excel ---------- */
  function xlSheets() {
    var co = (S.settings && S.settings.bizName) || 'شركة النور';
    var invs = S.invoices.slice().sort(function (a, b) { return (a.no || 0) - (b.no || 0); });
    var sheets = [];

    /* 1) ملخص */
    var tSum = 0, pSum = 0, rSum = 0, kgSum = 0, salesVal = 0, stockVal = 0;
    invs.forEach(function (inv) {
      var t = invTotals(inv);
      tSum = r2(tSum + t.total); pSum = r2(pSum + t.paid); rSum = r2(rSum + t.rem);
      (inv.lines || []).forEach(function (l) { kgSum = r2(kgSum + r2(r2(l.qty) * lineKg(l))); });
    });
    S.items.forEach(function (it) {
      var sl = itemSales(it);
      salesVal = r2(salesVal + sl.value);
      stockVal = r2(stockVal + r2(itemStock(it) * r2(it.cost || 0)));
    });
    sheets.push({
      name: 'ملخص', title: co + ' — ملخص', tab: 'FF16324E',
      cols: [{ w: 36, t: 't' }, { w: 20, t: 'm' }],
      head: ['البيان', 'القيمة'],
      rows: [
        ['عدد الفواتير', { v: invs.length, t: 'i' }],
        ['إجمالي المبيعات', tSum],
        ['المحصّل من العملاء', pSum],
        ['المتبقي على العملاء', rSum],
        ['عدد العملاء', { v: S.customers.length, t: 'i' }],
        ['عدد الأنواع', { v: S.items.length, t: 'i' }],
        ['إجمالي المبيعات (كجم)', kgSum],
        ['قيمة المبيعات المسجلة', salesVal],
        ['قيمة المخزون الحالي (بالتكلفة)', stockVal]
      ]
    });

    /* 2) الفواتير */
    var iRows = [], tS = { n: 0, sub: 0, disc: 0, ship: 0, vat: 0, total: 0, paid: 0, rem: 0 };
    invs.forEach(function (inv) {
      var t = invTotals(inv);
      tS.n++; tS.sub = r2(tS.sub + t.sub); tS.disc = r2(tS.disc + t.disc); tS.ship = r2(tS.ship + t.ship);
      tS.vat = r2(tS.vat + t.vat); tS.total = r2(tS.total + t.total); tS.paid = r2(tS.paid + t.paid); tS.rem = r2(tS.rem + t.rem);
      iRows.push([inv.no, inv.date, inv.cName || '', inv.cPhone || '', inv.cArea || '', (inv.lines || []).length,
        t.sub, t.disc, t.ship, t.vat, t.total, t.paid, t.rem, inv.draft ? 'مسودة' : 'محفوظة']);
    });
    sheets.push({
      name: 'الفواتير', title: co + ' — الفواتير', tab: 'FF16324E',
      cols: [{ w: 11, t: 'i' }, { w: 13, t: 'd' }, { w: 26, t: 't' }, { w: 16, t: 't' }, { w: 16, t: 't' }, { w: 11, t: 'i' },
        { w: 14, t: 'm' }, { w: 11, t: 'm' }, { w: 11, t: 'm' }, { w: 11, t: 'm' }, { w: 14, t: 'm' }, { w: 14, t: 'm' }, { w: 14, t: 'm' }, { w: 11, t: 't' }],
      head: ['رقم الفاتورة', 'التاريخ', 'العميل', 'التليفون', 'المنطقة', 'عدد الأنواع', 'قبل الضريبة', 'الخصم', 'الشحن', 'الضريبة', 'الإجمالي', 'المدفوع', 'المتبقي', 'الحالة'],
      rows: iRows,
      totals: ['الإجمالي', '', '', '', '', tS.n, tS.sub, tS.disc, tS.ship, tS.vat, tS.total, tS.paid, tS.rem, '']
    });

    /* 3) بنود الفواتير */
    var lRows = [], lKg = 0, lVal = 0;
    invs.forEach(function (inv) {
      (inv.lines || []).forEach(function (l) {
        var w = r2(r2(l.qty) * lineKg(l)), v = lineAmt(l);
        lKg = r2(lKg + w); lVal = r2(lVal + v);
        lRows.push([inv.no, inv.date, inv.cName || '', l.name || '', l.unit || '', r2(l.qty), lineKg(l), w, r2(l.price), v]);
      });
    });
    sheets.push({
      name: 'بنود الفواتير', title: co + ' — بنود الفواتير', tab: 'FF16324E',
      cols: [{ w: 11, t: 'i' }, { w: 13, t: 'd' }, { w: 24, t: 't' }, { w: 28, t: 't' }, { w: 11, t: 't' },
        { w: 10, t: 'm' }, { w: 15, t: 'm' }, { w: 15, t: 'm' }, { w: 12, t: 'm' }, { w: 14, t: 'm' }],
      head: ['رقم الفاتورة', 'التاريخ', 'العميل', 'النوع', 'الوحدة', 'الكمية', 'وزن الوحدة (كجم)', 'إجمالي الوزن (كجم)', 'سعر الكيلو', 'القيمة'],
      rows: lRows,
      totals: ['الإجمالي', '', '', '', '', '', '', lKg, '', lVal]
    });

    /* 4) المخزون */
    var sRows = [], rOp = 0, rIn = 0, rSold = 0, rLeft = 0, rValS = 0, rValK = 0;
    S.items.forEach(function (it) {
      var sl = itemSales(it), op = itemOpening(it), inn = itemIncoming(it), stk = itemStock(it);
      var kv = r2(stk * r2(it.cost || 0));
      rOp = r2(rOp + op); rIn = r2(rIn + inn);
      rSold = r2(rSold + sl.qty); rLeft = r2(rLeft + stk); rValS = r2(rValS + sl.value); rValK = r2(rValK + kv);
      sRows.push([it.name, it.cat || '', op, inn, sl.qty, stk, sl.value, r2(it.sale), r2(it.cost), kv]);
    });
    sheets.push({
      name: 'المخزون', title: co + ' — المخزون', tab: 'FF16324E',
      cols: [{ w: 28, t: 't' }, { w: 15, t: 't' }, { w: 12, t: 'm' }, { w: 12, t: 'm' }, { w: 14, t: 'm' }, { w: 12, t: 'm' },
        { w: 15, t: 'm' }, { w: 12, t: 'm' }, { w: 12, t: 'm' }, { w: 15, t: 'm' }],
      head: ['النوع', 'اسم الصنف', 'أول المدة', 'الوارد', 'المبيعات (كجم)', 'المخزون', 'قيمة المبيعات', 'سعر البيع', 'سعر التكلفة', 'قيمة المخزون'],
      rows: sRows,
      totals: ['الإجمالي', '', rOp, rIn, rSold, rLeft, rValS, '', '', rValK]
    });

    /* 5) العملاء */
    var cRows = [], cN = 0, cT = 0, cR = 0;
    S.customers.forEach(function (c) {
      var n = 0, tot = 0, rem = 0;
      invs.forEach(function (inv) {
        var mine = (inv.customerId && inv.customerId === c.id) || (!inv.customerId && inv.cName === c.name);
        if (!mine) return;
        var t = invTotals(inv);
        n++; tot = r2(tot + t.total); rem = r2(rem + t.rem);
      });
      cN += n; cT = r2(cT + tot); cR = r2(cR + rem);
      cRows.push([c.name || '', c.phone || '', c.area || '', n, tot, rem]);
    });
    sheets.push({
      name: 'العملاء', title: co + ' — العملاء', tab: 'FF16324E',
      cols: [{ w: 28, t: 't' }, { w: 16, t: 't' }, { w: 17, t: 't' }, { w: 12, t: 'i' }, { w: 15, t: 'm' }, { w: 15, t: 'm' }],
      head: ['العميل', 'التليفون', 'المنطقة', 'عدد الفواتير', 'إجمالي المبيعات', 'المتبقي عليه'],
      rows: cRows,
      totals: ['الإجمالي', '', '', cN, cT, cR]
    });

    return sheets;
  }
  function exportExcel() {
    if (!window.SheetGen) { toast('مش عارف أجهّز Excel — جرّب تاني'); return; }
    toast('بجهّز ملف Excel…');
    setTimeout(function () {
      try {
        var bytes = window.SheetGen.build({ sheets: xlSheets() });
        var blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        var co = (S.settings && S.settings.bizName) || 'شركة النور';
        shareOrDownload(blob, 'Nour-Excel-' + todayStr() + '.xlsx', 'تصدير Excel — ' + co);
      } catch (e) {
        toast('مش عارف أجهّز Excel — جرّب تاني');
      }
    }, 80);
  }

  /* ---------- sharing ---------- */
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function shareOrDownload(blob, name, title) {
    var file = null;
    try { file = new File([blob], name, { type: blob.type || 'application/octet-stream' }); } catch (e) { }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: title }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        download(blob, name);
      });
    } else download(blob, name);
  }
  function waPhone(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.indexOf('20') === 0 && d.length >= 12) return d;
    if (d.charAt(0) === '0' && d.length === 11) return '20' + d.slice(1);
    if (d.length === 10) return '20' + d;
    return d;
  }
  window.BeboWaPhone = waPhone;

  function buildPdf(id) {
    var inv = findInv(id);
    if (!inv) return Promise.reject(new Error('no invoice'));
    var doc = invDocModel(inv);
    if (window.BeboQuote) return window.BeboQuote.buildInvoice(doc, S.settings, 'pdf');
    return window.BeboPDF.build(inv, S.settings);
  }
  function doPdf(id) {
    toast('بجهّز الـPDF…');
    buildPdf(id).then(function (r) {
      shareOrDownload(r.blob, r.name, 'فاتورة شركة النور رقم ' + findInv(id).no);
    }).catch(function (e) { console.error(e); toast('مش عارف أعمل PDF — جرب تاني'); });
  }
  function buildImg(id) {
    var inv = findInv(id);
    if (!inv) return Promise.reject(new Error('no invoice'));
    var doc = invDocModel(inv);
    if (window.BeboQuote && window.BeboQuote.buildInvoice) return window.BeboQuote.buildInvoice(doc, S.settings, 'png');
    return Promise.reject(new Error('no png'));
  }
  /* يبعت الفاتورة على واتساب كـPDF أو كصورة — نفس الطريقة */
  function whyFail(e) {
    var m = String((e && (e.message || e.name)) || '');
    if (!m) return '';
    if (/tainted|SecurityError/i.test(m)) return ' (الصورة اتقفلت أمان)';
    if (/quota|memory|allocation/i.test(m)) return ' (الذاكرة قليلة)';
    if (/html2canvas|canvas/i.test(m)) return ' (الرسم فشل)';
    if (/pdf|jsPDF/i.test(m)) return ' (ملف PDF فشل)';
    return '';
  }
  function doSend(id, kind) {
    var inv = findInv(id);
    var isPng = kind === 'png';
    toast(isPng ? 'بجهّز الصورة…' : 'بجهّز الـPDF…');
    (isPng ? buildImg(id) : buildPdf(id)).then(function (r) {
      var t = invTotals(inv);
      var msg = 'فاتورة شركة النور رقم ' + inv.no + ' — ' + fmt(t.total) + ' ج.م';
      var file = null;
      try { file = new File([r.blob], r.name, { type: isPng ? 'image/png' : 'application/pdf' }); } catch (e) { }
      var fallback = function () {
        download(r.blob, r.name);
        playSfx();
        var ph = waPhone(inv.cPhone);
        setTimeout(function () { window.open('https://wa.me/' + (ph || '') + '?text=' + encodeURIComponent(msg), '_blank'); }, 700);
      };
      if (nativeWa(r, isPng ? 'image/png' : 'application/pdf', 'اختار العميل من واتساب وابعت')) return;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: r.name, text: msg })
          .then(function () { playSfx(); })
          .catch(function (err) {
            if (err && err.name === 'AbortError') return;
            fallback();
          });
      } else fallback();
    }).catch(function (e) { console.error(e); toast((isPng ? 'مش عارف أعمل الصورة' : 'مش عارف أعمل PDF') + whyFail(e) + ' — جرب تاني'); });
  }
  /* حفظ صورة الفاتورة في الموبايل من غير ما يفتح الإرسال */
  function doSaveImg(id) {
    toast('بجهّز الصورة…');
    buildImg(id).then(function (r) { download(r.blob, r.name); playSfx(); toast('الصورة اتحفظت'); })
      .catch(function (e) { console.error(e); toast('مش عارف أطلع الصورة — جرب تاني'); });
  }
  function doImg(id) { doSend(id, 'png'); }
  function doWa(id) { doSend(id, 'pdf'); }
  /* ---------- إرسال الفاتورة: بنجهّز الملفات قبل الضغط ----------
     المتصفح بيرفض المشاركة لو الوقت عدّى من الضغط (المشاركة لازم تحصل في نفس اللحظة)،
     فبنبني الصورة والـPDF أول ما شاشة الفاتورة تفتح، وزرار «إرسال» بيشاركهم على طول. */
  var sendCache = {};
  function invSig(inv) {
    if (!inv) return '';
    var t = invTotals(inv);
    return String(inv.no) + '|' + fmt(t.total) + '|' + ((inv.lines || []).length);
  }
  function prebuildInv(id) {
    var inv = findInv(id);
    if (!inv) return;
    var sig = invSig(inv);
    var c = sendCache[id];
    if (c && c.sig === sig && c.png && c.pdf) return;
    if (c && c.busy && c.sig === sig) return;
    sendCache[id] = { sig: sig, busy: true };
    buildImg(id).then(function (a) { return buildPdf(id).then(function (b) { return [a, b]; }); })
      .then(function (rs) { sendCache[id] = { sig: sig, png: rs[0], pdf: rs[1] }; })
      .catch(function (e) { console.error(e); sendCache[id] = null; });
  }
  /* الملفات اتحفظت في الموبايل + نفتح واتساب العميل — لما المشاركة نفسها مش متاحة */
  /* متصفح جوه تطبيق (واتساب/فيسبوك) مش بيدعم مشاركة الملفات */
  function inAppBrowser() {
    var ua = navigator.userAgent || '';
    return /WhatsApp|FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|MicroMessenger/i.test(ua);
  }
  function saveBothAndOpen(inv, png, pdf) {
    /* الصورة الأول وبعدها الـPDF — كروم بيمنع تنزيلين ورا بعض في نفس اللحظة */
    download(png.blob, png.name);
    setTimeout(function () { download(pdf.blob, pdf.name); }, 1400);
    playSfx();
    toast(inAppBrowser()
      ? 'مشاركة الملفات مش شغالة جوه متصفح واتساب — الصورة والـPDF اتحفظوا في التنزيلات. افتح الأبلكيشن من كروم أو من الأيقونة على الشاشة'
      : 'الصورة والـPDF اتحفظوا في التنزيلات — ارفقهم في واتساب');
    var ph = waPhone(inv.cPhone);
    setTimeout(function () { window.open('https://wa.me/' + (ph || '') + '?text=' + encodeURIComponent(shareMsg(inv)), '_blank'); }, 900);
  }
  function shareMsg(inv) {
    var t = invTotals(inv);
    return 'فاتورة شركة النور رقم ' + inv.no + ' — ' + fmt(t.total) + ' ج.م';
  }
  function sharePair(inv, png, pdf) {
    var msg = shareMsg(inv);
    var f1 = null, f2 = null;
    try { f1 = new File([png.blob], png.name, { type: 'image/png' }); f2 = new File([pdf.blob], pdf.name, { type: 'application/pdf' }); } catch (e) { }
    var canTwo = !!(f1 && f2 && navigator.canShare && navigator.canShare({ files: [f1, f2] }));
    var canOne = !!(f1 && navigator.canShare && navigator.canShare({ files: [f1] }));
    if (canTwo) {
      navigator.share({ files: [f1, f2], title: png.name, text: msg }).then(function () { playSfx(); })
        .catch(function (err) {
          if (err && err.name === 'AbortError') return;
          if (canOne) {
            navigator.share({ files: [f1], title: png.name, text: msg }).then(function () { playSfx(); toast('الصورة اتبعتت — الـPDF اتحفظ في التنزيلات'); download(pdf.blob, pdf.name); })
              .catch(function (e2) { if (e2 && e2.name === 'AbortError') return; saveBothAndOpen(inv, png, pdf); });
            return;
          }
          saveBothAndOpen(inv, png, pdf);
        });
      return;
    }
    if (canOne) {
      navigator.share({ files: [f1], title: png.name, text: msg }).then(function () { playSfx(); toast('الصورة اتبعتت — الـPDF اتحفظ في التنزيلات'); download(pdf.blob, pdf.name); })
        .catch(function (err) { if (err && err.name === 'AbortError') return; saveBothAndOpen(inv, png, pdf); });
      return;
    }
    saveBothAndOpen(inv, png, pdf);
  }
  /* في الابلكيشن: بنفتح شيت واتساب على طول بالملف بدل الحفظ */
  function nativeWa(r, mime, msg) {
    if (!r || !r.blob || !window.NourShare) return false;
    try {
      window.NourShare(r.blob, r.name, mime, 'com.whatsapp.w4b,com.whatsapp').then(function () { playSfx(); })
        .catch(function () { download(r.blob, r.name); toast('الملف اتحفظ في التنزيلات'); });
      if (msg) toast(msg);
      return true;
    } catch (e) { return false; }
  }
  /* ملف واحد بس (صورة أو PDF) — من الكاش لو جاهز، عشان المشاركة تحصل في نفس لحظة الضغط */
  function shareOne(id, kind) {
    var inv = findInv(id);
    if (!inv) return;
    var c = sendCache[id];
    var use = function (r) {
      var isPng = kind === 'png';
      var f = null;
      try { f = new File([r.blob], r.name, { type: isPng ? 'image/png' : 'application/pdf' }); } catch (e) { }
      var save = function () { download(r.blob, r.name); playSfx(); toast(isPng ? 'الصورة اتحفظت' : 'الـPDF اتحفظ'); };
      if (nativeWa(r, isPng ? 'image/png' : 'application/pdf', 'اختار العميل من واتساب وابعت')) return;
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], title: r.name, text: shareMsg(inv) }).then(function () { playSfx(); })
          .catch(function (err) { if (err && err.name === 'AbortError') return; save(); });
        return;
      }
      save();
    };
    if (c && c.sig === invSig(inv) && ((kind === 'png' && c.png) || (kind === 'pdf' && c.pdf))) {
      use(kind === 'png' ? c.png : c.pdf);
      return;
    }
    toast(kind === 'png' ? 'بجهّز الصورة…' : 'بجهّز الـPDF…');
    (kind === 'png' ? buildImg(id) : buildPdf(id)).then(use)
      .catch(function (e) { console.error(e); toast('مش عارف أطلع الملف — جرب تاني'); });
  }
  /* تنزيل الصورة والـPDF الاتنين على الموبايل */
  function downloadBoth(id) {
    var inv = findInv(id);
    if (!inv) return;
    var go = function (png, pdf) {
      download(png.blob, png.name);
      setTimeout(function () { download(pdf.blob, pdf.name); }, 1500);
      playSfx();
      toast('الصورة والـPDF اتحفظوا في التنزيلات');
    };
    var c = sendCache[id];
    if (c && c.png && c.pdf && c.sig === invSig(inv)) { go(c.png, c.pdf); return; }
    toast('بجهّز الملفين…');
    buildImg(id).then(function (a) { return buildPdf(id).then(function (b) { return [a, b]; }); })
      .then(function (rs) { sendCache[id] = { sig: invSig(inv), png: rs[0], pdf: rs[1] }; go(rs[0], rs[1]); })
      .catch(function (e) { console.error(e); toast('مش عارف أجهّز الملفات' + whyFail(e) + ' — جرب تاني'); });
  }
  function doBoth(id) {
    var inv = findInv(id);
    if (!inv) return;
    var c = sendCache[id];
    if (c && c.png && c.pdf && c.sig === invSig(inv)) { sharePair(inv, c.png, c.pdf); return; }
    toast('بجهّز الصورة والـPDF…');
    /* ورا بعض — الاتنين بيستخدموا نفس مكان الرسم */
    buildImg(id).then(function (a) { return buildPdf(id).then(function (b) { return [a, b]; }); }).then(function (rs) {
      sendCache[id] = { sig: invSig(inv), png: rs[0], pdf: rs[1] };
      sharePair(inv, rs[0], rs[1]);
    }).catch(function (e) { console.error(e); toast('مش عارف أجهّز الملفات' + whyFail(e) + ' — جرب تاني'); });
  }

  /* ---------- delegation (installed once) ---------- */
  var delegationOn = false;
  function installDelegation() {
    if (delegationOn) return; delegationOn = true;
    var view = document.body;
    view.addEventListener('change', function (e) {
      if (!invSheetOpen || !draft) return;
      if (e.target && e.target.id === 'fVat') { if (draft) { draft.vat = !!e.target.checked; saveDraft(); syncTotals(); } return; }
      var usel = e.target.closest('[data-unit]');
      if (usel && draft) {
        var ul = draft.lines[+usel.getAttribute('data-unit')];
        if (ul) {
          ul.unit = usel.value;
          var uw = unitKg(ul.itemId ? findItem(ul.itemId) : null, ul.unit);
          if (uw != null) { ul.qty = uw; saveDraft(); maybeGrowLines(); redrawForm(); return; }
          saveDraft();
        }
        return;
      }
      var sel = e.target.closest('[data-item]'); if (!sel || !draft) return;
      var i = +sel.getAttribute('data-item'), val = sel.value;
      var l = draft.lines[i]; if (!l) return;
      if (!val) { l.itemId = ''; l.name = ''; l.unit = ''; }
      else {
        var it = findItem(val);
        l.itemId = val;
        if (it) {
          var iu = itemUnits(it);
          l.name = it.name; l.unit = iu[0] ? iu[0].name : (it.unit || '');
          if (!l.price) l.price = it.sale || '';
          if (iu[0] && iu[0].kg != null) l.qty = iu[0].kg;
        }
      }
      saveDraft(); redrawForm();
    }, true);

    view.addEventListener('input', function (e) {
      if (!invSheetOpen || !draft) return;
      var el = e.target, d = draft;
      if (el.hasAttribute('data-qty')) { d.lines[+el.getAttribute('data-qty')].qty = el.value; saveDraft(); syncTotals(); }
      else if (el.hasAttribute('data-price')) { d.lines[+el.getAttribute('data-price')].price = el.value; saveDraft(); syncTotals();
        var ln = el.closest ? el.closest('.line') : null; if (ln && r2(el.value) > 0) ln.classList.remove('bad'); }
      else if (el.hasAttribute('data-name')) { d.lines[+el.getAttribute('data-name')].name = el.value; saveDraft(); }
      else if (el.id === 'fDisc') { d.discount = el.value; saveDraft(); syncTotals(); }
      else if (el.id === 'fShip') { d.shipping = el.value; saveDraft(); syncTotals(); }
      else if (el.id === 'paidInp') { d.paid = el.value; saveDraft(); syncTotals(); }
      else if (el.id === 'fVat') { d.vat = !!el.checked; saveDraft(); syncTotals(); }
      else if (el.id === 'fNote') { d.note = el.value; saveDraft(); }
    });

    view.addEventListener('click', function (e) {
      if (!invSheetOpen || !draft) return;
      var lu = e.target.closest('[data-lunit]');
      if (lu) { invoiceLineUnit(+lu.getAttribute('data-lunit')); return; }
      var upk = e.target.closest('[data-upick]');
      if (upk) { unitPickerSheet(+upk.getAttribute('data-upick')); return; }
      var qp = e.target.closest('[data-qplus]');
      if (qp) {
        var qi = +qp.getAttribute('data-qplus'), li = draft.lines[qi];
        if (li) { li.qty = r2(li.qty) + 1; saveDraft(); redrawForm(); }
        return;
      }
      var qm = e.target.closest('[data-qminus]');
      if (qm) {
        var qj = +qm.getAttribute('data-qminus'), lj = draft.lines[qj];
        if (lj) { lj.qty = Math.max(1, r2(lj.qty) - 1); saveDraft(); redrawForm(); }
        return;
      }
      var rm = e.target.closest('[data-rm]'); if (!rm) return;
      var i = +rm.getAttribute('data-rm');
      draft.lines.splice(i, 1);
      saveDraft(); redrawForm();
    });
  }

  window.BeboApp = {
    openSheet: openSheet, closeSheet: closeSheet, toast: toast, save: save, render: render,
    state: function () { return S; }, uid: uid, findCust: findCust
  };
  window.__bebotoast = toast;

  /* ---------- init ---------- */
  if (!SHOW_PAID_BADGE) document.documentElement.classList.add('no-paid-badge');

  function resumeTarget() {
    var u = readUI();
    if (!u) return null;
    if (u.dataTab === 'customers' || u.dataTab === 'items') ui.dataTab = u.dataTab;
    if (u.name === 'invoice' && (!u.id || !findInv(u.id))) { u.name = 'invoices'; u.id = ''; }
    if (u.sheet && u.sheetId && !findInv(u.sheetId)) u.sheet = false;
    if (u.name === 'invoices' && !u.sheet) return null;
    return u;
  }
  function startApp() {
    installDelegation();
    cleanUrl();
    render();
    var bb = $('#barBack'); if (bb) bb.addEventListener('click', function () { barBackGo(); });
    var fb0 = $('#fabNew'); if (fb0) fb0.addEventListener('click', function () { newInvoiceFlow(); });
    var fq = $('#fabQuote'); if (fq) fq.addEventListener('click', function () { openInline('#/quote'); });
    /* لوجو النور: أي دوسة عليه ترجّع للرئيسية */
    var goHome = function () {
      try { if (popVisible()) closePop(); } catch (e0) { }
      try { if (sheetVisible()) closeSheet(); } catch (e1) { }
      closeInline();
    };
    Array.prototype.forEach.call(document.querySelectorAll('.appbar-brand, .appbar-logo, .brand, .brand-logo'), function (lg) {
      lg.style.cursor = 'pointer';
      lg.setAttribute('role', 'button');
      lg.setAttribute('tabindex', '0');
      lg.setAttribute('aria-label', 'التقارير');
      lg.addEventListener('click', function (e) { e.preventDefault(); goHome(); });
      lg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goHome(); } });
    });
    window.addEventListener('beforeunload', function () { if (draft) saveDraft(); });
  }
  var started = false;
  function bootOnce() { if (started) return; started = true; startApp(); }
  document.addEventListener('DOMContentLoaded', bootOnce);
  if (document.readyState !== 'loading') bootOnce();
})();
