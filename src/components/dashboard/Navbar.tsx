"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getReportsApi } from "@/services/reports/reportsApi";

export default function Navbar() {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [callingName, setCallingName] = useState("");

  useEffect(() => {
    let active = true;
    getReportsApi()
      .getSessionUser()
      .then((user) => {
        if (active) setCallingName(user.callingName);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("click", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("click", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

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

      <div ref={dropdownRef} className="relative flex items-center">
        <Image
          src="/reports/images/avatar.png"
          alt="Avatar"
          width={50}
          height={50}
          className="h-[50px] w-[50px] rounded-full object-cover"
        />
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="ml-1 flex items-center gap-1 text-white"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Open user menu"
        >
          <span className="text-[15px]">Hi | {callingName}</span>
          <ChevronDown size={14} />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute -left-20 top-full z-20 min-w-40 rounded border border-gray-200 bg-white py-2 text-gray-800 shadow-lg"
          >
            <Link
              href="/dashboard/change-password"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="block w-full px-6 py-1.5 text-left text-base hover:bg-gray-100"
            >
              Change password
            </Link>
            <Link
              href="/dashboard/edit-profile"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="block w-full px-6 py-1.5 text-left text-base hover:bg-gray-100"
            >
              Edit my profile
            </Link>
            <Link
              href="/login"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="block w-full px-6 py-1.5 text-left text-base hover:bg-gray-100"
            >
              Logout
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
