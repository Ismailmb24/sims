import { redirect } from "next/navigation";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function getCourses() {
  return prisma.course.findMany({
    select: { id: true, courseCode: true, title: true, credits: true, semester: true, year: true },
    orderBy: { courseCode: "asc" },
  });
}

async function createCourse(formData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "REGISTRAR") redirect("/login");

  const courseCode = String(formData.get("courseCode") || "").trim().toUpperCase();
  const title = String(formData.get("title") || "").trim();
  const credits = Number(formData.get("credits") || 3);
  const semester = String(formData.get("semester") || "").trim();
  const year = Number(formData.get("year") || new Date().getFullYear());
  if (!courseCode || !title || !semester || !year) return;

  // Ensure unique code
  const exists = await prisma.course.findUnique({ where: { courseCode } });
  if (exists) return;

  await prisma.course.create({ data: { courseCode, title, credits, semester, year } });
  revalidatePath("/dashboard/registrar/courses");
}

async function deleteCourse(id) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "REGISTRAR") redirect("/login");
  await prisma.course.delete({ where: { id } });
  revalidatePath("/dashboard/registrar/courses");
}

export default async function RegistrarCoursesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "REGISTRAR") redirect("/dashboard/student");

  const courses = await getCourses();

  return (
    <main className="min-h-screen p-8 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Manage Courses</h1>
        <p className="text-sm text-gray-500">Create and manage course catalog</p>
        <div className="text-sm"><a className="underline hover:opacity-80" href="/dashboard/registrar">← Back to Registrar dashboard</a></div>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Create Course</h2>
        <form action={createCourse} className="grid gap-3 sm:grid-cols-5 items-end border rounded-lg p-4">
          <div>
            <label className="block text-xs mb-1">Code</label>
            <input name="courseCode" type="text" className="w-full bg-transparent border rounded px-2 py-1" placeholder="CSC101" required />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs mb-1">Title</label>
            <input name="title" type="text" className="w-full bg-transparent border rounded px-2 py-1" placeholder="Intro to CS" required />
          </div>
          <div>
            <label className="block text-xs mb-1">Credits</label>
            <input name="credits" type="number" min={1} max={10} defaultValue={3} className="w-full bg-transparent border rounded px-2 py-1" />
          </div>
          <div>
            <label className="block text-xs mb-1">Semester</label>
            <input name="semester" type="text" className="w-full bg-transparent border rounded px-2 py-1" placeholder="Fall" required />
          </div>
          <div>
            <label className="block text-xs mb-1">Year</label>
            <input name="year" type="number" min={2000} max={2100} defaultValue={new Date().getFullYear()} className="w-full bg-transparent border rounded px-2 py-1" required />
          </div>
          <div className="sm:col-span-5">
            <button type="submit" className="px-3 py-1.5 border rounded hover:bg-white/5">Create Course</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Courses</h2>
        <div className="overflow-x-auto border rounded-lg">
          <table className="min-w-full text-sm">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left p-2">Code</th>
                <th className="text-left p-2">Title</th>
                <th className="text-left p-2">Credits</th>
                <th className="text-left p-2">Semester</th>
                <th className="text-left p-2">Year</th>
                <th className="text-left p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.length === 0 && (
                <tr>
                  <td className="p-3" colSpan={6}>No courses yet.</td>
                </tr>
              )}
              {courses.map((c) => (
                <tr key={c.id} className="border-t">
                  <td className="p-2">{c.courseCode}</td>
                  <td className="p-2">{c.title}</td>
                  <td className="p-2">{c.credits}</td>
                  <td className="p-2">{c.semester}</td>
                  <td className="p-2">{c.year}</td>
                  <td className="p-2">
                    <form action={deleteCourse.bind(null, c.id)}>
                      <button type="submit" className="px-2 py-1 border rounded hover:bg-white/5">Delete</button>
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
