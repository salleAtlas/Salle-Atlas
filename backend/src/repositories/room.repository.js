const mongoose = require('mongoose');
const Room = require('../models/room.model');

async function findAllWithEquipments() {
  return Room.find({ space_type: 'room' }).select('name equipments');
}

async function countByEquipmentId(equipmentId) {
  return Room.countDocuments({ equipments: equipmentId });
}

async function findActiveExcludingIds(excludedIds = []) {
  const filter = { space_type: 'room', is_active: true };
  if (excludedIds.length > 0) {
    filter._id = { $nin: excludedIds };
  }
  return Room.find(filter)
    .populate('equipments', 'name icon description is_active')
    .sort({ price_per_hour: 1 });
}

async function findActiveByIdWithEquipments(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Room.findOne({ _id: id, space_type: 'room', is_active: true }).populate(
    'equipments',
    'name icon description is_active'
  );
}

module.exports = {
  findAllWithEquipments,
  countByEquipmentId,
  findActiveExcludingIds,
  findActiveByIdWithEquipments,
};
