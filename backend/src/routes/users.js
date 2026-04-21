const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { client: supabase } = require('../utils/supabase');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { sendApiError, createApiError } = require('../utils/api-error');
const {
  validateWith,
  ensureRequiredString,
  ensureOptionalString,
  ensureEmail,
  ensureEnum,
  ensureUuidString,
} = require('../middleware/validate');

router.use(requireAuth, requireAdmin);

const USER_ROLES = ['officer', 'admin'];

const validateCreateUser = validateWith((req) => {
  ensureRequiredString(req.body, 'name', 'name');
  ensureRequiredString(req.body, 'email', 'email');
  ensureRequiredString(req.body, 'role', 'role');
  ensureEmail(req.body, 'email', 'email');
  ensureEnum(req.body, 'role', USER_ROLES, 'role');
  ensureOptionalString(req.body, 'badge_number', 'badge_number');
  ensureOptionalString(req.body, 'department', 'department');
});

const validateUpdateUser = validateWith((req) => {
  if (typeof req.body.email !== 'undefined') {
    ensureEmail(req.body, 'email', 'email');
  }
  if (typeof req.body.role !== 'undefined') {
    ensureEnum(req.body, 'role', USER_ROLES, 'role');
  }
  ensureOptionalString(req.body, 'name', 'name');
  ensureOptionalString(req.body, 'badge_number', 'badge_number');
  ensureOptionalString(req.body, 'department', 'department');
});

const validateUserIdParam = validateWith((req) => {
  ensureUuidString(req.params.id, 'id', 'id');
});

function isSupabaseNotFound(error) {
  return error?.code === 'PGRST116' || /no rows|0 rows/i.test(error?.message || '');
}

// Get all users (admin only)
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, badge_number, department, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Get user by ID
router.get('/:id', validateUserIdParam, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      if (isSupabaseNotFound(error)) {
        throw createApiError(404, 'USER_NOT_FOUND', 'User not found');
      }
      throw error;
    }
    res.json(data);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Create user (admin)
router.post('/', validateCreateUser, async (req, res) => {
  try {
    const { name, email, role, badge_number, department } = req.body;
    const id = uuidv4();

    const { data, error } = await supabase
      .from('users')
      .insert([
        {
          id,
          name,
          email,
          role, // 'officer' or 'admin'
          badge_number,
          department,
          created_at: new Date().toISOString(),
        },
      ])
      .select();

    if (error) throw error;
    res.status(201).json(data[0]);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Update user
router.patch('/:id', validateUserIdParam, validateUpdateUser, async (req, res) => {
  try {
    const { name, email, role, badge_number, department } = req.body;

    const { data, error } = await supabase
      .from('users')
      .update({ name, email, role, badge_number, department })
      .eq('id', req.params.id)
      .select();

    if (error) throw error;
    res.json(data[0]);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Delete user
router.delete('/:id', validateUserIdParam, async (req, res) => {
  try {
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ message: 'User deleted' });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

module.exports = router;
