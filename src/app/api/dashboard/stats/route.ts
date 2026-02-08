import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, handleApiError } from "@/lib/auth-utils";

export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const today = new Date();
    const startOfDay = new Date(today); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today); endOfDay.setHours(23, 59, 59, 999);

    const [
      todayPatients,
      todayVisits,
      totalPatients,
      pendingLabOrders,
      pendingPrescriptions,
      todayRevenue,
      unpaidInvoices,
      visitsByDepartment,
    ] = await Promise.all([
      prisma.patient.count({ where: { createdAt: { gte: startOfDay, lte: endOfDay } } }),
      prisma.visit.count({ where: { checkInTime: { gte: startOfDay, lte: endOfDay } } }),
      prisma.patient.count(),
      prisma.labOrder.count({ where: { status: { in: ["ORDERED", "SAMPLE_COLLECTED", "PROCESSING"] } } }),
      prisma.prescriptionItem.count({ where: { dispensed: false } }),
      prisma.payment.aggregate({ where: { createdAt: { gte: startOfDay, lte: endOfDay } }, _sum: { amount: true } }),
      prisma.invoice.count({ where: { status: { in: ["UNPAID", "PARTIALLY_PAID"] } } }),
      prisma.visit.groupBy({
        by: ["departmentId"],
        where: { checkInTime: { gte: startOfDay, lte: endOfDay } },
        _count: true,
      }),
    ]);

    // Resolve department names
    const deptIds = visitsByDepartment.map((v) => v.departmentId);
    const departments = await prisma.department.findMany({ where: { id: { in: deptIds } } });
    const deptMap = Object.fromEntries(departments.map((d) => [d.id, d.name]));

    return NextResponse.json({
      todayPatients,
      todayVisits,
      totalPatients,
      pendingLabOrders,
      pendingPrescriptions,
      todayRevenue: todayRevenue._sum.amount || 0,
      unpaidInvoices,
      visitsByDepartment: visitsByDepartment.map((v) => ({
        department: deptMap[v.departmentId] || "Unknown",
        count: v._count,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
