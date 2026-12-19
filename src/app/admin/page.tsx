import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdminCookie } from "@/lib/auth";
import { AdminDashboard } from "./AdminDashboard";
import { AdminLogin } from "./AdminLogin";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const signedIn = isAdminCookie((await cookies()).get(ADMIN_COOKIE)?.value);
  return signedIn ? <AdminDashboard /> : <AdminLogin />;
}
