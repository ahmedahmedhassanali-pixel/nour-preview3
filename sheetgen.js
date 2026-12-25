/* ===== شركة النور — توليد ملفات Excel (.xlsx) بستايل الشركة ===== */
var SheetGen = (function () {
  'use strict';

  /* ---- CRC32 + ZIP (store) ---- */
  var CRCT = (function () {
    var t = new Int32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c; }
    return t;
  })();
  function crc32(u8) { var c = -1; for (var i = 0; i < u8.length; i++) c = (c >>> 8) ^ CRCT[(c ^ u8[i]) & 0xFF]; return (c ^ -1) >>> 0; }
  function enc(s) { return new TextEncoder().encode(s); }

  function zip(files) {
    var parts = [], central = [], off = 0;
    files.forEach(function (f) {
      var nm = enc(f.name), data = f.data, crc = crc32(data);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(lh.buffer), nm, data);
      var cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true); cd.setUint32(16, crc, true);
      cd.setUint32(20, data.length, true); cd.setUint32(24, data.length, true);
      cd.setUint16(28, nm.length, true); cd.setUint32(42, off, true);
      central.push(new Uint8Array(cd.buffer), nm);
      off += 30 + nm.length + data.length;
    });
    var cdSize = central.reduce(function (a, p) { return a + p.length; }, 0);
    var eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(8, files.length, true); eocd.setUint16(10, files.length, true);
    eocd.setUint32(12, cdSize, true); eocd.setUint32(16, off, true);
    var all = parts.concat(central, [new Uint8Array(eocd.buffer)]);
    var total = all.reduce(function (a, p) { return a + p.length; }, 0);
    var out = new Uint8Array(total), pos = 0;
    all.forEach(function (p) { out.set(p, pos); pos += p.length; });
    return out;
  }

  /* ---- helpers ---- */
  function xe(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
  function serial(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || ''));
    if (!m) return null;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return Math.round((t - Date.UTC(1899, 11, 30)) / 86400000);
  }

  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>' +
    '<fonts count="4">' +
    '<font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF16324E"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="14"/><color rgb="FF16324E"/><name val="Calibri"/><family val="2"/></font>' +
    '</fonts>' +
    '<fills count="6">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF16324E"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF4F7FA"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE6EEF6"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFFF8E3"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="3">' +
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFE3E9F0"/></bottom><diagonal/></border>' +
    '<border><left/><right/><top style="thin"><color rgb="FFC9A227"/></top><bottom style="double"><color rgb="FF16324E"/></bottom><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="14">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    /* 1 header */ '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    /* 2 text */ '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>' +
    /* 3 money */ '<xf numFmtId="4" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>' +
    /* 4 int */ '<xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>' +
    /* 5 zebra text */ '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>' +
    /* 6 zebra money */ '<xf numFmtId="4" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1"/>' +
    /* 7 zebra int */ '<xf numFmtId="3" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1"/>' +
    /* 8 total label */ '<xf numFmtId="0" fontId="2" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
    /* 9 total money */ '<xf numFmtId="4" fontId="2" fillId="5" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
    /* 10 total int */ '<xf numFmtId="3" fontId="2" fillId="5" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
    /* 11 title */ '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
    /* 12 date */ '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    /* 13 zebra date */ '<xf numFmtId="164" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  function cellXml(ref, style, val, type) {
    if (val && typeof val === 'object' && !(val instanceof Date)) { type = val.t || type; val = val.v; }
    if (val === null || val === undefined || val === '') return '<c r="' + ref + '" s="' + style + '"/>';
    if (type === 'd') {
      var sd = serial(val);
      if (sd === null) return '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' + xe(val) + '</t></is></c>';
      return '<c r="' + ref + '" s="' + style + '"><v>' + sd + '</v></c>';
    }
    var n = num(val);
    if (type !== 't' && n !== null) return '<c r="' + ref + '" s="' + style + '"><v>' + n + '</v></c>';
    return '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' + xe(val) + '</t></is></c>';
  }

  function sheetXml(sh, idx) {
    var cols = sh.cols || [], head = sh.head || [], rows = sh.rows || [], totals = sh.totals || null;
    var nC = cols.length || head.length;
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetPr' + (sh.tab ? ' tabColor="' + sh.tab + '"' : '') + '><pageSetUpPr fitToPage="1"/></sheetPr>' +
      '<sheetViews><sheetView' + (idx === 0 ? ' tabSelected="1"' : '') + ' rightToLeft="1" showGridLines="0" workbookViewId="0">' +
      '<pane ySplit="' + (sh.title ? 3 : 1) + '" topLeftCell="A' + ((sh.title ? 3 : 1) + 1) + '" activePane="bottomLeft" state="frozen"/>' +
      '</sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="19"/>' +
      '<cols>' + cols.map(function (c, i) {
        return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (c.w || 14) + '" customWidth="1"/>';
      }).join('') + '</cols><sheetData>';

    var r = 1;
    if (sh.title) {
      xml += '<row r="1" ht="26" customHeight="1"><c r="A1" s="11" t="inlineStr"><is><t xml:space="preserve">' + xe(sh.title) + '</t></is></c></row>';
      xml += '<row r="2" ht="8" customHeight="1"/>';
      r = 3;
    }
    var headRow = r;
    xml += '<row r="' + r + '" ht="44" customHeight="1">' + head.map(function (h, i) {
      return cellXml(colName(i) + r, 1, h, 't');
    }).join('') + '</row>';
    r++;
    rows.forEach(function (row, ri) {
      var z = (ri % 2 === 1);
      xml += '<row r="' + r + '">' + cols.map(function (c, i) {
        var v = row[i];
        var t = (v && typeof v === 'object' && !(v instanceof Date)) ? (v.t || c.t || 't') : (c.t || 't');
        var st = t === 't' ? (z ? 5 : 2) : (t === 'm' ? (z ? 6 : 3) : (t === 'd' ? (z ? 13 : 12) : (z ? 7 : 4)));
        return cellXml(colName(i) + r, st, v, t);
      }).join('') + '</row>';
      r++;
    });
    if (totals) {
      xml += '<row r="' + r + '" ht="24" customHeight="1">' + cols.map(function (c, i) {
        var v = totals[i];
        var t = (v && typeof v === 'object' && !(v instanceof Date)) ? (v.t || c.t || 't') : (c.t || 't');
        var st = t === 't' ? 8 : (t === 'm' ? 9 : 10);
        return cellXml(colName(i) + r, st, v, t);
      }).join('') + '</row>';
      r++;
    }
    xml += '</sheetData>';
    if (rows.length) {
      xml += '<autoFilter ref="A' + headRow + ':' + colName(nC - 1) + (headRow + rows.length) + '"/>';
    }
    xml += '<printOptions horizontalCentered="0"/>' +
      '<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/>' +
      '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
      '</worksheet>';
    return xml;
  }

  function build(spec) {
    var sheets = spec.sheets || [];
    var files = [];
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (s, i) {
        return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
      }).join('') + '</Types>';
    files.push({ name: '[Content_Types].xml', data: enc(ct) });
    files.push({
      name: '_rels/.rels', data: enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>')
    });
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<bookViews><workbookView activeTab="0"/></bookViews><sheets>' +
      sheets.map(function (s, i) {
        return '<sheet name="' + xe(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
      }).join('') + '</sheets></workbook>';
    files.push({ name: 'xl/workbook.xml', data: enc(wb) });
    files.push({
      name: 'xl/_rels/workbook.xml.rels', data: enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        sheets.map(function (s, i) {
          return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
        }).join('') +
        '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>')
    });
    files.push({ name: 'xl/styles.xml', data: enc(STYLES) });
    sheets.forEach(function (s, i) { files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: enc(sheetXml(s, i)) }); });
    return zip(files);
  }

  return { build: build };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SheetGen;
