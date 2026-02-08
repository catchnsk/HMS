import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { paymentSchema } from "@/lib/validations";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("payment", "create");
    const { id } = await params;
    const body = await request.json();
    const data = paymentSchema.parse(body);

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { payments: true },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0) + data.amount;

    const payment = await prisma.payment.create({
      data: {
        invoiceId: id,
        amount: data.amount,
        method: data.method,
        referenceNumber: data.referenceNumber || null,
        receivedById: user.id,
      },
    });

    // Update invoice status
    const newStatus = totalPaid >= invoice.total ? "PAID" : "PARTIALLY_PAID";
    await prisma.invoice.update({ where: { id }, data: { status: newStatus } });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "Payment",
      entityId: payment.id,
      newValues: { amount: data.amount, method: data.method },
    });

    return NextResponse.json(payment, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
