import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AdminUser } from "@/types/database";

/**
 * Verifies the current request belongs to an authenticated admin listed in `public.admins`.
 * Redirects to /admin/login for Server Components.
 */
export async function requireAdmin(): Promise<AdminUser> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/admin/login");
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: adminRow } = await supabase
    .from("admins")
    .select("id, email, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!adminRow) {
    redirect("/admin/login?error=unauthorized");
  }

  return adminRow as AdminUser;
}

/**
 * Verifies admin authorization for API Route Handlers.
 * Returns { admin } on success or { errorResponse } (401/403) on failure.
 */
export async function requireAdminApi(): Promise<
  | { admin: AdminUser; errorResponse?: never }
  | { admin?: never; errorResponse: NextResponse }
> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return {
      errorResponse: NextResponse.json(
        { message: "Supabase belum dikonfigurasi." },
        { status: 503 }
      ),
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { message: "Unauthorized. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }

  const { data: adminRow } = await supabase
    .from("admins")
    .select("id, email, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!adminRow) {
    return {
      errorResponse: NextResponse.json(
        { message: "Forbidden. Akun tidak memiliki akses admin." },
        { status: 403 }
      ),
    };
  }

  return { admin: adminRow as AdminUser };
}
