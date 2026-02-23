'use strict';

const ROLES = require('../../utils/constants').ORG_ROLES;

module.exports = (sequelize, DataTypes) => {
  const UserOrgMap = sequelize.define('UserOrgMap', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'users', key: 'id' },
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'organizations', key: 'id' },
    },
    role: {
      type: DataTypes.ENUM(...Object.values(ROLES)),
      allowNull: false,
      defaultValue: ROLES.USER,
    },
  }, {
    tableName: 'user_org_maps',
    indexes: [
      { unique: true, fields: ['user_id', 'organization_id'] },
      { fields: ['organization_id'] },
      { fields: ['role'] },
    ],
    updatedAt: false,
  });

  UserOrgMap.associate = (models) => {
    UserOrgMap.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    UserOrgMap.belongsTo(models.Organization, { foreignKey: 'organization_id', as: 'organization' });
  };

  return UserOrgMap;
};
