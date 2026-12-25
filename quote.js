/* ===== بيبو — عرض سعر (صورة + PDF) ===== */
(function () {
  var W = 794, H = 1123;              /* A4 @96dpi */
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var NAVY = '#11315A', GOLD = '#BFA24C';
  /* الشعار كـdata URI عشان الرسم على الكانفس ميتبقاش tainted على file:// */
  function logoSrc() { return window.NOUR_LOGO || 'icons/logo-header.png'; }

  /* الأرقام كلها انجليزي (0123) — مفيش تحويل لأرقام عربية */
  function ad(s) {
    return String(s == null ? '' : s);
  }
  function lat(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x06F0 + 48); });
  }
  function esc(s) {
    return lat(String(s == null ? '' : s)).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function money(v) {
    var raw = String(v == null ? '' : v).replace(/[^\d.]/g, '');
    if (!raw) return '';
    var n = Number(raw);
    if (!isFinite(n) || !n) return '';
    var s = (Math.round(n * 100) / 100).toString();
    var pr = s.split('.');
    pr[0] = pr[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return ad(pr.join('.'));
  }
  function dmy(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return '';
    return ad(m[3] + '/' + m[2] + '/' + m[1]);
  }

  var CSS = ''
    + '.qs-page{width:' + W + 'px;height:' + H + 'px;background:#fff;position:relative;overflow:hidden;box-sizing:border-box;'
    + 'padding:0 40px;font-family:Cairo,"Segoe UI",Tahoma,sans-serif;color:' + NAVY + ';direction:rtl;text-align:right}'
    + '.qs-page *{box-sizing:border-box}'
    + '.qs-wm{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;opacity:.11;pointer-events:none;z-index:4}'
    + '.qs-wm img{width:96%;max-width:none;margin:0 auto;display:block}'
    + '.qs-band{position:absolute;top:0;left:0;width:50%;height:34px;background:' + NAVY + '}'
    + '.qs-band3{position:absolute;top:0;right:0;width:26%;height:6px;background:' + GOLD + ';opacity:.9}'
    + '.qs-band2{position:absolute;top:34px;left:0;right:0;height:3px;background:' + GOLD + '}'
    + '.qs-head{margin-top:62px;display:flex;align-items:center;justify-content:space-between;gap:18px}'
    + '.qs-brand{display:flex;align-items:center;gap:12px;flex:1 1 auto;min-width:0}'
    + '.qs-logo{width:76px;height:76px;border-radius:50%;flex:0 0 auto;overflow:hidden}'
    + '.qs-logo img{width:100%;height:100%;object-fit:contain;display:block}'
    + '.qs-name{font-size:19px;font-weight:800;line-height:1.45}'
    + '.qs-addr{font-size:12px;font-weight:600;margin-top:4px;color:#2A4A6E}'
    + '.qs-reg{font-size:12.5px;font-weight:700;line-height:2.05;color:#1B3A5A;flex:0 0 auto;white-space:nowrap}'
    + '.qs-rl{display:flex;align-items:center;gap:6px;justify-content:flex-start;direction:rtl}'
    + '.qs-rl svg{width:16px;height:16px;flex:0 0 auto;opacity:.85}'
    + '.qs-dot{opacity:.55;margin:0 2px}'
    + '.qs-rule{height:1.5px;background:' + GOLD + ';margin-top:22px}'
    + '.qs-date{font-size:15px;font-weight:700;margin-top:14px;text-align:left}'
    + '.qs-titlewrap{margin-top:20px;text-align:center}'
    + '.qs-title{display:inline-block;background:' + NAVY + ';color:#fff;font-size:27px;font-weight:800;'
    + 'padding:8px 46px;border-radius:7px}'
    + '.qs-hello{margin-top:26px;font-size:17px;font-weight:800}'
    + '.qs-intro{margin-top:6px;font-size:15px;font-weight:600;line-height:1.95}'
    + '.qs-tbl{margin-top:14px;width:100%;border-collapse:collapse;table-layout:fixed}'
    + '.qs-tbl th{background:' + NAVY + ';color:#fff;font-size:15.5px;font-weight:800;padding:10px 6px;'
    + 'border:1px solid ' + NAVY + ';text-align:center}'
    + '.qs-tbl td{border:1px solid #D3DAE2;font-size:15.5px;font-weight:800;padding:8px 6px;text-align:center;color:#0F2A44}'
    + '.qs-tbl tbody tr:nth-child(even){background:#F5F8FA}'
    + '.qs-tbl .qs-price{font-weight:900}'
    + '.qs-tbl .qs-tot td{background:#E9EFF6;border-top:2px solid ' + NAVY + ';font-size:19px;font-weight:900;color:#0F2A44}'
    + '.qs-tbl.qs-dense td{padding:5px 6px;font-size:14px}'
    + '.qs-tbl.qs-denser td{padding:3px 6px;font-size:13px}'
    + '.qs-note{margin-top:14px;font-size:14px;font-weight:700;color:#2A4A6E;line-height:1.8;padding:8px 12px;border-right:4px solid #BFA24C;background:#FBF8EF;border-radius:6px}'
    + '.qs-deliv{margin-top:16px;font-size:15.5px;font-weight:800}'
    + '.qs-sign{margin-top:26px;font-size:15px;font-weight:700;line-height:2.3;text-align:left}'
    + '.qs-dots{opacity:.75}'
    + '.qs-foot{position:absolute;bottom:34px;left:40px;right:40px;height:2.5px;background:' + GOLD + '}'
    + '.qs-meta{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:14px;font-size:15px;font-weight:800}'
    + '.qs-meta .qs-no{color:' + NAVY + '}'
    + '.qs-cust{margin-top:18px;border:1px solid #DCE4EC;border-right:5px solid ' + NAVY + ';border-radius:8px;background:#F7F9FC;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:16px}'
    + '.qs-cust .qc-n{font-size:17px;font-weight:800;color:#0F2A44}'
    + '.qs-cust .qc-p{font-size:14px;font-weight:700;color:#2A4A6E;direction:rtl;white-space:nowrap}'
    + '.qs-cust .qc-due{font-size:14px;font-weight:800;color:#B4571C;white-space:nowrap}'
    + '.qs-tbl .qs-sub td{background:#F2F6FA;font-size:15.5px;font-weight:800;color:#14314F}'
    + '.qs-tbl .qs-tot2 td{background:#DCE6F1;border-top:2px solid ' + NAVY + ';font-size:21px;font-weight:900;color:#0F2A44}'
    + '.qs-tbl tbody tr[data-pv]{cursor:pointer}'
    + '.qs-tbl.qs-list th{border:0;padding:13px 8px;font-size:16px}'
    + '.qs-tbl.qs-list td{border:0;border-bottom:1px solid #E7EEF5;padding:13px 8px;font-size:16px}'
    + '.qs-tbl.qs-list tbody tr:nth-child(even){background:#F8FAFC}'
    + '.qs-tbl.qs-list tbody tr.qs-empty td{border-bottom:0;height:12px}'
    + '.qs-tbl.qs-list td:nth-child(3){white-space:nowrap;font-size:15px}';

  function injectStyle() {
    if (document.getElementById('qsStyle')) return;
    var s = document.createElement('style');
    s.id = 'qsStyle'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  var IC_BRIEF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/><path d="M3 12h18"/></svg>';
  var IC_PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v3a2 2 0 0 1-2.2 2A16 16 0 0 1 5 5.2 2 2 0 0 1 7 3z"/></svg>';

  function unitOf(r) {
    if (!r) return '';
    var base = '';
    if (r.u) base = String(r.u);
    else {
      var w = String(r.w || '').trim();
      var m = w.match(/^([^\d]+?)\s+[\d]/);
      base = m ? m[1].trim() : '';
    }
    /* وزن الوحدة جنب اسمها — زي الفاتورة */
    var kgv = Number(String(r.kg == null || r.kg === '' ? '' : r.kg).replace(/[^\d.]/g, ''));
    if (base && isFinite(kgv) && kgv && kgv !== 1) base += ' ' + (Math.round(kgv * 100) / 100) + ' كجم';
    return base;
  }
  /* الكمية في الورقة: رقم بس — الوحدة ليها عمود لوحدها */
  function qtyOf(r) {
    if (!r) return '';
    var w = String(r.w || '').trim();
    var m = w.match(/[\d]+(?:\.[\d]+)?/);
    return m ? m[0] : '';
  }
  function qtyNum(r) {
    var raw = String(qtyOf(r) == null ? '' : qtyOf(r)).replace(/[^\d.]/g, '');
    var v = raw === '' ? 1 : Number(raw);
    return isFinite(v) && v > 0 ? v : 0;
  }
  function qIsList(q, mode) { return mode === 'list' || !!(q && q.list); }
  function qRowHtml(r, isList) {
    /* قائمة المنتجات: اسم الصنف (القسم) + النوع + الوحدة بس (من غير كمية ولا سعر) */
    return '<tr>' +
      '<td>' + ad(esc(r.n || '')) + '</td>' +
      '<td>' + ad(esc(r.t || '')) + '</td>' +
      '<td>' + ad(esc(unitOf(r))) + '</td>' +
      (isList ? '' : ('<td>' + ad(esc(qtyOf(r))) + '</td><td class="qs-price">' + money(qtyNum(r) > 0 ? lineAmt(r) / qtyNum(r) : r.p) + '</td>')) +
      '</tr>';
  }
  function qEmptyRow(isList) {
    return '<tr class="qs-empty">' + (isList ? '<td></td><td></td><td></td>' : '<td></td><td></td><td></td><td></td><td></td>') + '</tr>';
  }
  function qThead(isList) {
    return isList
      ? '<thead><tr><th style="width:41%">اسم الصنف</th><th style="width:23%">النوع</th><th style="width:36%">الوحدة</th></tr></thead>'
      : '<thead><tr><th style="width:34%">اسم الصنف</th><th style="width:14%">النوع</th><th style="width:18%">الوحدة</th><th style="width:14%">الكمية</th><th style="width:20%">السعر</th></tr></thead>';
  }
  /* وزن الوحدة اللي بيتضرب في الكمية — لو الكمية نفسها مكتوبة بالكيلو مش بنضرب تاني */
  function qKgMul(r) {
    var w = String((r && r.w) || '');
    if (/كجم|كيلو/.test(w)) return 1;
    var k = Number(String((r && r.kg) == null || (r && r.kg) === '' ? 1 : r.kg).replace(/[^\d.]/g, ''));
    return isFinite(k) && k > 0 ? k : 1;
  }
  /* قيمة السطر: الكمية × وزن الوحدة × سعر الكيلو — نفس حساب الفاتورة */
  function lineAmt(r) {
    if (!r) return 0;
    var raw = String(qtyOf(r) == null ? '' : qtyOf(r)).replace(/[^\d.]/g, '');
    var qv = raw === '' ? 1 : Number(raw);
    var pv = Number(String(r.p == null ? '' : r.p).replace(/[^\d.]/g, ''));
    if (!isFinite(qv) || !isFinite(pv)) return 0;
    return Math.round(qv * qKgMul(r) * pv * 100) / 100;
  }
  function qTotal(q) {
    var rows = (q && q.rows) || [], tot = 0;
    for (var j = 0; j < rows.length; j++) {
      if (!rows[j] || !String(rows[j].t || '').trim()) continue;
      tot += lineAmt(rows[j]);
    }
    return Math.round(tot * 100) / 100;
  }
  /* هيدر الورقة — العنوان والمقدمة في الصفحة الأولى بس */
  function qHead(q, st, isList, first) {
    var dateTxt = (q && q.date) ? dmy(q.date) : '<span class="qs-dots">............................</span>';
    var name = st.bizLegal || st.bizName || 'شركة النور لتوريد خامات ومنتجات البوليستر والفيبرجلاس';
    var addr = st.bizAddrLegal || st.bizAddr || '';
    return '<div class="qs-band"></div><div class="qs-band3"></div><div class="qs-band2"></div>' +
      '<div class="qs-head">' +
      '<div class="qs-brand">' +
      '<div class="qs-logo"><img src="' + logoSrc() + '" alt=""></div>' +
      '<div><div class="qs-name">' + esc(name).replace(' ومنتجات ', '<br>ومنتجات ') + '</div>' +
      (addr ? '<div class="qs-addr">العنوان: ' + esc(addr) + '</div>' : '') +
      '</div></div>' +
      '<div class="qs-reg">' +
      '<div class="qs-rl">' + IC_BRIEF + '<span>س.ت: ' + esc(st.bizCR || '') + '</span><span class="qs-dot">•</span><span>س.ض: ' + esc(st.bizTax || '') + '</span></div>' +
      '<div class="qs-rl">' + IC_PHONE + '<span>موبايل: ' + esc(st.bizPhone2 || st.bizPhone || '') + '</span></div>' +
      '</div></div>' +
      '<div class="qs-rule"></div>' +
      '<div class="qs-date">التاريخ: ' + dateTxt + (first ? '' : ' — تابع') + '</div>' +
      (first ? ('<div class="qs-titlewrap"><div class="qs-title">' + (isList ? 'قائمة منتجات' : 'عرض سعر') + '</div></div>' +
        '<div class="qs-hello">تحية طيبة وبعد،</div>' +
        '<div class="qs-intro">' + (isList
          ? 'يسعدنا أن نقدم إلى سيادتكم قائمة منتجات شركة النور لتوريد خامات ومنتجات البوليستر والفيبرجلاس، وآملين أن تنال إعجابكم ...'
          : 'يسعدنا أن نقدم إلى سيادتكم عرض الأسعار الخاص بشركة النور لتوريد خامات ومنتجات البوليستر والفيبرجلاس، وآملين أن ينال العرض قبولكم ...') + '</div>')
        : '');
  }
  function qPage(q, st, mode, chunk, first, last) {
    var isList = qIsList(q, mode);
    var rows = (q && q.rows) || [];
    var cls = 'qs-tbl' + (isList ? ' qs-list' : '') + (rows.length > 16 ? ' qs-denser' : (rows.length > 12 ? ' qs-dense' : ''));
    var body = '';
    for (var i = 0; i < chunk.length; i++) body += qRowHtml(chunk[i] || {}, isList);
    if (last) {
      var fill = Math.max(0, (isList ? 6 : 12) - chunk.length);
      for (var f = 0; f < fill; f++) body += qEmptyRow(isList);
      if (!isList) body += '<tr class="qs-tot"><td>الإجمالي</td><td></td><td></td><td></td><td class="qs-price">' + money(qTotal(q)) + '</td></tr>';
    }
    var mt = first ? (isList ? 16 : 14) : 22;
    return '<div class="qs-page" dir="rtl">' +
      '<div class="qs-wm"><img src="' + logoSrc() + '" alt=""></div>' +
      qHead(q, st, isList, first) +
      '<table class="' + cls + '" style="margin-top:' + mt + 'px">' + qThead(isList) + '<tbody>' + body + '</tbody></table>' +
      (last && !isList ? '<div class="qs-deliv">سيتم التوريد خلال أسبوع من تاريخ العرض.</div>' : '') +
      (last ? '<div class="qs-sign">وتفضلوا بقبول فائق الاحترام والتقدير<br>التوقيع والختم: <span class="qs-dots">............................</span></div>' : '') +
      '<div class="qs-foot"></div>' +
      '</div>';
  }
  /* تقسيم الأصناف على أكتر من ورقة لما تعدّي حدود الصفحة */
  function qPages(q, st, mode) {
    q = q || {}; st = st || {};
    var rows = (q.rows || []).slice();
    var n = rows.length;
    if (!n) return [qPage(q, st, mode, [], true, true)];
    if (n <= 15) return [qPage(q, st, mode, rows, true, true)];
    var per = Math.ceil(n / Math.ceil(n / 22));
    if (per > 22) per = 22;
    var pages = [], i = 0, first = true;
    while (i < n) {
      var chunk = rows.slice(i, i + per);
      i += chunk.length;
      pages.push(qPage(q, st, mode, chunk, first, i >= n));
      first = false;
    }
    return pages;
  }
  function sheet(q, st, mode) { return qPages(q, st, mode).join(''); }

  /* ---------- ورقة الفاتورة: نفس شكل عرض السعر (ممكن تطلع أكتر من صفحة) ---------- */
  function ivThead() {
    return '<thead><tr><th style="width:34%">اسم الصنف</th><th style="width:14%">النوع</th><th style="width:18%">الوحدة</th><th style="width:14%">الكمية</th><th style="width:20%">السعر</th></tr></thead>';
  }
  function ivRow(r, i) {
    return '<tr data-pv="' + (r.li == null ? i : r.li) + '">' +
      '<td>' + ad(esc(r.t || '')) + '</td>' +
      '<td>' + ad(esc(r.ty || '')) + '</td>' +
      '<td>' + ad(esc(r.u || '')) + '</td>' +
      '<td>' + ad(esc(r.qty == null ? '' : r.qty)) + '</td>' +
      '<td class="qs-price">' + money(r.up != null ? r.up : r.p) + '</td>' +
      '</tr>';
  }
  function ivEmptyRow() { return '<tr><td></td><td></td><td></td><td></td><td></td></tr>'; }
  function ivTotals(t) {
    t = t || {};
    var out = '', n = 0;
    var extra = (r2n(t.disc) > 0) || (r2n(t.vat) > 0) || (r2n(t.ship) > 0);
    if (extra) {
      out += '<tr class="qs-sub"><td>الإجمالي قبل الضريبة</td><td></td><td></td><td></td><td class="qs-price">' + money(t.sub) + '</td></tr>'; n++;
      if (r2n(t.disc) > 0) { out += '<tr class="qs-sub"><td>الخصم</td><td></td><td></td><td></td><td class="qs-price">- ' + money(t.disc) + '</td></tr>'; n++; }
      if (r2n(t.vat) > 0) { out += '<tr class="qs-sub"><td>ضريبة القيمة المضافة 14%</td><td></td><td></td><td></td><td class="qs-price">' + money(t.vat) + '</td></tr>'; n++; }
      if (r2n(t.ship) > 0) { out += '<tr class="qs-sub"><td>الشحن</td><td></td><td></td><td></td><td class="qs-price">' + money(t.ship) + '</td></tr>'; n++; }
      out += '<tr class="qs-tot2"><td>الإجمالي</td><td></td><td></td><td></td><td class="qs-price">' + money(t.total) + '</td></tr>'; n++;
    } else {
      out += '<tr class="qs-tot"><td>الإجمالي</td><td></td><td></td><td></td><td class="qs-price">' + money(t.total) + '</td></tr>'; n++;
    }
    return { html: out, count: n };
  }
  function ivHeadHtml(doc, st, first) {
    var dateTxt = doc.date ? dmy(doc.date) : '<span class="qs-dots">............................</span>';
    var name = st.bizLegal || st.bizName || 'شركة النور لتوريد خامات ومنتجات البوليستر والفيبرجلاس';
    var addr = st.bizAddrLegal || st.bizAddr || '';
    var cust = doc.cust || {};
    var custHtml = (cust.name || cust.phone)
      ? '<div class="qs-cust"><div class="qc-n">' + esc(cust.name || '') + '</div>' +
        (cust.phone ? '<div class="qc-p">موبايل: ' + esc(cust.phone) + '</div>' : '') + '</div>'
      : '';
    return '<div class="qs-band"></div><div class="qs-band3"></div><div class="qs-band2"></div>' +
      '<div class="qs-head">' +
      '<div class="qs-brand">' +
      '<div class="qs-logo"><img src="' + logoSrc() + '" alt=""></div>' +
      '<div><div class="qs-name">' + esc(name).replace(' ومنتجات ', '<br>ومنتجات ') + '</div>' +
      (addr ? '<div class="qs-addr">العنوان: ' + esc(addr) + '</div>' : '') +
      '</div></div>' +
      '<div class="qs-reg">' +
      '<div class="qs-rl">' + IC_BRIEF + '<span>س.ت: ' + esc(st.bizCR || '') + '</span><span class="qs-dot">•</span><span>س.ض: ' + esc(st.bizTax || '') + '</span></div>' +
      '<div class="qs-rl">' + IC_PHONE + '<span>موبايل: ' + esc(st.bizPhone2 || st.bizPhone || '') + '</span></div>' +
      '</div></div>' +
      '<div class="qs-rule"></div>' +
      '<div class="qs-meta"><div class="qs-no">فاتورة رقم: ' + esc(doc.no == null ? '' : doc.no) + (first ? '' : ' — تابع') + '</div><div>التاريخ: ' + dateTxt + '</div></div>' +
      (first ? '<div class="qs-titlewrap"><div class="qs-title">فاتورة</div></div>' + custHtml : '');
  }
  /* صفحة واحدة من الفاتورة */
  function ivPage(doc, st, chunk, first, last) {
    var rows = doc.rows || [];
    var tot = last ? ivTotals(doc.tot) : { html: '', count: 0 };
    var body = '';
    for (var i = 0; i < chunk.length; i++) body += ivRow(chunk[i], (first ? 0 : 0) + (rows.indexOf(chunk[i])));
    if (last) {
      var fill = Math.max(0, 12 - chunk.length);
      for (var f = 0; f < fill; f++) body += ivEmptyRow();
      body += tot.html;
    }
    var all = rows.length;
    var cls = all > 16 ? 'qs-tbl qs-denser' : (all > 12 ? 'qs-tbl qs-dense' : 'qs-tbl');
    var mt = first ? ((doc.cust && (doc.cust.name || doc.cust.phone)) ? '14' : '22') : '22';
    return '<div class="qs-page" dir="rtl">' + ivHeadHtml(doc, st, first) +
      '<table class="' + cls + '" style="margin-top:' + mt + 'px">' + ivThead() + '<tbody>' + body + '</tbody></table>' +
      (last && doc.note ? '<div class="qs-note">ملاحظات: ' + esc(doc.note) + '</div>' : '') +
      (last ? '<div class="qs-deliv">سيتم التوريد خلال أسبوع من تاريخ الفاتورة.</div>' : '') +
      (last ? '<div class="qs-sign">وتفضلوا بقبول فائق الاحترام والتقدير<br>التوقيع والختم: <span class="qs-dots">............................</span></div>' : '') +
      '<div class="qs-foot"></div>' +
      '<div class="qs-wm"><img src="' + logoSrc() + '" alt=""></div>' +
      '</div>';
  }
  /* تقسيم السطور على الصفحات: صفحة أولى فيها الهيدر والعنوان، وبعدها صفحات تكميلية متساوية */
  function invoicePages(doc, st) {
    doc = doc || {}; st = st || {};
    var rows = doc.rows || [];
    var over = Math.max(0, ivTotals(doc.tot).count - 1);
    var n = rows.length;
    if (!n) return [ivPage(doc, st, [], true, true)];
    if (n <= 19 - over) return [ivPage(doc, st, rows.slice(), true, true)];
    var p, per = 0;
    for (p = 2; p <= 40; p++) {
      per = Math.ceil(n / p);
      if (per <= 24 && per + over <= 24) break;
    }
    per = Math.ceil(n / p);
    var pages = [], i = 0, first = true;
    while (i < n) {
      var take = Math.min(per, n - i);
      if (n - i - take === 0 && take + over > 24) take = Math.max(1, 24 - over);
      var chunk = rows.slice(i, i + take);
      i += chunk.length;
      pages.push(ivPage(doc, st, chunk, first, i >= n));
      first = false;
    }
    return pages;
  }
  /* الورقة كاملة: كل الصفحات ورا بعض (للعرض في الشاشة) */
  function invoiceSheet(doc, st) {
    return invoicePages(doc, st).join('');
  }
  function r2n(v) { var n = Number(String(v == null ? '' : v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; }

  /* اسم لاتيني: كروم أندرويد بيحفظ الملف باسم «download» لو الاسم عربي */
  function invFileName(doc, ext) {
    var no = doc && doc.no != null ? String(doc.no) : '';
    var d = (doc && doc.date) ? String(doc.date).replace(/[^0-9]/g, '') : '';
    return 'Nour-Fatura' + (no ? ('-' + no) : '') + (d ? ('-' + d) : '') + '.' + ext;
  }

  function buildInvoice(doc, st, kind) {
    injectStyle();
    var host = document.getElementById('quoteHost');
    if (!host) return Promise.reject(new Error('no host'));
    host.innerHTML = invoiceSheet(doc, st);
    var pages = Array.prototype.slice.call(host.querySelectorAll('.qs-page'));
    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return ready.then(function () { return new Promise(function (r) { setTimeout(r, 140); }); })
      .then(function () {
        var out = [];
        var chain = Promise.resolve();
        pages.forEach(function (page, i) {
          chain = chain.then(function () {
            return window.html2canvas(page, {
              scale: 3, backgroundColor: '#ffffff', useCORS: true, logging: false,
              width: W, height: H, windowWidth: W, windowHeight: H
            }).then(function (c) { out.push(c); });
          });
        });
        return chain.then(function () { return out; });
      })
      .then(function (canvases) {
        host.innerHTML = '';
        if (kind === 'png') {
          return canvasBlob(canvases[0]).then(function (b) { return { blob: b, name: invFileName(doc, 'png'), type: 'image/png' }; });
        }
        var jsPDF = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
        var pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
        canvases.forEach(function (c, i) {
          if (i) pdf.addPage();
          pdf.addImage(c.toDataURL('image/png'), 'PNG', 0, 0, 210, 297, undefined, 'FAST');
        });
        return { blob: pdf.output('blob'), name: invFileName(doc, 'pdf'), type: 'application/pdf' };
      })
      .catch(function (e) { host.innerHTML = ''; throw e; });
  }

  /* أسماء لاتيني بحروف إنجليزي: كروم على أندرويد بيرمي الاسم لو عربي ويحفظ الملف باسم «download» من غير امتداد */
  function fileName(q, ext, mode) {
    var d = (q && q.date) ? String(q.date).replace(/[^0-9]/g, '') : '';
    var isList = (mode === 'list' || (q && q.list));
    var hasNo = q && q.no != null && q.no !== '';
    var base = isList ? 'Nour-Products' : (hasNo ? ('Nour-Fatura-' + q.no) : 'Nour-Quote');
    return base + (d ? ('-' + d) : '') + '.' + ext;
  }

  function canvasBlob(canvas) {
    return new Promise(function (res, rej) {
      try { canvas.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/png'); }
      catch (e) { rej(e); }
    });
  }

  function build(q, st, kind, mode) {
    injectStyle();
    var host = document.getElementById('quoteHost');
    if (!host) return Promise.reject(new Error('no host'));
    host.innerHTML = sheet(q, st, mode);
    var pages = Array.prototype.slice.call(host.querySelectorAll('.qs-page'));
    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return ready.then(function () { return new Promise(function (r) { setTimeout(r, 140); }); })
      .then(function () {
        var out = [], chain = Promise.resolve();
        pages.forEach(function (page) {
          chain = chain.then(function () {
            return window.html2canvas(page, {
              scale: 3, backgroundColor: '#ffffff', useCORS: true, logging: false,
              width: W, height: H, windowWidth: W, windowHeight: H
            }).then(function (c) { out.push(c); });
          });
        });
        return chain.then(function () { return out; });
      })
      .then(function (canvases) {
        host.innerHTML = '';
        if (kind === 'png') {
          if (canvases.length === 1) {
            return canvasBlob(canvases[0]).then(function (b) { return { blob: b, name: fileName(q, 'png', mode), type: 'image/png' }; });
          }
          var hh = 0;
          canvases.forEach(function (c) { hh += c.height; });
          var big = document.createElement('canvas');
          big.width = canvases[0].width; big.height = hh;
          var ctx = big.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, big.width, big.height);
          var y = 0;
          canvases.forEach(function (c) { ctx.drawImage(c, 0, y); y += c.height; });
          return canvasBlob(big).then(function (b) { return { blob: b, name: fileName(q, 'png', mode), type: 'image/png' }; });
        }
        var jsPDF = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
        var pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
        canvases.forEach(function (c, i) {
          if (i) pdf.addPage();
          pdf.addImage(c.toDataURL('image/png'), 'PNG', 0, 0, 210, 297, undefined, 'FAST');
        });
        return { blob: pdf.output('blob'), name: fileName(q, 'pdf', mode), type: 'application/pdf' };
      })
      .catch(function (e) { host.innerHTML = ''; throw e; });
  }

  /* ---------- كشف حساب عميل ---------- */
  function stThead() {
    return '<thead><tr><th style="width:22%">التاريخ</th><th style="width:18%">فاتورة رقم</th><th style="width:20%">الإجمالي</th><th style="width:20%">المدفوع</th><th style="width:20%">المتبقي</th></tr></thead>';
  }
  function stRow(r) {
    return '<tr><td>' + dmy(r.date) + '</td><td>' + ad(esc(r.no == null ? '' : r.no)) + '</td>' +
      '<td class="qs-price">' + money(r.total) + '</td>' +
      '<td class="qs-price">' + money(r.paid) + '</td>' +
      '<td class="qs-price">' + money(r.due) + '</td></tr>';
  }
  function stHeadHtml(doc, st, first, pageNo, pages) {
    var cust = doc.cust || {};
    var name = st.bizLegal || st.bizName || 'شركة النور لتوريد خامات ومنتجات البوليستر والفيبرجلاس';
    var addr = st.bizAddrLegal || st.bizAddr || '';
    var custHtml = '<div class="qs-cust"><div class="qc-n">' + esc(cust.name || '') + '</div>' +
      (cust.phone ? '<div class="qc-p">موبايل: ' + esc(cust.phone) + '</div>' : '') + '</div>';
    return '<div class="qs-band"></div><div class="qs-band3"></div><div class="qs-band2"></div>' +
      '<div class="qs-head">' +
      '<div class="qs-brand">' +
      '<div class="qs-logo"><img src="' + logoSrc() + '" alt=""></div>' +
      '<div><div class="qs-name">' + esc(name).replace(' ومنتجات ', '<br>ومنتجات ') + '</div>' +
      (addr ? '<div class="qs-addr">العنوان: ' + esc(addr) + '</div>' : '') +
      '</div></div>' +
      '<div class="qs-reg">' +
      '<div class="qs-rl">' + IC_BRIEF + '<span>س.ت: ' + esc(st.bizCR || '') + '</span><span class="qs-dot">•</span><span>س.ض: ' + esc(st.bizTax || '') + '</span></div>' +
      '<div class="qs-rl">' + IC_PHONE + '<span>موبايل: ' + esc(st.bizPhone2 || st.bizPhone || '') + '</span></div>' +
      '</div></div>' +
      '<div class="qs-rule"></div>' +
      '<div class="qs-meta"><div class="qs-no">كشف حساب' + (pages > 1 ? (' — صفحة ' + pageNo + ' من ' + pages) : '') + '</div><div>التاريخ: ' + dmy(doc.date || '') + '</div></div>' +
      (first ? '<div class="qs-titlewrap"><div class="qs-title">كشف حساب</div></div>' + custHtml : '');
  }
  function stTotalsHtml(t) {
    t = t || {};
    return '<tr class="qs-sub"><td>إجمالي الفواتير</td><td></td><td class="qs-price">' + money(t.total) + '</td><td class="qs-price">' + money(t.paid) + '</td><td></td></tr>' +
      '<tr class="qs-tot"><td>المتبقي (مستحق)</td><td></td><td></td><td></td><td class="qs-price">' + money(t.due) + '</td></tr>';
  }
  function statementPages(doc, st) {
    doc = doc || {}; st = st || {};
    var rows = doc.rows || [];
    var per = 20;
    var pages = Math.max(1, Math.ceil(rows.length / per));
    var out = [];
    for (var p = 0; p < pages; p++) {
      var chunk = rows.slice(p * per, p * per + per);
      var first = p === 0, last = p === pages - 1;
      var body = '';
      chunk.forEach(function (r) { body += stRow(r); });
      if (last) {
        for (var f = 0; f < Math.max(0, 8 - chunk.length); f++) body += '<tr><td></td><td></td><td></td><td></td><td></td></tr>';
        body += stTotalsHtml(doc.tot);
      }
      out.push('<div class="qs-page" dir="rtl">' + stHeadHtml(doc, st, first, p + 1, pages) +
        '<table class="qs-tbl' + (rows.length > 12 ? ' qs-dense' : '') + '" style="margin-top:14px">' + stThead() + '<tbody>' + body + '</tbody></table>' +
        (last ? '<div class="qs-sign">وتفضلوا بقبول فائق الاحترام والتقدير<br>التوقيع والختم: <span class="qs-dots">............................</span></div>' : '') +
        '<div class="qs-foot"></div>' +
        '<div class="qs-wm"><img src="' + logoSrc() + '" alt=""></div>' +
        '</div>');
    }
    return out;
  }
  function statementSheet(doc, st) { return statementPages(doc, st).join(''); }
  function stFileName(doc, ext) {
    var d = (doc && doc.date) ? String(doc.date).replace(/[^0-9]/g, '') : '';
    return 'Nour-Hesab' + (d ? ('-' + d) : '') + '.' + ext;
  }
  function buildStatement(doc, st, kind) {
    injectStyle();
    var host = document.getElementById('quoteHost');
    if (!host) return Promise.reject(new Error('no host'));
    host.innerHTML = statementSheet(doc, st);
    var pages = Array.prototype.slice.call(host.querySelectorAll('.qs-page'));
    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return ready.then(function () { return new Promise(function (r) { setTimeout(r, 140); }); })
      .then(function () {
        var out = [], chain = Promise.resolve();
        pages.forEach(function (page) {
          chain = chain.then(function () {
            return window.html2canvas(page, {
              scale: 3, backgroundColor: '#ffffff', useCORS: true, logging: false,
              width: W, height: H, windowWidth: W, windowHeight: H
            }).then(function (c) { out.push(c); });
          });
        });
        return chain.then(function () { return out; });
      })
      .then(function (canvases) {
        host.innerHTML = '';
        if (kind === 'png') {
          if (canvases.length === 1) {
            return canvasBlob(canvases[0]).then(function (b) { return { blob: b, name: stFileName(doc, 'png'), type: 'image/png' }; });
          }
          var hh = 0;
          canvases.forEach(function (c) { hh += c.height; });
          var big = document.createElement('canvas');
          big.width = canvases[0].width; big.height = hh;
          var ctx = big.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, big.width, big.height);
          var y = 0;
          canvases.forEach(function (c) { ctx.drawImage(c, 0, y); y += c.height; });
          return canvasBlob(big).then(function (b) { return { blob: b, name: stFileName(doc, 'png'), type: 'image/png' }; });
        }
        var jsPDF = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
        var pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
        canvases.forEach(function (c, i) {
          if (i) pdf.addPage();
          pdf.addImage(c.toDataURL('image/png'), 'PNG', 0, 0, 210, 297, undefined, 'FAST');
        });
        return { blob: pdf.output('blob'), name: stFileName(doc, 'pdf'), type: 'application/pdf' };
      })
      .catch(function (e) { host.innerHTML = ''; throw e; });
  }

  window.BeboQuote = { sheet: sheet, build: build, injectStyle: injectStyle, digits: ad, money: money,
    lineAmt: lineAmt, qKgMul: qKgMul,
    invoiceSheet: invoiceSheet, invoicePages: invoicePages, buildInvoice: buildInvoice,
    statementSheet: statementSheet, statementPages: statementPages, buildStatement: buildStatement };
})();
