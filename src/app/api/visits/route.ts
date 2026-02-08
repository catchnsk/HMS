import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, requireAuth, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { visitCreateSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);

    const status = searchParams.get("status");
    const doctorId = searchParams.get("doctorId");
    const patientId = searchParams.get("patientId");
    const dateParam = searchParams.get("date");

    // Default to today
    const date = dateParam ? new Date(dateParam) : new Date();
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Build where clause
    const where: Record<string, unknown> = {
      checkInTime: {
        gte: startOfDay,
        lte: endOfDay,
      },
    };

    if (status) {
      where.status = status;
    }

    if (doctorId) {
      where.doctorId = doctorId;
    }

    if (patientId) {
      where.patientId = patientId;
    }

    // If user is a doctor, default to their own visits
    if (user.role === "DOCTOR" && !doctorId) {
      where.doctorId = user.id;
    }

    const visits = await prisma.visit.findMany({
      where,
      include: {
        patient: true,
        doctor: {
          select: {
            id: true,
            fullName: true,
            role: true,
            departmentId: true,
          },
        },
        department: true,
      },
      orderBy: {
        tokenNumber: "asc",
      },
    });

    return NextResponse.json(visits);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("visit", "create");
    const body = await request.json();
    const data = visitCreateSchema.parse(body);

    // Auto-generate daily token number: count today's visits for that department + 1
    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const todayVisitCount = await prisma.visit.count({
      where: {
        departmentId: data.departmentId,
        checkInTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const tokenNumber = todayVisitCount + 1;

    const visit = await prisma.visit.create({
      data: {
        patientId: data.patientId,
        doctorId: data.doctorId,
        departmentId: data.departmentId,
        visitType: data.visitType,
        tokenNumber,
        status: "WAITING",
      },
      include: {
        patient: true,
        doctor: {
          select: {
            id: true,
            fullName: true,
            role: true,
            departmentId: true,
          },
        },
        department: true,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "Visit",
      entityId: visit.id,
      newValues: {
        patientId: data.patientId,
        doctorId: data.doctorId,
        departmentId: data.departmentId,
        visitType: data.visitType,
        tokenNumber,
      },
    });

    return NextResponse.json(visit, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation failed", details: (error as any).errors },
        { status: 400 }
      );
    }
    return handleApiError(error);
  }
}
