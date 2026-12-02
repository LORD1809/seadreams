"use client";

import Image from "next/image";
import { useState } from "react";
import { seaDreams60Gallery, type YachtGalleryItem } from "../lib/fleet-gallery";

type YachtGalleryProps = {
  items?: YachtGalleryItem[];
  label?: string;
};

export default function YachtGallery({ items = seaDreams60Gallery, label = "Sea Dreams 60-ft yacht gallery" }: YachtGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <div className="yachtGallery" aria-label={label}>
      <div className="yachtGalleryTrack">
        {items.map((item, index) => (
          <button
            className={`yachtGalleryFrame${activeIndex === index ? " isActive" : ""}`}
            key={item.src}
            type="button"
            aria-label={`View ${item.caption}`}
            aria-pressed={activeIndex === index}
            onClick={() => setActiveIndex(index)}
            onFocus={() => setActiveIndex(index)}
            onMouseEnter={() => setActiveIndex(index)}
          >
            <span className="yachtGalleryMedia">
              <Image src={item.src} alt={item.alt} fill unoptimized sizes="(max-width: 820px) 84vw, 58vw" style={{ objectPosition: item.position }} />
            </span>
            <span className="yachtGalleryShade" aria-hidden="true" />
            <span className="yachtGalleryCount">{String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
            <span className="yachtGalleryCaption">{item.caption}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
