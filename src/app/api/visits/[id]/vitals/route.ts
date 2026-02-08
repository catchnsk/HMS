import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { vitalsSchema } from "@/lib/validations";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("vitals", "read");
    const { id } = await params;
    const vitals = await prisma.vitals.findMany({
      where: { visitId: id },
      include: { recordedBy: { select: { fullName: true } } },
      orderBy: { recordedAt: "desc" },
    });
    return NextResponse.json(vitals);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("vitals", "create");
    const { id } = await params;
    const body = await request.json();
    const data = vitalsSchema.parse(body);

    const vitals = await prisma.vitals.create({
      data: {
        visitId: id,
        bpSystolic: data.bpSystolic ?? null,
        bpDiastolic: data.bpDiastolic ?? null,
        pulse: data.pulse ?? null,
        temperature: data.temperature ?? null,
        weight: data.weight ?? null,
        spo2: data.spo2 ?? null,
        recordedById: user.id,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "Vitals",
      entityId: vitals.id,
      newValues: data as Record<string, unknown>,
    });

    return NextResponse.json(vitals, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
