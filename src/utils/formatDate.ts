/** The day an entry was written, as YYYY-MM-DD. Like a paper diary, it's
    whatever the date was where the author was at the time, so it comes from
    the front of the file or folder name and no time zone ever moves it.
    Entries without a dated name (projects) use their plain date. */
export function entryDay(entry: { id: string; data: { date: Date } }): string {
  const named = entry.id.match(/^\d{4}-\d{2}-\d{2}/);
  return named ? named[0] : entry.data.date.toISOString().slice(0, 10);
}

/** the same day, as shown on the page: YYYY.MM.DD */
export function formatDate(entry: { id: string; data: { date: Date } }): string {
  return entryDay(entry).replaceAll("-", ".");
}
