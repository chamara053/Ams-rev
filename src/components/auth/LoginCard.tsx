"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { FormEvent, useState } from "react";

type LoginCardProps = {
  handleLogin: (employeeId: string, password: string) => void | Promise<void>;
};

export default function LoginCard({ handleLogin }: LoginCardProps) {
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await handleLogin(employeeId, password);
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to login. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      className="mx-auto max-w-4xl w-full flex flex-col md:flex-row rounded-2xl shadow-2xl overflow-hidden"
      aria-label="CEB Attendance Management System login"
    >
      <aside className="bg-[#7A121D] flex flex-col items-center justify-center text-center px-8 py-10 md:w-1/2 md:min-h-[500px]">
        <div className="relative h-36 w-36 md:h-44 md:w-44 mb-6">
          <Image

            src="/images/logo (1).png"
            alt="Ceylon Electricity Board"
            fill
            sizes="176px"
            className="object-contain"
            priority
          />
        </div>
        <h1 className="max-w-sm text-2xl md:text-3xl font-bold leading-tight text-white">
          CEB Attendance Management System
        </h1>
      </aside>

      <div className="bg-white/95 backdrop-blur-md p-8 md:p-10 md:w-1/2 flex items-center">
        <form className="w-full" onSubmit={handleSubmit} noValidate>
          <h2 className="mb-8 text-3xl font-bold text-[#7A121D]">LOGIN</h2>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="mb-5">
            <label
              htmlFor="employee-id"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Employee ID
            </label>
            <input
              id="employee-id"
              name="employeeId"
              type="text"
              inputMode="numeric"
              autoComplete="username"
              placeholder="Enter Your Employee ID"
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
              className="h-12 w-full rounded-lg border border-gray-300 bg-white px-4 text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#7A121D] focus:ring-2 focus:ring-[#7A121D]/20"
            />
          </div>

          <div className="mb-7">
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-12 w-full rounded-lg border border-gray-300 bg-white px-4 pr-12 text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#7A121D] focus:ring-2 focus:ring-[#7A121D]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-gray-500 hover:text-[#7A121D]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="h-12 w-full rounded-lg bg-[#7A121D] text-amber-400 font-semibold transition hover:bg-[#5A0C15] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "LOGGING IN..." : "LOGIN"}
          </button>

          <Link
            href="/register"
            className="mt-4 flex h-12 w-full items-center justify-center rounded-lg border-2 border-[#7A121D] text-[#7A121D] font-semibold transition hover:bg-[#7A121D]/10"
          >
            REGISTER
          </Link>
        </form>
      </div>
    </section>
  );
}
