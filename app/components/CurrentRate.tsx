"use client";

import { useEffect, useState } from "react";
import { getHourlyRate, type YachtId } from "../lib/pricing";

type CurrentRateProps = {
  className?: string;
  label?: string;
  yachtId?: YachtId;
};

export default function CurrentRate({ className = "", label, yachtId = "sea-dreams-60" }: CurrentRateProps) {
  const [rate, setRate] = useState(() => getHourlyRate(yachtId));

  useEffect(() => {
    const updateRate = () => setRate(getHourlyRate(yachtId));
    updateRate();
    const timer = window.setInterval(updateRate, 60_000);
    return () => window.clearInterval(timer);
  }, [yachtId]);

  return (
    <div className={`currentRate ${className}`.trim()} aria-label={`AED ${rate} per hour, plus 5% VAT at billing`}>
      {label && <span className="currentRateLabel">{label}</span>}
      <span className="currentRateValue" suppressHydrationWarning>
        <small>AED</small> {rate.toLocaleString("en-AE", { maximumFractionDigits: 0 })} <em>/ hour</em>
      </span>
      <span className="currentRateVat">+ 5% VAT, itemized at payment</span>
    </div>
  );
}
