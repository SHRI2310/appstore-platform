const bcrypt = require('bcryptjs');
const { User, UserOrgMap, Organization } = require('../../../db/models');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../../../utils/jwt');

const SALT_ROUNDS = 12;

const registerUser = async ({ name, email, password }) => {
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    throw err;
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password_hash });

  return { id: user.id, name: user.name, email: user.email };
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({
    where: { email, is_active: true },
    include: [{
      model: UserOrgMap,
      as: 'orgMappings',
      include: [{ model: Organization, as: 'organization', attributes: ['id', 'name', 'slug'] }],
    }],
  });

  if (!user) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const tokenPayload = { userId: user.id };
  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  const organizations = user.orgMappings.map((mapping) => ({
    id: mapping.organization.id,
    name: mapping.organization.name,
    slug: mapping.organization.slug,
    role: mapping.role,
  }));

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      isSuperAdmin: user.is_super_admin,
    },
    organizations,
    accessToken,
    refreshToken,
  };
};

const refreshAccessToken = async (refreshToken) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    const err = new Error('Invalid or expired refresh token');
    err.statusCode = 401;
    throw err;
  }

  const user = await User.findOne({ where: { id: decoded.userId, is_active: true } });
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 401;
    throw err;
  }

  const accessToken = generateAccessToken({ userId: user.id });
  return { accessToken };
};

module.exports = { registerUser, loginUser, refreshAccessToken };
