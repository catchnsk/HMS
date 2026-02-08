import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { diagnosisSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("diagnosis", "create");
    const body = await request.json();

    // Handle delete action
    if (body._action === "delete" && body.id) {
      await prisma.diagnosis.delete({ where: { id: body.id } });
      await createAuditLog({
        userId: user.id,
        action: "DELETE",
        entityType: "Diagnosis",
        entityId: body.id,
      });
      return NextResponse.json({ success: true });
    }

    const data = diagnosisSchema.parse(body);
    const { consultationId } = body;

    if (!consultationId) {
      return NextResponse.json({ error: "consultationId required" }, { status: 400 });
    }

    const diagnosis = await prisma.diagnosis.create({
      data: {
        consultationId,
        icdCode: data.icdCode,
        description: data.description,
        isPrimary: data.isPrimary,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "Diagnosis",
      entityId: diagnosis.id,
      newValues: { icdCode: data.icdCode, description: data.description },
    });

    return NextResponse.json(diagnosis, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
