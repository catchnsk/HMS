import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { userCreateSchema } from "@/lib/validations";
import { hashSync } from "bcryptjs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireRole("user", "read");
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");
    const activeOnly = searchParams.get("active") !== "false";

    const where: Record<string, unknown> = {};
    if (role) where.role = role;
    if (activeOnly) where.isActive = true;

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        username: true,
        fullName: true,
        role: true,
        departmentId: true,
        department: { select: { name: true } },
        isActive: true,
        consultationFee: true,
        createdAt: true,
      },
      orderBy: { fullName: "asc" },
    });

    return NextResponse.json(users);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireRole("user", "create");
    const body = await request.json();
    const data = userCreateSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { username: data.username } });
    if (existing) {
      return NextResponse.json({ error: "Username already exists" }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        username: data.username,
        passwordHash: hashSync(data.password, 12),
        fullName: data.fullName,
        role: data.role,
        departmentId: data.departmentId || null,
        consultationFee: data.consultationFee || null,
      },
      select: { id: true, username: true, fullName: true, role: true },
    });

    await createAuditLog({
      userId: admin.id,
      action: "CREATE",
      entityType: "User",
      entityId: user.id,
      newValues: { username: data.username, role: data.role },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
