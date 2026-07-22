/**
 * Utility for interpolating Prisma query log events into readable SQL.
 *
 * Prisma emits queries with positional placeholders ($1, $2, …) and a
 * separate JSON-serialised params array. This util substitutes each
 * placeholder with its corresponding value so the full query can be
 * copy-pasted into psql / DBeaver for manual inspection.
 *
 * @example
 * this.client.$on('query', (e) => {
 *   this.logger.debug(interpolatePrismaQuery(e.query, e.params))
 * })
 */

export interface PrismaQueryEvent {
  query: string
  params: string
  duration: number
}

/**
 * Replaces `$1 … $N` placeholders in a Prisma query string with the
 * corresponding values from the serialised params array.
 *
 * Values are quoted as follows:
 * - `null`    → NULL
 * - number    → literal digits (no quotes)
 * - boolean   → TRUE / FALSE
 * - string    → single-quoted, with internal single-quotes escaped
 */
export function interpolatePrismaQuery(query: string, params: string): string {
  let parsed: unknown[]

  try {
    parsed = JSON.parse(params) as unknown[]
  } catch {
    // params isn't valid JSON (e.g. empty string) — return query as-is
    return query
  }

  return query.replace(/\$(\d+)/g, (_match, index: string) => {
    const value = parsed[Number(index) - 1]
    return formatParam(value)
  })
}

function formatParam(value: unknown): string {
  if (value === null || value === undefined) return 'NULL'
  if (typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE'
  // Escape single quotes inside string values
  return `'${JSON.stringify(value).slice(1, -1).replace(/'/g, "''")}'`
}

/**
 * Formats a full Prisma query event into a single log-friendly string that
 * includes the interpolated SQL and the execution duration.
 */
export function formatPrismaQueryLog(event: PrismaQueryEvent): string {
  const sql = interpolatePrismaQuery(event.query, event.params)
  return `(${event.duration}ms)\n${sql}`
}
