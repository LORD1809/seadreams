"use client";

import { trackSavedEnquiry } from "../lib/track-enquiry";

import { FormEvent, useEffect, useMemo, useState } from "react";
import CurrentRate from "./CurrentRate";
import { getHourlyRate, isYachtId, YACHTS, type YachtId } from "../lib/pricing";

type TripType = "cruise" | "fishing";

export default function BookingForm({ initialYachtId, initialTripType = "cruise" }: { initialYachtId?: YachtId; initialTripType?: TripType }) {
  const [duration, setDuration] = useState(2);
  const [yachtId, setYachtId] = useState<YachtId>(initialYachtId ?? "sea-dreams-60");
  const [tripType, setTripType] = useState<TripType>(initialTripType);
  const [guestCount, setGuestCount] = useState("");
  const [priceClock, setPriceClock] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const minDate = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const yacht = YACHTS[yachtId];
  const hourlyRate = getHourlyRate(yachtId, priceClock);
  const fishingRequest = yachtId === "sea-dreams-38" && tripType === "fishing";
  const durations = fishingRequest ? [2, 3, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5];

  useEffect(() => {
    const requestedYacht = new URLSearchParams(window.location.search).get("yacht");
    if (!initialYachtId && isYachtId(requestedYacht)) setYachtId(requestedYacht);
    const timer = window.setInterval(() => setPriceClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [initialYachtId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    setLoading(true);
    const form = new FormData(formElement);
    const payload = {
      guestName: form.get("guestName"),
      guestPhone: form.get("guestPhone"),
      guestEmail: form.get("guestEmail"),
      charterDate: form.get("charterDate"),
      startTime: form.get("startTime"),
      guestCount: Number(form.get("guestCount")),
      yachtId,
      notes: form.get("notes"),
      durationHours: duration,
      tripType: fishingRequest ? "fishing" : "cruise",
    };

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { bookingId?: string; whatsappUrl?: string; saved?: boolean; error?: string };
      if (!response.ok || !result.bookingId || !result.whatsappUrl || result.saved !== true) {
        throw new Error(result.error ?? "We could not verify that your booking was saved. Please try again.");
      }
      setReference(result.bookingId);
      setWhatsappUrl(result.whatsappUrl);
      formElement.reset();
      setDuration(2);
      setYachtId(initialYachtId ?? "sea-dreams-60");
      setTripType(initialTripType);
      setGuestCount("");
      // Analytics is best effort and must never prevent the WhatsApp handoff.
      await trackSavedEnquiry({ saved: result.saved === true, bookingId: result.bookingId,
        yachtId, tripType: fishingRequest ? "fishing" : "cruise" });
      window.location.assign(result.whatsappUrl);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to send your request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside className="bookingCard" id="book" aria-labelledby="booking-title">
      <div className="bookingHeading">
        <div><span>Private charter</span><h2 id="booking-title">Check availability</h2></div>
        <div className="bookingHeadingMeta">
          <p className="openStatus"><i /> Enquiries open</p>
          {fishingRequest ? <p className="bookingRate fishingQuoteLabel">Fishing package · quote on request</p> : <CurrentRate className="bookingRate" yachtId={yachtId} />}
        </div>
      </div>
      <form className="bookingForm" onSubmit={submit}>
        <div className="formGrid">
          <label><span>Your name</span><input name="guestName" autoComplete="name" placeholder="Full name" maxLength={100} required /></label>
          <label><span>WhatsApp number</span><input name="guestPhone" type="tel" autoComplete="tel" placeholder="+971 5X XXX XXXX" maxLength={24} required /></label>
        </div>
        <label className="wideField"><span>Email <small>Optional</small></span><input name="guestEmail" type="email" autoComplete="email" placeholder="you@example.com" maxLength={150} /></label>
        <div className="formGrid">
          <label><span>Date</span><input name="charterDate" type="date" min={minDate} required /></label>
          <label><span>Preferred time</span><input name="startTime" type="time" defaultValue="17:00" required /></label>
        </div>
        <div className="formGrid">
          <label><span>Guests</span><select name="guestCount" value={guestCount} onChange={(event) => setGuestCount(event.target.value)} required><option value="" disabled>Select guests</option>{Array.from({ length: yacht.maxGuests }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1} {index === 0 ? "guest" : "guests"}</option>)}</select></label>
          <label><span>Select yacht</span><select name="yachtId" value={yachtId} onChange={(event) => { const next = event.target.value as YachtId; setYachtId(next); setTripType("cruise"); if (Number(guestCount) > YACHTS[next].maxGuests) setGuestCount(""); }} required><option value="sea-dreams-60">60-ft yacht · up to 12</option><option value="sea-dreams-38">38-ft yacht · up to 10</option></select></label>
        </div>
        {yachtId === "sea-dreams-38" && <label className="wideField"><span>Trip type</span><select value={tripType} onChange={(event) => { setTripType(event.target.value as TripType); setDuration(2); }}><option value="cruise">Private cruising · 1–5 hours</option><option value="fishing">Fishing trip · 2–8 hours · request a quote</option></select></label>}
        <fieldset className="durationField"><legend>Duration</legend><div>{durations.map((hours) => <button className={duration === hours ? "selected" : ""} type="button" key={hours} onClick={() => setDuration(hours)} aria-pressed={duration === hours}>{`${hours} hr${hours > 1 ? "s" : ""}`}</button>)}</div></fieldset>
        <div className="bookingEstimate" aria-live="polite">
          {fishingRequest ? <><strong>Fishing package quoted separately</strong><small>Equipment, bait and an instructor are included. Final quote and 5% VAT will be shown before payment.</small></> : <><strong suppressHydrationWarning>AED {hourlyRate}/hour · {duration} hour{duration === 1 ? "" : "s"}</strong><small>Private cruising rate. 5% VAT is calculated and itemized on your bill at payment.</small></>}
        </div>
        <label className="wideField"><span>Special request <small>Optional</small></span><textarea name="notes" rows={2} maxLength={1000} placeholder="Celebration setup, preferred route or anything we should know" /></label>
        <button className="submitButton" type="submit" disabled={loading}>{loading ? "Sending request…" : <>{fishingRequest ? "Request a fishing quote" : "Check availability"} <span>↗</span></>}</button>
        <p className={`formNote ${error ? "formError" : ""}`} role="status">{error || "Your enquiry does not confirm or hold a slot. Our team will confirm availability and terms with you."}</p>
      </form>

      {reference && <div className="successOverlay" role="dialog" aria-modal="true" aria-labelledby="success-title">
        <div className="successCard"><button type="button" onClick={() => setReference("")} aria-label="Close">×</button><span className="successMark">✓</span><h3 id="success-title">Your request is saved.</h3><p>WhatsApp will open with your booking details ready. Tap <strong>Send</strong> to notify our booking team immediately.</p><div><span>Booking reference</span><strong>{reference}</strong></div><a className="darkOutlineButton" href={whatsappUrl}>Open WhatsApp &amp; send</a></div>
      </div>}
    </aside>
  );
}
