import { redirect } from "next/navigation";
import { auth } from "@/auth";
import SignOutButton from "@/components/SignOutButton";
import prisma from "@/lib/prisma";

async function getStudentData(userId) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      studentProfile: {
        select: {
          studentId: true,
          status: true,
          enrollments: {
            select: {
              id: true,
              status: true,
              course: { select: { courseCode: true, title: true, credits: true, semester: true, year: true } },
            },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });
}

export default async function StudentDashboard() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "STUDENT") redirect("/dashboard/registrar");

  const data = await getStudentData(session.user.id);
  const profile = data?.studentProfile;
  const enrollments = profile?.enrollments || [];

  return (
    <main className="min-h-screen p-8 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Student Dashboard</h1>
          <p className="text-sm text-gray-500">Welcome, {data?.name || data?.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs px-2 py-1 rounded border">Role: STUDENT</span>
          <SignOutButton />
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">My Profile</h2>
        <div className="border rounded-lg p-4 text-sm">
          <div><span className="text-gray-500">Name:</span> {data?.name || "—"}</div>
          <div><span className="text-gray-500">Email:</span> {data?.email}</div>
          <div><span className="text-gray-500">Student ID:</span> {profile?.studentId || "—"}</div>
          <div><span className="text-gray-500">Status:</span> {profile?.status || "—"}</div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">My Courses</h2>
        <div className="overflow-x-auto border rounded-lg">
          <table className="min-w-full text-sm">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left p-2">Code</th>
                <th className="text-left p-2">Title</th>
                <th className="text-left p-2">Credits</th>
                <th className="text-left p-2">Semester</th>
                <th className="text-left p-2">Year</th>
                <th className="text-left p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.length === 0 && (
                <tr>
                  <td className="p-3" colSpan={6}>No enrollments yet.</td>
                </tr>
              )}
              {enrollments.map((e) => (
                <tr key={e.id} className="border-t">
                  <td className="p-2">{e.course.courseCode}</td>
                  <td className="p-2">{e.course.title}</td>
                  <td className="p-2">{e.course.credits}</td>
                  <td className="p-2">{e.course.semester}</td>
                  <td className="p-2">{e.course.year}</td>
                  <td className="p-2">{e.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
