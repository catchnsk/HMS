import {
  LayoutDashboard,
  Users,
  UserPlus,
  Calendar,
  Stethoscope,
  FlaskConical,
  Pill,
  Receipt,
  Settings,
  ClipboardList,
  type LucideIcon,
} from "lucide-react";
import { UserRole } from "@prisma/client";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
}

export const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN"],
  },
  {
    label: "Patients",
    href: "/patients",
    icon: Users,
    roles: ["ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE"],
  },
  {
    label: "Visits",
    href: "/visits",
    icon: ClipboardList,
    roles: ["ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE", "BILLING_CLERK"],
  },
  {
    label: "Appointments",
    href: "/appointments",
    icon: Calendar,
    roles: ["ADMIN", "RECEPTIONIST", "DOCTOR"],
  },
  {
    label: "Doctor Queue",
    href: "/visits?view=queue",
    icon: Stethoscope,
    roles: ["DOCTOR"],
  },
  {
    label: "Lab Queue",
    href: "/lab",
    icon: FlaskConical,
    roles: ["ADMIN", "LAB_TECH", "DOCTOR"],
  },
  {
    label: "Pharmacy",
    href: "/pharmacy",
    icon: Pill,
    roles: ["ADMIN", "PHARMACIST"],
  },
  {
    label: "Billing",
    href: "/billing",
    icon: Receipt,
    roles: ["ADMIN", "BILLING_CLERK"],
  },
  {
    label: "Users",
    href: "/users",
    icon: UserPlus,
    roles: ["ADMIN"],
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["ADMIN"],
  },
];
