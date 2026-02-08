import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("appointment", "update");
    const { id } = await params;
    const body = await request.json();
    const { status, slotStart, slotEnd } = body;

    const appointment = await prisma.appointment.findUnique({ where: { id } });
    if (!appointment) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (status) updateData.status = status;
    if (slotStart) updateData.slotStart = new Date(slotStart);
    if (slotEnd) updateData.slotEnd = new Date(slotEnd);

    // On CHECK_IN, auto-create visit
    if (status === "CHECKED_IN") {
      const doctor = await prisma.user.findUnique({ where: { id: appointment.doctorId } });
      const today = new Date();
      const startOfDay = new Date(today); startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(today); endOfDay.setHours(23, 59, 59, 999);

      const todayVisitCount = await prisma.visit.count({
        where: {
          departmentId: doctor?.departmentId || undefined,
          checkInTime: { gte: startOfDay, lte: endOfDay },
        },
      });

      const visit = await prisma.visit.create({
        data: {
          patientId: appointment.patientId,
          doctorId: appointment.doctorId,
          departmentId: doctor?.departmentId || "",
          visitType: "OPD",
          tokenNumber: todayVisitCount + 1,
          status: "WAITING",
        },
      });
      updateData.visitId = visit.id;
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: updateData,
      include: { patient: true, doctor: { select: { id: true, fullName: true } } },
    });

    await createAuditLog({
      userId: user.id,
      action: "UPDATE",
      entityType: "Appointment",
      entityId: id,
      oldValues: { status: appointment.status },
      newValues: { status },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
