import { redirect } from "next/navigation";
import { auth } from "@/auth";
import SignOutButton from "@/components/SignOutButton";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

async function getStudents() {
  return prisma.user.findMany({
    where: { role: "STUDENT" },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  });
}

async function deleteStudentById(id) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "REGISTRAR") {
    redirect("/login");
  }
  // Delete user (cascade will remove related Student/Enrollments if present)
  await prisma.user.delete({ where: { id } });
  revalidatePath("/dashboard/registrar");
}

async function createStudent(formData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "REGISTRAR") redirect("/login");

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!name || !email || !password) return;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return; // skip silently; could add feedback later

  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, password: hashed, role: "STUDENT" },
    select: { id: true, name: true, email: true },
  });

  const [firstName, ...rest] = name.split(/\s+/);
  const lastName = rest.join(" ") || firstName || "";
  const yyyy = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const studentId = `S${yyyy}${rand}`;

  await prisma.student.create({
    data: { studentId, userId: user.id, firstName: firstName || "Student", lastName: lastName || "User", email },
  });

  revalidatePath("/dashboard/registrar");
}

export default async function RegistrarDashboard() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "REGISTRAR") redirect("/dashboard/student");

  const students = await getStudents();

  return (
    <main className="min-h-screen p-8 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Registrar Dashboard</h1>
          <p className="text-sm text-gray-500">Manage students, courses and enrollments</p>
          <div className="mt-2 text-sm">
            <a className="underline hover:opacity-80 mr-4" href="/dashboard/registrar/courses">Go to Courses</a>
            <a className="underline hover:opacity-80" href="/dashboard/registrar/enrollments">Go to Enrollments</a>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs px-2 py-1 rounded border">Role: REGISTRAR</span>
          <SignOutButton />
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Add Student</h2>
        <form action={createStudent} className="grid gap-3 sm:grid-cols-4 items-end border rounded-lg p-4">
          <div className="sm:col-span-1">
            <label className="block text-xs mb-1">Full name</label>
            <input name="name" type="text" className="w-full bg-transparent border rounded px-2 py-1" placeholder="Jane Doe" required />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs mb-1">Email</label>
            <input name="email" type="email" className="w-full bg-transparent border rounded px-2 py-1" placeholder="jane@example.com" required />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-xs mb-1">Temp password</label>
            <input name="password" type="password" className="w-full bg-transparent border rounded px-2 py-1" placeholder="••••••••" required />
          </div>
          <div className="sm:col-span-4">
            <button type="submit" className="px-3 py-1.5 border rounded hover:bg-white/5">Create Student</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Students</h2>
        <div className="overflow-x-auto border rounded-lg">
          <table className="min-w-full text-sm">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left p-2">Name</th>
                <th className="text-left p-2">Email</th>
                <th className="text-left p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 && (
                <tr>
                  <td className="p-3" colSpan={3}>No students found.</td>
                </tr>
              )}
              {students.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="p-2">{s.name || "—"}</td>
                  <td className="p-2">{s.email}</td>
                  <td className="p-2">
                    <form action={deleteStudentById.bind(null, s.id)}>
                      <button type="submit" className="px-2 py-1 border rounded hover:bg-white/5">
                        Remove
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
