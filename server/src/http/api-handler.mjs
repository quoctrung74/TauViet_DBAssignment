const fail = (res, error, label) => {
  console.error(`[${label}]`, error);
  const known =
    error.code === "P0001" ||
    error.code === "23514" ||
    error.code === "23503" ||
    error.code === "23505";
  return res.status(known ? 400 : 500).json({
    error: known
      ? error.message
      : `Truy van ${label} that bai. Kiem tra server console va PostgreSQL.`,
  });
};
export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res)).catch((err) => fail(res, err, `${req.method} ${req.path}`));

export const bookingError = (message) => Object.assign(new Error(message), { code: "P0001" });
