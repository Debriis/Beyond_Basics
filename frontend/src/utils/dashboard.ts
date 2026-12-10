export function studioToday(now = new Date()) { return new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now) }
export function dateRange(days: number, now = new Date()) {
  const to=studioToday(now),start=new Date(`${to}T00:00:00Z`);start.setUTCDate(start.getUTCDate()-days+1)
  return {from:start.toISOString().slice(0,10),to}
}
