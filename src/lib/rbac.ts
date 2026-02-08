import { UserRole } from "@prisma/client";

type Action = "create" | "read" | "update" | "delete";

type Resource =
  | "patient"
  | "visit"
  | "appointment"
  | "consultation"
  | "vitals"
  | "diagnosis"
  | "prescription"
  | "prescriptionItem"
  | "labOrder"
  | "labResult"
  | "invoice"
  | "payment"
  | "dischargeSummary"
  | "drugCatalog"
  | "labTestCatalog"
  | "user"
  | "auditLog"
  | "dashboard"
  | "doctorSchedule";

// true = allowed, "own" = allowed only for own records, false = denied
type Permission = boolean | "own" | "assigned" | "linked";

const permissions: Record<UserRole, Partial<Record<Resource, Partial<Record<Action, Permission>>>>> = {
  ADMIN: {
    patient: { create: true, read: true, update: true, delete: true },
    visit: { create: true, read: true, update: true, delete: true },
    appointment: { create: true, read: true, update: true, delete: true },
    consultation: { read: true },
    vitals: { read: true },
    diagnosis: { read: true },
    prescription: { read: true },
    prescriptionItem: { read: true },
    labOrder: { read: true },
    labResult: { read: true },
    invoice: { create: true, read: true, update: true, delete: true },
    payment: { create: true, read: true, update: true, delete: true },
    dischargeSummary: { read: true },
    drugCatalog: { create: true, read: true, update: true, delete: true },
    labTestCatalog: { create: true, read: true, update: true, delete: true },
    user: { create: true, read: true, update: true, delete: true },
    auditLog: { read: true },
    dashboard: { read: true },
    doctorSchedule: { create: true, read: true, update: true, delete: true },
  },
  RECEPTIONIST: {
    patient: { create: true, read: true, update: true },
    visit: { create: true, read: true, update: true },
    appointment: { create: true, read: true, update: true, delete: true },
    prescription: { read: true },
    dischargeSummary: { read: true },
    doctorSchedule: { read: true },
    dashboard: { read: false },
  },
  DOCTOR: {
    patient: { read: true },
    visit: { read: "own", update: "own" },
    appointment: { read: "own" },
    consultation: { create: true, read: "own", update: "own" },
    vitals: { read: true },
    diagnosis: { create: true, read: "own", update: "own" },
    prescription: { create: true, read: "own", update: "own" },
    prescriptionItem: { create: true, read: "own", update: "own" },
    labOrder: { create: true, read: true },
    labResult: { read: true },
    dischargeSummary: { create: true, read: "own", update: "own" },
    drugCatalog: { read: true },
    labTestCatalog: { read: true },
    dashboard: { read: "own" },
    doctorSchedule: { read: "own", update: "own" },
  },
  NURSE: {
    patient: { read: true },
    visit: { read: "assigned" },
    consultation: { read: "assigned" },
    vitals: { create: true, read: true, update: true },
    diagnosis: { read: "assigned" },
    prescription: { read: "assigned" },
    labOrder: { read: true },
    labResult: { read: true },
    doctorSchedule: { read: true },
  },
  LAB_TECH: {
    patient: { read: true },
    visit: { read: "linked" },
    labOrder: { read: true, update: true },
    labResult: { create: true, read: true, update: true },
    labTestCatalog: { read: true },
  },
  PHARMACIST: {
    patient: { read: true },
    visit: { read: "linked" },
    prescription: { read: true },
    prescriptionItem: { read: true, update: true },
    drugCatalog: { read: true },
  },
  BILLING_CLERK: {
    patient: { read: true },
    visit: { read: true },
    prescription: { read: true },
    labOrder: { read: true },
    invoice: { create: true, read: true, update: true },
    payment: { create: true, read: true },
    drugCatalog: { read: true },
    labTestCatalog: { read: true },
  },
};

export function checkPermission(
  role: UserRole,
  resource: Resource,
  action: Action
): Permission {
  const rolePerms = permissions[role];
  if (!rolePerms) return false;
  const resourcePerms = rolePerms[resource];
  if (!resourcePerms) return false;
  return resourcePerms[action] ?? false;
}

export function hasPermission(
  role: UserRole,
  resource: Resource,
  action: Action
): boolean {
  const perm = checkPermission(role, resource, action);
  return perm !== false;
}

export type { Resource, Action, Permission };
