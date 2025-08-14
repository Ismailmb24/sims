import { redirect } from "next/navigation";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function getData() {
  const [students, courses, enrollments] = await Promise.all([
    prisma.student.findMany({
      select: { id: true, studentId: true, user: { select: { id: true, name: true, email: true } } },
      orderBy: { studentId: "asc" },
    }),
    prisma.course.findMany({
      select: { id: true, courseCode: true, title: true },
      orderBy: { courseCode: "asc" },
    }),
    prisma.enrollment.findMany({
      select: {
        id: true,
        status: true,
        student: { select: { id: true, studentId: true, user: { select: { name: true, email: true } } } },
        course: { select: { id: true, courseCode: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { students, courses, enrollments };
}

async function createEnrollment(formData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "REGISTRAR") redirect("/login");

  const studentId = String(formData.get("studentId") || "");
  const courseId = String(formData.get("courseId") || "");
  if (!studentId || !courseId) return;

  // Ensure unique pair; Prisma schema also has @@unique([studentId, courseId])
  const exists = await prisma.enrollment.findFirst({ where: { studentId, courseId } });
  if (exists) return;

  await prisma.enrollment.create({ data: { studentId, courseId } });
  revalidatePath("/dashboard/registrar/enrollments");
}

async function deleteEnrollment(id) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "REGISTRAR") redirect("/login");
  await prisma.enrollment.delete({ where: { id } });
  revalidatePath("/dashboard/registrar/enrollments");
}

export default async function RegistrarEnrollmentsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "REGISTRAR") redirect("/dashboard/student");

  const { students, courses, enrollments } = await getData();

  return (
    <main className="min-h-screen p-8 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Manage Enrollments</h1>
        <p className="text-sm text-gray-500">Enroll or unenroll students from courses</p>
        <div className="text-sm"><a className="underline hover:opacity-80" href="/dashboard/registrar">← Back to Registrar dashboard</a></div>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Create Enrollment</h2>
        <form action={createEnrollment} className="grid gap-3 sm:grid-cols-3 items-end border rounded-lg p-4">
          <div>
            <label className="block text-xs mb-1">Student</label>
            <select name="studentId" className="w-full bg-transparent border rounded px-2 py-1" required>
              <option value="">Select a student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.studentId} — {s.user.name || s.user.email}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1">Course</label>
            <select name="courseId" className="w-full bg-transparent border rounded px-2 py-1" required>
              <option value="">Select a course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseCode} — {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button type="submit" className="px-3 py-1.5 border rounded hover:bg-white/5">Enroll</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Current Enrollments</h2>
        <div className="overflow-x-auto border rounded-lg">
          <table className="min-w-full text-sm">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left p-2">Student</th>
                <th className="text-left p-2">Course</th>
                <th className="text-left p-2">Status</th>
                <th className="text-left p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.length === 0 && (
                <tr>
                  <td className="p-3" colSpan={4}>No enrollments yet.</td>
                </tr>
              )}
              {enrollments.map((e) => (
                <tr key={e.id} className="border-t">
                  <td className="p-2">{e.student.studentId} — {e.student.user.name || e.student.user.email}</td>
                  <td className="p-2">{e.course.courseCode} — {e.course.title}</td>
                  <td className="p-2">{e.status}</td>
                  <td className="p-2">
                    <form action={deleteEnrollment.bind(null, e.id)}>
                      <button type="submit" className="px-2 py-1 border rounded hover:bg-white/5">Remove</button>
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
