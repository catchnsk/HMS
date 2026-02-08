import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    await requireRole("prescriptionItem", "read");

    const prescriptions = await prisma.prescription.findMany({
      where: {
        items: { some: { dispensed: false } },
      },
      include: {
        visit: { include: { patient: true, doctor: { select: { fullName: true } } } },
        items: { include: { drug: true, dispensedBy: { select: { fullName: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(prescriptions);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await requireRole("prescriptionItem", "update");
    const body = await request.json();
    const { itemIds } = body;

    if (!itemIds || !Array.isArray(itemIds)) {
      return NextResponse.json({ error: "itemIds array required" }, { status: 400 });
    }

    await prisma.prescriptionItem.updateMany({
      where: { id: { in: itemIds } },
      data: {
        dispensed: true,
        dispensedById: user.id,
        dispensedAt: new Date(),
      },
    });

    for (const itemId of itemIds) {
      await createAuditLog({
        userId: user.id,
        action: "UPDATE",
        entityType: "PrescriptionItem",
        entityId: itemId,
        newValues: { dispensed: true },
      });
    }

    return NextResponse.json({ success: true, dispensedCount: itemIds.length });
  } catch (error) {
    return handleApiError(error);
  }
}
