import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await params;

    const visit = await prisma.visit.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: { select: { id: true, fullName: true, consultationFee: true } },
        department: true,
        consultation: { include: { diagnoses: true } },
        prescription: { include: { items: { include: { drug: true } } } },
        labOrders: { include: { test: true, results: true } },
        vitals: { orderBy: { recordedAt: "desc" } },
        invoice: { include: { items: true, payments: true } },
        dischargeSummary: true,
      },
    });

    if (!visit) {
      return NextResponse.json({ error: "Visit not found" }, { status: 404 });
    }
    return NextResponse.json(visit);
  } catch (error) {
    return handleApiError(error);
  }
}

const validTransitions: Record<string, string[]> = {
  WAITING: ["IN_CONSULTATION", "CANCELLED"],
  IN_CONSULTATION: ["COMPLETED", "CANCELLED"],
  COMPLETED: ["BILLED"],
  BILLED: ["DISCHARGED"],
};

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    const visit = await prisma.visit.findUnique({ where: { id } });
    if (!visit) {
      return NextResponse.json({ error: "Visit not found" }, { status: 404 });
    }

    const allowed = validTransitions[visit.status] || [];
    if (!allowed.includes(status)) {
      return NextResponse.json(
        { error: `Cannot transition from ${visit.status} to ${status}` },
        { status: 400 }
      );
    }

    const updated = await prisma.visit.update({
      where: { id },
      data: { status },
      include: {
        patient: true,
        doctor: { select: { id: true, fullName: true } },
        department: true,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "UPDATE",
      entityType: "Visit",
      entityId: id,
      oldValues: { status: visit.status },
      newValues: { status },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
