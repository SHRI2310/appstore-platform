'use strict';

module.exports = (sequelize, DataTypes) => {
  const Organization = sequelize.define('Organization', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'organizations',
    indexes: [
      { unique: true, fields: ['slug'] },
      { fields: ['is_active'] },
    ],
  });

  Organization.associate = (models) => {
    Organization.hasMany(models.Institute, { foreignKey: 'organization_id', as: 'institutes' });
    Organization.belongsToMany(models.User, {
      through: models.UserOrgMap,
      foreignKey: 'organization_id',
      otherKey: 'user_id',
      as: 'users',
    });
    Organization.hasMany(models.UserOrgMap, { foreignKey: 'organization_id', as: 'userMappings' });
  };

  return Organization;
};
