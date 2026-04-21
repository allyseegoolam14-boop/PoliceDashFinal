const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { client: supabase } = require('../utils/supabase');
const { signAuthToken } = require('../utils/jwt');
const { sendApiError, createApiError } = require('../utils/api-error');
const {
  validateWith,
  ensureRequiredString,
  ensureEmail,
} = require('../middleware/validate');

const ALLOW_LEGACY_AUTH = process.env.ALLOW_LEGACY_AUTH === 'true';

async function verifyPassword(user, password) {
  if (user.password_hash) {
    return bcrypt.compare(password, user.password_hash);
  }

  if (!ALLOW_LEGACY_AUTH) {
    return false;
  }

  // Transitional fallback for existing environments without password hashes.
  return password.length > 0;
}

// Login route
router.post(
  '/login',
  validateWith((req) => {
    ensureRequiredString(req.body, 'email', 'email');
    ensureRequiredString(req.body, 'password', 'password');
    ensureEmail(req.body, 'email', 'email');
  }),
  async (req, res) => {
  try {
    const { email, password } = req.body;

    // In production, use Supabase Auth
    // For now, simple validation
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, password_hash')
      .eq('email', email)
      .single();

    if (error || !data) {
      throw createApiError(401, 'AUTH_INVALID_CREDENTIALS', 'Invalid credentials');
    }

    const isPasswordValid = await verifyPassword(data, password);
    if (!isPasswordValid) {
      throw createApiError(401, 'AUTH_INVALID_CREDENTIALS', 'Invalid credentials');
    }

    const token = signAuthToken(data);

    res.json({
      token,
      user: {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
      },
    });
    } catch (error) {
      return sendApiError(res, req, error);
    }
  }
);

// Logout route
router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;
