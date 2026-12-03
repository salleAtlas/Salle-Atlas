const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env.config');
const clientRepository = require('../repositories/client.repository');
const emailService = require('./email.service');
const { toClientDto } = require('../mappers/client.mapper');

const JWT_EXPIRES_IN = '24h';
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

function generateToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function registerClient(dto) {
  const existing = await clientRepository.findByEmail(dto.email);
  if (existing) {
    const err = new Error('Email already registered');
    err.status = 409;
    throw err;
  }

  const password_hash = await bcrypt.hash(dto.password, 12);

  const created = await clientRepository.create({
    first_name: dto.first_name,
    last_name: dto.last_name,
    email: dto.email,
    password_hash,
    phone: dto.phone || '',
  });

  return toClientDto(created);
}

async function loginClient(dto) {
  const client = await clientRepository.findByEmail(dto.email);
  if (!client) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const isMatch = await bcrypt.compare(dto.password, client.password_hash);
  if (!isMatch) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const token = generateToken({
    id: client._id.toString(),
    email: client.email,
  });

  return {
    client: toClientDto(client),
    token,
  };
}

async function getMeById(clientId) {
  const client = await clientRepository.findById(clientId);
  if (!client) {
    const err = new Error('Client account no longer exists');
    err.status = 401;
    throw err;
  }
  return toClientDto(client);
}

async function requestPasswordReset(dto) {
  const client = await clientRepository.findByEmail(dto.email);
  if (!client) {
    return;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  await clientRepository.saveResetToken(client._id, hashedToken, expiresAt);

  const resetUrl = `${env.CLIENT_ORIGIN}/reset-password/${rawToken}`;
  await emailService.sendPasswordResetEmail(client.email, client.first_name, resetUrl);
}

async function resetPassword(dto) {
  const hashedToken = hashResetToken(dto.token);
  const client = await clientRepository.findByValidResetToken(hashedToken);

  if (!client) {
    const err = new Error('Invalid or expired reset token');
    err.status = 400;
    throw err;
  }

  const password_hash = await bcrypt.hash(dto.password, 12);
  await clientRepository.updatePasswordAndClearResetToken(client._id, password_hash);
}

module.exports = {
  generateToken,
  registerClient,
  loginClient,
  getMeById,
  requestPasswordReset,
  resetPassword,
};
