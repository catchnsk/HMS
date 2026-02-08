import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, handleApiError } from "@/lib/auth-utils";

const DAY_MAP: Record<number, string> = {
  0: "SUNDAY", 1: "MONDAY", 2: "TUESDAY", 3: "WEDNESDAY",
  4: "THURSDAY", 5: "FRIDAY", 6: "SATURDAY",
};

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get("doctorId");
    const dateStr = searchParams.get("date");

    if (!doctorId || !dateStr) {
      return NextResponse.json({ error: "doctorId and date required" }, { status: 400 });
    }

    const date = new Date(dateStr);
    const dayOfWeek = DAY_MAP[date.getDay()];

    const schedule = await prisma.doctorSchedule.findUnique({
      where: { doctorId_dayOfWeek: { doctorId, dayOfWeek: dayOfWeek as any } },
    });

    if (!schedule || !schedule.isActive) {
      return NextResponse.json({ slots: [], message: "Doctor not available on this day" });
    }

    // Generate all slots
    const [startH, startM] = schedule.startTime.split(":").map(Number);
    const [endH, endM] = schedule.endTime.split(":").map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const duration = schedule.slotDuration;

    const allSlots: { start: string; end: string; startTime: Date; endTime: Date }[] = [];
    for (let m = startMinutes; m + duration <= endMinutes; m += duration) {
      const slotStart = new Date(date);
      slotStart.setHours(Math.floor(m / 60), m % 60, 0, 0);
      const slotEnd = new Date(date);
      slotEnd.setHours(Math.floor((m + duration) / 60), (m + duration) % 60, 0, 0);
      allSlots.push({
        start: slotStart.toISOString(),
        end: slotEnd.toISOString(),
        startTime: slotStart,
        endTime: slotEnd,
      });
    }

    // Get booked appointments
    const startOfDay = new Date(date); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date); endOfDay.setHours(23, 59, 59, 999);

    const booked = await prisma.appointment.findMany({
      where: {
        doctorId,
        slotStart: { gte: startOfDay, lte: endOfDay },
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
      },
      include: { patient: { select: { firstName: true, lastName: true, mrn: true } } },
    });

    const slots = allSlots.map((slot) => {
      const booking = booked.find(
        (b) => b.slotStart.getTime() === slot.startTime.getTime()
      );
      return {
        start: slot.start,
        end: slot.end,
        available: !booking,
        appointment: booking || null,
      };
    });

    return NextResponse.json({ slots });
  } catch (error) {
    return handleApiError(error);
  }
}
