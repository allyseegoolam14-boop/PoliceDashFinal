const { createValidationError } = require('../utils/api-error');

function validateWith(validator) {
  return (req, res, next) => {
    try {
      validator(req);
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

function ensureRequiredString(body, field, label = field) {
  const value = body[field];
  if (typeof value !== 'string' || !value.trim()) {
    throw createValidationError(`${label} is required`, { field });
  }
}

function ensureOptionalString(body, field, label = field) {
  const value = body[field];
  if (typeof value !== 'undefined' && typeof value !== 'string') {
    throw createValidationError(`${label} must be a string`, { field });
  }
}

function ensureEmail(body, field, label = field) {
  const value = String(body[field] || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw createValidationError(`${label} must be a valid email address`, { field });
  }
}

function ensureIsoDateIfPresent(body, field, label = field) {
  const value = body[field];
  if (typeof value === 'undefined' || value === null || value === '') return;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw createValidationError(`${label} must be a valid ISO date/time`, { field });
  }
}

function ensureEnum(body, field, values, label = field) {
  const value = body[field];
  if (!values.includes(value)) {
    throw createValidationError(`${label} must be one of: ${values.join(', ')}`, {
      field,
      allowedValues: values,
    });
  }
}

function ensureArrayIfPresent(body, field, label = field) {
  const value = body[field];
  if (typeof value !== 'undefined' && !Array.isArray(value)) {
    throw createValidationError(`${label} must be an array`, { field });
  }
}

function ensureNumberIfPresent(body, field, label = field) {
  const value = body[field];
  if (typeof value === 'undefined' || value === null || value === '') return;

  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw createValidationError(`${label} must be a valid number`, { field });
  }
}

function ensureUuidString(value, field, label = field) {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (typeof value !== 'string' || !uuidRegex.test(value.trim())) {
    throw createValidationError(`${label} must be a valid UUID`, { field });
  }
}

module.exports = {
  validateWith,
  ensureRequiredString,
  ensureOptionalString,
  ensureEmail,
  ensureIsoDateIfPresent,
  ensureEnum,
  ensureArrayIfPresent,
  ensureNumberIfPresent,
  ensureUuidString,
};