import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import BookingForm from "./components/BookingForm";
import CurrentRate from "./components/CurrentRate";
import JsonLd from "./components/JsonLd";
import RateCard from "./components/RateCard";
import ScrollJourney from "./components/ScrollJourney";
import YachtGallery from "./components/YachtGallery";
import { getChatGPTUser } from "./chatgpt-auth";
import { seaDreams38Gallery } from "./lib/fleet-gallery";

const siteUrl = "https://seadreamsyachtsrental.com";

export const metadata: Metadata = {
  title: { absolute: "Private Yacht Rental Dubai | Sea Dreams" },
  description: "Choose a private 60-ft yacht or 38-ft boat from Dubai Harbour. Compare capacities, inclusions and rates, then request your preferred time.",
  alternates: {
    canonical: "/",
    languages: {
      "en-AE": "/",
      "x-default": "/",
    },
  },
  openGraph: {
    url: "/",
    title: "Private Yacht Rental Dubai | Sea Dreams",
    description: "Choose a 60-ft yacht for up to 12 guests or a 38-ft boat for up to 10. Private cruising and guided fishing from Dubai Harbour.",
  },
};

const businessSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: `${siteUrl}/`,
      name: "Sea Dreams Yachts",
      alternateName: "Sea Dreams Yacht Rental Dubai",
      inLanguage: "en-AE",
      publisher: { "@id": `${siteUrl}/#business` },
    },
    {
      "@type": "LocalBusiness",
      "@id": `${siteUrl}/#business`,
      name: "Sea Dreams Leisure Yacht & Boat Rental",
      alternateName: "Sea Dreams Yachts",
      url: `${siteUrl}/`,
      telephone: "+971558441809",
      description: "Private yacht rental, coastal cruising and guided fishing trips aboard 60-ft and 38-ft yachts departing from Dubai Harbour. Fishing equipment, bait and an instructor are provided on 38-ft fishing bookings.",
      image: [
        `${siteUrl}/sea-dreams-yacht-portrait-v2.webp`,
        `${siteUrl}/yacht-exterior.webp`,
        `${siteUrl}/38ft-exterior-side-cruise.webp`,
      ],
      address: {
        "@type": "PostalAddress",
        streetAddress: "Dubai Harbour Yacht Club, berth BC14",
        addressLocality: "Dubai",
        addressRegion: "Dubai",
        addressCountry: "AE",
      },
      areaServed: {
        "@type": "City",
        name: "Dubai",
      },
      hasMap: "https://maps.google.com/maps?cid=3704898635208982449",
      sameAs: ["https://www.instagram.com/seadreamsyachts/"],
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+971558441809",
        contactType: "reservations",
        availableLanguage: ["English"],
      },
    },
    {
      "@type": "Service",
      "@id": `${siteUrl}/#yacht-charter`,
      name: "Private Yacht Rental in Dubai",
      serviceType: "Private yacht charter",
      url: `${siteUrl}/#book`,
      description: "A private 60-ft yacht charter from Dubai Harbour for up to 12 guests, with indoor and outdoor seating, refreshments, premium sound and grill facility.",
      provider: { "@id": `${siteUrl}/#business` },
      areaServed: {
        "@type": "City",
        name: "Dubai",
      },
    },
    {
      "@type": "Service",
      "@id": `${siteUrl}/#cruising-fishing-boat`,
      name: "Private Fishing Trip Dubai on a 38-ft Yacht",
      serviceType: "Private guided fishing trip and yacht rental",
      url: `${siteUrl}/#sea-dreams-38`,
      description: "A private 38-ft fishing yacht from Dubai Harbour for up to 10 guests. Fishing equipment, rods and tackle, bait and an onboard fishing instructor are included, with guidance suitable for beginners and experienced groups.",
      provider: { "@id": `${siteUrl}/#business` },
      areaServed: {
        "@type": "City",
        name: "Dubai",
      },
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

export default async function Home() {
  const owner = await getChatGPTUser();

  return (
    <>
      <JsonLd data={businessSchema} />
      <a className="skipLink" href="#main">Skip to content</a>
      <header className="siteHeader">
        <div className="container navShell">
          <a href="#top" aria-label="Sea Dreams home"><Brand /></a>
          <nav className="desktopNav" aria-label="Primary navigation">
            <Link href="/fleet">Fleet</Link>
            <a href="#yacht">Our yachts</a>
            <a href="#rates">Rates</a>
            <a href="#experience">Experience</a>
            <a href="#route">Route</a>
            <Link href="/blog/private-yacht-rental-dubai-sea-dreams">Blog</Link>
            <a href="#faq">FAQ</a>
          </nav>
          <a className="headerPhone" href="tel:+971558441809">+971 55 844 1809</a>
          {owner && <Link className="ownerAdminLink" href="/admin" prefetch aria-label="Open booking admin"><span>●</span> Admin</Link>}
          <a className="outlineButton compactButton" href="#book">Check availability</a>
        </div>
      </header>

      <main id="main">
        <section className="hero" id="top">
          <Image
            className="heroImage heroImageDesktop"
            src="/sea-dreams-yacht-portrait-v2.webp"
            alt="Sea Dreams private yacht sailing along the Dubai coastline"
            fill
            priority
            unoptimized
            sizes="100vw"
          />
          <Image
            className="heroImage heroImageMobile"
            src="/sea-dreams-yacht-portrait-v2.webp"
            alt=""
            fill
            priority
            unoptimized
            sizes="100vw"
            aria-hidden="true"
          />
          <div className="heroOverlay" />
          <div className="container heroLayout">
            <div className="heroCopy">
              <p className="eyebrow light"><span /> Private yacht charter · Dubai</p>
              <h1>Private yacht rental<br /><em>in Dubai, made personal.</em></h1>
              <p className="heroLead">Choose a 60-ft yacht for up to 12 guests or a 38-ft boat for up to 10. Your private cruise, celebration or fishing trip starts at Dubai Harbour.</p>
              <div className="heroActions">
                <a className="goldButton" href="#book">Check my date <span>↗</span></a>
                <a className="quietLink lightLink" href="/fleet">Compare the two boats <span>→</span></a>
              </div>
              <div className="heroProof" aria-label="Yacht highlights">
                <div><strong>60 + 38 FT</strong><span>Two private yachts</span></div>
                <div><strong>10–12</strong><span>Guests</span></div>
                <div><strong>DUBAI</strong><span>Harbour departure</span></div>
              </div>
            </div>
          </div>
          <section className="amenityBar" aria-label="Included amenities">
            <span>Private charter</span><i>✦</i><span>Premium sound</span><i>✦</i><span>Soft drinks & water</span><i>✦</i><span>Indoor & outdoor seating</span><i>✦</i><span>Grill facility</span>
          </section>
        </section>

        <ScrollJourney />
        <div className="container seoQuickLinks"><Link href="/fleet">Compare both boats and hourly rates →</Link><Link href="/fishing-trips-dubai">Fishing trips: equipment, bait and instruction →</Link></div>

        <section className="section introSection" id="experience">
          <div className="container splitHeading">
            <div>
              <p className="eyebrow"><span /> Your escape, privately yours</p>
              <h2>More than a yacht.<br /><em>Your Dubai story.</em></h2>
            </div>
            <div className="sectionLead">
              <p>From golden-hour cruises to milestone celebrations, Sea Dreams gives you the space, comfort and freedom to create the experience around your people.</p>
              <a className="quietLink" href="/fleet">Find your yacht <span>→</span></a>
            </div>
          </div>
          <div className="container featureGrid">
            <article><span className="featureNumber">01</span><b className="featureIcon">◌</b><h3>Completely private</h3><p>No crowds and no shared schedules—just your guests, your music and your time on the water.</p></article>
            <article><span className="featureNumber">02</span><b className="featureIcon">⌁</b><h3>Dubai’s iconic coast</h3><p>Cruise past JBR, Ain Dubai, Atlantis and Burj Al Arab, depending on your charter duration.</p></article>
            <article><span className="featureNumber">03</span><b className="featureIcon">✦</b><h3>Thoughtfully equipped</h3><p>Refreshments, premium sound, comfortable seating, glassware and grill facility are ready onboard.</p></article>
          </div>
        </section>

        <section className="yachtSection" id="yacht">
          <div className="section container yachtIntro">
            <div className="yachtCopy">
              <p className="eyebrow"><span /> The signature yacht</p>
              <h2>Space to celebrate.<br /><em>Style to remember.</em></h2>
              <p>Designed for effortless days and unforgettable evenings, our 60-ft yacht balances spacious outdoor areas with cool indoor comfort for intimate groups.</p>
              <p className="yachtLocation">Dubai Harbour · United Arab Emirates</p>
              <CurrentRate className="yachtRate" label="Sea Dreams 60" />
              <div className="yachtActions"><a className="darkOutlineButton" href="/?yacht=sea-dreams-60#book">Check my date</a><Link className="quietLink" href="/fleet/60-ft-yacht">Explore the 60-ft yacht →</Link></div>
            </div>
          </div>
          <div className="yachtSpecDock" aria-label="Yacht specifications">
            <div className="container yachtSpecDockInner">
              <div className="yachtIdentity"><strong>60</strong><span>FT</span><small>Private yacht</small></div>
              <dl className="specList">
                <div><dt>Capacity</dt><dd>Up to 12 guests</dd></div>
                <div><dt>Departure</dt><dd>Dubai Harbour</dd></div>
                <div><dt>Comfort</dt><dd>Indoor + outdoor seating</dd></div>
                <div><dt>Onboard</dt><dd>Bedroom + sound system</dd></div>
              </dl>
            </div>
          </div>
          <YachtGallery />
        </section>

        <section className="yachtSection yachtSection38" id="sea-dreams-38">
          <div className="section container yachtIntro">
            <div className="yachtCopy">
              <p className="eyebrow"><span /> Private cruising + guided fishing</p>
              <h2>Open-air freedom.<br /><em>Ready for the catch.</em></h2>
              <p>The Sea Dreams 38-ft yacht is built for private fishing trips and relaxed Dubai cruises for up to 10 guests. Its open bow, clear deck space, shaded helm and twin-engine layout keep your group close to the water.</p>
              <p>Fishing equipment, rods and tackle, bait and an onboard instructor are included for fishing trips—making it an easy choice for first-time anglers as well as experienced groups.</p>
              <p className="yachtLocation">Dubai Harbour · United Arab Emirates</p>
              <CurrentRate className="yachtRate" label="Sea Dreams 38" yachtId="sea-dreams-38" />
              <div className="yachtActions"><a className="darkOutlineButton" href="/?yacht=sea-dreams-38#book">Select the 38-ft yacht</a><Link className="quietLink" href="/fleet/38-ft-boat">See full details <span>→</span></Link></div>
            </div>
          </div>
          <div className="yachtSpecDock" aria-label="Sea Dreams 38 specifications and fishing inclusions">
            <div className="container yachtSpecDockInner">
              <div className="yachtIdentity"><strong>38</strong><span>FT</span><small>Fishing yacht</small></div>
              <dl className="specList">
                <div><dt>Capacity</dt><dd>Up to 10 guests</dd></div>
                <div><dt>Departure</dt><dd>Dubai Harbour</dd></div>
                <div><dt>Fishing gear</dt><dd>Equipment + bait</dd></div>
                <div><dt>Guidance</dt><dd>Instructor included</dd></div>
              </dl>
            </div>
          </div>
          <YachtGallery items={seaDreams38Gallery} label="Sea Dreams 38-ft fishing yacht gallery" />
          <div className="fishingInclusions">
            <div className="container fishingInclusionsHeading">
              <p className="eyebrow light"><span /> Your private fishing trip</p>
              <h2>GEAR READY.<br /><em>GUIDANCE ONBOARD.</em></h2>
              <p>Arrive with your group and we will take care of the core fishing setup. The crew chooses a suitable fishing area according to weather, sea conditions and maritime guidance.</p>
            </div>
            <div className="container fishingInclusionsGrid">
              <article><span>01</span><h3>Fishing equipment</h3><p>Rods, tackle and the essential fishing equipment are prepared for your trip.</p></article>
              <article><span>02</span><h3>Bait included</h3><p>Bait is supplied, so your group can focus on the experience rather than preparation.</p></article>
              <article><span>03</span><h3>Instructor support</h3><p>An onboard fishing instructor helps with setup, technique and guidance for beginners.</p></article>
              <article><span>04</span><h3>Private group</h3><p>The full 38-ft yacht is reserved for your group of up to 10 guests.</p></article>
            </div>
            <p className="container fishingNote">Fishing locations and catches vary with season, weather and sea conditions. A catch cannot be guaranteed, and the captain&apos;s safety decision is final.</p>
          </div>
        </section>

        <RateCard />

        <section className="bookingSection">
          <div className="container bookingStandalone">
            <BookingForm />
          </div>
        </section>

        <section className="section routeSection" id="route">
          <div className="container splitHeading routeHeading">
            <div><p className="eyebrow light"><span /> The Dubai route</p><h2>One coastline.<br /><em>Endless perspectives.</em></h2></div>
            <p>Your itinerary is shaped by charter length, weather and sea conditions. We’ll recommend the best route for your booking.</p>
          </div>
          <div className="container routeLine">
            <article><i /><span>01</span><strong>Dubai Harbour</strong><small>Boarding</small></article>
            <article><i /><span>02</span><strong>JBR</strong><small>Beach skyline</small></article>
            <article><i /><span>03</span><strong>Ain Dubai</strong><small>Bluewaters</small></article>
            <article><i /><span>04</span><strong>Atlantis</strong><small>The Palm</small></article>
            <article><i /><span>05</span><strong>Burj Al Arab</strong><small>Iconic finale</small></article>
          </div>
        </section>

        <section className="section localTourismSection" id="explore-dubai" aria-labelledby="local-tourism-title">
          <div className="container splitHeading">
            <div><p className="eyebrow"><span /> A little local knowledge</p><h2 id="local-tourism-title">Explore Dubai.<br /><em>Start by the water.</em></h2></div>
            <div className="sectionLead"><p>Planning things to do in Dubai? Pair a private yacht cruise from Dubai Harbour with time exploring the city’s waterfront neighbourhoods. Here is a simple guide to shaping your day.</p></div>
          </div>
          <div className="container localTourismGrid">
            <article><h3>Dubai Marina &amp; JBR</h3><p>Dubai Marina brings together a skyline of towers, waterfront walks and places to eat. Nearby Jumeirah Beach Residence (JBR) adds a beachside setting for a relaxed meal or stroll before or after your trip.</p></article>
            <article><h3>Bluewaters &amp; Ain Dubai</h3><p>Across from the JBR coastline, Bluewaters Island is home to Ain Dubai and waterfront dining. It is another place to explore on land, or ask our team about seeing its skyline during your cruise.</p></article>
            <article><h3>Make time for the coast</h3><p>Choose a daytime sightseeing cruise, a sunset outing or a <Link href="/fishing-trips-dubai">private fishing trip in Dubai</Link>. For longer cruises, ask about views towards Atlantis The Palm or Burj Al Arab; the route depends on duration, weather and sea conditions.</p></article>
          </div>
          <div className="container localTourismNote"><p><strong>Your departure point:</strong> Board at Dubai Harbour Yacht Club, berth BC14. <a href="https://www.google.com/maps/search/?api=1&query=Dubai+Harbour+Yacht+Club" target="_blank" rel="noreferrer">Open the map ↗</a> and arrive 15 minutes early. Visits to attractions and stops ashore are separate from the cruise unless expressly confirmed.</p><div className="seoQuickLinks"><Link href="/fleet/60-ft-yacht">60-ft yacht · up to 12 guests →</Link><Link href="/fleet/38-ft-boat">38-ft boat · up to 10 guests →</Link><a href="https://www.visitdubai.com/en/explore-dubai/dubai-neighbourhoods/dubai-marina">Official Dubai Marina visitor guide ↗</a></div></div>
        </section>

        <section className="section momentsSection" id="moments">
          <div className="container centeredHeading">
            <p className="eyebrow centered"><span /> Made for your moments <span /></p>
            <h2>However you imagine it,<br /><em>make it yours.</em></h2>
          </div>
          <div className="container momentsGrid">
            <article className="momentCard"><span>01</span><div className="momentArt sunsetArt"><i /></div><h3>Sunset escapes</h3><p>Soft light, open water and the city slowly switching on.</p><a href="#book">Enquire <b>↗</b></a></article>
            <article className="momentCard"><span>02</span><div className="momentArt celebrationArt"><i>✦</i></div><h3>Private celebrations</h3><p>Birthdays, anniversaries and moments worth making bigger.</p><a href="#book">Enquire <b>↗</b></a></article>
            <article className="momentCard"><span>03</span><div className="momentArt cruiseArt"><i /></div><h3>City cruises</h3><p>A fresh perspective on the landmarks everyone comes to see.</p><a href="#book">Enquire <b>↗</b></a></article>
          </div>
        </section>

        <section className="section faqSection" id="faq">
          <div className="container faqLayout">
            <div className="faqHeading">
              <p className="eyebrow"><span /> Good to know</p>
              <h2>Before you<br /><em>step aboard.</em></h2>
              <p>Need something specific? Message us directly and we’ll help shape the plan.</p>
              <a className="quietLink" href={whatsappUrl} target="_blank" rel="noreferrer">Ask on WhatsApp <span>↗</span></a>
            </div>
            <div className="faqList">
              <details open><summary>Where does the yacht depart from?<span>+</span></summary><p>Board at Dubai Harbour Yacht Club, berth BC14. Please arrive 15 minutes before departure. <a href="https://www.google.com/maps/search/?api=1&query=Dubai+Harbour+Yacht+Club" target="_blank" rel="noreferrer">Open the map ↗</a></p></details>
              <details><summary>What is included onboard?<span>+</span></summary><p>Every booking includes the captain and crew, safety equipment, bottled water, soft drinks and ice. Fishing trips on the 38-ft yacht also include fishing equipment, rods and tackle, bait and an onboard instructor. The 60-ft yacht offers indoor and outdoor seating, premium sound, glassware and a grill facility.</p></details>
              <details><summary>Are beginners welcome on the fishing trip?<span>+</span></summary><p>Yes. The 38-ft fishing yacht is suitable for first-time anglers and experienced groups. The instructor can help with equipment setup and basic fishing technique. Fishing conditions vary, so catches are not guaranteed.</p></details>
              <details><summary>How many guests can join?<span>+</span></summary><p>The 60-ft yacht accommodates up to 12 guests. The 38-ft yacht accommodates up to 10 guests.</p></details>
              <details><summary>Which yacht should I choose?<span>+</span></summary><p>Choose the 60-ft yacht for celebrations, indoor comfort and more space. Choose the 38-ft yacht for smaller groups, open-air cruising and fishing trips.</p></details>
              <details><summary>Which landmarks can we see?<span>+</span></summary><p>Depending on duration and conditions, your route can cover Dubai Marina, JBR, Bluewaters, Ain Dubai, Atlantis and Burj Al Arab.</p></details>
              <details><summary>What should guests bring?<span>+</span></summary><p>Please arrive 15 minutes early with a valid Emirates ID or passport. Light layers and sun protection are recommended.</p></details>
              <details><summary>How do payment, cancellation and rescheduling work?<span>+</span></summary><p>Your enquiry does not confirm or hold a slot. Before payment, our team will send the confirmed booking details, final amount with 5% VAT itemized separately, and the applicable payment, cancellation and rescheduling terms in writing. Please review those terms before paying.</p></details>
              <details><summary>What if weather affects the trip?<span>+</span></summary><p>The captain and harbour authorities make the safety decision. Weather or sea conditions may change the route or prevent departure. If conditions affect your sailing, our team will contact you about the options described in the terms sent before payment.</p></details>
            </div>
          </div>
        </section>

        <section className="finalCta">
          <Image src="/sea-dreams-hero.webp" alt="" fill unoptimized sizes="100vw" />
          <div className="finalOverlay" />
          <div className="container finalContent"><span>Dubai is waiting</span><h2>Make the coast<br /><em>yours for a while.</em></h2><p>Choose your 60-ft or 38-ft private yacht from Dubai Harbour.</p><a className="goldButton" href="#book">Check your date <span>↗</span></a></div>
        </section>
        <section className="guestReviews" aria-labelledby="guest-reviews-heading">
          <div className="container guestReviewsInner">
            <div><p className="eyebrow"><span /> Guest experiences</p><h2 id="guest-reviews-heading">Hear from the people<br /><em>who sailed with us.</em></h2></div>
            <div className="guestReviewsAction"><p>Read guests’ own reviews of Sea Dreams on Google before you choose your boat.</p><a href="https://maps.google.com/maps?cid=3704898635208982449" target="_blank" rel="noopener noreferrer">Read reviews on Google <span aria-hidden="true">↗</span></a></div>
          </div>
        </section>
      </main>

      <footer className="siteFooter">
          <div className="container footerMain">
          <Brand />
          <div><span>Explore</span><Link href="/fleet">Our fleet</Link><a href="#yacht">60-ft yacht</a><a href="#sea-dreams-38">38-ft yacht</a><Link href="/blog/private-yacht-rental-dubai-sea-dreams">Blog</Link><a href="#route">Route</a><a href="#faq">FAQ</a></div>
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
