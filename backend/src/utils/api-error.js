class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function createApiError(status, code, message, details = null) {
  return new ApiError(status, code, message, details);
}

function createValidationError(message, details = null) {
  return new ApiError(400, 'VALIDATION_ERROR', message, details);
}

function sendApiError(res, req, error, fallbackMessage = 'Internal Server Error') {
  const status = Number.isInteger(error?.status) ? error.status : 500;
  const code = error?.code || 'INTERNAL_ERROR';
  const message = error?.message || fallbackMessage;
  const details = error?.details || null;

  return res.status(status).json({
    error: message,
    errorCode: code,
    details,
    requestId: req?.requestId || null,
  });
}

module.exports = {
  ApiError,
  createApiError,
  createValidationError,
  sendApiError,
};