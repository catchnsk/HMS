import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("invoice", "read");
    const { id } = await params;

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        items: true,
        payments: { include: { receivedBy: { select: { fullName: true } } } },
        visit: { include: { patient: true, doctor: { select: { fullName: true } } } },
      },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }
    return NextResponse.json(invoice);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("invoice", "update");
    const { id } = await params;
    const body = await request.json();

    const invoice = await prisma.invoice.findUnique({ where: { id }, include: { items: true } });
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const { discountAmount, discountReason, items } = body;

    // Discount > 10% requires admin
    if (discountAmount && discountAmount > invoice.subtotal * 0.1 && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Discount > 10% requires admin approval" }, { status: 403 });
    }

    const updateData: Record<string, unknown> = {};
    if (discountAmount !== undefined) {
      updateData.discountAmount = discountAmount;
      updateData.discountReason = discountReason || null;
      updateData.total = invoice.subtotal - discountAmount;
    }

    if (items) {
      await prisma.invoiceItem.deleteMany({ where: { invoiceId: id } });
      await prisma.invoiceItem.createMany({
        data: items.map((i: any) => ({
          invoiceId: id,
          description: i.description,
          quantity: i.quantity || 1,
          unitPrice: i.unitPrice,
          totalPrice: (i.quantity || 1) * i.unitPrice,
          itemType: i.itemType,
        })),
      });
      const newSubtotal = items.reduce((sum: number, i: any) => sum + (i.quantity || 1) * i.unitPrice, 0);
      updateData.subtotal = newSubtotal;
      updateData.total = newSubtotal - (discountAmount || invoice.discountAmount);
    }

    const updated = await prisma.invoice.update({
      where: { id },
      data: updateData,
      include: { items: true, payments: true, visit: { include: { patient: true } } },
    });

    await createAuditLog({
      userId: user.id,
      action: "UPDATE",
      entityType: "Invoice",
      entityId: id,
      newValues: updateData,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
