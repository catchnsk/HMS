import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { patientCreateSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const user = await requireRole("patient", "read");
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where = q
      ? {
          OR: [
            { mrn: { contains: q, mode: "insensitive" as const } },
            { firstName: { contains: q, mode: "insensitive" as const } },
            { lastName: { contains: q, mode: "insensitive" as const } },
            { phone: { contains: q } },
          ],
        }
      : {};

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" } }),
      prisma.patient.count({ where }),
    ]);

    return NextResponse.json({ patients, total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("patient", "create");
    const body = await request.json();
    const data = patientCreateSchema.parse(body);

    const count = await prisma.patient.count();
    const mrn = `MRN-${new Date().getFullYear()}-${String(count + 1).padStart(5, "0")}`;

    const patient = await prisma.patient.create({
      data: {
        mrn,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        gender: data.gender,
        phone: data.phone,
        email: data.email || null,
        address: data.address || null,
        bloodGroup: data.bloodGroup || null,
        emergencyContactName: data.emergencyContactName || null,
        emergencyContactPhone: data.emergencyContactPhone || null,
      },
    });

    await createAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "Patient",
      entityId: patient.id,
      newValues: { mrn, firstName: data.firstName, lastName: data.lastName },
    });

    return NextResponse.json(patient, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
