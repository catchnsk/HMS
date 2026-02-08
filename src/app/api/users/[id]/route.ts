import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import { userUpdateSchema } from "@/lib/validations";
import { hashSync } from "bcryptjs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("user", "read");
    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, username: true, fullName: true, role: true,
        departmentId: true, department: { select: { name: true } },
        isActive: true, consultationFee: true, createdAt: true,
      },
    });

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    return NextResponse.json(user);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole("user", "update");
    const { id } = await params;
    const body = await request.json();
    const data = userUpdateSchema.parse(body);

    const updateData: Record<string, unknown> = {};
    if (data.fullName) updateData.fullName = data.fullName;
    if (data.role) updateData.role = data.role;
    if (data.departmentId !== undefined) updateData.departmentId = data.departmentId;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.consultationFee !== undefined) updateData.consultationFee = data.consultationFee;
    if (data.password) updateData.passwordHash = hashSync(data.password, 12);

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, username: true, fullName: true, role: true, isActive: true },
    });

    await createAuditLog({
      userId: admin.id,
      action: "UPDATE",
      entityType: "User",
      entityId: id,
      newValues: { ...data, password: data.password ? "[redacted]" : undefined },
    });

    return NextResponse.json(user);
  } catch (error) {
    return handleApiError(error);
  }
}
