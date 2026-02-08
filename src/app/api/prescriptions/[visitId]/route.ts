import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { prescriptionSchema } from "@/lib/validations";

export async function GET(request: NextRequest, { params }: { params: Promise<{ visitId: string }> }) {
  try {
    await requireRole("prescription", "read");
    const { visitId } = await params;

    const prescription = await prisma.prescription.findUnique({
      where: { visitId },
      include: { items: { include: { drug: true, dispensedBy: { select: { fullName: true } } } } },
    });

    if (!prescription) {
      return NextResponse.json({ error: "Prescription not found" }, { status: 404 });
    }
    return NextResponse.json(prescription);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ visitId: string }> }) {
  try {
    const user = await requireRole("prescription", "create");
    const { visitId } = await params;
    const body = await request.json();
    const data = prescriptionSchema.parse(body);

    // Create or update prescription
    let prescription = await prisma.prescription.findUnique({ where: { visitId } });

    if (!prescription) {
      prescription = await prisma.prescription.create({
        data: { visitId, createdById: user.id },
      });
    }

    // Delete existing items and recreate
    await prisma.prescriptionItem.deleteMany({ where: { prescriptionId: prescription.id } });

    await prisma.prescriptionItem.createMany({
      data: data.items.map((item) => ({
        prescriptionId: prescription.id,
        drugId: item.drugId,
        dosage: item.dosage,
        frequency: item.frequency,
        durationDays: item.durationDays,
        route: item.route || "Oral",
        instructions: item.instructions || null,
      })),
    });

    const result = await prisma.prescription.findUnique({
      where: { id: prescription.id },
      include: { items: { include: { drug: true } } },
    });

    await createAuditLog({
      userId: user.id,
      action: prescription ? "UPDATE" : "CREATE",
      entityType: "Prescription",
      entityId: prescription.id,
      newValues: { itemCount: data.items.length },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
