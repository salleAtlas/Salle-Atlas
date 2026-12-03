function toReservationDto(doc) {
  if (!doc) return null;
  return {
    _id: doc._id,
    reference_code: doc.reference_code,
    space_id: doc.space_id,
    space_type: doc.space_type,
    date: doc.date,
    start_time: doc.start_time,
    end_time: doc.end_time,
    number_of_people: doc.number_of_people,
    unit_price_snapshot: doc.unit_price_snapshot,
    total_amount: doc.total_amount,
    status: doc.status,
    pending_expires_at: doc.pending_expires_at,
  };
}

// G2/G3 — shapes a reservation as a FullCalendar event object
function toCalendarEventDto(doc) {
  return {
    id: doc._id,
    title: `${doc.reference_code} (${doc.number_of_people}p)`,
    start: doc.start_time,
    end: doc.end_time,
    extendedProps: {
      reference_code: doc.reference_code,
      status: doc.status,
      number_of_people: doc.number_of_people,
    },
  };
}

// G2 — single-reservation detail popup, with the client populated by the repository
function toReservationDetailDto(doc) {
  if (!doc) return null;
  const client =
    doc.client_id && typeof doc.client_id === 'object'
      ? {
          _id: doc.client_id._id,
          first_name: doc.client_id.first_name,
          last_name: doc.client_id.last_name,
          email: doc.client_id.email,
          phone: doc.client_id.phone,
        }
      : null;

  return { ...toReservationDto(doc), client };
}

module.exports = {
  toReservationDto,
  toCalendarEventDto,
  toReservationDetailDto,
function toQrDto(reservation, qrStatus, image) {
  if (!reservation) return null;
  return {
    reservation_id: reservation._id,
    reference_code: reservation.reference_code,
    date: reservation.date,
    start_time: reservation.start_time,
    end_time: reservation.end_time,
    qr_status: qrStatus,
    qr_used_at: reservation.qr_used_at,
    image: image,
  };
}

module.exports = {
  toReservationDto,
  toQrDto,
};
