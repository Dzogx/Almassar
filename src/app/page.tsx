import { redirect } from "next/navigation";
import { getAuthSession } from "@/server/auth";

export default async function HomePage() {
  const session = await getAuthSession();

  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user as any;

  if (user.status !== "ACTIVE") {
    redirect("/pending-approval");
  }

  if (user.role === "INSPECTOR") {
    redirect("/inspector/dashboard");
  }

  redirect("/teacher/dashboard");
}
