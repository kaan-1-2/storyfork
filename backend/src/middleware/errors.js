export class AppError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function notFound(_req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', 'The requested resource was not found.'));
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return _next(error);
  let safeError = error;
  if (error.type === 'entity.too.large') {
    safeError = new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request bodies must not exceed 64 KiB.');
  } else if (error.type === 'entity.parse.failed') {
    safeError = new AppError(400, 'VALIDATION_ERROR', 'The request body must contain valid JSON.');
  } else if (!(error instanceof AppError)) {
    safeError = new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
    console.error(JSON.stringify({ requestId: res.locals.requestId, code: safeError.code }));
  }
  res.status(safeError.status).json({
    error: { code: safeError.code, message: safeError.message, details: safeError.details },
  });
}
