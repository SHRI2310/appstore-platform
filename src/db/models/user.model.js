'use strict';

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    is_super_admin: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'users',
    indexes: [
      { unique: true, fields: ['email'] },
      { fields: ['is_active'] },
    ],
  });

  User.associate = (models) => {
    User.belongsToMany(models.Organization, {
      through: models.UserOrgMap,
      foreignKey: 'user_id',
      otherKey: 'organization_id',
      as: 'organizations',
    });
    User.belongsToMany(models.Institute, {
      through: models.UserInstituteMap,
      foreignKey: 'user_id',
      otherKey: 'institute_id',
      as: 'institutes',
    });
    User.hasMany(models.UserOrgMap, { foreignKey: 'user_id', as: 'orgMappings' });
    User.hasMany(models.UserInstituteMap, { foreignKey: 'user_id', as: 'instituteMappings' });
  };

  return User;
};
