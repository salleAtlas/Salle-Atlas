const roomRepository = require('../repositories/room.repository');
const openSpaceRepository = require('../repositories/openSpace.repository');
const reservationRepository = require('../repositories/reservation.repository');
const equipmentRepository = require('../repositories/equipment.repository');
const settingService = require('./setting.service');
const {
  toOpenSpaceDto,
  toRoomDto,
  toAvailableSpacesResponseDto,
} = require('../mappers/space.mapper');
const { toEquipmentListDto } = require('../mappers/equipment.mapper');

function createHttpError(status, message) {
  return Object.assign(new Error(message), { status });
}

async function validateSearchSlot(dto, now = new Date()) {
  if (
    !(dto.start_time instanceof Date) ||
    Number.isNaN(dto.start_time.getTime()) ||
    !(dto.end_time instanceof Date) ||
    Number.isNaN(dto.end_time.getTime())
  ) {
    throw createHttpError(400, 'Invalid date or start time');
  }

  if (dto.start_time.getTime() <= now.getTime()) {
    throw createHttpError(400, 'Search start time must be in the future');
  }

  const settings = await settingService.getSettings();
  if (!settings) {
    throw createHttpError(500, 'Global settings not initialized');
  }

  if (dto.duration < settings.min_duration_hours || dto.duration > settings.max_duration_hours) {
    throw createHttpError(
      400,
      `Duration must be between ${settings.min_duration_hours} and ${settings.max_duration_hours} hours`
    );
  }

  if (!settingService.isWithinOperatingHours(settings, dto.start_time, dto.end_time)) {
    throw createHttpError(
      400,
      `Requested slot is outside operating hours (${settings.opening_time} - ${settings.closing_time}) or falls on a closed day`
    );
  }

  return settings;
}

async function findAvailableSpaces(dto, now = new Date()) {
  await validateSearchSlot(dto, now);

  const [bookedRoomIds, openSpaceDoc] = await Promise.all([
    reservationRepository.findBookedRoomIdsInSlot(dto.start_time, dto.end_time, now),
    openSpaceRepository.findSingleton(),
  ]);

  const rooms = await roomRepository.findActiveExcludingIds(bookedRoomIds, {
    minCapacity: dto.minCapacity,
    maxPrice: dto.maxPrice,
    equipments: dto.equipments,
  });

  let openSpaceDto = null;
  const hasEquipmentFilter = Array.isArray(dto.equipments) && dto.equipments.length > 0;
  if (openSpaceDoc && openSpaceDoc.is_active && !hasEquipmentFilter) {
    const taken = await reservationRepository.sumOverlappingActivePeople(
      openSpaceDoc._id,
      dto.start_time,
      dto.end_time,
      now
    );
    const remainingSeats = Math.max(openSpaceDoc.total_seats - taken, 0);
    const matchesMinCapacity = dto.minCapacity === null || remainingSeats >= dto.minCapacity;
    const matchesMaxPrice =
      dto.maxPrice === null || openSpaceDoc.price_per_hour_per_seat <= dto.maxPrice;
    if (remainingSeats > 0 && matchesMinCapacity && matchesMaxPrice) {
      openSpaceDto = toOpenSpaceDto(openSpaceDoc, remainingSeats);
    }
  }

  return toAvailableSpacesResponseDto({ dto, rooms, openSpace: openSpaceDto });
}

async function getRoomDetails(roomId) {
  const room = await roomRepository.findActiveByIdWithEquipments(roomId);
  if (!room) {
    throw createHttpError(404, 'Room not found');
  }
  return toRoomDto(room);
}

async function getPublicOperatingSettings() {
  return settingService.getSettings();
}

async function listActiveEquipments() {
  const docs = await equipmentRepository.findActiveSorted();
  return toEquipmentListDto(docs);
}

module.exports = {
  validateSearchSlot,
  findAvailableSpaces,
  getRoomDetails,
  getPublicOperatingSettings,
  listActiveEquipments,
};
