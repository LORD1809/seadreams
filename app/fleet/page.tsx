import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import JsonLd from "../components/JsonLd";
import CurrentRate from "../components/CurrentRate";
import YachtGallery from "../components/YachtGallery";
import { getChatGPTUser } from "../chatgpt-auth";
import { seaDreams38Gallery } from "../lib/fleet-gallery";

export const metadata: Metadata = {
  title: { absolute: "Compare Private Yachts & Boats Dubai | Sea Dreams" },
  description: "Compare our 60-ft yacht for 12 guests and 38-ft boat for 10. View photos, cruising rates and fishing options from Dubai Harbour.",
  alternates: {
    canonical: "/fleet",
    languages: {
      "en-AE": "/fleet",
      "x-default": "/fleet",
    },
  },
  openGraph: {
    url: "/fleet",
    images: [{ url: "/38ft-exterior-side-cruise.webp", alt: "Sea Dreams 38-ft private boat in Dubai" }],
    title: "Compare Private Yachts & Boats Dubai | Sea Dreams",
    description: "Compare capacities, photos and cruising rates for our 60-ft yacht and 38-ft boat. Guided fishing packages are available separately.",
  },
};

const siteUrl = "https://seadreamsyachtsrental.com";

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: `${siteUrl}/`,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Private Yacht Fleet Dubai",
      item: `${siteUrl}/fleet`,
    },
  ],
};

const fleetSchema = {
  "@context": "https://schema.org",
  "@graph": [
    breadcrumbSchema,
    {
      "@type": "ItemList",
      name: "Sea Dreams Private Yacht Fleet Dubai",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Sea Dreams 60-ft Yacht", url: `${siteUrl}/fleet/60-ft-yacht` },
        { "@type": "ListItem", position: 2, name: "Sea Dreams 38-ft Yacht", url: `${siteUrl}/fleet/38-ft-boat` },
      ],
    },
    {
      "@type": "Service",
      name: "Private Fishing Trip Dubai on Sea Dreams 38",
      serviceType: "Guided private fishing yacht trip",
      url: `${siteUrl}/fishing-trips-dubai`,
      description: "Private 38-ft fishing yacht trip from Dubai Harbour for up to 10 guests, including fishing equipment, rods and tackle, bait and an onboard instructor.",
      areaServed: { "@type": "City", name: "Dubai" },
      provider: { "@type": "LocalBusiness", "@id": `${siteUrl}/#business`, url: siteUrl, name: "Sea Dreams Leisure Yacht & Boat Rental", telephone: "+971558441809" },
    },
  ],
};

function Brand() {
  return (
    <span className="brand">
      <svg className="brandMark" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M10 17.5C13.5 11.9 18 9 24 9s10.5 2.9 14 8.5" />
        <path d="M8 28c4.7 0 4.7 3 9.4 3s4.7-3 9.3-3 4.7 3 9.3 3" />
        <path d="M11 35c3.3 0 3.3 2 6.7 2 3.3 0 3.3-2 6.6-2 3.4 0 3.4 2 6.7 2" />
      </svg>
      <span className="brandCopy"><strong>SEA DREAMS</strong><small>YACHTS · DUBAI</small></span>
    </span>
  );
}

const whatsappUrl = "https://wa.me/971558441809?text=Hello%20Sea%20Dreams%2C%20I%27m%20interested%20in%20a%20private%20yacht%20charter%20in%20Dubai.";

const vessel60 = {
  name: "Sea Dreams 60",
  type: "Signature private yacht",
  description: "Designed for effortless days and unforgettable evenings, our 60-ft yacht balances spacious outdoor areas with cool indoor comfort for intimate groups.",
  specs: [
    ["Length", "60 ft"],
    ["Capacity", "Up to 12 guests"],
    ["Departure", "Dubai Harbour"],
    ["Comfort", "Indoor + outdoor"],
  ],
};

const vessel38 = {
  name: "Sea Dreams 38",
  type: "Private cruising + fishing yacht",
  description: "A versatile 38-ft yacht for smaller private groups who want open-air cruising or a guided fishing trip from Dubai Harbour. Fishing equipment, rods and tackle, bait and an onboard instructor are included for fishing bookings.",
  specs: [
    ["Length", "38 ft"],
    ["Capacity", "Up to 10 guests"],
    ["Fishing setup", "Equipment + bait"],
    ["Guidance", "Instructor included"],
  ],
};

export default async function FleetPage() {
  const owner = await getChatGPTUser();

  return (
    <>
      <JsonLd data={fleetSchema} />
      <a className="skipLink" href="#main">Skip to content</a>
      <header className="siteHeader">
        <div className="container navShell">
          <Link href="/" aria-label="Sea Dreams home"><Brand /></Link>
          <nav className="desktopNav" aria-label="Primary navigation">
            <Link href="/fleet" aria-current="page">Fleet</Link>
            <Link href="/#experience">Experience</Link>
            <Link href="/#route">Route</Link>
            <Link href="/blog/private-yacht-rental-dubai-sea-dreams">Blog</Link>
            <Link href="/#faq">FAQ</Link>
          </nav>
          <a className="headerPhone" href="tel:+971558441809">+971 55 844 1809</a>
          {owner && <Link className="ownerAdminLink" href="/admin" prefetch aria-label="Open booking admin"><span>●</span> Admin</Link>}
          <Link className="outlineButton compactButton" href="/#book">Check availability</Link>
        </div>
      </header>

      <main id="main">
        <section className="fleetHero" id="top">
          <Image
            className="fleetHeroImage"
            src="/sea-dreams-sailing-v2.webp"
            alt="Sea Dreams yacht sailing off the Dubai coastline"
            fill
            priority
            unoptimized
            sizes="100vw"
          />
          <div className="fleetHeroOverlay" />
          <div className="container fleetHeroContent">
            <p className="eyebrow light"><span /> The Sea Dreams collection</p>
            <h1>OUR FLEET.<br /><em>YOUR WAY TO THE COAST.</em></h1>
            <p>A closer look at the yachts, spaces and onboard details behind every Sea Dreams charter.</p>
            <div className="fleetHeroActions"><a className="goldButton" href="#sea-dreams-60">Explore 60-ft <span>↓</span></a><a className="outlineButton" href="#sea-dreams-38">Explore 38-ft <span>↓</span></a></div>
          </div>
          <div className="fleetHeroIndex" aria-hidden="true"><span>02 yachts</span><i /><small>Dubai Harbour</small></div>
        </section>

        <article className="fleetVessel" id="sea-dreams-60">
          <header className="section container fleetVesselHeading">
            <div>
              <p className="eyebrow"><span /> {vessel60.type}</p>
              <h2>{vessel60.name}<br /><em>Made for twelve.</em></h2>
            </div>
            <div className="fleetVesselIntro">
              <p>{vessel60.description}</p>
              <CurrentRate className="fleetRate" label="Sea Dreams 60" />
              <div className="yachtActions"><Link className="darkOutlineButton" href="/fleet/60-ft-yacht">Explore the 60-ft yacht</Link><a className="quietLink" href="/?yacht=sea-dreams-60#book">Check my date →</a></div>
            </div>
          </header>

          <figure className="fleetFeature">
            <Image
              src="/yacht-exterior.webp"
              alt="Sea Dreams 60 cruising on the water"
              fill
              unoptimized
              sizes="100vw"
            />
            <figcaption><span>Sea Dreams 60</span><small>Exterior · Dubai coastline</small></figcaption>
          </figure>

          <div className="fleetSpecs" aria-label="Sea Dreams 60 specifications">
            <dl className="container">
              {vessel60.specs.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </div>

          <section className="fleetGallerySection" aria-labelledby="fleet-gallery-title">
            <div className="fleetGalleryIntro container">
              <p className="eyebrow light"><span /> Step aboard</p>
              <h2 id="fleet-gallery-title">FROM OPEN DECKS<br /><em>TO QUIET INTERIORS.</em></h2>
            </div>
            <YachtGallery />
          </section>
        </article>

        <article className="fleetVessel fleetVessel38" id="sea-dreams-38">
          <header className="section container fleetVesselHeading">
            <div>
              <p className="eyebrow"><span /> {vessel38.type}</p>
              <h2>{vessel38.name}<br /><em>Closer to the water.</em></h2>
            </div>
            <div className="fleetVesselIntro">
              <p>{vessel38.description}</p>
              <p>Its open bow, shaded helm and uncluttered aft deck make it practical for sightseeing and private fishing trips. Beginners can receive help with equipment setup and technique, while experienced groups get a clean, functional platform close to the water.</p>
              <CurrentRate className="fleetRate" label="Sea Dreams 38" yachtId="sea-dreams-38" />
              <Link className="darkOutlineButton" href="/fleet/38-ft-boat">Explore the 38-ft boat</Link>
            </div>
          </header>

          <figure className="fleetFeature fleetFeature38">
            <Image
              src="/38ft-exterior-side-cruise.webp"
              alt="Sea Dreams 38-ft private fishing yacht cruising beside Dubai Marina"
              fill
              unoptimized
              sizes="100vw"
            />
            <figcaption><span>Sea Dreams 38</span><small>Private cruising + fishing · Dubai</small></figcaption>
          </figure>

          <div className="fleetSpecs" aria-label="Sea Dreams 38 specifications">
            <dl className="container">
              {vessel38.specs.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </div>

          <section className="fleetGallerySection" aria-labelledby="fleet-38-gallery-title">
            <div className="fleetGalleryIntro container">
              <p className="eyebrow light"><span /> Step aboard the 38</p>
              <h2 id="fleet-38-gallery-title">OPEN SPACE.<br /><em>READY TO FISH.</em></h2>
              <p className="fleetGalleryLead">Move through the expanding card gallery to see the 38-ft yacht&apos;s twin-engine exterior, open bow, shaded helm, sink, aft seating and interior seating.</p>
            </div>
            <YachtGallery items={seaDreams38Gallery} label="Sea Dreams 38-ft fishing yacht gallery" />
            <div className="fishingInclusions">
              <div className="container fishingInclusionsHeading">
                <p className="eyebrow light"><span /> Fishing trip inclusions</p>
                <h2>EVERYTHING ESSENTIAL.<br /><em>ALREADY ONBOARD.</em></h2>
                <p>Book the 38-ft yacht for a private Dubai fishing trip and arrive to the core setup prepared. Your instructor supports the group while the captain selects a suitable area according to the day&apos;s conditions.</p>
              </div>
              <div className="container fishingInclusionsGrid">
                <article><span>01</span><h3>Rods + tackle</h3><p>Fishing equipment is included and prepared for the trip.</p></article>
                <article><span>02</span><h3>Bait supplied</h3><p>Bait is provided as part of the fishing setup.</p></article>
                <article><span>03</span><h3>Instructor onboard</h3><p>Guidance with setup and technique makes the trip beginner-friendly.</p></article>
                <article><span>04</span><h3>Up to 10 guests</h3><p>The yacht is reserved privately for your friends, family or fishing group.</p></article>
              </div>
              <p className="container fishingNote">Fishing areas and target catches depend on season, weather, sea conditions and the captain&apos;s safety decisions. A catch cannot be guaranteed.</p>
            </div>
          </section>
        </article>

        <section className="fleetCta">
          <Image src="/38ft-exterior-stern-quarter-cruise.webp" alt="" fill unoptimized sizes="100vw" />
          <div className="finalOverlay" />
          <div className="container finalContent">
            <span>Two yachts · one Dubai coastline</span>
            <h2>YOUR NEXT VIEW<br /><em>STARTS HERE.</em></h2>
            <p>Select the yacht that fits your group, pace and reason for being on the water.</p>
            <div className="fleetCtaActions">
              <Link className="goldButton" href="/#book">Check your date <span>↗</span></Link>
              <a className="outlineButton" href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp us <span>↗</span></a>
            </div>
          </div>
        </section>
      </main>

      <footer className="siteFooter">
        <div className="container footerMain">
          <Brand />
          <div><span>Explore</span><Link href="/">Home</Link><Link href="/fleet">Our fleet</Link><Link href="/blog/private-yacht-rental-dubai-sea-dreams">Blog</Link><Link href="/#route">Route</Link><Link href="/#faq">FAQ</Link></div>
          <div><span>Contact</span><a href="tel:+971558441809">+971 55 844 1809</a><a href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp</a><a href="https://instagram.com/seadreamsyachts" target="_blank" rel="noreferrer">@seadreamsyachts</a></div>
          <div><span>Departure</span><strong>Dubai Harbour Yacht Club</strong><small>Berth BC14 · <a href="https://www.google.com/maps/search/?api=1&query=Dubai+Harbour+Yacht+Club" target="_blank" rel="noreferrer">Map ↗</a></small></div>
        </div>
        <div className="container footerBottom"><span>© {new Date().getFullYear()} Sea Dreams Leisure Yacht & Boat Rental</span><Link className="footerAdminLink" href="/admin" prefetch>Admin login <span>→</span></Link><span>Dubai, United Arab Emirates</span></div>
      </footer>

      <a className="whatsappFloat" href={whatsappUrl} target="_blank" rel="noreferrer" aria-label="Chat with Sea Dreams on WhatsApp">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5A11.8 11.8 0 0 0 12.1 0C5.6 0 .3 5.3.3 11.8c0 2.1.5 4.1 1.6 5.9L.2 24l6.5-1.7a12 12 0 0 0 5.4 1.4h.1c6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.2-6.1-3.5-8.4Zm-8.4 18.2c-1.7 0-3.4-.5-4.9-1.3l-.4-.2-3.9 1 1-3.8-.3-.4a9.8 9.8 0 0 1-1.5-5.2 9.9 9.9 0 1 1 10 9.9Zm5.4-7.4c-.3-.1-1.8-.9-2.1-1s-.5-.1-.7.1-.8 1-.9 1.2-.3.2-.6.1a8.1 8.1 0 0 1-4-3.5c-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.6l-1-2.4c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.4-1.2 1.2-1.2 2.9s1.2 3.3 1.4 3.5c.1.2 2.5 3.8 6 5.3.8.4 1.5.6 2 .7.8.3 1.6.2 2.2.1.7-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.4-.3-.7-.4Z" /></svg>
        <span>WhatsApp</span>
      </a>
    </>
  );
}
