import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function Home() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const { user } = session;
  if (user.role === "REGISTRAR") redirect("/dashboard/registrar");
  // Default students to student dashboard; lecturers can be extended later
  return redirect("/dashboard/student");
}
