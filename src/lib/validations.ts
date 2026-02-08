import { z } from "zod";

// ─── PATIENT ──────────────────────────────────────────

export const patientCreateSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  phone: z.string().min(1, "Phone is required").max(20),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  bloodGroup: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
});

export const patientUpdateSchema = patientCreateSchema.partial();

// ─── VISIT ────────────────────────────────────────────

export const visitCreateSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  doctorId: z.string().min(1, "Doctor is required"),
  departmentId: z.string().min(1, "Department is required"),
  visitType: z.enum(["OPD", "EMERGENCY"]),
});

export const visitUpdateSchema = z.object({
  status: z.enum(["WAITING", "IN_CONSULTATION", "COMPLETED", "BILLED", "DISCHARGED", "CANCELLED"]),
});

// ─── APPOINTMENT ──────────────────────────────────────

export const appointmentCreateSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  slotStart: z.string().min(1),
  slotEnd: z.string().min(1),
  notes: z.string().optional(),
});

export const appointmentUpdateSchema = z.object({
  status: z.enum(["SCHEDULED", "CHECKED_IN", "COMPLETED", "NO_SHOW", "CANCELLED"]).optional(),
  slotStart: z.string().optional(),
  slotEnd: z.string().optional(),
  notes: z.string().optional(),
});

// ─── CONSULTATION ─────────────────────────────────────

export const consultationSchema = z.object({
  chiefComplaint: z.string().optional(),
  clinicalNotes: z.string().optional(),
});

// ─── VITALS ───────────────────────────────────────────

export const vitalsSchema = z.object({
  bpSystolic: z.number().int().min(0).max(300).optional().nullable(),
  bpDiastolic: z.number().int().min(0).max(200).optional().nullable(),
  pulse: z.number().int().min(0).max(300).optional().nullable(),
  temperature: z.number().min(30).max(45).optional().nullable(),
  weight: z.number().min(0).max(500).optional().nullable(),
  spo2: z.number().int().min(0).max(100).optional().nullable(),
});

// ─── DIAGNOSIS ────────────────────────────────────────

export const diagnosisSchema = z.object({
  icdCode: z.string().min(1),
  description: z.string().min(1),
  isPrimary: z.boolean().default(false),
});

// ─── PRESCRIPTION ─────────────────────────────────────

export const prescriptionItemSchema = z.object({
  drugId: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.string().min(1),
  durationDays: z.number().int().min(1),
  route: z.string().default("Oral"),
  instructions: z.string().optional(),
});

export const prescriptionSchema = z.object({
  items: z.array(prescriptionItemSchema).min(1),
});

// ─── LAB ORDER ────────────────────────────────────────

export const labOrderCreateSchema = z.object({
  testId: z.string().min(1),
  clinicalNotes: z.string().optional(),
});

export const labResultSchema = z.object({
  results: z.array(
    z.object({
      parameterName: z.string().min(1),
      value: z.string().min(1),
      unit: z.string().optional(),
      refRangeLow: z.number().optional().nullable(),
      refRangeHigh: z.number().optional().nullable(),
    })
  ),
});

// ─── INVOICE ──────────────────────────────────────────

export const invoiceItemSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().int().min(1).default(1),
  unitPrice: z.number().min(0),
  itemType: z.string().min(1),
});

export const invoiceUpdateSchema = z.object({
  items: z.array(invoiceItemSchema).optional(),
  discountAmount: z.number().min(0).optional(),
  discountReason: z.string().optional(),
});

// ─── PAYMENT ──────────────────────────────────────────

export const paymentSchema = z.object({
  amount: z.number().positive("Amount must be positive"),
  method: z.enum(["CASH", "CARD", "UPI", "OTHER"]),
  referenceNumber: z.string().optional(),
});

// ─── USER ─────────────────────────────────────────────

export const userCreateSchema = z.object({
  username: z.string().min(3).max(50),
  password: z.string().min(8),
  fullName: z.string().min(1).max(100),
  role: z.enum(["ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST", "LAB_TECH", "PHARMACIST", "BILLING_CLERK"]),
  departmentId: z.string().optional(),
  consultationFee: z.number().optional(),
});

export const userUpdateSchema = z.object({
  fullName: z.string().min(1).max(100).optional(),
  role: z.enum(["ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST", "LAB_TECH", "PHARMACIST", "BILLING_CLERK"]).optional(),
  departmentId: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).optional(),
  consultationFee: z.number().optional().nullable(),
});

// ─── DISCHARGE SUMMARY ───────────────────────────────

export const dischargeSummarySchema = z.object({
  content: z.object({
    chiefComplaint: z.string().optional(),
    diagnosis: z.string().optional(),
    treatmentGiven: z.string().optional(),
    medications: z.string().optional(),
    followUpInstructions: z.string().optional(),
    followUpDate: z.string().optional(),
  }),
});

// ─── DOCTOR SCHEDULE ──────────────────────────────────

export const doctorScheduleSchema = z.object({
  dayOfWeek: z.enum(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"]),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Format: HH:MM"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Format: HH:MM"),
  slotDuration: z.number().int().min(5).max(60).default(15),
  isActive: z.boolean().default(true),
});
