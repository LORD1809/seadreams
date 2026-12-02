type Booking = {bookingId:string;guestName:string;guestPhone:string;yacht:string;charterDate:string;startTime:string;durationHours:number;guestCount:number;notes:string;totalAed:number};
export function confirmation(b:Booking,audience:"customer"|"crew",groupon=false) {
  const small=b.yacht.includes("38"), boat=small?"38-ft Private Boat":b.yacht.includes("60")?"60-ft Private Yacht":b.yacht;
  const start=new Date(b.charterDate+"T"+b.startTime.slice(0,5)+":00+04:00");
  const tz="Asia/Dubai", day=(d:Date)=>d.toLocaleDateString("en-GB",{timeZone:tz,weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const time=(d:Date)=>d.toLocaleTimeString("en-US",{timeZone:tz,hour:"numeric",minute:"2-digit",hour12:true})+(day(d)!==day(start)?" ("+day(d)+")":"");
  const date=day(start),range=time(start)+" – "+time(new Date(+start+b.durationHours*3600000)), duration=b.durationHours+" "+(b.durationHours===1?"hour":"hours");
  const totalPrice = Number.isFinite(b.totalAed) && b.totalAed > 0
    ? "AED " + b.totalAed.toLocaleString("en-AE", { maximumFractionDigits: 2 })
    : "To be confirmed";
  if(audience==="crew") return ["*SEA DREAMS — CONFIRMED*",b.bookingId,"Guest: "+b.guestName,"Mobile: "+b.guestPhone,"Boat: "+boat,date+" · "+range+" (Dubai)","Duration: "+duration+" · Guests: "+b.guestCount,"Special request: "+(b.notes.trim()||"None provided"),"Total price: "+totalPrice].join("\n");
  const h=Number(b.startTime.slice(0,2)),period=h<12?"morning":h<17?"afternoon":"evening";
  return [
    "*SEA DREAMS YACHTS — BOOKING CONFIRMED*",
    "Dear "+b.guestName+",",
    "We’re delighted to confirm your private "+(small?"boat":"yacht")+" booking with Sea Dreams Leisure Yacht & Boat Rental!",
    "*BOOKING DETAILS*\nReference: "+b.bookingId+"\nGuest: "+b.guestName+"\nBoat: Sea Dreams — "+boat+"\nDate: "+date+"\nTiming: "+range+" (Dubai time)\nDuration: "+duration+"\nGuests: "+b.guestCount+"\nStatus: Confirmed",
    "*BOARDING LOCATION*\nDubai Harbour Yacht Club — Berth BC14\nhttps://maps.app.goo.gl/rp2CY3nHVmC2pMR97?g_st=ic",
    "*ARRIVAL INSTRUCTIONS*\nPlease arrive 15 minutes before departure, at *"+time(new Date(+start-900000))+"*. When you arrive, contact Captain Javed for boarding assistance:\n+971 54 417 9206",
    "*WHAT’S INCLUDED ONBOARD*\n• Professional captain & crew\n• Bottled water, soft drinks, ice & glassware\n"+(small?"• Bluetooth music system\n• Open-deck seating\n• BBQ grill facility\n• Fishing equipment":"• Premium sound system\n• Indoor and outdoor seating, sundeck & cabin\n• BBQ grill facility")+"\n• Safety equipment & life jackets",
    "*YOUR PRIVATE EXPERIENCE*\nEnjoy a private "+period+" on Dubai’s waters. The route and activities depend on the weather, sea conditions and time available.",
    "*FOOD & REFRESHMENTS*\nYou’re welcome to bring your own food, snacks and refreshments onboard.",
    "*PAYMENT DETAILS*\nTotal price: "+totalPrice+(groupon?"\nBooking platform: Groupon\nPayment mode: Groupon voucher\nPlease present your valid voucher on arrival for verification and redemption.":""),
    "We look forward to welcoming you and your guests aboard. Thank you for choosing *Sea Dreams Yachts*!\nSea Dreams Leisure Yacht & Boat Rental"
  ].filter(Boolean).join("\n\n");
}
