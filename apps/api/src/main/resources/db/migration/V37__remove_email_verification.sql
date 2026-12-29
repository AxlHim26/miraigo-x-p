-- Sign-up no longer confirms email addresses: drop the verification tokens and flags.
DROP TABLE IF EXISTS public.email_verification_tokens;
ALTER TABLE IF EXISTS public.users DROP COLUMN IF EXISTS email_verified;
ALTER TABLE IF EXISTS public.users DROP COLUMN IF EXISTS email_verified_at;
