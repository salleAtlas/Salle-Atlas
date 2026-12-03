const { toEquipmentDto } = require('./equipment.mapper');

function toOpenSpaceDto(doc, remainingSeats) {
  if (!doc) return null;
  return {
    _id: doc._id,
    space_type: doc.space_type,
    name: doc.name,
    description: doc.description,
    is_active: doc.is_active,
    total_seats: doc.total_seats,
    price_per_hour_per_seat: doc.price_per_hour_per_seat,
    ...(remainingSeats !== undefined ? { remaining_seats: remainingSeats } : {}),
  };
}

function toRoomDto(doc) {
  if (!doc) return null;
  const equipments = (doc.equipments || []).map((eq) =>
    eq && typeof eq === 'object' && eq.name !== undefined ? toEquipmentDto(eq) : eq
  );
  return {
    _id: doc._id,
    space_type: doc.space_type,
    name: doc.name,
    description: doc.description,
    is_active: doc.is_active,
    capacity: doc.capacity,
    price_per_hour: doc.price_per_hour,
    photos: doc.photos,
    equipments: doc.equipments,
    photos: Array.isArray(doc.photos) ? doc.photos : [],
    equipments,
  };
}

function toRoomListDto(docs) {
  return (docs || []).map(toRoomDto);
}

function toAvailableSpacesResponseDto({ dto, rooms, openSpace }) {
  return {
    slot: {
      date: dto.date,
      start: dto.start,
      end: dto.end,
      duration: dto.duration,
      start_time: dto.start_time.toISOString(),
      end_time: dto.end_time.toISOString(),
    },
    rooms: toRoomListDto(rooms),
    open_space: openSpace || null,
  };
}

module.exports = {
  toOpenSpaceDto,
  toRoomDto,
  toRoomListDto,
  toAvailableSpacesResponseDto,
};
