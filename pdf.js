/* ===== شركة النور — توليد PDF الفاتورة (A4، متعدد الصفحات) ===== */
(function () {
  'use strict';
  var B = window.Bebo;

  var LOGO = '<img src="data:image/png;base64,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" alt="">';

  var CSS = '' +
    '#pdfHost{position:fixed;left:-12000px;top:0;width:794px;z-index:-1}' +
    '.pdf-meas{font-family:Cairo,"Noto Kufi Arabic",Tahoma,sans-serif;direction:rtl;color:#12202E;background:#fff}' +
    '.pdf-meas.w794{width:794px}' +
    '.pdf-meas.w738{width:738px}' +
    '.pdf-page{width:794px;height:1123px;overflow:hidden;background:#fff;color:#12202E;' +
    'font-family:Cairo,"Noto Kufi Arabic",Tahoma,sans-serif;direction:rtl;display:flex;flex-direction:column;position:relative}' +

    /* ---- header ---- */
    '.pg-head{background:#14304F;color:#fff;padding:22px 30px 16px;display:flex;flex-direction:column;align-items:stretch;position:relative}' +
    '.pg-head-row{display:flex;align-items:center;justify-content:space-between;gap:20px}' +
    '.pg-legal-strip{margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,.26);display:flex;align-items:center;flex-wrap:wrap;gap:9px;font-size:11.5px;color:rgba(255,255,255,.93);font-weight:600}' +
    '.pg-legal-strip .num{color:#fff;font-weight:800}' +
    '.pg-legal-strip .ph{margin-right:auto;display:inline-flex;align-items:center;gap:5px;padding:3px 11px;border-radius:999px;background:rgba(255,255,255,.12)}' +
    '.pg-legal-strip .ldot{color:rgba(255,255,255,.5);font-size:13px}' +
    '.pg-legal-strip .lname{font-weight:700;color:rgba(255,255,255,.92)}' +
    '.pg-head:after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:#C9A227}' +
    '.pg-brand{display:flex;align-items:center;gap:16px;flex:1 1 auto;min-width:0}' +
    '.pg-logo{width:54px;height:54px;flex:0 0 auto}' +
    '.pg-logo img,.slogo img{width:100%;height:100%;object-fit:contain;display:block}' +
    '.pg-btxt{flex:1 1 auto;min-width:0;padding-right:2px}' +
    '.pg-name{font-size:23px;font-weight:700;line-height:1.28;white-space:normal;max-width:430px}' +
    '.pg-tag{font-size:12px;color:rgba(255,255,255,.8);margin-top:4px;white-space:nowrap}' +
    '.pg-legal{font-size:9px;color:rgba(255,255,255,.55);margin-top:4px;white-space:nowrap;letter-spacing:.3px}' +
    '.pg-meta{text-align:left;min-width:200px;flex:0 0 auto;padding-left:2px}' +
    '.pg-kicker{font-size:12px;font-weight:600;color:rgba(255,255,255,.78)}' +
    '.pg-no{font-size:25px;font-weight:700;margin-top:3px;font-variant-numeric:tabular-nums;direction:ltr;text-align:left}' +
    '.pg-date{font-size:12.5px;color:rgba(255,255,255,.9);margin-top:5px}' +
    '.pg-chip{display:inline-block;margin-top:9px;font-size:11.5px;font-weight:700;padding:4px 12px;border-radius:999px;color:#fff}' +
    '.pg-chip.ok{background:#1E7B4F}.pg-chip.part{background:#B9871F}.pg-chip.no{background:#B23A32}' +

    /* slim header for pages 2+ */
    '.pg-slim{background:#14304F;color:#fff;padding:14px 30px 13px;display:flex;align-items:center;justify-content:space-between;position:relative}' +
    '.pg-slim:after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:#C9A227}' +
    '.pg-slim .s1{display:flex;align-items:center;gap:12px;font-size:15px;font-weight:700;flex:0 0 auto}' +
    '.pg-slim .slogo{width:30px;height:30px;flex:0 0 auto}' +
    '.pg-slim .s2{font-size:12px;color:rgba(255,255,255,.85);font-variant-numeric:tabular-nums}' +

    /* ---- body ---- */
    '.pg-body{padding:22px 30px 4px;flex:1 1 auto;display:flex;flex-direction:column;min-height:0}' +
    '.p-cust{border:1px solid #E3E9F0;border-right:4px solid #14304F;border-radius:8px;padding:13px 16px;background:#F7F9FC;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:18px}' +
    '.p-cust-l2{text-align:left;font-size:12.5px;color:#4A5A63;line-height:1.7}' +
    '.p-cust-l2 b{display:block;font-size:11px;color:#1C3A5A;font-weight:700;margin-bottom:3px}' +
    '.p-cust-h{font-size:11.5px;color:#14304F}' +
    '.p-cust-n{font-size:19px;font-weight:700;margin-top:3px;color:#0F2A44}' +
    '.p-cust-l{font-size:12.5px;color:#4A5A63;margin-top:4px}' +

    /* table */
    '.p-thead{display:flex;align-items:center;background:#EDF2F8;color:#0F2A44;font-size:12px;font-weight:700;' +
    'border-bottom:1.5px solid #14304F;border-radius:7px 7px 0 0}' +
    '.p-trow{display:flex;align-items:center;font-size:13px;border-bottom:1px solid #E9EEF3;page-break-inside:avoid}' +
    '.p-trow.alt{background:#FAFBFD}' +
    '.p-thead>div,.p-trow>div{padding:10px 7px}' +
    '.c1{width:34px;flex:0 0 auto;text-align:center}' +
    '.c2{flex:1 1 auto;min-width:0;padding-right:10px!important}' +
    '.c3{width:124px;flex:0 0 auto;text-align:center;white-space:nowrap}' +
    '.c4{width:68px;flex:0 0 auto;text-align:center}' +
    '.c5{width:92px;flex:0 0 auto;text-align:center}' +
    '.c6{width:106px;flex:0 0 auto;text-align:center}' +
    '.p-trow .nm{font-weight:600;line-height:1.35}' +
    '.p-trow .b{font-weight:700;color:#0F2A44}' +
    '.p-trow.p-sum{background:#E9EFF6;border-top:2px solid #0F2A44;border-bottom:2px solid #0F2A44;font-weight:800;color:#0F2A44}' +
    '.p-trow.p-sum .lbl{padding-right:10px;font-size:13.5px}' +

    /* bottom: tafqeet + notes + totals */
    '.p-bottom-row{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-top:18px}' +
    '.p-left{flex:1 1 auto;min-width:0}' +
    '.p-taf{background:#FFF9E6;border:1px solid #F0E2B4;border-radius:8px;padding:10px 13px;font-size:12.5px;color:#6B5300;line-height:1.6}' +
    '.p-taf b{display:block;font-size:11.5px;color:#8A6D1F;font-weight:700;margin-bottom:3px}' +
    '.p-note{margin-top:12px;font-size:12.5px;color:#4A5A63;line-height:1.6}' +
    '.p-note b{color:#0F2A44}' +
    '.p-sign{margin-top:26px;display:flex;align-items:flex-end;gap:10px;font-size:11.5px;color:#14304F}' +
    '.p-sign i{display:block;flex:1 1 auto;border-bottom:1px dotted #9FB0BE;height:14px}' +
    '.p-tot{width:330px;flex:0 0 auto;border:1px solid #E3E9F0;border-radius:10px;overflow:hidden;background:#fff}' +
    '.p-tot-h{background:#14304F;color:#fff;font-size:12.5px;font-weight:700;padding:9px 14px}' +
    '.p-tot-b{padding:6px 14px 10px}' +
    '.p-tr{display:flex;justify-content:space-between;align-items:center;font-size:13px;padding:5px 0;color:#31414F}' +
    '.p-tr span:first-child{color:#5A6B78}' +
    '.p-tr.grand{font-size:18px;font-weight:700;color:#0F2A44;border-top:1.5px solid #14304F;margin-top:7px;padding-top:9px}' +
    '.p-tr.grand span:first-child{color:#0F2A44;font-weight:700}' +
    '.p-tr.paid{font-size:13px;padding-top:8px;border-top:1px solid #EDF1F5;margin-top:7px}' +
    '.p-tr.rem{font-weight:700;color:#B23A32}' +
    '.p-tr.rem span:first-child{color:#B23A32;font-weight:700}' +
    '.p-tr.rem.done{color:#1E7B4F}.p-tr.rem.done span:first-child{color:#1E7B4F}' +

    /* footer */
    '.pg-foot{margin-top:auto;border-top:1px solid #E3E9F0;padding:11px 30px 13px;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#14304F}' +
    '.pg-foot .fr{display:flex;flex-direction:column;gap:2px}' +
    '.pg-foot .fb{color:#0F2A44;font-weight:700;font-size:11.5px}' +
    '.pg-foot .fl2{font-size:10px;color:#5A6B7C}' +
    '.pg-foot .fl3{font-size:10px;color:#14304F}' +
    '.pg-foot .fl{font-variant-numeric:tabular-nums}' +
    '.num{font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;display:inline-block}';

  var styleInjected = false;
  function injectStyle() {
    if (styleInjected) return;
    var s = document.createElement('style');
    s.textContent = CSS;
    document.head.appendChild(s);
    styleInjected = true;
  }

  function esc(s) { return B.esc(s); }
  function n(v) { return '<span class="num">' + B.fmt(v) + '</span>'; }

  /* ---------- pieces ---------- */
  function statusOf(t) {
    if (t.rem <= 0) return { cls: 'ok', txt: 'مدفوعة' };
    if (t.paid > 0) return { cls: 'part', txt: 'مدفوعة جزئيًا' };
    return { cls: 'no', txt: 'غير مدفوعة' };
  }

  function legalStrip(st) {
    var bits = [];
    if (st.bizCR) bits.push('س.ت <span class="num">' + esc(st.bizCR) + '</span>');
    if (st.bizTax) bits.push('س.ض <span class="num">' + esc(st.bizTax) + '</span>');
    var addr = st.bizAddrLegal || st.bizAddr || '';
    if (addr) bits.push(esc(addr));
    var ph = st.bizPhone2 || st.bizPhone || '';
    var phHtml = ph ? '<span class="ph">موبايل <b class="num">' + esc(ph) + '</b></span>' : '';
    if (!bits.length && !phHtml) return '';
    return '<div class="pg-legal-strip">' + bits.join('<span class="ldot">·</span>') + phHtml + '</div>';
  }

  function headHtml(inv, st) {
    var t = B.invTotals(inv), s = statusOf(t);
    return '<div class="pg-head">' +
      '<div class="pg-head-row">' +
      '<div class="pg-brand"><div class="pg-logo">' + LOGO + '</div>' +
      '<div class="pg-btxt"><div class="pg-name">' + esc(st.bizLegal || st.bizName || 'شركة النور') + '</div>' +
      (st.bizLegalEn ? '<div class="pg-legal">' + esc(st.bizLegalEn) + '</div>' : '') + '</div></div>' +
      '<div class="pg-meta"><div class="pg-kicker">فاتورة</div>' +
      '<div class="pg-no">#' + esc(String(inv.no || '')) + '</div>' +
      '<div class="pg-date">' + esc(B.dmy(inv.date)) + '</div>' +
      '<div class="pg-chip ' + s.cls + '">' + s.txt + '</div></div>' +
      '</div>' + legalStrip(st) +
      '</div>';
  }

  function slimHeadHtml(inv, st) {
    return '<div class="pg-slim">' +
      '<div class="s1"><div class="slogo">' + LOGO + '</div><span>' + esc(st.bizName || 'شركة النور') + '</span></div>' +
      '<div class="s2">فاتورة رقم <span class="num">' + esc(String(inv.no || '')) + '</span> · ' + esc(B.dmy(inv.date)) + ' · تابع</div>' +
      '</div>';
  }

  function custHtml(inv, st) {
    var c = [];
    if (inv.cPhone) c.push('<span class="num">' + esc(B.showPhone ? B.showPhone(inv.cPhone) : inv.cPhone) + '</span>');
    if (inv.cArea) c.push(esc(inv.cArea));
    var nm = String(inv.cName || '').trim();
    var right = '<div><div class="p-cust-h">فاتورة إلى</div>' +
      (nm ? '<div class="p-cust-n">' + esc(nm) + '</div>' : '') + '</div>';
    var left = c.length
      ? '<div class="p-cust-l2"><b>بيانات العميل</b>' + c.join('<br>') + '</div>'
      : '<div class="p-cust-l2"><b>بيانات العميل</b>—</div>';
    return '<div class="p-cust">' + right + left + '</div>';
  }

  function theadHtml() {
    return '<div class="p-thead"><div class="c1">#</div><div class="c2">الصنف</div>' +
      '<div class="c3">الوحدة</div><div class="c4">الكمية</div>' +
      '<div class="c5">السعر/كجم</div><div class="c6">الإجمالي</div></div>';
  }

  function lineKgP(l) {
    if (!l || l.kg == null || l.kg === '') return 1;
    var k = B.r2(l.kg);
    return k > 0 ? k : 1;
  }
  function lineAmtP(l) { return B.r2(B.r2(l.qty) * lineKgP(l) * B.r2(l.price)); }

  function rowHtml(l, i) {
    var kg = lineKgP(l);
    var unitTxt = (l.unit || '') + (kg > 1 ? ' · ' + B.fmt(kg) + ' كجم' : '');
    return '<div class="p-trow' + (i % 2 ? ' alt' : '') + '">' +
      '<div class="c1 num">' + (i + 1) + '</div>' +
      '<div class="c2 nm">' + esc(l.name || '') + '</div>' +
      '<div class="c3">' + esc(unitTxt) + '</div>' +
      '<div class="c4 num">' + B.fmt(l.qty) + '</div>' +
      '<div class="c5 num">' + B.fmt(l.price) + '</div>' +
      '<div class="c6 num b">' + B.fmt(lineAmtP(l)) + '</div></div>';
  }

  function bottomHtml(inv, st) {
    var t = B.invTotals(inv);
    var tot = '<div class="p-tot"><div class="p-tot-h">ملخص الحساب</div><div class="p-tot-b">' +
      '<div class="p-tr"><span>الإجمالي الفرعي</span>' + n(t.sub) + '</div>' +
      (t.disc ? '<div class="p-tr"><span>الخصم</span><span class="num">- ' + B.fmt(t.disc) + '</span></div>' : '') +
      (t.vatOn ? '<div class="p-tr"><span>ضريبة القيمة المضافة ' + Math.round(t.rate * 100) + '٪</span>' + n(t.vat) + '</div>' : '') +
      (t.ship ? '<div class="p-tr"><span>الشحن / النقل</span>' + n(t.ship) + '</div>' : '') +
      '<div class="p-tr grand"><span>الإجمالي</span><span class="num">' + B.fmt(t.total) + ' ج.م</span></div>' +
      '<div class="p-tr paid"><span>المدفوع</span><span class="num">' + B.fmt(t.paid) + ' ج.م</span></div>' +
      '<div class="p-tr rem' + (t.rem <= 0 ? ' done' : '') + '"><span>' + (t.rem <= 0 ? 'الحالة' : 'المتبقي') + '</span>' +
      '<span class="num">' + (t.rem <= 0 ? 'مدفوعة بالكامل' : B.fmt(t.rem) + ' ج.م') + '</span></div>' +
      '</div></div>';

    var left = '<div class="p-left">' +
      '<div class="p-taf"><b>المبلغ بالحروف</b>' + esc(B.tafqeet(t.total)) + '</div>' +
      (inv.note ? '<div class="p-note"><b>ملاحظات:</b> ' + esc(inv.note) + '</div>' : '') +
      '<div class="p-sign"><span>توقيع المستلم</span><i></i></div>' +
      '</div>';

    return left + tot;
  }

  function footHtml(st, page, total) {
    var l1 = [];
    var ph1 = st.bizPhone2 || st.bizPhone || '';
    if (ph1) l1.push('<span class="num">' + esc(ph1) + '</span>');
    var addr = st.bizAddrLegal || st.bizAddr || '';
    if (addr) l1.push(esc(addr));
    return '<div class="pg-foot">' +
      '<div class="fr">' + (l1.length ? '<span>' + l1.join(' · ') + '</span>' : '') + '</div>' +
      '<div class="fl">صفحة ' + page + ' من ' + total + '</div>' +
      '</div>';
  }

  /* ---------- layout ---------- */
  var H = 1123, W = 794, PAD_TOP = 22, GAP_FOOT = 14, GAP_TOTALS = 16;

  function heightOf(el) {
    if (!el) return 0;
    var cs = window.getComputedStyle(el);
    return el.getBoundingClientRect().height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
  }

  function paginate(inv, st, host) {
    host.innerHTML =
      '<div class="pdf-meas w794" id="measA"></div>' +
      '<div class="pdf-meas w738" id="measB"></div>';
    var A = document.getElementById('measA'), C = document.getElementById('measB');
    A.innerHTML = '<div id="mHeadFull">' + headHtml(inv, st) + '</div>' +
      '<div id="mHeadSlim">' + slimHeadHtml(inv, st) + '</div>' +
      '<div id="mFoot">' + footHtml(st, 1, 1) + '</div>';
    var lines = inv.lines || [];
    C.innerHTML = '<div id="mCust">' + custHtml(inv, st) + '</div>' +
      '<div id="mThead">' + theadHtml() + '</div>' +
      '<div id="mRows">' + lines.map(function (l, i) { return '<div class="mrow">' + rowHtml(l, i) + '</div>'; }).join('') + '</div>' +
      '<div id="mBot">' + bottomHtml(inv, st) + '</div>' +
      '<div id="mTot">' + totalRowHtml(inv, st) + '</div>';

    var hHead = heightOf(A.querySelector('#mHeadFull .pg-head'));
    var hSlim = heightOf(A.querySelector('#mHeadSlim .pg-slim'));
    var hFoot = heightOf(A.querySelector('#mFoot .pg-foot'));
    var hCust = heightOf(C.querySelector('#mCust .p-cust'));
    var hThead = heightOf(C.querySelector('#mThead .p-thead'));
    var hBot = heightOf(C.querySelector('#mBot .p-bottom-row'));
    var hTot = heightOf(C.querySelector('#mTot .p-trow'));
    var rowH = Array.prototype.map.call(C.querySelectorAll('#mRows .mrow'), function (e) {
      return heightOf(e.querySelector('.p-trow'));
    });

    var avail1 = H - hHead - hFoot - PAD_TOP - GAP_FOOT;
    var availN = H - hSlim - hFoot - PAD_TOP - GAP_FOOT;

    var pages = [], i = 0, first = true;
    while (i < rowH.length) {
      var avail = (first ? avail1 - hCust - hThead : availN - hThead);
      var take = [], used = 0;
      while (i < rowH.length && used + rowH[i] <= avail) { used += rowH[i]; take.push(i); i++; }
      if (!take.length) { take.push(i); used += rowH[i]; i++; }
      pages.push({ rows: take, used: used, avail: avail });
      first = false;
    }
    if (!pages.length) pages.push({ rows: [], used: 0, avail: avail1 - hCust - hThead });

    var last = pages[pages.length - 1];
    if (last.avail - last.used < hBot + GAP_TOTALS + hTot) pages.push({ rows: [], used: 0, avail: availN - hThead });
    pages[pages.length - 1].totals = true;

    return { pages: pages, rowH: rowH, lines: lines };
  }

  function totalRowHtml(inv, st) {
    var t = B.invTotals(inv);
    return '<div class="p-trow p-sum">' +
      '<div class="c1"></div>' +
      '<div class="c2 lbl">الإجمالي</div>' +
      '<div class="c3"></div>' +
      '<div class="c4"></div>' +
      '<div class="c5"></div>' +
      '<div class="c6 num">' + B.fmt(t.total) + '</div>' +
      '</div>';
  }

  function pagesHtml(inv, st, plan) {
    var n = plan.pages.length;
    return plan.pages.map(function (p, idx) {
      var isFirst = idx === 0;
      var rows = p.rows.map(function (k) { return rowHtml(plan.lines[k], k); }).join('');
      return '<div class="pdf-page">' +
        (isFirst ? headHtml(inv, st) : slimHeadHtml(inv, st)) +
        '<div class="pg-body">' +
        (isFirst ? custHtml(inv, st) : '') +
        ((p.rows.length || p.totals) ? theadHtml() + '<div class="p-tbody">' + rows + (p.totals ? totalRowHtml(inv, st) : '') + '</div>' : '') +
        (p.totals ? '<div class="p-bottom-row">' + bottomHtml(inv, st) + '</div>' : '') +
        '</div>' +
        footHtml(st, idx + 1, n) +
        '</div>';
    }).join('');
  }

  function safeName(inv) {
    var base = 'فاتورة شركة النور ' + inv.no + (inv.cName ? ' - ' + inv.cName : '');
    return base.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
  }

  function render(inv, st, host) {
    var plan = paginate(inv, st, host);
    host.innerHTML = pagesHtml(inv, st, plan);
    var pageEls = Array.prototype.slice.call(host.querySelectorAll('.pdf-page'));
    var jsPDF = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
    var pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });

    return pageEls.reduce(function (chain, el, idx) {
      return chain.then(function () {
        return window.html2canvas(el, {
          scale: 3, backgroundColor: '#ffffff', useCORS: true, logging: false,
          width: W, height: H, windowWidth: W, windowHeight: H
        }).then(function (canvas) {
          if (idx > 0) pdf.addPage();
          pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297, undefined, 'FAST');
        });
      });
    }, Promise.resolve()).then(function () {
      var blob = pdf.output('blob');
      host.innerHTML = '';
      return { blob: blob, name: safeName(inv), pages: pageEls.length };
    }).catch(function (e) { host.innerHTML = ''; throw e; });
  }

  function build(inv, st) {
    injectStyle();
    return new Promise(function (resolve, reject) {
      var host = document.getElementById('pdfHost');
      if (!host) { reject(new Error('no host')); return; }
      var start = function () {
        try { render(inv, st || {}, host).then(resolve, reject); } catch (e) { reject(e); }
      };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(start, 80); });
      else setTimeout(start, 150);
    });
  }

  window.BeboPDF = { build: build };
})();
