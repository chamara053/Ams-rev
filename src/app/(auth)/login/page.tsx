"use client";

import LoginCard from "@/components/auth/LoginCard";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  function handleLogin(employeeId: string, password: string) {
    if (employeeId.trim() === "000000000V" && password === "abc123") {
      router.push("/dashboard");
      return;
    }

    throw new Error("Invalid employee ID or password.");
  }

  return (
    <div className="flex justify-center">
      <LoginCard handleLogin={handleLogin} />
    </div>
  );
}
