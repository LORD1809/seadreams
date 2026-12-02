import { eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { bookings } from "../../../db/schema";
import { syncBookingToGoogleSheet } from "../../../server/google-sheets";
import { newBookingOwnerLink } from "../../../server/whatsapp";
import { getHourlyRate, getTotalIncludingVat, isYachtId, YACHTS } from "../../lib/pricing";

type BookingRequest = {
  guestName?: string;
  guestPhone?: string;
  guestEmail?: string;
  charterDate?: string;
  startTime?: string;
  durationHours?: number;
  guestCount?: number;
  yachtId?: string;
  notes?: string;
  tripType?: string;
};

function clean(value: unknown, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function bookingReference() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = crypto.randomUUID().replaceAll("-", "").slice(0, 5).toUpperCase();
  return `SD-${date}-${suffix}`;
}

function routeError(error: unknown) {
  const message = error instanceof Error ? error.message : "Unexpected error";
  if (message.includes("no such table")) {
    return "The booking desk is still being prepared. Please try again shortly.";
  }
  return "We could not save your request. Please try again or contact us on WhatsApp.";
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as BookingRequest;

    const guestName = clean(payload.guestName, 100);
    const guestPhone = clean(payload.guestPhone, 24);
    const guestEmail = clean(payload.guestEmail, 150);
    const charterDate = clean(payload.charterDate, 10);
    const startTime = clean(payload.startTime, 5);
    const durationHours = Number(payload.durationHours);
    const guestCount = Number(payload.guestCount);
    const yachtId = clean(payload.yachtId, 40);
    const notes = clean(payload.notes, 1000);
    const tripType = clean(payload.tripType, 20) || "cruise";

    if (!guestName || guestName.length < 2) {
      return Response.json({ error: "Please enter your full name." }, { status: 400 });
    }
    if (guestPhone.replace(/\D/g, "").length < 8) {
      return Response.json({ error: "Please enter a valid WhatsApp number." }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(charterDate) || !/^\d{2}:\d{2}$/.test(startTime)) {
      return Response.json({ error: "Please select a valid charter date and time." }, { status: 400 });
    }
    const today = new Date().toISOString().slice(0, 10);
    if (charterDate < today) {
      return Response.json({ error: "Please choose today or a future date." }, { status: 400 });
    }
    if (!isYachtId(yachtId)) {
      return Response.json({ error: "Please select a yacht." }, { status: 400 });
    }
    if (tripType !== "cruise" && tripType !== "fishing") {
      return Response.json({ error: "Please select cruising or fishing." }, { status: 400 });
    }
    if (tripType === "fishing" && yachtId !== "sea-dreams-38") {
      return Response.json({ error: "Fishing trips are currently available on the 38-ft boat." }, { status: 400 });
    }
    if (tripType === "fishing" ? !Number.isInteger(durationHours) || durationHours < 2 || durationHours > 8 : !Number.isInteger(durationHours) || durationHours < 1 || durationHours > 5) {
      return Response.json({ error: tripType === "fishing" ? "Fishing trips are 2 to 8 hours." : "Private cruising is 1 to 5 hours." }, { status: 400 });
    }
    const yacht = YACHTS[yachtId];
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > yacht.maxGuests) {
      return Response.json({ error: `${yacht.shortName} can host 1 to ${yacht.maxGuests} guests.` }, { status: 400 });
    }
    if (guestEmail && !/^\S+@\S+\.\S+$/.test(guestEmail)) {
      return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const db = getDb();
    const [booking] = await db.insert(bookings).values({
      bookingId: bookingReference(),
      guestName,
      guestPhone,
      guestEmail,
      charterDate,
      startTime,
      durationHours,
      guestCount,
      occasion: tripType === "fishing" ? "Fishing quote request" : "Website booking",
      notes: tripType === "fishing" ? ["Fishing trip enquiry", notes].filter(Boolean).join(" · ") : notes,
      yacht: yacht.databaseName,
      totalAed: tripType === "fishing" ? 0 : getTotalIncludingVat(getHourlyRate(yachtId) * durationHours),
    }).returning();

    let tracker = "queued";
    try {
      const synced = await syncBookingToGoogleSheet(booking);
      tracker = synced.configured ? "synced" : "queued";
      await db.update(bookings).set({
        sheetRow: synced.row,
        sheetSync: tracker,
        sheetError: "",
        updatedAt: new Date().toISOString(),
      }).where(eq(bookings.id, booking.id));
    } catch (error) {
      const detail = error instanceof Error ? error.message.slice(0, 400) : "Sync failed";
      await db.update(bookings).set({
        sheetSync: "retry",
        sheetError: detail,
        updatedAt: new Date().toISOString(),
      }).where(eq(bookings.id, booking.id));
      tracker = "retry";
    }

    const whatsappUrl = newBookingOwnerLink(booking);

    return Response.json(
      { bookingId: booking.bookingId, status: "pending", tracker, whatsappUrl, saved: true },
      { status: 201, headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (error) {
    return Response.json({ error: routeError(error) }, { status: 500 });
  }
}
