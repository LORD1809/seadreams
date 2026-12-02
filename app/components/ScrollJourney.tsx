"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

function smoothstep(start: number, end: number, value: number) {
  const progress = clamp((value - start) / (end - start));
  return progress * progress * (3 - 2 * progress);
}

export default function ScrollJourney() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let frame = 0;

    const update = () => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      const distance = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = clamp(-bounds.top / distance);

      const earthExit = smoothstep(.30, .61, progress);
      const approachEntry = smoothstep(.18, .43, progress);
      const approachExit = smoothstep(.64, .86, progress);
      const yachtEntry = smoothstep(.59, .88, progress);

      section.style.setProperty("--earth-scale", String(1 + progress * 4.8));
      section.style.setProperty("--earth-opacity", String(1 - earthExit));
      section.style.setProperty("--approach-scale", String(1.72 - progress * .68));
      section.style.setProperty("--approach-opacity", String(approachEntry * (1 - approachExit)));
      section.style.setProperty("--yacht-scale", String(1.55 - yachtEntry * .55));
      section.style.setProperty("--yacht-opacity", String(yachtEntry));
      section.style.setProperty("--orbit-copy", String(1 - smoothstep(.16, .29, progress)));
      section.style.setProperty("--approach-copy", String(smoothstep(.20, .32, progress) * (1 - smoothstep(.59, .74, progress))));
      section.style.setProperty("--arrival-copy", String(smoothstep(.60, .80, progress)));
      section.style.setProperty("--journey-progress", String(progress));
    };

    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section className="scrollJourney" ref={sectionRef} aria-labelledby="journey-title">
      <div className="journeySticky">
        <div className="journeyFrame earthFrame" aria-hidden="true">
          <Image src="/motion-earth.webp" alt="" fill priority={false} unoptimized sizes="100vw" />
        </div>
        <div className="journeyFrame approachFrame" aria-hidden="true">
          <Image src="/motion-dubai.webp" alt="" fill priority={false} unoptimized sizes="100vw" />
        </div>
        <div className="journeyFrame yachtFrame" aria-hidden="true">
          <Image src="/motion-yacht.webp" alt="" fill priority={false} unoptimized sizes="100vw" />
        </div>
        <div className="journeyShade" aria-hidden="true" />

        <div className="journeyHud" aria-hidden="true">
          <div className="journeyCoordinates"><span>25.2048° N</span><span>55.2708° E</span></div>
          <div className="journeyProgress"><i /></div>
          <span className="journeyStatus">SEA DREAMS · DUBAI APPROACH</span>
        </div>

        <div className="journeyCopy orbitCopy">
          <span className="journeyChapter">01 · The world falls away</span>
          <h2 id="journey-title">From a world<br /><em>full of places…</em></h2>
        </div>
        <div className="journeyCopy approachCopy">
          <span className="journeyChapter">02 · Dubai comes into view</span>
          <h2>One coastline<br /><em>pulls you closer.</em></h2>
        </div>
        <div className="journeyCopy arrivalCopy">
          <span className="journeyChapter">03 · Your charter awaits</span>
          <h2>Until the coast<br /><em>becomes yours.</em></h2>
          <a href="#yacht">Meet the yacht <span>↓</span></a>
        </div>

        <p className="journeyScrollHint"><span /> Scroll to descend</p>
      </div>
    </section>
  );
}
