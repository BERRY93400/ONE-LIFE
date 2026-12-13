export function localTimeParts(timezone: string, date = new Date()): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}`
  };
}

export function isDue(targetTime: string, currentTime: string, toleranceMinutes = 5): boolean {
  const [th, tm] = targetTime.split(':').map(Number);
  const [ch, cm] = currentTime.split(':').map(Number);
  const target = th * 60 + tm;
  const current = ch * 60 + cm;
  return current >= target && current < target + toleranceMinutes;
}
