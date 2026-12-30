import type { Metadata } from "next";
import Flexible from "@/components/configuration/Flexible";

export const metadata: Metadata = { title: "Flexible" };

export default function FlexiblePage() {
  return <Flexible />;
}
