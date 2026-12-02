import { confirmation } from "../app/lib/confirmation";
import type { InferSelectModel } from "drizzle-orm";
import type { bookings } from "../db/schema";
import { getHourlyRate } from "../app/lib/pricing";
import { runtimeConfig } from "./config";

type Booking = InferSelectModel<typeof bookings>;
const boardingMap = "https://www.google.com/maps/search/?api=1&query=Dubai+Harbour+Yacht+Club";

function digits(value: string) {
  return value.replace(/\D/g, "");
}

function manualLink(phone: string, message: string) {
  return `https://wa.me/${digits(phone)}?text=${encodeURIComponent(message)}`;
}

export function newBookingOwnerLink(booking: Booking) {
  const config = runtimeConfig();
  const fishing = booking.occasion === "Fishing quote request";
  const yachtId = booking.yacht.includes("38") ? "sea-dreams-38" : "sea-dreams-60";
  const hourlyRate = getHourlyRate(yachtId);
  const message = [
    fishing ? "SEA DREAMS — NEW FISHING QUOTE REQUEST" : "SEA DREAMS — NEW WEBSITE CRUISING ENQUIRY",
    `Reference: ${booking.bookingId}`,
    `Guest: ${booking.guestName}`,
    `Guest WhatsApp: ${booking.guestPhone}`,
    `Date: ${booking.charterDate}`,
    `Time: ${booking.startTime}`,
    `Yacht: ${booking.yacht}`,
    `Duration: ${booking.durationHours} hour${booking.durationHours === 1 ? "" : "s"}`,
    `Guests: ${booking.guestCount}`,
    fishing ? "Fishing package: quote separately; equipment, bait and instructor included." : `Cruising rate: AED ${hourlyRate}/hour + 5% VAT itemized on the bill at payment.`,
    "Boarding: Dubai Harbour Yacht Club, berth BC14",
    `Map: ${boardingMap}`,
    booking.notes ? `Special request: ${booking.notes}` : "",
    "Please check availability and confirm this request.",
  ].filter(Boolean).join("\n");

  return manualLink(config.ownerWhatsApp, message);
}

async function sendTemplate(phone: string, template: string, parameters: string[]) {
  const config = runtimeConfig();
  if (!config.whatsappAccessToken || !config.whatsappPhoneNumberId || !template) return false;
  const response = await fetch(`https://graph.facebook.com/v23.0/${config.whatsappPhoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.whatsappAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: digits(phone),
      type: "template",
      template: {
        name: template,
        language: { code: "en" },
        components: [{
          type: "body",
          parameters: parameters.map((text) => ({ type: "text", text })),
        }],
      },
    }),
  });
  if (!response.ok) throw new Error(`WhatsApp delivery failed (${response.status}).`);
  return true;
}

export async function notifyConfirmedBooking(booking: Booking) {
  const config = runtimeConfig();
  const [crewSent, customerSent] = await Promise.all([
    sendTemplate(config.crewWhatsApp, config.crewTemplate, [
      booking.bookingId,
      booking.charterDate,
      booking.startTime,
      String(booking.durationHours),
    ]),
    sendTemplate(booking.guestPhone, config.customerTemplate, [
      booking.bookingId,
      booking.charterDate,
      booking.startTime,
      String(booking.durationHours),
    ]),
  ]);
  return {
    crewSent,
    customerSent,
    crewLink: manualLink(config.crewWhatsApp, confirmation(booking, "crew")),
    customerLink: manualLink(booking.guestPhone, confirmation(booking, "customer")),
  };
}

export async function notifyNewBookingOwner(booking: Booking) {
  const config = runtimeConfig();
  const configured = Boolean(
    config.whatsappAccessToken
    && config.whatsappPhoneNumberId
    && config.ownerTemplate,
  );
  if (!configured) return { configured, sent: false };
  const sent = await sendTemplate(config.ownerWhatsApp, config.ownerTemplate, [
    booking.bookingId,
    booking.guestName,
    booking.charterDate,
    booking.startTime,
    String(booking.durationHours),
    String(booking.guestCount),
    booking.yacht,
  ]);
  return { configured, sent };
}
