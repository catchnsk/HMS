import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { labOrderCreateSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const visitId = searchParams.get("visitId");

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (visitId) where.visitId = visitId;

    const orders = await prisma.labOrder.findMany({
      where,
      include: {
        test: true,
        results: true,
        visit: { include: { patient: true } },
        orderedBy: { select: { fullName: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(orders);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const data = labOrderCreateSchema.parse(body);
    const { visitId } = body;

    if (!visitId) {
      return NextResponse.json({ error: "visitId required" }, { status: 400 });
    }

    const order = await prisma.labOrder.create({
      data: {
        visitId,
        testId: data.testId,
        orderedById: user.id,
        clinicalNotes: data.clinicalNotes || null,
      },
      include: { test: true, visit: { include: { patient: true } } },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "LabOrder",
      entityId: order.id,
      newValues: { testId: data.testId, visitId },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
