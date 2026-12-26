// iCalendar export (RFC 5545). Timed events are converted from Japan time to UTC.
import { T } from './meetings-text.js';

const pad = n => String(n).padStart(2, '0');
function icsDate(dateStr) { return dateStr.replace(/-/g, ''); }
function addDays(dateStr, n) { const d = new Date(dateStr + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
// JST local date+time -> UTC "YYYYMMDDTHHMMSSZ"
function jstToUtc(dateStr, timeStr, plusMinutes) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, hh - 9, mm + (plusMinutes || 0)));
  return t.getUTCFullYear() + pad(t.getUTCMonth() + 1) + pad(t.getUTCDate()) + 'T' + pad(t.getUTCHours()) + pad(t.getUTCMinutes()) + '00Z';
}
// The end must be after the start. Without an end time a meeting takes 60 minutes. Imported meetings may end
// "before" they start, for example 22:00 to 01:00: these end on the next day.
function endUtc(m) {
  if (!m.endTime || (!m.endDate && m.endTime === m.startTime)) return jstToUtc(m.startDate, m.startTime, 60);
  const pastMidnight = !m.endDate && m.endTime < m.startTime;
  return jstToUtc(m.endDate || (pastMidnight ? addDays(m.startDate, 1) : m.startDate), m.endTime);
}
// Control characters in a value would break the file or add lines to it.
const withoutControls = line => line.replace(/[\u0000-\u0008\u000a-\u001f\u007f]/g, '');
function icsEscape(v) { return String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n'); }
// Fold lines at 75 octets without splitting multi-byte characters (RFC 5545 3.1).
function fold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = []; let cur = ''; let bytes = 0; let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; limit = 74; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}
export function toIcs(list) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//daily_weekly_planner//Learning Meetings//JA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const m of list) {
    lines.push('BEGIN:VEVENT', 'UID:' + m.id + '@daily-weekly-planner', 'DTSTAMP:' + stamp);
    let description = m.description || '';
    if (m.startTime) {
      lines.push('DTSTART:' + jstToUtc(m.startDate, m.startTime), 'DTEND:' + endUtc(m));
      if (m.endDate && !m.endTime) description = (description ? description + '\n' : '') + '(' + T('untilPrefix') + m.endDate + ')';
    } else {
      // All-day: DTEND is exclusive, so add one day after the last day.
      lines.push('DTSTART;VALUE=DATE:' + icsDate(m.startDate));
      lines.push('DTEND;VALUE=DATE:' + icsDate(addDays(m.endDate || m.startDate, 1)));
    }
    lines.push('SUMMARY:' + icsEscape(m.title));
    const extra = [m.cost ? T('fCost') + ': ' + m.cost : '', m.url].filter(Boolean).join('\n');
    if (description || extra) lines.push('DESCRIPTION:' + icsEscape([description, extra].filter(Boolean).join('\n')));
    if (m.location) lines.push('LOCATION:' + icsEscape(m.location));
    if (m.url) lines.push('URL:' + m.url);
    if (m.reminderMinutes > 0) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(m.title), 'TRIGGER:-PT' + m.reminderMinutes + 'M', 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(withoutControls).map(fold).join('\r\n') + '\r\n';
}
