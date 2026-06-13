// utils/leaveUtils.js
function toDateString(d) {
  // accepts Date or "YYYY-MM-DD", returns "YYYY-MM-DD"
  if (!d) return null;
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const dt = new Date(d);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function timeToMinutes(t) {
  if (!t) return null;
  const [hh, mm] = t.split(":").map(Number);
  return hh * 60 + mm;
}

// check if requestedDateStr falls inside any leave range
function isDateInRange(dateStr, startStr, endStr) {
  const d = new Date(dateStr);
  const s = new Date(startStr);
  const e = new Date(endStr);
  // normalize times by zeroing time-of-day
  s.setHours(0,0,0,0); e.setHours(23,59,59,999); d.setHours(12,0,0,0);
  return d >= s && d <= e;
}

// check if requested time interval overlaps a leave partial time
function isTimeOverlap(reqFrom, reqTo, leaveFrom, leaveTo) {
  const a1 = timeToMinutes(reqFrom);
  const a2 = timeToMinutes(reqTo);
  const b1 = timeToMinutes(leaveFrom);
  const b2 = timeToMinutes(leaveTo);
  if (a1 == null || a2 == null || b1 == null || b2 == null) return false;
  return Math.max(a1, b1) < Math.min(a2, b2);
}

module.exports = { toDateString, timeToMinutes, isDateInRange, isTimeOverlap };
