-- Add password hash column for secure local JWT authentication.
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Optional helper index if you often filter by email during login.
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
