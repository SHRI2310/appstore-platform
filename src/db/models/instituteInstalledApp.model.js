'use strict';

module.exports = (sequelize, DataTypes) => {
  const InstituteInstalledApp = sequelize.define(
    'InstituteInstalledApp',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      institute_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'institutes', key: 'id' },
      },
      app_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'apps', key: 'id' },
      },
      // Institute-specific app configuration stored as JSONB for flexibility.
      // Different institutes can have different settings for the same app.
      settings: {
        type: DataTypes.JSONB,
        defaultValue: {},
      },
      installed_by: {
        type: DataTypes.UUID,
        allowNull: false,
        // NOTE: SET NULL on delete would conflict with allowNull:false.
        // Use RESTRICT to prevent deleting users who installed apps.
        references: { model: 'users', key: 'id' },
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: 'institute_installed_apps',
      updatedAt: 'updated_at',
      createdAt: 'installed_at',
      indexes: [
        { unique: true, fields: ['institute_id', 'app_id'] },
        { fields: ['institute_id'] },
        { fields: ['app_id'] },
        { fields: ['installed_by'] },
        { fields: ['is_active'] },
      ],
    }
  );

  InstituteInstalledApp.associate = (models) => {
    InstituteInstalledApp.belongsTo(models.Institute, {
      foreignKey: 'institute_id',
      as: 'institute',
    });
    InstituteInstalledApp.belongsTo(models.App, {
      foreignKey: 'app_id',
      as: 'app',
    });
    InstituteInstalledApp.belongsTo(models.User, {
      foreignKey: 'installed_by',
      as: 'installer',
    });
  };

  return InstituteInstalledApp;
};
