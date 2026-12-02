import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import CurrentRate from "../../components/CurrentRate";
import JsonLd from "../../components/JsonLd";
import { getChatGPTUser } from "../../chatgpt-auth";

const siteUrl = "https://seadreamsyachtsrental.com";
const articlePath = "/blog/private-yacht-rental-dubai-sea-dreams";
const whatsappUrl = "https://wa.me/971558441809?text=Hello%20Sea%20Dreams%2C%20I%27m%20interested%20in%20a%20private%20yacht%20charter%20in%20Dubai.";

export const metadata: Metadata = {
  title: { absolute: "Dubai Yacht & Fishing Trip Guide | Sea Dreams" },
  description: "Plan a Dubai yacht rental or private fishing trip. Compare Sea Dreams 60-ft and 38-ft yachts, with fishing equipment, bait and instructor included.",
  alternates: {
    canonical: articlePath,
    languages: {
      "en-AE": articlePath,
      "x-default": articlePath,
    },
  },
  openGraph: {
    type: "article",
    url: articlePath,
    title: "Dubai Yacht & Fishing Trip Guide | Sea Dreams",
    description: "Compare Sea Dreams yachts, Dubai routes and private fishing trips with equipment, bait and instructor included.",
    images: [{
      url: "/sea-dreams-sailing-v2.webp",
      alt: "Sea Dreams private yacht rental departing from Dubai Harbour in Dubai",
    }],
  },
};

const faqs = [
  {
    question: "How many guests can join a Sea Dreams yacht rental?",
    answer: "The 60-ft luxury yacht accommodates up to 12 guests. The 38-ft boat accommodates up to 10 guests.",
  },
  {
    question: "Where do Sea Dreams yacht trips depart from?",
    answer: "Boarding is at Dubai Harbour Yacht Club, berth BC14. Please arrive 15 minutes before departure. Map: https://www.google.com/maps/search/?api=1&query=Dubai+Harbour+Yacht+Club",
  },
  {
    question: "What is included in the yacht rental?",
    answer: "Standard inclusions include the captain and crew, safety equipment, water, soft drinks, ice, glassware, a premium sound system, comfortable seating and a grill facility. Vessel-specific features and requested add-ons should be reconfirmed before booking.",
  },
  {
    question: "Which Dubai landmarks can we see?",
    answer: "Possible sights include Dubai Marina, JBR, Bluewaters Island, Ain Dubai, Palm Jumeirah, Atlantis The Palm and Burj Al Arab. The achievable route depends on the booked duration, weather, sea conditions and maritime instructions.",
  },
  {
    question: "Which yacht is better for a birthday or proposal?",
    answer: "The 60-ft luxury yacht is generally the better option for birthdays, proposals and anniversaries because it offers more space, indoor and outdoor seating, a cabin and a sundeck.",
  },
  {
    question: "Does the 38-ft boat have a cabin?",
    answer: "No. The 38-ft boat has no cabin and is best suited to cruising and fishing for groups of up to 10 guests.",
  },
  {
    question: "Is fishing equipment included on the 38-ft yacht?",
    answer: "Yes. Fishing equipment, rods and tackle are included for fishing trips on the Sea Dreams 38-ft yacht.",
  },
  {
    question: "Is bait included in a Sea Dreams fishing trip?",
    answer: "Yes. Bait is provided as part of the fishing setup for the 38-ft yacht.",
  },
  {
    question: "Do you provide a fishing instructor in Dubai?",
    answer: "Yes. An onboard fishing instructor can help guests with equipment setup, basic technique and guidance throughout the trip.",
  },
  {
    question: "Are Sea Dreams fishing trips suitable for beginners?",
    answer: "Yes. First-time anglers are welcome, and the onboard instructor can help them get started. Experienced fishing groups can also book the yacht privately.",
  },
  {
    question: "Is catching fish guaranteed?",
    answer: "No. Fishing results vary with season, weather, sea conditions and the selected fishing area, so a catch cannot be guaranteed.",
  },
  {
    question: "How early should guests arrive?",
    answer: "Guests should arrive at least 15 minutes before departure and bring the identification specified in the booking confirmation.",
  },
  {
    question: "Are all landmarks guaranteed on every trip?",
    answer: "No. Routes are subject to booking duration, weather, sea conditions and the captain's safety decisions.",
  },
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BlogPosting",
      "@id": `${siteUrl}${articlePath}#article`,
      headline: "Private Yacht Rental in Dubai: Plan Your Sea Dreams Experience",
      description: "A practical guide to choosing a Sea Dreams private yacht, planning a Dubai route or booking a 38-ft fishing trip with equipment, bait and instructor included.",
      image: `${siteUrl}/sea-dreams-sailing-v2.webp`,
      datePublished: "2026-09-25",
      dateModified: "2026-11-27",
      mainEntityOfPage: `${siteUrl}${articlePath}`,
      author: {
        "@type": "Organization",
        name: "Sea Dreams Leisure Yacht & Boat Rental Team",
      },
      publisher: {
        "@type": "Organization",
        name: "Sea Dreams Leisure Yacht & Boat Rental",
        url: siteUrl,
      },
      about: ["Private yacht rental Dubai", "Private fishing trip Dubai", "Fishing yacht Dubai", "Dubai yacht charter", "Dubai Harbour"],
      inLanguage: "en-AE",
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl}${articlePath}` },
        { "@type": "ListItem", position: 3, name: "Private Yacht Rental Dubai Guide", item: `${siteUrl}${articlePath}` },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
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

export default async function YachtRentalGuidePage() {
  const owner = await getChatGPTUser();

  return (
    <>
      <JsonLd data={structuredData} />
      <a className="skipLink" href="#article">Skip to article</a>

      <header className="siteHeader">
        <div className="container navShell">
          <Link href="/" aria-label="Sea Dreams home"><Brand /></Link>
          <nav className="desktopNav" aria-label="Primary navigation">
            <Link href="/fleet">Fleet</Link>
            <Link href="/#experience">Experience</Link>
            <Link href="/#route">Route</Link>
            <Link href={articlePath} aria-current="page">Blog</Link>
            <Link href="/#faq">FAQ</Link>
          </nav>
          <a className="headerPhone" href="tel:+971558441809">+971 55 844 1809</a>
          {owner && <Link className="ownerAdminLink" href="/admin" prefetch aria-label="Open booking admin"><span>●</span> Admin</Link>}
          <Link className="outlineButton compactButton" href="/#book">Check availability</Link>
        </div>
      </header>

      <main>
        <section className="blogHero">
          <Image
            src="/sea-dreams-sailing-v2.webp"
            alt="Sea Dreams private yacht rental departing from Dubai Harbour in Dubai"
            fill
            priority
            sizes="100vw"
          />
          <div className="blogHeroShade" />
          <div className="container blogHeroContent">
            <p className="eyebrow light"><span /> Sea Dreams journal · Dubai guide</p>
            <h1>Private Yacht Rental in Dubai:<br /><em>Plan Your Sea Dreams Experience</em></h1>
            <p>A practical guide to choosing the right vessel, timing your route and making every hour on Dubai&apos;s coastline count.</p>
            <div className="blogMeta">
              <span>By Sea Dreams Team</span>
              <span>Published 25 September 2026</span>
              <span>12-minute read</span>
            </div>
          </div>
        </section>

        <div className="blogBodyWrap">
          <aside className="blogAside" aria-label="Article contents">
            <span>In this guide</span>
            <a href="#why-private">Why go private</a>
            <a href="#fleet">Choose your vessel</a>
            <a href="#fishing">Fishing trips</a>
            <a href="#routes">Routes and landmarks</a>
            <a href="#duration">Trip duration</a>
            <a href="#included">What is included</a>
            <a href="#trends">Current trends</a>
            <a href="#booking">How to book</a>
            <a href="#faq">FAQs</a>
          </aside>

          <article className="blogArticle" id="article">
            <p className="blogStandfirst">A private yacht trip in Dubai should feel personal from the moment you step aboard. It is not simply about hiring a boat for a few hours. It is about choosing the right space, bringing the right people and seeing the Dubai coastline at a pace that suits your occasion.</p>

            <p>Sea Dreams Leisure Yacht &amp; Boat Rental creates private experiences for families, friends, couples and corporate groups departing from Dubai Harbour Yacht Club. Guests can choose between a 60-ft luxury motor yacht for up to 12 people and a 38-ft boat for up to 10 people, with each option designed for a different kind of day on the water.</p>

            <p>Whether you are planning a sunset cruise, birthday, proposal, anniversary, guided fishing trip or relaxed gathering with friends, this guide explains what to expect when you rent a yacht in Dubai—and how to choose the experience that fits your group.</p>

            <blockquote>“Private experiences, shaped around the people you bring.”</blockquote>

            <section id="why-private">
              <p className="blogKicker">The experience</p>
              <h2>Why choose a private yacht rental in Dubai?</h2>
              <p>Dubai has no shortage of ways to see its coastline, but a private yacht offers something a shared cruise cannot: control over the atmosphere.</p>

              <p>Your group is not fitted into somebody else&apos;s schedule or celebration. You decide whether the trip feels calm and intimate, social and energetic, or focused on sightseeing and photography. You can spend time together without an unfamiliar crowd, play your own music and select a duration that makes sense for the landmarks you want to see.</p>

              <p>A private yacht rental can work particularly well for:</p>
              <ul>
                <li>Families who want a comfortable, self-contained environment</li>
                <li>Friends planning a sunset gathering or night cruise</li>
                <li>Couples celebrating a proposal or anniversary</li>
                <li>Birthday groups looking for an alternative to a restaurant</li>
                <li>Corporate teams entertaining clients or spending time outside the office</li>
                <li>Visitors who want a personal view of Dubai Marina and the coastline</li>
                <li>Small groups interested in a dedicated fishing trip</li>
              </ul>

              <p>Private yacht bookings are normally priced for the vessel rather than sold as individual seats. The cost can therefore become more attractive when divided across a full group. More importantly, everyone onboard is part of your own booking.</p>
            </section>

            <figure className="blogWideImage">
              <Image src="/yacht-aft.webp" alt="Outdoor seating aboard the Sea Dreams 60-ft yacht" width={1200} height={800} sizes="(max-width: 900px) 100vw, 780px" />
              <figcaption>Space to settle in, celebrate and enjoy the coastline with your own group.</figcaption>
            </figure>

            <section id="fleet">
              <p className="blogKicker">The fleet</p>
              <h2>Meet the Sea Dreams fleet</h2>
              <p>Choosing the correct vessel matters more than simply selecting the biggest option. The best yacht is the one that supports the mood, group size and purpose of your booking.</p>

              <h3>The 60-ft luxury yacht: space for private celebrations</h3>
              <p>The Sea Dreams 60-ft luxury motor yacht accommodates up to 12 guests. It is the main choice for groups who want more room to move between indoor and outdoor areas while enjoying a private Dubai yacht experience.</p>

              <div className="blogFactGrid">
                <div><span>Length</span><strong>60 ft</strong></div>
                <div><span>Capacity</span><strong>Up to 12</strong></div>
                <div><span>Cabin</span><strong>One</strong></div>
                <div><span>Setting</span><strong>Indoor + outdoor</strong></div>
              </div>

              <p>Key features include a bedroom or cabin, sundeck and open-air areas, shaded seating, a premium sound system, glassware, bottled water, soft drinks, ice and a grill facility. Every charter includes a professional captain and crew, life jackets and the required safety equipment.</p>

              <p>This yacht is well suited to birthdays, proposals, anniversaries, family gatherings, sundowners, corporate outings and relaxed celebrations with friends. It gives the group space to socialise without losing the intimate feeling that makes a private booking special.</p>

              <p><Link className="inlineTextLink" href="/fleet/60-ft-yacht">Explore the Sea Dreams 60-ft yacht <span>→</span></Link></p>

              <h3>The 38-ft yacht: cruising and fishing for smaller groups</h3>
              <p>The Sea Dreams 38-ft yacht accommodates up to 10 guests and departs from Dubai Harbour Yacht Club. It does not have a cabin; instead, its appeal comes from an open, practical deck layout that keeps guests close to the water and gives the group space to move around during a cruise or private fishing trip.</p>

              <figure className="blogWideImage blog38Image">
                <Image src="/38ft-exterior-side-cruise.webp" alt="Sea Dreams 38-ft private fishing yacht cruising beside Dubai Marina" width={1672} height={941} sizes="(max-width: 900px) 100vw, 780px" />
                <figcaption>The Sea Dreams 38-ft yacht: private cruising and guided fishing trips from Dubai Harbour.</figcaption>
              </figure>

              <div className="blogFactGrid">
                <div><span>Length</span><strong>38 ft</strong></div>
                <div><span>Capacity</span><strong>Up to 10</strong></div>
                <div><span>Cabin</span><strong>No cabin</strong></div>
                <div><span>Best for</span><strong>Cruising + fishing</strong></div>
              </div>

              <CurrentRate className="blogRate" label="Sea Dreams 38" yachtId="sea-dreams-38" />

              <p>Choose this yacht when your priority is a smaller private group, casual coastal cruising or a focused fishing trip. Shaded seating, a working helm, open bow space and aft seating keep the layout straightforward and social. Fishing equipment, rods and tackle, bait and an onboard instructor are included on fishing bookings. Select the 60-ft yacht for greater indoor comfort and celebration space; select the 38-ft yacht when cruising, fishing and value are the main priorities.</p>

              <p><Link className="inlineTextLink" href="/fleet/38-ft-boat">Explore the Sea Dreams 38-ft boat <span>→</span></Link></p>
            </section>

            <section id="fishing">
              <p className="blogKicker">Private fishing in Dubai</p>
              <h2>What is included in a Sea Dreams fishing trip?</h2>
              <p><Link className="inlineTextLink" href="/fishing-trips-dubai">Plan a private fishing trip with equipment, bait and instruction <span>→</span></Link></p>
              <p>A private fishing trip should be easy to understand before you book. On the Sea Dreams 38-ft yacht, the core fishing setup is included: fishing equipment, rods and tackle, bait and an onboard fishing instructor. The whole yacht is reserved for your group of up to 10 guests.</p>

              <figure className="blogWideImage">
                <Image src="/38ft-exterior-stern-quarter-cruise.webp" alt="Twin-engine Sea Dreams 38-ft fishing yacht cruising off Dubai" width={1672} height={941} sizes="(max-width: 900px) 100vw, 780px" />
                <figcaption>Twin engines, an open deck and practical seating make the 38-ft yacht a capable private fishing platform.</figcaption>
              </figure>

              <h3>Fishing equipment, rods and tackle</h3>
              <p>You do not need to arrive with your own basic setup. Fishing equipment, rods and tackle are prepared for the trip, helping beginners get started and allowing experienced guests to focus on fishing with their group.</p>

              <h3>Bait supplied for the trip</h3>
              <p>Bait is included with the fishing setup. Exact fishing methods and the most suitable area can change with the season, weather and sea conditions.</p>

              <h3>An instructor for beginners and experienced groups</h3>
              <p>The onboard fishing instructor can help with equipment setup, basic technique and practical guidance during the trip. Beginners are welcome, while experienced groups still benefit from a private yacht, local operating knowledge and a deck layout designed to keep everyone connected to the water.</p>

              <h3>Where does the fishing trip depart?</h3>
              <p>Fishing trips depart from Dubai Harbour Yacht Club. The captain selects a suitable area based on sea conditions, weather, trip duration and current maritime guidance. Target species and catches vary, and no responsible fishing operator can guarantee a catch.</p>

              <div className="blogNote"><strong>Fishing trip summary</strong><p>Private 38-ft yacht · Up to 10 guests · Fishing equipment included · Bait included · Instructor included · Dubai Harbour departure · Suitable for beginners and experienced groups.</p></div>
            </section>

            <section id="routes">
              <p className="blogKicker">The coastline</p>
              <h2>Where can a Dubai yacht trip take you?</h2>
              <p>Sea Dreams departs from Dubai Harbour Yacht Club, placing guests close to some of the city&apos;s most recognisable waterfront sights. Dubai Harbour provides direct access towards the open sea and sits beside the Dubai Marina coastline, making it a practical starting point for private trips. The official <a className="inlineTextLink" href="https://www.dubaiharbour.com/marinas" target="_blank" rel="noreferrer">Dubai Harbour Marinas website</a> describes the destination as a major charter and yachting hub with direct access to open waters.</p>

              <p>Depending on the duration of the booking, weather, sea conditions and maritime instructions, a Sea Dreams route may include:</p>
              <ul className="blogLandmarks">
                <li>Dubai Marina</li>
                <li>Jumeirah Beach Residence (JBR)</li>
                <li>Bluewaters Island</li>
                <li>Ain Dubai</li>
                <li>Palm Jumeirah</li>
                <li>Atlantis The Palm</li>
                <li>Burj Al Arab</li>
              </ul>

              <p>Shorter cruises generally concentrate on the Marina, JBR, Bluewaters Island and Ain Dubai area. Longer bookings create more time to travel towards Palm Jumeirah, Atlantis and Burj Al Arab.</p>

              <div className="blogNote"><strong>Good to know</strong><p>Landmarks are route possibilities rather than guarantees. The captain must prioritise passenger safety, trip duration, sea conditions and official maritime guidance. That flexibility is a sign of responsible operation—not a reduction in the experience.</p></div>
            </section>

            <section id="duration">
              <p className="blogKicker">Planning your time</p>
              <h2>How long should you rent a yacht in Dubai?</h2>
              <p>The right duration depends on whether your priority is a quick cruise, an occasion onboard or a wider coastal route.</p>

              <div className="blogDurationCards">
                <div><span>01</span><h3>One hour</h3><p>A short introduction to the Marina coastline, suited to limited schedules, compact sightseeing and quick photoshoots. The route naturally stays closer to Dubai Harbour.</p></div>
                <div><span>02</span><h3>Two hours</h3><p>More time to settle onboard, enjoy the music and see nearby landmarks without rushing. A popular format for sunsets, couples, birthdays and small gatherings.</p></div>
                <div><span>03+</span><h3>Three hours or longer</h3><p>Greater flexibility for celebrations, relaxed cruising, extended sightseeing and routes farther along the coastline. You also gain time to enjoy the yacht itself.</p></div>
              </div>

              <p>When enquiring, tell the Sea Dreams team which landmarks or moments matter most. The team can recommend a realistic duration instead of promising an itinerary that cannot comfortably fit the available time.</p>
            </section>

            <section id="included">
              <p className="blogKicker">Included onboard</p>
              <h2>What is included with Sea Dreams?</h2>
              <p>Clear inclusions make it easier to compare yacht rental options in Dubai. A Sea Dreams experience includes the essentials needed for a comfortable private trip:</p>

              <ul>
                <li>Professional captain and crew</li>
                <li>Water and soft drinks</li>
                <li>Ice and glassware</li>
                <li>Premium sound system for your music</li>
                <li>Indoor and outdoor seating on the 60-ft yacht</li>
                <li>Safety equipment and life jackets</li>
                <li>Grill facility</li>
                <li>Fishing equipment, rods and tackle on 38-ft fishing trips</li>
                <li>Bait for 38-ft fishing trips</li>
                <li>Onboard fishing instructor on 38-ft fishing trips</li>
              </ul>

              <p>Guests can discuss occasion-specific arrangements and available add-ons when requesting a quotation. If you want decorations, catering or another special setup, mention it early so availability and preparation requirements can be confirmed before the trip.</p>
            </section>

            <figure className="blogWideImage portraitCrop">
              <Image src="/yacht-sundeck.webp" alt="Sundeck on the Sea Dreams private yacht in Dubai" width={1200} height={800} sizes="(max-width: 900px) 100vw, 780px" />
              <figcaption>Indoor comfort and open-air views give each group room to set its own pace.</figcaption>
            </figure>

            <section>
              <p className="blogKicker">Choose your moment</p>
              <h2>Yacht experiences for different occasions</h2>

              <h3>Sunset cruises</h3>
              <p>Sunset is one of the most requested times because Dubai&apos;s skyline changes as the light softens and the city begins to glow. A sunset yacht cruise in Dubai suits couples, visiting families, photographers and friends who want a relaxed atmosphere rather than a full party.</p>

              <h3>Birthdays and private celebrations</h3>
              <p>A yacht gives a birthday group one private setting for music, photographs, conversation and skyline views. Instead of moving between venues, the occasion develops naturally onboard. Confirm the guest count before booking so the selected yacht remains within its permitted capacity.</p>

              <h3>Proposals and anniversaries</h3>
              <p>For a proposal or anniversary, privacy and timing matter more than crowd size. Share the plan discreetly with the booking team so the crew understands the key moment and can help keep the experience smooth.</p>

              <h3>Corporate outings</h3>
              <p>Small corporate groups can use a private yacht for client hospitality, informal team time or an alternative to a conventional meeting venue. The 60-ft yacht&apos;s seating areas make it the stronger choice when comfort and conversation are the priority.</p>

              <h3>Fishing trips</h3>
              <p>The 38-ft yacht is the dedicated option for private fishing groups of up to 10 guests. Fishing equipment, bait and an instructor are included. Beginners can receive help with setup and technique, while experienced guests get a practical open deck and shaded seating. Conditions and timing influence every trip, so ask what is suitable for the preferred date rather than expecting the same area or catch in every season.</p>
            </section>

            {/* WEEKLY_TRENDS_START */}
            <section className="blogTrends" id="trends">
              <p className="blogKicker">Updated 27 November 2026</p>
              <h2>Current Dubai yacht rental trends: November 2026</h2>
              <p>The Dubai International Boat Show is now under way at Dubai Harbour, giving a clearer view of the themes shaping the city&apos;s marine and luxury-leisure market. At the same time, Dubai Maritime Authority has issued event-specific navigation notices, the latest marine forecast is relatively settled inshore, and official Eid Al Etihad light-show times are now available. For customers, useful planning still depends on current conditions, booking-specific boarding details and realistic route expectations.</p>

              <ol>
                <li><strong>The live boat show confirms depth across the marine market.</strong> Emirates News Agency reports that the 32nd Dubai International Boat Show brings together more than 300 companies and brands from 25 countries, with over 100 yachts and watercraft on display. More than 50 companies and brands are new to this edition, including over 20 first-time exhibitors. This is industry evidence rather than direct rental-demand data, but it shows sustained attention around Dubai Harbour, yacht ownership, marine services and waterfront leisure.</li>
                <li><strong>UAE-built vessels, engineering and service quality are prominent themes.</strong> Current show coverage highlights locally built yacht premieres alongside marine engineering, technology, manufacturing, maintenance and refit services. For a rental operator, the useful content opportunity is not to imitate superyacht marketing. It is to explain vessel choice, maintenance readiness, safety, crew support and verified inclusions in plain language.</li>
                <li><strong>Event-specific maritime notices make operational accuracy essential.</strong> Dubai Maritime Authority added notice G035 for the Dubai International Boat Show at Dubai Harbour on 24 November and notice G034 for daily drone light shows at Skydive Dubai and JBR on 20 November. These notices should be treated as live operating context, not promotional guarantees. Routes and timing remain subject to the captain, official instructions, weather, sea conditions and the booked duration.</li>
                <li><strong>The latest forecast supports normal planning without removing uncertainty.</strong> The National Center of Meteorology&apos;s 23 November marine forecast lists Arabian Gulf inshore waves of 1–2 ft and winds of 6–12 knots for 27–28 November; offshore conditions are listed at 2–3 ft, occasionally 4 ft, with winds of 7–15 knots. Conditions can still change after publication, so guests should rely on the latest operator confirmation before departure.</li>
                <li><strong>Eid Al Etihad is becoming the next time-sensitive celebration window.</strong> Visit Dubai confirms light shows at Bluewaters Island and The Beach JBR on 2–3 December at 8pm and 10pm. This creates a timely reason to answer evening-cruise and private-celebration enquiries clearly, but it does not guarantee that a show will be visible from a yacht. Any route, stopping point or landmark view must be confirmed against duration, conditions and maritime guidance.</li>
              </ol>

              <p>For Sea Dreams, the practical priority is to keep the assigned berth, updated map link and captain contact prominent during the boat show, then prepare accurate Eid Al Etihad content for early-December enquiries. Every response should identify the exact vessel, capacity, duration and inclusions. Event access information should not replace booking-specific boarding instructions, and no drone-show view or landmark route should be promised before operational confirmation.</p>

              <p><strong>Sources checked on 27 November 2026:</strong> <a href="https://www.wam.ae/en/article/17jdssn-dubai-international-boat-show-2026-feature-over" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>Emirates News Agency — 2026 show preview</a>, <a href="https://www.wam.ae/en/article/c3fmbd6-mansoor-bin-mohammed-opens-dubai-international" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>Emirates News Agency — opening report</a>, <a href="https://boatshowdubai.com/" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>Dubai International Boat Show — live event information</a>, <a href="https://pcfc.ae/en/Pages/Warnings-and-Circulars.aspx" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>Dubai Maritime Authority — warnings and circulars</a>, <a href="https://assets.ncm.gov.ae/assets/bulletins/2026/11/2-20261124000348.pdf" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>National Center of Meteorology — marine forecast</a> and <a href="https://www.visitdubai.com/en/festivals-and-events/dubai-events-calendar/eid-al-etihad-light-show" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>Visit Dubai — Eid Al Etihad light show</a>.</p>
            </section>
            {/* WEEKLY_TRENDS_END */}

            <section id="booking">
              <p className="blogKicker">Your checklist</p>
              <h2>How to plan your Sea Dreams booking</h2>
              <ol>
                <li><strong>Choose your date and preferred time.</strong> Sunset and weekend periods may be requested earlier than other slots.</li>
                <li><strong>Confirm the number of guests.</strong> The 60-ft yacht allows up to 12 guests; the 38-ft boat allows up to 10.</li>
                <li><strong>Select your duration.</strong> Choose one, two, three or more hours based on the occasion and desired route.</li>
                <li><strong>Explain the purpose of the trip.</strong> Mention whether it is a cruise, birthday, proposal, corporate outing or fishing trip.</li>
                <li><strong>Request availability and a tailored quotation.</strong> Confirm inclusions, optional arrangements and meeting instructions before paying.</li>
              </ol>

              <p>Boarding takes place at Dubai Harbour Yacht Club. Plan to arrive at least 15 minutes before departure and carry the required original identification or passport. Check the final booking confirmation for the assigned berth and captain&apos;s contact details.</p>
            </section>

            <section>
              <p className="blogKicker">Why Sea Dreams</p>
              <h2>A private trip, planned around your group</h2>
              <p>Sea Dreams is designed for guests who value a straightforward, personal experience. The focus is not on treating every booking the same. It is on matching the vessel, duration and onboard atmosphere to the people you are bringing.</p>

              <p>You receive a completely private booking, a choice between a 60-ft yacht and a 38-ft cruising or fishing boat, departure from Dubai Harbour Yacht Club, professional captain and crew, clear guest capacities and direct support while planning the trip.</p>

              <p>If you are looking for private yacht rental in Dubai, begin with your guest count, preferred date, duration and occasion. Sea Dreams can then help you choose the right vessel and plan a route that makes sense for the time available.</p>
            </section>

            <section className="blogFaq" id="faq">
              <p className="blogKicker">Quick answers</p>
              <h2>Frequently asked questions</h2>
              {faqs.map((faq) => (
                <details key={faq.question}>
                  <summary>{faq.question}</summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </section>

            <div className="blogUpdated">Last reviewed by the Sea Dreams team on 27 November 2026.</div>
          </article>
        </div>

        <section className="blogCta">
          <Image src="/sea-dreams-hero.webp" alt="Sea Dreams yacht cruising in Dubai" fill sizes="100vw" />
          <div className="blogCtaShade" />
          <div className="container blogCtaContent">
            <p className="eyebrow light"><span /> Your private Dubai experience</p>
            <h2>Tell us who<br /><em>you&apos;re bringing.</em></h2>
            <p>Share your date, group size and occasion. We&apos;ll help you choose the right vessel and a realistic route.</p>
            <div>
              <Link className="goldButton" href="/#book">Check availability <span>↗</span></Link>
              <a className="outlineButton" href={whatsappUrl} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="siteFooter">
        <div className="container footerMain">
          <Brand />
          <div><span>Explore</span><Link href="/">Home</Link><Link href="/fleet">Our fleet</Link><Link href={articlePath}>Blog</Link><Link href="/#route">Route</Link><Link href="/#faq">FAQ</Link></div>
          <div><span>Contact</span><a href="tel:+971558441809">+971 55 844 1809</a><a href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp</a><a href="https://instagram.com/seadreamsyachts" target="_blank" rel="noreferrer">@seadreamsyachts</a></div>
          <div><span>Departure</span><strong>Dubai Harbour Yacht Club</strong><small>Berth BC14 · <a href="https://www.google.com/maps/search/?api=1&query=Dubai+Harbour+Yacht+Club" target="_blank" rel="noreferrer">Map ↗</a></small></div>
        </div>
        <div className="container footerBottom"><span>© {new Date().getFullYear()} Sea Dreams Leisure Yacht &amp; Boat Rental</span><Link className="footerAdminLink" href="/admin" prefetch>Admin login <span>→</span></Link><span>Dubai, United Arab Emirates</span></div>
      </footer>

      <a className="whatsappFloat" href={whatsappUrl} target="_blank" rel="noreferrer" aria-label="Chat with Sea Dreams on WhatsApp">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5A11.8 11.8 0 0 0 12.1 0C5.6 0 .3 5.3.3 11.8c0 2.1.5 4.1 1.6 5.9L.2 24l6.5-1.7a12 12 0 0 0 5.4 1.4h.1c6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.2-6.1-3.5-8.4Zm-8.4 18.2c-1.7 0-3.4-.5-4.9-1.3l-.4-.2-3.9 1 1-3.8-.3-.4a9.8 9.8 0 0 1-1.5-5.2 9.9 9.9 0 1 1 10 9.9Zm5.4-7.4c-.3-.1-1.8-.9-2.1-1s-.5-.1-.7.1-.8 1-.9 1.2-.3.2-.6.1a8.1 8.1 0 0 1-4-3.5c-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.6l-1-2.4c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.4-1.2 1.2-1.2 2.9s1.2 3.3 1.4 3.5c.1.2 2.5 3.8 6 5.3.8.4 1.5.6 2 .7.8.3 1.6.2 2.2.1.7-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.4-.3-.7-.4Z" /></svg>
        <span>WhatsApp</span>
      </a>
    </>
  );
}
