// Installed idempotently before a confirmed booking request is edited.
export const requestTrigger = `CREATE TRIGGER IF NOT EXISTS sd_calendar_request_update AFTER UPDATE OF notes ON bookings
WHEN NEW.notes IS NOT OLD.notes AND OLD.status='confirmed' AND NEW.status='confirmed'
AND (SELECT enforcement_enabled FROM fleet_settings WHERE id=1)=1
BEGIN
 INSERT INTO calendar_outbox(booking_id,operation,payload)
 SELECT booking_id,'upsert',json_object('bookingId',booking_id) FROM fleet_reservations
 WHERE booking_id=NEW.booking_id AND state='active' AND assignment_review=0;
END;`;
