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

module.exports = {
  toReservationDto,
};
