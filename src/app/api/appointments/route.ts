import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { appointmentCreateSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    await requireRole("appointment", "read");
    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get("doctorId");
    const dateParam = searchParams.get("date");
    const status = searchParams.get("status");

    const date = dateParam ? new Date(dateParam) : new Date();
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const where: Record<string, unknown> = {
      slotStart: { gte: startOfDay, lte: endOfDay },
    };
    if (doctorId) where.doctorId = doctorId;
    if (status) where.status = status;

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        patient: true,
        doctor: { select: { id: true, fullName: true } },
      },
      orderBy: { slotStart: "asc" },
    });

    return NextResponse.json(appointments);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("appointment", "create");
    const body = await request.json();
    const data = appointmentCreateSchema.parse(body);

    // Check for conflicts
    const conflict = await prisma.appointment.findFirst({
      where: {
        doctorId: data.doctorId,
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
        OR: [
          { slotStart: { lt: new Date(data.slotEnd) }, slotEnd: { gt: new Date(data.slotStart) } },
        ],
      },
    });

    if (conflict) {
      return NextResponse.json({ error: "Time slot conflict" }, { status: 409 });
    }

    const appointment = await prisma.appointment.create({
      data: {
        patientId: data.patientId,
        doctorId: data.doctorId,
        slotStart: new Date(data.slotStart),
        slotEnd: new Date(data.slotEnd),
        notes: data.notes || null,
      },
      include: { patient: true, doctor: { select: { id: true, fullName: true } } },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "Appointment",
      entityId: appointment.id,
      newValues: data,
    });

    return NextResponse.json(appointment, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
