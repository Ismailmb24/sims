import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const body = await req.json();
    const { name, email, password, role } = body || {};

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const existing = await prisma.user?.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 10);

    // Ensure role is one of allowed values, default to STUDENT
    const allowed = new Set(["REGISTRAR", "LECTURER", "STUDENT"]);
    const finalRole = allowed.has(role) ? role : "STUDENT";

    const user = await prisma.user.create({
      data: { name, email, password: hashed, role: finalRole },
      select: { id: true, name: true, email: true, role: true }
    });

    // Auto-create Student profile for student users
    if (user.role === "STUDENT") {
      const [firstName, ...rest] = (user.name || "").trim().split(/\s+/);
      const lastName = rest.join(" ") || firstName || "";
      const yyyy = new Date().getFullYear();
      const rand = Math.floor(1000 + Math.random() * 9000); // 4-digit
      const studentId = `S${yyyy}${rand}`;

      await prisma.student.create({
        data: {
          studentId,
          userId: user.id,
          firstName: firstName || "Student",
          lastName: lastName || "User",
          email: user.email,
        },
      });
    }

    return NextResponse.json({ user }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
