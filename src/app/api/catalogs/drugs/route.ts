import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, handleApiError } from "@/lib/auth-utils";

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";

    const drugs = await prisma.drugCatalog.findMany({
      where: {
        isActive: true,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { genericName: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      take: 20,
      orderBy: { name: "asc" },
    });

    return NextResponse.json(drugs);
  } catch (error) {
    return handleApiError(error);
  }
}
