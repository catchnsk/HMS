import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { labResultSchema } from "@/lib/validations";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("labResult", "create");
    const { id } = await params;
    const body = await request.json();
    const data = labResultSchema.parse(body);

    const results = await Promise.all(
      data.results.map((r) => {
        let isAbnormal = false;
        const numValue = parseFloat(r.value);
        if (!isNaN(numValue)) {
          if (r.refRangeLow != null && numValue < r.refRangeLow) isAbnormal = true;
          if (r.refRangeHigh != null && numValue > r.refRangeHigh) isAbnormal = true;
        }
        return prisma.labResult.create({
          data: {
            labOrderId: id,
            parameterName: r.parameterName,
            value: r.value,
            unit: r.unit || null,
            refRangeLow: r.refRangeLow ?? null,
            refRangeHigh: r.refRangeHigh ?? null,
            isAbnormal,
            enteredById: user.id,
          },
        });
      })
    );

    // Update order status to COMPLETED
    await prisma.labOrder.update({
      where: { id },
      data: { status: "COMPLETED" },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "LabResult",
      entityId: id,
      newValues: { resultCount: results.length },
    });

    return NextResponse.json(results, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
