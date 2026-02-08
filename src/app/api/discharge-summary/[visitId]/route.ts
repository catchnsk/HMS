import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest, { params }: { params: Promise<{ visitId: string }> }) {
  try {
    await requireRole("dischargeSummary", "read");
    const { visitId } = await params;

    const summary = await prisma.dischargeSummary.findUnique({ where: { visitId } });
    if (!summary) {
      // Auto-populate from visit data
      const visit = await prisma.visit.findUnique({
        where: { id: visitId },
        include: {
          patient: true,
          doctor: { select: { fullName: true } },
          consultation: { include: { diagnoses: true } },
          prescription: { include: { items: { include: { drug: true } } } },
          vitals: { orderBy: { recordedAt: "desc" }, take: 1 },
          labOrders: { include: { test: true, results: true }, where: { status: "COMPLETED" } },
        },
      });

      if (!visit) return NextResponse.json({ error: "Visit not found" }, { status: 404 });

      const diagnoses = visit.consultation?.diagnoses.map((d) => `${d.icdCode} - ${d.description}`).join(", ") || "";
      const medications = visit.prescription?.items.map((i) => `${i.drug.name} ${i.dosage} ${i.frequency} x ${i.durationDays}d`).join("\n") || "";

      return NextResponse.json({
        exists: false,
        template: {
          chiefComplaint: visit.consultation?.chiefComplaint || "",
          diagnosis: diagnoses,
          treatmentGiven: visit.consultation?.clinicalNotes || "",
          medications,
          followUpInstructions: "",
          followUpDate: "",
        },
      });
    }

    return NextResponse.json({ exists: true, ...summary });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ visitId: string }> }) {
  try {
    const user = await requireRole("dischargeSummary", "create");
    const { visitId } = await params;
    const body = await request.json();
    const { content, finalize } = body;

    let summary = await prisma.dischargeSummary.findUnique({ where: { visitId } });

    if (summary) {
      if (summary.status === "FINALIZED") {
        return NextResponse.json({ error: "Summary already finalized" }, { status: 400 });
      }
      summary = await prisma.dischargeSummary.update({
        where: { visitId },
        data: {
          content,
          status: finalize ? "FINALIZED" : "DRAFT",
          finalizedAt: finalize ? new Date() : null,
        },
      });
    } else {
      summary = await prisma.dischargeSummary.create({
        data: {
          visitId,
          content,
          status: finalize ? "FINALIZED" : "DRAFT",
          createdById: user.id,
          finalizedAt: finalize ? new Date() : null,
        },
      });
    }

    if (finalize) {
      await prisma.visit.update({ where: { id: visitId }, data: { status: "DISCHARGED" } });
    }

    await createAuditLog({
      userId: user.id,
      action: summary ? "UPDATE" : "CREATE",
      entityType: "DischargeSummary",
      entityId: summary.id,
      newValues: { finalize },
    });

    return NextResponse.json(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
