import { Calendar, Appointment, Weekday } from '../data/types';

export const WEEKDAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const WEEKDAY_LABEL: Record<Weekday, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
export const localTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };
export const TIMEZONES = ['Europe/London', 'Africa/Lagos', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'America/Toronto', 'Australia/Sydney', 'Asia/Dubai', 'Europe/Paris', 'UTC'];

/** minutes between UTC and `tz` at instant `t` (positive east of UTC) */
export function tzOffset(t: number, tz: string) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p: any = {}; f.formatToParts(new Date(t)).forEach(x => p[x.type] = x.value);
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - t) / 6e4);
}
/** wall-clock time in `tz` → UTC timestamp */
export function zoned(y: number, m: number, d: number, hh: number, mm: number, tz: string) {
  const guess = Date.UTC(y, m, d, hh, mm);
  let t = guess - tzOffset(guess, tz) * 6e4;
  t = guess - tzOffset(t, tz) * 6e4;
  return t;
}
/** Y/M/D and weekday of instant `t` as seen in `tz` */
export function partsIn(t: number, tz: string) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
  const p: any = {}; f.formatToParts(new Date(t)).forEach(x => p[x.type] = x.value);
  return { y: +p.year, m: +p.month - 1, d: +p.day, wd: (p.weekday as string).toLowerCase().slice(0, 3) as Weekday, hh: +p.hour % 24, mm: +p.minute };
}
export const fmtTime = (t: number | string, tz?: string) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz });
export const fmtDay = (t: number | string, tz?: string) => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz });

/** free slots for one calendar on the calendar-local date y/m/d */
export function slotsForDay(cal: Calendar, y: number, m: number, d: number, appts: Appointment[], now = Date.now()) {
  const wd = partsIn(zoned(y, m, d, 12, 0, cal.timezone), cal.timezone).wd;
  const ranges = cal.availability[wd] || [];
  const busy = appts.filter(a => a.status !== 'cancelled' && (a.calendar_id === cal.id || (cal.owner_id && a.assignee_id === cal.owner_id)))
    .map(a => [+new Date(a.start_at) - cal.buffer * 6e4, +new Date(a.end_at) + cal.buffer * 6e4]);
  const earliest = now + cal.min_notice_hours * 36e5, latest = now + cal.max_days_ahead * 864e5;
  const out: number[] = [];
  for (const r of ranges) {
    const [sh, sm] = r.start.split(':').map(Number), [eh, em] = r.end.split(':').map(Number);
    const start = zoned(y, m, d, sh, sm, cal.timezone), end = zoned(y, m, d, eh, em, cal.timezone);
    for (let t = start; t + cal.duration * 6e4 <= end; t += (cal.slot_step || cal.duration) * 6e4) {
      const te = t + cal.duration * 6e4;
      if (t < earliest || t > latest) continue;
      if (busy.some(([a, b]) => t < b && te > a)) continue;
      out.push(t);
    }
  }
  return out;
}
