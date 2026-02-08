import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    await requireRole("invoice", "read");
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        visit: { include: { patient: true } },
        payments: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(invoices);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("invoice", "create");
    const body = await request.json();
    const { visitId } = body;

    if (!visitId) {
      return NextResponse.json({ error: "visitId required" }, { status: 400 });
    }

    const visit = await prisma.visit.findUnique({
      where: { id: visitId },
      include: {
        doctor: { select: { consultationFee: true } },
        labOrders: { include: { test: true } },
        prescription: { include: { items: { include: { drug: true }, where: { dispensed: true } } } },
      },
    });

    if (!visit) {
      return NextResponse.json({ error: "Visit not found" }, { status: 404 });
    }

    // Generate invoice number
    const count = await prisma.invoice.count();
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;

    // Build items
    const items: { description: string; quantity: number; unitPrice: number; totalPrice: number; itemType: string }[] = [];

    // Consultation fee
    const fee = visit.doctor.consultationFee || 0;
    if (fee > 0) {
      items.push({ description: "Consultation Fee", quantity: 1, unitPrice: fee, totalPrice: fee, itemType: "consultation" });
    }

    // Lab tests
    for (const order of visit.labOrders) {
      items.push({
        description: order.test.name,
        quantity: 1,
        unitPrice: order.test.price,
        totalPrice: order.test.price,
        itemType: "lab",
      });
    }

    // Medications
    if (visit.prescription) {
      for (const item of visit.prescription.items) {
        const price = item.drug.unitPrice * item.durationDays;
        items.push({
          description: `${item.drug.name} - ${item.dosage} ${item.frequency} x ${item.durationDays} days`,
          quantity: item.durationDays,
          unitPrice: item.drug.unitPrice,
          totalPrice: price,
          itemType: "medication",
        });
      }
    }

    const subtotal = items.reduce((sum, i) => sum + i.totalPrice, 0);

    const invoice = await prisma.invoice.create({
      data: {
        visitId,
        invoiceNumber,
        status: "UNPAID",
        subtotal,
        total: subtotal,
        createdById: user.id,
        items: { create: items },
      },
      include: { items: true, visit: { include: { patient: true } } },
    });

    // Update visit status to BILLED
    await prisma.visit.update({ where: { id: visitId }, data: { status: "BILLED" } });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "Invoice",
      entityId: invoice.id,
      newValues: { invoiceNumber, total: subtotal },
    });

    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
