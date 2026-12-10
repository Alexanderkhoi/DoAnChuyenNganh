const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const BASE_MINUTES = ['00', '15', '30', '45'];

function parseValue(value) {
  if (!value) return { date: '', hour: '08', minute: '00' };
  const [datePart, timePart = ''] = String(value).split('T');
  const [hh = '08', mm = '00'] = timePart.split(':');
  return {
    date: datePart || '',
    hour: HOURS.includes(hh.padStart(2, '0')) ? hh.padStart(2, '0') : '08',
    minute: /^\d{2}$/.test(mm) ? mm : '00',
  };
}

export default function DateTime24Input({ value, onChange, className = '' }) {
  const { date, hour, minute } = parseValue(value);
  const minuteOptions = BASE_MINUTES.includes(minute)
    ? BASE_MINUTES
    : [...BASE_MINUTES, minute].sort();

  function emit(nextDate, nextHour, nextMinute) {
    if (!nextDate) {
      onChange('');
      return;
    }
    onChange(`${nextDate}T${nextHour}:${nextMinute}`);
  }

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <input
        type="date"
        value={date}
        onChange={(e) => emit(e.target.value, hour, minute)}
        className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 outline-none focus:border-carent"
      />
      <select
        aria-label="Giờ (24h)"
        value={hour}
        onChange={(e) => emit(date || new Date().toISOString().slice(0, 10), e.target.value, minute)}
        className="h-10 rounded-lg border border-slate-200 bg-white px-2 text-sm font-medium text-slate-700 outline-none focus:border-carent"
      >
        {HOURS.map((h) => (
          <option key={h} value={h}>
            {h}h
          </option>
        ))}
      </select>
      <select
        aria-label="Phút"
        value={minute}
        onChange={(e) => emit(date || new Date().toISOString().slice(0, 10), hour, e.target.value)}
        className="h-10 rounded-lg border border-slate-200 bg-white px-2 text-sm font-medium text-slate-700 outline-none focus:border-carent"
      >
        {minuteOptions.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </div>
  );
}
