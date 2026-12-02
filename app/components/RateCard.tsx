import Link from "next/link";
import { getHourlyRate, type YachtId, YACHTS } from "../lib/pricing";

function formatAED(amount: number) {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function YachtRate({ yachtId, featured = false }: { yachtId: YachtId; featured?: boolean }) {
  const yacht = YACHTS[yachtId];
  const baseHourly = getHourlyRate(yachtId);
  return (
    <article className={`rateCard ${featured ? "rateCardFeatured" : ""}`}>
      <div className="rateCardTopline"><span>{featured ? "Signature yacht" : "Private cruising rate"}</span><span>{yacht.shortName}</span></div>
      <h3>{yacht.name}</h3>
      <p className="rateCardCapacity">Private booking · up to {yacht.maxGuests} guests</p>
      <div className="rateCardPrice">
        <strong>{formatAED(baseHourly)}</strong><span>/ hour</span>
      </div>
      <p className="rateCardVat">+ 5% VAT, itemized on the bill at payment</p>
      <ul>
        <li>Rate is for the whole boat</li>
        <li>Captain and crew included</li>
        {yachtId === "sea-dreams-60" ? <li>Private cruising · choose 1–5 hours</li> : <li>Private cruising · choose 1–5 hours</li>}
      </ul>
      <Link className={featured ? "goldButton" : "darkOutlineButton"} href={yachtId === "sea-dreams-38" ? "/fleet/38-ft-boat#booking" : "/fleet/60-ft-yacht#booking"}>
        {yachtId === "sea-dreams-60" ? "Enquire about the 60-ft" : "Enquire about the 38-ft"} <span>→</span>
      </Link>
      {yachtId === "sea-dreams-38" && <p className="rateCardFishingNote">Fishing trips run 2–8 hours and include equipment, bait and an instructor. Fishing packages are quoted separately.</p>}
    </article>
  );
}

export default function RateCard() {
  return (
    <section className="pricingSection" id="rates" aria-labelledby="rates-title">
      <div className="container pricingHeading">
        <div><p className="eyebrow"><span /> Straightforward, private pricing</p><h2 id="rates-title">Your boat.<br /><em>Your group. One rate.</em></h2></div>
        <p>Choose the yacht that fits your day. Rates shown are for private cruising; 5% VAT is itemized separately on the bill at payment.</p>
      </div>
      <div className="container rateCardGrid">
        <YachtRate yachtId="sea-dreams-60" featured />
        <YachtRate yachtId="sea-dreams-38" />
      </div>
      <p className="container rateCardFootnote">Fishing is a separately quoted package. The team confirms availability and the final bill before payment.</p>
    </section>
  );
}
