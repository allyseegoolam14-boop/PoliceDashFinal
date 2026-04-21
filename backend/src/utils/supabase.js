const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing SUPABASE_URL and a backend key (SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY)');
}

const supabase = createClient(supabaseUrl, supabaseKey);

const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'complaint-evidence';
const SIGNED_URL_EXPIRES_IN = Number(process.env.SIGNED_URL_EXPIRES_IN || 900);

async function uploadStorageObject(path, file) {
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file.buffer, {
    cacheControl: '3600',
    contentType: file.mimetype,
    upsert: false,
  });
  if (error) throw error;
}

async function createSignedStorageUrl(path) {
  const { data, error } = await supabase.storage.from(STORAGE_BUCKET).createSignedUrl(path, SIGNED_URL_EXPIRES_IN);
  if (error) throw error;
  return data.signedUrl;
}

async function uploadEvidenceObject(path, file) {
  await uploadStorageObject(path, file);
}

async function createEvidenceSignedUrl(path) {
  return createSignedStorageUrl(path);
}

module.exports = {
  client: supabase,
  STORAGE_BUCKET,
  SIGNED_URL_EXPIRES_IN,
  uploadStorageObject,
  createSignedStorageUrl,
  uploadEvidenceObject,
  createEvidenceSignedUrl,
};
