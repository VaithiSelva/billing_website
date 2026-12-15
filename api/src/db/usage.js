export const recordUsage = async (db, eventType) => {
  const date = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
  await db.prepare(`
    INSERT INTO application_usage (event_date, event_type, event_count)
    VALUES (?, ?, 1)
    ON CONFLICT(event_date, event_type) DO UPDATE SET
      event_count = application_usage.event_count + 1,
      updated_at = CURRENT_TIMESTAMP
  `).bind(date, eventType).run();
};

export const getUsage = async (db) => {
  const date = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
  const result = await db.prepare(`
    SELECT event_type, event_count
    FROM application_usage
    WHERE event_date = ?
  `).bind(date).all();
  return Object.fromEntries((result.results || []).map((row) => [row.event_type, Number(row.event_count) || 0]));
};
