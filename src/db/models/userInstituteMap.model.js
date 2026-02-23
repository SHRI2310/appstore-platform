'use strict';

const ROLES = require('../../utils/constants').INSTITUTE_ROLES;

module.exports = (sequelize, DataTypes) => {
  const UserInstituteMap = sequelize.define('UserInstituteMap', {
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
    institute_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'institutes', key: 'id' },
    },
    role: {
      type: DataTypes.ENUM(...Object.values(ROLES)),
      allowNull: false,
      defaultValue: ROLES.USER,
    },
  }, {
    tableName: 'user_institute_maps',
    indexes: [
      { unique: true, fields: ['user_id', 'institute_id'] },
      { fields: ['institute_id'] },
      { fields: ['role'] },
    ],
    updatedAt: false,
  });

  UserInstituteMap.associate = (models) => {
    UserInstituteMap.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    UserInstituteMap.belongsTo(models.Institute, { foreignKey: 'institute_id', as: 'institute' });
  };

  return UserInstituteMap;
};
