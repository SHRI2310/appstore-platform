'use strict';

module.exports = (sequelize, DataTypes) => {
  const Institute = sequelize.define('Institute', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'organizations', key: 'id' },
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'institutes',
    indexes: [
      { fields: ['organization_id'] },
      { unique: true, fields: ['organization_id', 'slug'] },
      { fields: ['is_active'] },
    ],
  });

  Institute.associate = (models) => {
    Institute.belongsTo(models.Organization, { foreignKey: 'organization_id', as: 'organization' });
    Institute.belongsToMany(models.User, {
      through: models.UserInstituteMap,
      foreignKey: 'institute_id',
      otherKey: 'user_id',
      as: 'users',
    });
    Institute.hasMany(models.InstituteInstalledApp, { foreignKey: 'institute_id', as: 'installedApps' });
    Institute.hasMany(models.UserInstituteMap, { foreignKey: 'institute_id', as: 'userMappings' });
  };

  return Institute;
};
