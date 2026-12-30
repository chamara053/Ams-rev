"use client";

// The Back button at the top of a page. The original has none; this is an approved addition.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { backTarget } from "@/lib/navigation";

export default function BackLink() {
  const target = backTarget(usePathname());
  if (!target) return null;
  return (
    <div className="row d-print-none">
      <div className="col-md-12 pl-1 pt-2 pb-2">
        <Link href={target.href} id="buttonBack" className="btn btn-secondary btn-sm">
          <span aria-hidden="true">&larr;</span> {target.label}
        </Link>
      </div>
    </div>
  );
}
