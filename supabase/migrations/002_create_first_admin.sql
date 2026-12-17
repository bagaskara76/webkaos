-- ============================================================================
-- LANGKAH MEMBUAT AKUN ADMIN PERTAMA DI SUPABASE
-- ============================================================================
-- 1. Buka Supabase Dashboard -> Authentication -> Users -> "Add user"
--    Masukkan email & password admin, lalu klik Create User.
-- 2. Salin UUID user yang baru dibuat, atau jalankan query berikut di SQL Editor
--    dengan mengganti email admin Anda:

INSERT INTO public.admins (id, email)
SELECT id, email
FROM auth.users
WHERE email = 'admin@idiotscircle.com'
ON CONFLICT (id) DO NOTHING;
