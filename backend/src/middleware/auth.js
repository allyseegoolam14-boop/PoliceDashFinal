const { client: supabase } = require('../utils/supabase');
const { verifyAuthToken } = require('../utils/jwt');
const { sendApiError, createApiError } = require('../utils/api-error');

function parseBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

async function requireAuth(req, res, next) {
  const token = parseBearerToken(req);
  if (!token) {
    return sendApiError(res, req, createApiError(401, 'AUTH_MISSING_TOKEN', 'Missing authorization token'));
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    return sendApiError(
      res,
      req,
      createApiError(401, 'AUTH_INVALID_TOKEN', 'Invalid or expired authorization token')
    );
  }

  const userId = payload.sub;
  if (!userId) {
    return sendApiError(res, req, createApiError(401, 'AUTH_INVALID_TOKEN', 'Invalid authorization token'));
  }

  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role')
      .eq('id', userId)
      .single();

    if (error || !data) {
      return sendApiError(res, req, createApiError(401, 'AUTH_UNAUTHORIZED_USER', 'Unauthorized user'));
    }

    req.authUser = data;
    return next();
  } catch (error) {
    return sendApiError(res, req, error);
  }
}

function requireAdmin(req, res, next) {
  if (!req.authUser) {
    return sendApiError(res, req, createApiError(401, 'AUTH_REQUIRED', 'Authentication required'));
  }
  if (req.authUser.role !== 'admin') {
    return sendApiError(res, req, createApiError(403, 'AUTH_ADMIN_REQUIRED', 'Admin access required'));
  }
  return next();
}

function requireOfficerOrAdmin(req, res, next) {
  if (!req.authUser) {
    return sendApiError(res, req, createApiError(401, 'AUTH_REQUIRED', 'Authentication required'));
  }
  if (!['officer', 'admin'].includes(req.authUser.role)) {
    return sendApiError(
      res,
      req,
      createApiError(403, 'AUTH_OFFICER_OR_ADMIN_REQUIRED', 'Officer or admin access required')
    );
  }
  return next();
}

module.exports = {
  requireAuth,
  requireAdmin,
  requireOfficerOrAdmin,
};
