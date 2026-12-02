import {requestTrigger} from "../../../../../server/fleet/request-trigger";
import { eq, sql } from "drizzle-orm";
import { getDb } from "../../../../../db";
import { bookings } from "../../../../../db/schema";
import { isAdminSession } from "../../../../../server/admin-session";
import { clearBookingFromGoogleSheet, syncBookingToGoogleSheet } from "../../../../../server/google-sheets";
import { notifyConfirmedBooking } from "../../../../../server/whatsapp";
import { isYachtId, YACHTS } from "../../../../lib/pricing";
import {fleetFailure} from '../../../../../server/fleet/engine';

type UpdatePayload = {
  status?: "pending" | "confirmed" | "cancelled";
  totalAed?: number;
  commissionAed?: number;
  paidAed?: number;
  adminNotes?: string;
  guestName?: string;
  guestPhone?: string;
  guestEmail?: string;
  charterDate?: string;
  startTime?: string;
  durationHours?: number;
  guestCount?: number;
  yachtId?: string;
  notes?: string;
};

function clean(value: unknown, fallback: string, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : fallback;
}

export async function PATCH(request: Request, context: { params: Promise<{ bookingId: string }> }) {
  if (!(await isAdminSession())) {
    return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const { bookingId } = await context.params;
    const payload = (await request.json()) as UpdatePayload;
    const db = getDb();
    const [current] = await db.select().from(bookings).where(eq(bookings.bookingId, bookingId)).limit(1);
    if (!current) return Response.json({ error: "Booking not found." }, { status: 404 });

    const status = ["pending", "confirmed", "cancelled"].includes(payload.status ?? "")
      ? payload.status!
      : current.status;
    const amount = (value: unknown, fallback: number) => {
      const number = Number(value);
      return Number.isFinite(number) && number >= 0 ? number : fallback;
    };
    const now = new Date().toISOString();
    const guestName = clean(payload.guestName, current.guestName, 100);
    const guestPhone = clean(payload.guestPhone, current.guestPhone, 24);
    const guestEmail = clean(payload.guestEmail, current.guestEmail, 150);
    const charterDate = clean(payload.charterDate, current.charterDate, 10);
    const startTime = clean(payload.startTime, current.startTime, 5);
    const durationHours = amount(payload.durationHours, current.durationHours);
    const guestCount = amount(payload.guestCount, current.guestCount);
    const yachtId = typeof payload.yachtId === "string" && isYachtId(payload.yachtId) ? payload.yachtId : null;
    const yacht = yachtId ? YACHTS[yachtId] : null;

    if (guestName.length < 2 || guestPhone.replace(/\D/g, "").length < 8) {
      return Response.json({ error: "Enter a valid guest name and phone number." }, { status: 400 });
    }
    if (guestEmail && !/^\S+@\S+\.\S+$/.test(guestEmail)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(charterDate) || !/^\d{2}:\d{2}$/.test(startTime)) {
      return Response.json({ error: "Enter a valid charter date and time." }, { status: 400 });
    }
    if (durationHours < 0.5 || durationHours > 24) return Response.json({ error: "Duration must be between 0.5 and 24 hours." }, { status: 400 });
    if (!Number.isInteger(guestCount) || guestCount < 1 || (yacht && guestCount > yacht.maxGuests)) {
      return Response.json({ error: yacht ? `${yacht.shortName} can host 1 to ${yacht.maxGuests} guests.` : "Enter a valid guest count." }, { status: 400 });
    }

    if (current.status === "confirmed" && status === "confirmed" && typeof payload.notes === "string" && clean(payload.notes,current.notes,1000) !== current.notes) {
      await db.run(sql.raw(requestTrigger));
    }
    const [updated] = await db.update(bookings).set({
      status,
      guestName,
      guestPhone,
      guestEmail,
      charterDate,
      startTime,
      durationHours,
      guestCount,
      yacht: yacht?.databaseName ?? current.yacht,
      notes: clean(payload.notes, current.notes, 1000),
      totalAed: amount(payload.totalAed, current.totalAed),
      commissionAed: amount(payload.commissionAed, current.commissionAed),
      paidAed: amount(payload.paidAed, current.paidAed),
      adminNotes: typeof payload.adminNotes === "string" ? payload.adminNotes.trim().slice(0, 1000) : current.adminNotes,
      confirmedAt: status === "confirmed" ? current.confirmedAt ?? now : current.confirmedAt,
      updatedAt: now,
    }).where(eq(bookings.id, current.id)).returning();

    let sheets = updated.sheetSync;
    try {
      const result = await syncBookingToGoogleSheet(updated);
      sheets = result.configured ? "synced" : "queued";
      updated.sheetRow = result.row;
      updated.sheetSync = sheets;
      updated.sheetError = "";
    } catch (error) {
      sheets = "retry";
      updated.sheetSync = sheets;
      updated.sheetError = error instanceof Error ? error.message.slice(0, 400) : "Sync failed";
    }

    let notifications: Awaited<ReturnType<typeof notifyConfirmedBooking>> | null = null;
    if (status === "confirmed" && current.status !== "confirmed") {
      try {
        notifications = await notifyConfirmedBooking(updated);
        updated.crewAlert = notifications.crewSent ? "sent" : "manual";
        updated.customerAlert = notifications.customerSent ? "sent" : "manual";
      } catch {
        updated.crewAlert = "retry";
        updated.customerAlert = "retry";
      }
    }

    await db.update(bookings).set({
      sheetRow: updated.sheetRow,
      sheetSync: updated.sheetSync,
      sheetError: updated.sheetError,
      crewAlert: updated.crewAlert,
      customerAlert: updated.customerAlert,
      updatedAt: new Date().toISOString(),
    }).where(eq(bookings.id, updated.id));

    return Response.json({ booking: updated, sheets, notifications });
  } catch (error) {
    const e=fleetFailure(error);if(e.code!=='FLEET_UNAVAILABLE')return Response.json({error:e.code},{status:e.status});
    return Response.json({ error: "We could not update this booking." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ bookingId: string }> }) {
  if (!(await isAdminSession())) {
    return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const { bookingId } = await context.params;
    const db = getDb();
    const [current] = await db.select().from(bookings).where(eq(bookings.bookingId, bookingId)).limit(1);
    if (!current) return Response.json({ error: "Booking not found." }, { status: 404 });
    if (current.status !== "cancelled") {
      return Response.json({ error: "Only cancelled bookings can be permanently deleted." }, { status: 409 });
    }

    try {
      await clearBookingFromGoogleSheet(current);
    } catch {
      return Response.json({ error: "The Google tracker could not be cleared, so the booking was not deleted. Please try again." }, { status: 502 });
    }

    await db.delete(bookings).where(eq(bookings.id, current.id));
    return Response.json({ deleted: true, bookingId }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "We could not delete this booking." }, { status: 500 });
  }
}
