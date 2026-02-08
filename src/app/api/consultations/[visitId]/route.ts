import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { consultationSchema } from "@/lib/validations";

export async function GET(request: NextRequest, { params }: { params: Promise<{ visitId: string }> }) {
  try {
    await requireRole("consultation", "read");
    const { visitId } = await params;

    const consultation = await prisma.consultation.findUnique({
      where: { visitId },
      include: { diagnoses: true },
    });

    if (!consultation) {
      return NextResponse.json({ error: "Consultation not found" }, { status: 404 });
    }
    return NextResponse.json(consultation);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ visitId: string }> }) {
  try {
    const user = await requireRole("consultation", "create");
    const { visitId } = await params;
    const body = await request.json();
    const data = consultationSchema.parse(body);

    // Update visit status to IN_CONSULTATION
    await prisma.visit.update({
      where: { id: visitId },
      data: { status: "IN_CONSULTATION" },
    });

    const consultation = await prisma.consultation.create({
      data: {
        visitId,
        chiefComplaint: data.chiefComplaint || null,
        clinicalNotes: data.clinicalNotes || null,
      },
      include: { diagnoses: true },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "Consultation",
      entityId: consultation.id,
      newValues: data,
    });

    return NextResponse.json(consultation, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ visitId: string }> }) {
  try {
    const user = await requireRole("consultation", "update");
    const { visitId } = await params;
    const body = await request.json();
    const data = consultationSchema.parse(body);

    const consultation = await prisma.consultation.update({
      where: { visitId },
      data: {
        chiefComplaint: data.chiefComplaint,
        clinicalNotes: data.clinicalNotes,
      },
      include: { diagnoses: true },
    });

    await createAuditLog({
      userId: user.id,
      action: "UPDATE",
      entityType: "Consultation",
      entityId: consultation.id,
      newValues: data,
    });

    return NextResponse.json(consultation);
  } catch (error) {
    return handleApiError(error);
  }
}
