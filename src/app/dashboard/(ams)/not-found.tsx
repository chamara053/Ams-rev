import Link from "next/link";
import MessageCard from "@/components/layout/MessageCard";

export default function AmsNotFound() {
  return (
    <MessageCard title="Page not found" text="This page does not exist or is not available in this system yet.">
      <Link className="btn btn-danger" href="/dashboard">
        Go to Dashboard
      </Link>
    </MessageCard>
  );
}
