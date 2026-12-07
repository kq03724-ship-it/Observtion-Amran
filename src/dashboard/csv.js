import { fmtDate } from '../lib/lang';

/** Downloads the filtered reports as a CSV that Excel opens directly (UTF-8 with BOM, so Arabic shows correctly). */
export function exportCsv(rows, lang, word) {
  // A cell starting with = + - @ would run as a formula in Excel; prefix it so report text is always plain text.
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
  const head = lang === 'ar'
    ? ['رقم البلاغ', 'تاريخ الإرسال', 'الموقع', 'الموقع الدقيق', 'القسم', 'النوع', 'الخطورة', 'تاريخ الملاحظة', 'الملاحظات', 'المبلّغ', 'الحالة', 'حسب المبلّغ']
    : ['Ref', 'Submitted', 'Site', 'Location', 'Department', 'Type', 'Severity', 'Date of finding', 'Findings', 'Reporter', 'Status', 'Reporter said'];
  const lines = [head, ...rows.map(r => {
    const p = r.submission?.payload || {};
    return [r.ref, fmtDate(r.created_at, lang), r.site?.name, r.location, p.department || '', word('types', r.type), word('sev', r.risk_level || p.reported_severity || ''), p.finding_date,
      r.description, r.reporter_name, word('states', r.status), p.resolution_state ? word('said', p.resolution_state) : ''];
  })];
  const blob = new Blob(['﻿' + lines.map(l => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `refiq-observations-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
