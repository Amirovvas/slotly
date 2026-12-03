// Helpers to recognise PostgreSQL constraint violations coming through Prisma
// (driver adapter errors carry the original SQLSTATE in nested metadata).

const stringify = (err: unknown) => {
  try {
    return `${String(err)} ${JSON.stringify(err, Object.getOwnPropertyNames(err ?? {}))}`;
  } catch {
    return String(err);
  }
};

/** 23P01 — exclusion constraint (e.g. appointments_no_overlap). */
export const isExclusionViolation = (err: unknown) => {
  const text = stringify(err);
  return text.includes("23P01") || text.includes("appointments_no_overlap");
};

/** P2002 / 23505 — unique constraint. */
export const isUniqueViolation = (err: unknown) => {
  const code = (err as { code?: string } | null)?.code;
  return code === "P2002" || stringify(err).includes("23505");
};
