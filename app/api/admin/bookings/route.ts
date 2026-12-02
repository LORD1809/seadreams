import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { bookings } from "../../../../db/schema";
import { isAdminSession } from "../../../../server/admin-session";
import { runtimeConfig } from "../../../../server/config";
import { syncBookingToGoogleSheet } from "../../../../server/google-sheets";
import { isYachtId, YACHTS } from "../../../lib/pricing";
import {fleetFailure} from '../../../../server/fleet/engine';

type ManualBookingPayload = {
  guestName?: string;
  guestPhone?: string;
  guestEmail?: string;
  charterDate?: string;
  startTime?: string;
  durationHours?: number;
  guestCount?: number;
  yachtId?: string;
  status?: "pending" | "confirmed" | "cancelled";
  totalAed?: number;
  commissionAed?: number;
  paidAed?: number;
  notes?: string;
  adminNotes?: string;
};

function clean(value: unknown, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function safeAmount(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 100) / 100 : null;
}

function manualBookingReference() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = crypto.randomUUID().replaceAll("-", "").slice(0, 5).toUpperCase();
  return `SD-M-${date}-${suffix}`;
}

export async function GET() {
  if (!(await isAdminSession())) {
    return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  }
  try {
    const rows = await getDb().select().from(bookings).orderBy(desc(bookings.createdAt), desc(bookings.id)).limit(500);
    const config = runtimeConfig();
    return Response.json(
      {
        bookings: rows,
        connections: {
          tracker: true,
          sheets: Boolean(config.googleServiceAccountJson),
          whatsapp: Boolean(config.whatsappAccessToken && config.whatsappPhoneNumberId),
        },
      },
      { headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" } },
    );
  } catch {
    return Response.json({ error: "The booking database is unavailable." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdminSession())) {
    return Response.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const payload = (await request.json()) as ManualBookingPayload;
    const guestName = clean(payload.guestName, 100);
    const guestPhone = clean(payload.guestPhone, 24);
    const guestEmail = clean(payload.guestEmail, 150);
    const charterDate = clean(payload.charterDate, 10);
    const startTime = clean(payload.startTime, 5);
    const durationHours = Number(payload.durationHours);
    const guestCount = Number(payload.guestCount);
    const yachtId = clean(payload.yachtId, 40);
    const status = ["pending", "confirmed", "cancelled"].includes(payload.status ?? "") ? payload.status! : "confirmed";
    const totalAed = safeAmount(payload.totalAed);
    const commissionAed = safeAmount(payload.commissionAed);
    const paidAed = safeAmount(payload.paidAed);

    if (guestName.length < 2) return Response.json({ error: "Enter the guest's full name." }, { status: 400 });
    if (guestPhone.replace(/\D/g, "").length < 8) return Response.json({ error: "Enter a valid customer phone number." }, { status: 400 });
    if (guestEmail && !/^\S+@\S+\.\S+$/.test(guestEmail)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(charterDate) || !/^\d{2}:\d{2}$/.test(startTime)) {
      return Response.json({ error: "Enter a valid booking date and time." }, { status: 400 });
    }
    if (!Number.isFinite(durationHours) || durationHours < 0.5 || durationHours > 24) {
      return Response.json({ error: "Duration must be between 0.5 and 24 hours." }, { status: 400 });
    }
    if (!isYachtId(yachtId)) return Response.json({ error: "Select a valid yacht." }, { status: 400 });
    const yacht = YACHTS[yachtId];
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > yacht.maxGuests) {
      return Response.json({ error: `${yacht.shortName} can host 1 to ${yacht.maxGuests} guests.` }, { status: 400 });
    }
    if (totalAed === null || commissionAed === null || paidAed === null) {
      return Response.json({ error: "Enter valid non-negative payment amounts." }, { status: 400 });
    }

    const now = new Date().toISOString();
    const db = getDb();
    const [created] = await db.insert(bookings).values({
      bookingId: manualBookingReference(),
      guestName,
      guestPhone,
      guestEmail,
      charterDate,
      startTime,
      durationHours,
      guestCount,
      occasion: "Admin manual booking",
      notes: clean(payload.notes, 1000),
      yacht: yacht.databaseName,
      status,
      totalAed,
      commissionAed,
      paidAed,
      adminNotes: clean(payload.adminNotes, 1000),
      confirmedAt: status === "confirmed" ? now : null,
      createdAt: now,
      updatedAt: now,
    }).returning();

    let tracker = created.sheetSync;
    let sheetRow = created.sheetRow;
    let sheetError = "";
    try {
      const result = await syncBookingToGoogleSheet(created);
      tracker = result.configured ? "synced" : "queued";
      sheetRow = result.row;
    } catch (error) {
      tracker = "retry";
      sheetError = error instanceof Error ? error.message.slice(0, 400) : "Sync failed";
    }

    await db.update(bookings).set({ sheetRow, sheetSync: tracker, sheetError, updatedAt: new Date().toISOString() }).where(eq(bookings.id, created.id));
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, created.id)).limit(1);
    return Response.json({ booking, tracker }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const e=fleetFailure(error);if(e.code!=='FLEET_UNAVAILABLE')return Response.json({error:e.code},{status:e.status});
    return Response.json({ error: "We could not add this booking." }, { status: 500 });
  }
}
