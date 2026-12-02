// No network calls or customer fields here. The shared bootstrap selects GA parameters.
export function trackSavedEnquiry(detail: {
  saved: boolean; bookingId?: string; yachtId: string; tripType: string;
}): Promise<void> {
  if (!detail.saved || !detail.bookingId) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const timeout = window.setTimeout(resolve, 350);
    const done = () => { window.clearTimeout(timeout); resolve(); };
    try {
      document.dispatchEvent(new CustomEvent("sea-dreams:enquiry-saved", { detail: {
        saved: true, bookingId: detail.bookingId, yachtId: detail.yachtId,
        tripType: detail.tripType, done,
      } }));
    } catch { done(); }
  });
}
