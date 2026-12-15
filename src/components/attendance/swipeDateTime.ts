/**
 * moment(date + time, "YYYY-MM-DDLT").format("YYYY-MM-DD HH:mm:ss"), as the correction pages
 * build the times they send: the date is yyyy/mm/dd, the time HH:mm or h:mm AM/PM, and seconds
 * are dropped.
 */
export function swipeDateTime(date: string, time: string): string {
  const match = /(\d{1,2})(?::(\d{1,2}))?(?::\d{1,2})?\s*([ap])?/i.exec(time);
  let hours = match ? Number(match[1]) : 0;
  const meridiem = match?.[3]?.toLowerCase();
  if (meridiem === "p" && hours < 12) hours += 12;
  if (meridiem === "a" && hours === 12) hours = 0;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.trim().replaceAll("/", "-")} ${pad(hours)}:${pad(Number(match?.[2] ?? 0))}:00`;
}
