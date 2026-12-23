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

// Enough to find the fault, and nothing a request or the database could have put into it:
// messages can quote user input or connection details, so only names and places are logged.
export function logUnexpected(error, requestId) {
  const at = String(error?.stack ?? '')
    .split('\n')
    .filter((line) => line.trimStart().startsWith('at '))
    .slice(0, 4)
    .map((line) => line.trim());
  console.error(
    JSON.stringify({
      requestId,
      code: 'INTERNAL_ERROR',
      name: error?.name,
      cause: typeof error?.code === 'string' ? error.code : undefined,
      at,
    }),
  );
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return _next(error);
  let safeError = error;
  if (error.type === 'entity.too.large') {
    safeError = new AppError(
      413,
      'PAYLOAD_TOO_LARGE',
      error.limit > 65536
        ? 'The picture must not exceed 1 MB.'
        : 'Request bodies must not exceed 64 KiB.',
    );
  } else if (error.type === 'entity.parse.failed') {
    safeError = new AppError(400, 'VALIDATION_ERROR', 'The request body must contain valid JSON.');
  } else if (!(error instanceof AppError) && error?.status === 415) {
    safeError = new AppError(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'Send the request body as uncompressed UTF-8 JSON.',
    );
  } else if (!(error instanceof AppError) && error?.status >= 400 && error?.status < 500) {
    safeError = new AppError(400, 'VALIDATION_ERROR', 'The request could not be read.');
  } else if (!(error instanceof AppError)) {
    safeError = new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
    logUnexpected(error, res.locals.requestId);
  }
  res.status(safeError.status).json({
    error: { code: safeError.code, message: safeError.message, details: safeError.details },
  });
}
