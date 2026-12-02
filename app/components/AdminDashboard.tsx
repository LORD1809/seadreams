"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { confirmation } from "../lib/confirmation";
import Link from "next/link";
import { getHourlyRate, getTotalIncludingVat, type YachtId, YACHTS } from "../lib/pricing";

type Booking = {
  id: number;
  bookingId: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  charterDate: string;
  startTime: string;
  durationHours: number;
  guestCount: number;
  occasion: string;
  yacht: string;
  notes: string;
  status: "pending" | "confirmed" | "cancelled";
  totalAed: number;
  commissionAed: number;
  paidAed: number;
  adminNotes: string;
  sheetSync: string;
  crewAlert: string;
  customerAlert: string;
  createdAt: string;
  updatedAt: string;
};

type Connections = { tracker: boolean; sheets: boolean; whatsapp: boolean };
type BrowserAlertState = "checking" | NotificationPermission | "unsupported";

function BrandMark() {
  return <span className="adminMiniMark">SD</span>;
}

function money(value: number) {
  return new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

function prettyDate(value: string) {
  return new Intl.DateTimeFormat("en-AE", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T12:00:00`));
}

function dubaiToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function yachtIdFromName(value: string): YachtId {
  return value.includes("38") ? "sea-dreams-38" : "sea-dreams-60";
}

export default function AdminDashboard() {
  const [voucherRef,setVoucherRef]=useState("");
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [connections, setConnections] = useState<Connections>({ tracker: true, sheets: false, whatsapp: false });
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreateBooking, setShowCreateBooking] = useState(false);
  const [manualYacht, setManualYacht] = useState<YachtId>("sea-dreams-60");
  const [manualDuration, setManualDuration] = useState(1);
  const [manualTotal, setManualTotal] = useState<number>(getTotalIncludingVat(getHourlyRate("sea-dreams-60")));
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [browserAlertState, setBrowserAlertState] = useState<BrowserAlertState>("checking");
  const [browserAlertsEnabled, setBrowserAlertsEnabled] = useState(false);
  const [incomingBookings, setIncomingBookings] = useState<Booking[]>([]);
  const refreshInFlight = useRef(false);
  const knownBookingIds = useRef<Set<string> | null>(null);
  const browserAlertsEnabledRef = useRef(false);

  const setAlertPreference = useCallback((enabled: boolean) => {
    browserAlertsEnabledRef.current = enabled;
    setBrowserAlertsEnabled(enabled);
    window.localStorage.setItem("sea-dreams-booking-alerts", enabled ? "enabled" : "disabled");
  }, []);

  const showIncomingBooking = useCallback((booking: Booking) => {
    if (!("Notification" in window) || Notification.permission !== "granted" || !browserAlertsEnabledRef.current) return;
    try {
      const notification = new Notification("New Sea Dreams booking", {
        body: `${booking.yacht} · ${booking.guestName} · ${prettyDate(booking.charterDate)} at ${booking.startTime}`,
        icon: "/favicon.svg",
        tag: `sea-dreams-${booking.bookingId}`,
      });
      notification.onclick = () => {
        window.focus();
        setSelectedId(booking.bookingId);
        notification.close();
      };
    } catch {
      // The in-dashboard alert remains available on browsers that restrict notification constructors.
    }
  }, []);

  const load = useCallback(async () => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    setRefreshing(true);
    try {
      const response = await fetch(`/api/admin/bookings?fresh=${Date.now()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (response.status === 401) { setAuthenticated(false); return; }
      const result = await response.json() as { bookings?: Booking[]; connections?: Connections; error?: string };
      if (!response.ok) { setLoadError(result.error ?? "Unable to load bookings."); return; }
      const latestBookings = result.bookings ?? [];
      const latestIds = new Set(latestBookings.map((booking) => booking.bookingId));
      if (knownBookingIds.current) {
        const newItems = latestBookings.filter((booking) => !knownBookingIds.current!.has(booking.bookingId));
        if (newItems.length > 0) {
          setIncomingBookings(newItems);
          newItems.forEach(showIncomingBooking);
        }
      }
      knownBookingIds.current = latestIds;
      setAuthenticated(true);
      setBookings(latestBookings);
      setLastUpdated(new Date());
      setLoadError("");
      if (result.connections) setConnections(result.connections);
    } catch {
      setLoadError("Unable to refresh bookings. We will try again automatically.");
    } finally {
      refreshInFlight.current = false;
      setRefreshing(false);
    }
  }, [showIncomingBooking]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!("Notification" in window)) {
        setBrowserAlertState("unsupported");
        return;
      }
      setBrowserAlertState(Notification.permission);
      const enabled = Notification.permission === "granted"
        && window.localStorage.getItem("sea-dreams-booking-alerts") !== "disabled";
      setAlertPreference(enabled);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [setAlertPreference]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    const interval = window.setInterval(() => void load(), 10_000);
    const refreshOnReturn = () => {
      if (document.visibilityState === "visible") void load();
    };
    window.addEventListener("focus", refreshOnReturn);
    document.addEventListener("visibilitychange", refreshOnReturn);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshOnReturn);
      document.removeEventListener("visibilitychange", refreshOnReturn);
    };
  }, [load]);

  const selected = bookings.find((booking) => booking.bookingId === selectedId) ?? null;
  const today = dubaiToday();
  const summary = useMemo(() => ({
    total: bookings.length,
    pending: bookings.filter((item) => item.status === "pending").length,
    confirmed: bookings.filter((item) => item.status === "confirmed").length,
    today: bookings.filter((item) => item.status === "confirmed" && item.charterDate === today).length,
  }), [bookings, today]);
  const visible = useMemo(() => bookings.filter((booking) => {
    const matchesFilter = filter === "all" || booking.status === filter;
    const haystack = `${booking.bookingId} ${booking.guestName} ${booking.guestPhone} ${booking.guestEmail} ${booking.yacht} ${booking.charterDate} ${booking.occasion}`.toLowerCase();
    return matchesFilter && haystack.includes(query.toLowerCase());
  }), [bookings, filter, query]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setNotice("");
    const passcode = new FormData(event.currentTarget).get("passcode");
    const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passcode }) });
    const result = await response.json() as { error?: string };
    setLoading(false);
    if (!response.ok) { setNotice(result.error ?? "Unable to sign in."); return; }
    await load();
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    knownBookingIds.current = null;
    setAuthenticated(false);
  }

  async function toggleBrowserAlerts() {
    if (!("Notification" in window)) {
      setBrowserAlertState("unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setBrowserAlertState("denied");
      return;
    }
    if (Notification.permission === "granted") {
      setAlertPreference(!browserAlertsEnabled);
      return;
    }
    const permission = await Notification.requestPermission();
    setBrowserAlertState(permission);
    setAlertPreference(permission === "granted");
    if (permission === "granted") {
      try {
        new Notification("Sea Dreams booking alerts are on", {
          body: "You will be notified when a new website booking arrives while this dashboard is open.",
          icon: "/favicon.svg",
          tag: "sea-dreams-alerts-enabled",
        });
      } catch {
        // Permission is still saved; the in-dashboard alert remains available.
      }
    }
  }

  const alertButtonLabel = browserAlertState === "unsupported"
    ? "Alerts unavailable"
    : browserAlertState === "denied"
      ? "Alerts blocked"
      : browserAlertsEnabled
        ? "● Alerts on"
        : "Enable alerts";

  async function createManualBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setNotice("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestName: form.get("guestName"),
        guestPhone: form.get("guestPhone"),
        guestEmail: form.get("guestEmail"),
        charterDate: form.get("charterDate"),
        startTime: form.get("startTime"),
        durationHours: Number(form.get("durationHours")),
        guestCount: Number(form.get("guestCount")),
        yachtId: form.get("yachtId"),
        status: form.get("status"),
        totalAed: Number(form.get("totalAed")),
        commissionAed: Number(form.get("commissionAed")),
        paidAed: Number(form.get("paidAed")),
        notes: form.get("notes"),
        adminNotes: form.get("adminNotes"),
      }),
    });
    const result = await response.json() as { booking?: Booking; error?: string; tracker?: string };
    setLoading(false);
    if (!response.ok || !result.booking) {
      setNotice(result.error ?? "Unable to add this booking.");
      return;
    }
    knownBookingIds.current?.add(result.booking.bookingId);
    setBookings((items) => [result.booking!, ...items]);
    setShowCreateBooking(false);
    setSelectedId(result.booking.bookingId);
    setNotice(result.tracker === "synced" ? "Manual booking added and synced to the Google tracker." : "Manual booking added. Tracker sync is queued.");
  }

  async function deleteBooking() {
    if (!selected || selected.status !== "cancelled") return;
    const confirmed = window.confirm(`Permanently delete ${selected.bookingId} for ${selected.guestName}? This will also clear its row from the Google tracker and cannot be undone.`);
    if (!confirmed) return;
    setLoading(true);
    setNotice("");
    const response = await fetch(`/api/admin/bookings/${selected.bookingId}`, { method: "DELETE" });
    const result = await response.json() as { deleted?: boolean; error?: string };
    setLoading(false);
    if (!response.ok || !result.deleted) {
      setNotice(result.error ?? "Unable to delete this booking.");
      return;
    }
    setBookings((items) => items.filter((item) => item.bookingId !== selected.bookingId));
    knownBookingIds.current?.delete(selected.bookingId);
    setSelectedId(null);
    setNotice("");
  }

  async function updateBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const requestedStatus = submitter?.value as Booking["status"] | undefined;
    const status: Booking["status"] = requestedStatus === "pending" || requestedStatus === "confirmed" || requestedStatus === "cancelled"
      ? requestedStatus
      : selected.status;
    setLoading(true);
    setNotice("");
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/admin/bookings/${selected.bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        guestName: form.get("guestName"),
        guestPhone: form.get("guestPhone"),
        guestEmail: form.get("guestEmail"),
        charterDate: form.get("charterDate"),
        startTime: form.get("startTime"),
        durationHours: Number(form.get("durationHours")),
        guestCount: Number(form.get("guestCount")),
        yachtId: form.get("yachtId"),
        notes: form.get("notes"),
        totalAed: Number(form.get("totalAed")),
        commissionAed: Number(form.get("commissionAed")),
        paidAed: Number(form.get("paidAed")),
        adminNotes: form.get("adminNotes"),
      }),
    });
    const result = await response.json() as { booking?: Booking; error?: string; notifications?: { crewSent: boolean; customerSent: boolean; crewLink: string; customerLink: string } | null };
    setLoading(false);
    if (!response.ok || !result.booking) { setNotice(result.error ?? "Unable to update booking."); return; }
    setBookings((items) => items.map((item) => item.bookingId === result.booking!.bookingId ? result.booking! : item));
    if (status === "confirmed") {
      if (result.notifications?.crewSent && result.notifications.customerSent) {
        setNotice("Confirmed. The tracker and both WhatsApp alerts were updated.");
      } else {
        setNotice("Confirmed. Use the WhatsApp buttons below until automated templates are connected.");
      }
    } else {
      setNotice(status === "cancelled" ? "Booking cancelled and tracker updated." : "Booking details saved.");
    }
  }

  if (authenticated === null) return <main className="adminLoading"><BrandMark /><p>Opening booking operations…</p></main>;

  if (!authenticated) {
    return <main className="adminLogin"><section><BrandMark /><p className="adminKicker">Private operations</p><h1>Booking Command Centre</h1><p>Enter your secure passcode to review enquiries, confirm charters and alert the crew.</p><form onSubmit={login}><label>Admin passcode<input name="passcode" type="password" autoComplete="current-password" required autoFocus /></label><button disabled={loading}>{loading ? "Checking…" : "Open dashboard"}</button><small role="status">{notice}</small></form><Link href="/">← Return to website</Link></section></main>;
  }

  return <div className="adminPage">
    <aside className="adminSidebar">
      <Link className="adminBrand" href="/"><BrandMark /><span><strong>SEA DREAMS</strong><small>Booking Operations</small></span></Link>
      <nav>{[
        ["all", "All bookings"], ["pending", "Pending"], ["confirmed", "Confirmed"], ["cancelled", "Cancelled"],
      ].map(([value, label]) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}><span>{value === "all" ? "⌂" : value === "pending" ? "◷" : value === "confirmed" ? "✓" : "×"}</span>{label}{value === "pending" && <b>{summary.pending}</b>}</button>)}</nav>
      <div className="connectionBox"><span>System connections</span><p><i className="online" /> Booking database <b>Live</b></p><p><i className={connections.sheets ? "online" : "waiting"} /> Google tracker <b>{connections.sheets ? "Live" : "Setup"}</b></p><p><i className={connections.whatsapp ? "online" : "waiting"} /> WhatsApp automation <b>{connections.whatsapp ? "Live" : "Setup"}</b></p></div>
      <button className="adminLogout" onClick={logout}>Log out</button>
    </aside>
    <main className="adminMain">
      <header className="adminTopbar"><div><span>{new Intl.DateTimeFormat("en-AE", { weekday: "long", day: "numeric", month: "long" }).format(new Date())} · {lastUpdated ? `Live sync ${lastUpdated.toLocaleTimeString("en-AE", { hour: "2-digit", minute: "2-digit" })}` : "Connecting live bookings…"}</span><h1>Booking overview</h1></div><div><button className={browserAlertsEnabled ? "adminAlertButton enabled" : "adminAlertButton"} onClick={() => void toggleBrowserAlerts()} title={browserAlertState === "denied" ? "Allow notifications for this site in your browser settings, then reload the page." : undefined} disabled={browserAlertState === "checking" || browserAlertState === "unsupported"}>{alertButtonLabel}</button><button onClick={() => void load()} disabled={refreshing}>{refreshing ? "Refreshing…" : "↻ Refresh"}</button><a href="/admin/fleet">▦ Fleet calendar</a><a href="/admin/fleet?action=hold">◷ Hold slot</a><button className="adminAddButton" onClick={() => { setSelectedId(null); setNotice(""); setShowCreateBooking(true); }}>＋ Add booking</button></div></header>
      {loadError && <p className="adminBanner" role="status">{loadError}</p>}
      <section className="adminSummary">
        <article><span>Total bookings</span><strong>{summary.total}</strong><small>All requests</small></article>
        <article><span>Awaiting confirmation</span><strong>{summary.pending}</strong><small>Requires your action</small></article>
        <article><span>Confirmed</span><strong>{summary.confirmed}</strong><small>Crew workflow started</small></article>
        <article><span>Charters today</span><strong>{summary.today}</strong><small>Active schedule</small></article>
      </section>
      <section className="bookingPanel">
        <div className="panelHeader"><div><span className="adminKicker">Live operations tracker</span><h2>{filter === "all" ? "All bookings" : `${filter[0].toUpperCase()}${filter.slice(1)} bookings`}</h2></div><label><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search guest or booking ID" /></label></div>
        <div className="adminTableWrap"><table><thead><tr><th>Booking</th><th>Guest</th><th>Charter</th><th>Guests</th><th>Payment</th><th>Source</th><th>Status</th><th>Manage</th></tr></thead><tbody>{visible.map((booking) => <tr key={booking.bookingId} onClick={() => { setShowCreateBooking(false); setNotice(""); setSelectedId(booking.bookingId); }}><td><strong>{booking.bookingId}</strong><small>{booking.yacht}</small></td><td><strong>{booking.guestName}</strong><small>{booking.guestPhone}</small></td><td><strong>{prettyDate(booking.charterDate)}</strong><small>{booking.startTime} · {booking.durationHours} hrs</small></td><td>{booking.guestCount}</td><td><strong>{money(booking.paidAed)}</strong><small>of {money(booking.totalAed)}</small></td><td><span className={`sourceBadge ${booking.occasion === "Admin manual booking" ? "manual" : "website"}`}>{booking.occasion === "Admin manual booking" ? "Manual" : "Website"}</span></td><td><span className={`statusBadge ${booking.status}`}>{booking.status}</span></td><td><button className="manageButton" aria-label={`Manage ${booking.bookingId}`}>Open</button></td></tr>)}</tbody></table>{visible.length === 0 && <div className="adminEmpty"><span>⌁</span><h3>No bookings found</h3><p>Add a booking manually or wait for a new website request.</p></div>}</div>
      </section>
    </main>

    {showCreateBooking && <><button className="drawerBackdrop" aria-label="Close add booking" onClick={() => setShowCreateBooking(false)} /><aside className="bookingDrawer manualBookingDrawer" aria-label="Add booking manually"><header><div><span className="adminKicker">Manual tracker entry</span><h2>Add a booking</h2></div><button onClick={() => setShowCreateBooking(false)} aria-label="Close">×</button></header><div className="drawerContent">
      <section className="manualBookingIntro"><strong>Past dates are allowed.</strong><p>Use this form for phone, WhatsApp, agent or previous bookings that were not entered through the website. Saving will update the dashboard and Google tracker without sending customer or crew alerts.</p></section>
      <form className="bookingEditForm manualBookingForm" onSubmit={createManualBooking}>
        <h3>Customer details</h3>
        <div className="drawerFormGrid">
          <label>Guest name<input name="guestName" type="text" placeholder="Full name" required autoFocus /></label>
          <label>WhatsApp / phone<input name="guestPhone" type="tel" placeholder="+971…" required /></label>
          <label className="formFull">Email (optional)<input name="guestEmail" type="email" placeholder="guest@example.com" /></label>
        </div>
        <h3 className="formSubheading">Charter details</h3>
        <div className="drawerFormGrid">
          <label>Yacht<select name="yachtId" value={manualYacht} onChange={(event) => { const yacht = event.target.value as YachtId; setManualYacht(yacht); setManualTotal(getTotalIncludingVat(getHourlyRate(yacht) * manualDuration)); }}><option value="sea-dreams-60">Sea Dreams — 60 ft</option><option value="sea-dreams-38">Sea Dreams — 38 ft</option></select></label>
          <label>Booking status<select name="status" defaultValue="confirmed"><option value="confirmed">Confirmed</option><option value="pending">Pending</option><option value="cancelled">Cancelled</option></select></label>
          <label>Charter date<input name="charterDate" type="date" defaultValue={today} required /></label>
          <label>Start time<input name="startTime" type="time" defaultValue="17:00" required /></label>
          <label>Duration (hours)<input name="durationHours" type="number" min="0.5" max="24" step="0.5" value={manualDuration} onChange={(event) => { const duration = Math.max(0.5, Number(event.target.value) || 0.5); setManualDuration(duration); setManualTotal(getTotalIncludingVat(getHourlyRate(manualYacht) * duration)); }} required /></label>
          <label>Guests<input name="guestCount" type="number" min="1" max={YACHTS[manualYacht].maxGuests} step="1" defaultValue="1" required /></label>
        </div>
        <label>Customer request / booking notes<textarea name="notes" rows={3} placeholder="Occasion, route or customer request" /></label>
        <h3 className="formSubheading">Payment and operations</h3>
        <div className="drawerFormGrid">
          <label>Total AED (including 5% VAT)<input name="totalAed" type="number" min="0" step="0.01" value={manualTotal} onChange={(event) => setManualTotal(Math.max(0, Number(event.target.value) || 0))} required /></label>
          <label>Paid AED<input name="paidAed" type="number" min="0" step="1" defaultValue="0" /></label>
          <label>Commission AED<input name="commissionAed" type="number" min="0" step="1" defaultValue="0" /></label>
          <label>Entry source<strong>Manual admin entry</strong></label>
        </div>
        <label>Operations notes<textarea name="adminNotes" rows={3} placeholder="Agent, payment, berth or internal notes" /></label>
        {notice && <p className="formInlineError" role="status">{notice}</p>}
        <div className="drawerActions"><button className="confirmButton" type="submit" disabled={loading}>{loading ? "Saving…" : "＋ Add to tracker"}</button><button type="button" onClick={() => setShowCreateBooking(false)} disabled={loading}>Close</button></div>
      </form>
    </div></aside></>}

    {selected && <><button className="drawerBackdrop" aria-label="Close details" onClick={() => setSelectedId(null)} /><aside className="bookingDrawer" aria-label="Booking details"><header><div><span className="adminKicker">Booking details</span><h2>{selected.bookingId}</h2></div><button onClick={() => setSelectedId(null)} aria-label="Close">×</button></header><div className="drawerContent">
      <section className="guestCard"><span>{selected.guestName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span><div><h3>{selected.guestName}</h3><a href={`https://wa.me/${selected.guestPhone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">{selected.guestPhone}</a>{selected.guestEmail && <a href={`mailto:${selected.guestEmail}`}>{selected.guestEmail}</a>}</div><span className={`statusBadge ${selected.status}`}>{selected.status}</span></section>
      <div className="detailGrid"><div><span>Charter date</span><strong>{prettyDate(selected.charterDate)}</strong></div><div><span>Start time</span><strong>{selected.startTime}</strong></div><div><span>Duration</span><strong>{selected.durationHours} hours</strong></div><div><span>Guests</span><strong>{selected.guestCount}</strong></div><div><span>Yacht</span><strong>{selected.yacht}</strong></div><div><span>Rate</span><strong>{money(selected.totalAed / selected.durationHours)} / hr</strong></div><div><span>Estimated total</span><strong>{money(selected.totalAed)}</strong></div><div><span>Tracker</span><strong>{selected.sheetSync}</strong></div></div>
      {selected.notes && <section className="requestNote"><span>Guest request</span><p>{selected.notes}</p></section>}
      <form className="bookingEditForm" onSubmit={updateBooking} key={`${selected.bookingId}-${selected.updatedAt}`}>
        <h3>Customer and charter details</h3>
        <div className="drawerFormGrid">
          <label>Guest name<input name="guestName" type="text" defaultValue={selected.guestName} required /></label>
          <label>WhatsApp / phone<input name="guestPhone" type="tel" defaultValue={selected.guestPhone} required /></label>
          <label className="formFull">Email (optional)<input name="guestEmail" type="email" defaultValue={selected.guestEmail} /></label>
          <label>Yacht<select name="yachtId" defaultValue={yachtIdFromName(selected.yacht)}><option value="sea-dreams-60">Sea Dreams — 60 ft</option><option value="sea-dreams-38">Sea Dreams — 38 ft</option></select></label>
          <label>Charter date<input name="charterDate" type="date" defaultValue={selected.charterDate} required /></label>
          <label>Start time<input name="startTime" type="time" defaultValue={selected.startTime} required /></label>
          <label>Duration (hours)<input name="durationHours" type="number" min="0.5" max="24" step="0.5" defaultValue={selected.durationHours} required /></label>
          <label>Guests<input name="guestCount" type="number" min="1" max={YACHTS[yachtIdFromName(selected.yacht)].maxGuests} step="1" defaultValue={selected.guestCount} required /></label>
        </div>
        <label>Customer request / booking notes<textarea name="notes" rows={3} defaultValue={selected.notes} placeholder="Occasion, route or customer request" /></label>
        <h3 className="formSubheading">Commercial details</h3>
        <div className="drawerFormGrid"><label>Total AED<input name="totalAed" type="number" min="0" step="1" defaultValue={selected.totalAed} /></label><label>Commission AED<input name="commissionAed" type="number" min="0" step="1" defaultValue={selected.commissionAed} /></label><label>Paid AED<input name="paidAed" type="number" min="0" step="1" defaultValue={selected.paidAed} /></label><label>Current balance<strong>{money(Math.max(0, selected.totalAed - selected.paidAed))}</strong></label></div>
        <label>Operations notes<textarea name="adminNotes" rows={3} defaultValue={selected.adminNotes} placeholder="Berth, route, setup or payment notes" /></label>
        <div className="drawerActions"><button type="submit" value={selected.status} disabled={loading}>Save all changes</button>{selected.status !== "confirmed" && <button className="confirmButton" type="submit" value="confirmed" disabled={loading}>✓ Confirm & alert</button>}{selected.status !== "cancelled" && <button className="cancelButton" type="submit" value="cancelled" disabled={loading}>Cancel booking</button>}</div>
      </form>
      {notice && <p className="drawerNotice" role="status">{notice}</p>}
      {selected.status === "cancelled" && <section className="deleteBookingBox"><div><span>Permanent deletion</span><p>Deletes this cancelled booking from the dashboard and clears its Google tracker row.</p></div><button type="button" onClick={() => void deleteBooking()} disabled={loading}>Delete permanently</button></section>}
      {selected.status === "confirmed" && <section className="manualAlerts"><span>WhatsApp actions</span><label><input type="checkbox" checked={voucherRef===selected.bookingId} onChange={e=>setVoucherRef(e.target.checked?selected.bookingId:"")} /> Include Groupon voucher instructions in customer message</label><a href={`https://wa.me/971544179206?text=${encodeURIComponent(confirmation(selected,"crew"))}`} target="_blank" rel="noreferrer">Message Captain Javed ↗</a><a href={`https://wa.me/${selected.guestPhone.replace(/\D/g,"")}?text=${encodeURIComponent(confirmation(selected,"customer",voucherRef===selected.bookingId))}`} target="_blank" rel="noreferrer">Message customer ↗</a></section>}
    </div></aside></>}
    {incomingBookings.length > 0 && <aside className="bookingToast" role="alert" aria-live="assertive"><button className="bookingToastClose" onClick={() => setIncomingBookings([])} aria-label="Dismiss new booking alert">×</button><span className="adminKicker">New website booking</span><h2>{incomingBookings.length === 1 ? incomingBookings[0].guestName : `${incomingBookings.length} new bookings`}</h2><p>{incomingBookings.length === 1 ? `${prettyDate(incomingBookings[0].charterDate)} at ${incomingBookings[0].startTime} · ${incomingBookings[0].guestCount} guests` : "New booking requests are waiting for your review."}</p><button onClick={() => { setSelectedId(incomingBookings[0].bookingId); setIncomingBookings([]); }}>Open booking →</button></aside>}
  </div>;
}
