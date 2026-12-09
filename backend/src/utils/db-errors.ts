const pgCode = (err: unknown) => (err as { code?: unknown } | null)?.code;

export const isExclusionViolation = (err: unknown) => pgCode(err) === "23P01";

export const isUniqueViolation = (err: unknown) => pgCode(err) === "23505";
