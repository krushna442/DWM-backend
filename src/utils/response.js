const ok = (res, data, statusCode = 200) =>
  res.status(statusCode).json({ success: true, data });

const created = (res, data) => ok(res, data, 201);

const error = (res, message, statusCode = 400, details = null) =>
  res.status(statusCode).json({ success: false, message, ...(details ? { details } : {}) });

const notFound = (res, message = "Not found") => error(res, message, 404);

const serverError = (res, err) => {
  console.error(err);
  return error(res, "Internal server error", 500);
};

module.exports = { ok, created, error, notFound, serverError };
