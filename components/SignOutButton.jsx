"use client";
import { signOut } from "next-auth/react";

export default function SignOutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="px-3 py-2 border rounded hover:bg-white/5"
    >
      Sign out
    </button>
  );
}
