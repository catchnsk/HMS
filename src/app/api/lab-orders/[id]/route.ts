import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAuth();
    const { id } = await params;

    const order = await prisma.labOrder.findUnique({
      where: { id },
      include: {
        test: true,
        results: true,
        visit: { include: { patient: true } },
        orderedBy: { select: { fullName: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Lab order not found" }, { status: 404 });
    }
    return NextResponse.json(order);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    const order = await prisma.labOrder.update({
      where: { id },
      data: { status },
      include: { test: true, visit: { include: { patient: true } } },
    });

    await createAuditLog({
      userId: user.id,
      action: "UPDATE",
      entityType: "LabOrder",
      entityId: id,
      newValues: { status },
    });

    return NextResponse.json(order);
  } catch (error) {
    return handleApiError(error);
  }
}
