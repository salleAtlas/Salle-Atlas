const mongoose = require('mongoose');
const Room = require('../models/room.model');

async function findAllWithEquipments() {
  return Room.find({ space_type: 'room' }).select('name equipments');
}

async function countByEquipmentId(equipmentId) {
  return Room.countDocuments({ equipments: equipmentId });
}

async function findAll() {
  return Room.find().populate('equipments').sort({ name: 1 });
}

async function findById(id) {
  return Room.findById(id).populate('equipments');
}

async function create(data) {
  return Room.create(data);
}

async function updateById(id, data) {
  return Room.findByIdAndUpdate(id, { $set: data }, { returnDocument: 'after', runValidators: true });
}

async function deleteById(id) {
  return Room.findByIdAndDelete(id);
}

async function findActiveExcludingIds(excludedIds = [], filters = {}) {
  const query = { space_type: 'room', is_active: true };
  if (excludedIds.length > 0) {
    query._id = { $nin: excludedIds };
  }
  if (filters.minCapacity !== undefined && filters.minCapacity !== null) {
    query.capacity = { $gte: filters.minCapacity };
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== null) {
    query.price_per_hour = { $lte: filters.maxPrice };
  }
  if (Array.isArray(filters.equipments) && filters.equipments.length > 0) {
    query.equipments = { $all: filters.equipments };
  }
  return Room.find(query)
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
  findAll,
  findById,
  create,
  updateById,
  deleteById,
  findActiveExcludingIds,
  findActiveByIdWithEquipments,
};
