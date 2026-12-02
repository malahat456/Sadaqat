import { redirect } from "next/navigation";
import { getSession } from "@/app/lib/session";
import AdminDashboardClient from "./AdminDashboardClient";

export default async function AdminPage() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    redirect("/login");
  }

  return <AdminDashboardClient user={session} />;
}
