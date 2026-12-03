"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, CircleUserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Navbar() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  function logout() {
    setMenuOpen(false);
    router.push("/login");
  }

  return (
    <header className="h-[68px] bg-[#7d1416] text-white flex items-center px-2.5 border-b border-[#6f1012] shadow-sm">
      <div className="flex items-center min-w-[310px] max-lg:min-w-[220px] max-sm:min-w-[64px]">
        <div className="relative h-[54px] w-[54px] shrink-0 mr-2">
          <Image
            src="/images/logo (1).png"
            alt="Ceylon Electricity Board"
            fill
            sizes="54px"
            className="object-contain"
            priority
          />
        </div>
        <div className="flex flex-col text-[11px] font-bold leading-[1.08] max-lg:hidden">
          <span className="text-[12px]">ලංකා විදුලිබල මණ්ඩලය</span>
          <span className="text-[11px]">இலங்கை மின்சார சபை</span>
          <span className="mt-1 text-[9px] tracking-wide">CEYLON ELECTRICITY BOARD</span>
        </div>
      </div>

      <h2 className="flex-1 mx-5 text-[21px] font-semibold text-[#fff000] max-md:text-[17px] max-md:mx-1 max-sm:text-[14px]">
        Attendance Management System
      </h2>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-[54px] items-center gap-2 text-white"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Open user menu"
        >
          <span className="grid h-14 w-14 place-items-center overflow-hidden rounded-full border-2 border-white/85 bg-[#e8e8e8] max-sm:h-12 max-sm:w-12">
            <CircleUserRound className="h-[52px] w-[52px] fill-[#bfc6c9] text-white" />
          </span>
          <span className="text-base max-md:hidden">Hi | User</span>
          <ChevronDown size={14} />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-12 top-[58px] z-20 w-56 rounded border border-gray-200 bg-white py-1 text-gray-900 shadow-lg"
          >
            <Link
              href="/dashboard/change-password"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="block w-full px-7 py-1.5 text-left text-lg hover:bg-gray-50"
            >
              Change password
            </Link>
            <Link
              href="/dashboard/edit-profile"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="block w-full px-7 py-1.5 text-left text-lg hover:bg-gray-50"
            >
              Edit my profile
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={logout}
              className="block w-full px-7 py-1.5 text-left text-lg hover:bg-red-50 hover:text-[#7d1416]"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
