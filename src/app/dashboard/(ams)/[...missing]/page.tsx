import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Page not found" };

// Catches every signed-in address without a page of its own, so "not found" keeps the AMS frame.
export default function MissingPage() {
  notFound();
}
