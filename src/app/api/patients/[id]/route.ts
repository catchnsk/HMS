import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { patientUpdateSchema } from "@/lib/validations";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("patient", "read");
    const { id } = await params;

    const patient = await prisma.patient.findUnique({
      where: { id },
      include: {
        visits: {
          include: {
            doctor: { select: { id: true, fullName: true } },
            department: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }
    return NextResponse.json(patient);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("patient", "update");
    const { id } = await params;
    const body = await request.json();
    const data = patientUpdateSchema.parse(body);

    const existing = await prisma.patient.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    const patient = await prisma.patient.update({
      where: { id },
      data: {
        ...data,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "UPDATE",
      entityType: "Patient",
      entityId: id,
      oldValues: { firstName: existing.firstName, lastName: existing.lastName },
      newValues: data,
    });

    return NextResponse.json(patient);
  } catch (error) {
    return handleApiError(error);
  }
}
