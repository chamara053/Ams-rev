import Link from "next/link";
import {
  CalendarDays,
  CarFront,
  ClipboardPen,
  Clock3,
  FileText,
  Flag,
  ListChecks,
  UserCheck,
  UserRoundPen,
} from "lucide-react";
import Navbar from "@/components/dashboard/Navbar";

type DashboardAction = {
  label: string;
  icon: typeof ClipboardPen;
  href?: string;
};

const attendanceActions: DashboardAction[] = [
  {
    label: "Time Card",
    icon: UserCheck,
    href: "/dashboard/attendance/time-card",
  },
  { label: "Leaves", icon: Flag, href: "/dashboard/attendance/leaves" },
  { label: "Movements", icon: CarFront, href: "/dashboard/attendance/movements" },
  {
    label: "Work on Holiday",
    icon: Flag,
    href: "/dashboard/attendance/work-on-holiday",
  },
  { label: "Correction", icon: Clock3, href: "/dashboard/attendance/correction" },
  {
    label: "Submit Time Card",
    icon: CalendarDays,
    href: "/dashboard/attendance/submit-time-card",
  },
];

const configurationActions: DashboardAction[] = [
  {
    label: "Edit Users",
    icon: UserRoundPen,
    href: "/dashboard/user-configuration",
  },
  { label: "Flexible", icon: ListChecks, href: "/dashboard/flexible" },
  {
    label: "Edit Profile",
    icon: UserRoundPen,
    href: "/dashboard/edit-profile",
  },
];

const reportActions: DashboardAction[] = [
  {
    label: "Weekly Time Card",
    icon: CalendarDays,
    href: "/dashboard/reports/weekly-time-card",
  },
  { label: "Duty Roster", icon: FileText, href: "/dashboard/reports/duty-roster" },
  {
    label: "Over Time Application",
    icon: Flag,
    href: "/dashboard/reports/over-time-application",
  },
];

function ActionCard({ action }: { action: DashboardAction }) {
  const Icon = action.icon;

  return (
    <Link
      href={action.href ?? "#"}
      className="dashboard-action dashboard-section-action"
    >
      <Icon className="dashboard-action-icon" aria-hidden="true" />
      <span>{action.label}</span>
    </Link>
  );
}

function DashboardSection({
  title,
  actions,
}: {
  title: string;
  actions: DashboardAction[];
}) {
  return (
    <section className="dashboard-section" aria-labelledby={`${title}-heading`}>
      <h2 id={`${title}-heading`}>{title}</h2>
      <div className="dashboard-actions dashboard-section-actions">
        {actions.map((action) => (
          <ActionCard key={action.label} action={action} />
        ))}
      </div>
    </section>
  );
}

export default function DashboardPage() {
  return (
    <div className="dashboard-shell">
      <Navbar />

      <main className="dashboard-content">
        <section className="dashboard-main">
          <h1>Main Operation</h1>
          <div className="dashboard-actions">
            <Link className="dashboard-action" href="/dashboard/pending-task">
              <ClipboardPen className="dashboard-action-icon" aria-hidden="true" />
              <span>Pending Tasks</span>
            </Link>
            <Link className="dashboard-action" href="/dashboard/my-tasks">
              <UserCheck className="dashboard-action-icon" aria-hidden="true" />
              <span>My Tasks</span>
            </Link>
          </div>
        </section>

        <DashboardSection title="Attendance" actions={attendanceActions} />
        <DashboardSection title="Configuration" actions={configurationActions} />
        <DashboardSection title="Reports" actions={reportActions} />
      </main>
    </div>
  );
}