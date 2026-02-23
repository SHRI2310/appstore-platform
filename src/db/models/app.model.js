'use strict';

const { APP_CATEGORIES } = require('../../utils/constants');

module.exports = (sequelize, DataTypes) => {
  const App = sequelize.define('App', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
    },
    category: {
      type: DataTypes.ENUM(...Object.values(APP_CATEGORIES)),
      allowNull: false,
    },
    launch_url: {
      type: DataTypes.STRING(2048),
      allowNull: false,
    },
    webhook_url: {
      type: DataTypes.STRING(2048),
    },
    logo_url: {
      type: DataTypes.STRING(2048),
    },
    required_permissions: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    created_by: {
      type: DataTypes.UUID,
      references: { model: 'users', key: 'id' },
    },
  }, {
    tableName: 'apps',
    indexes: [
      { fields: ['category'] },
      { fields: ['is_active'] },
      { fields: ['created_by'] },
      // GIN index for JSONB search (add via raw migration)
    ],
  });

  App.associate = (models) => {
    App.belongsTo(models.User, { foreignKey: 'created_by', as: 'creator' });
    App.hasMany(models.InstituteInstalledApp, { foreignKey: 'app_id', as: 'installations' });
    App.hasMany(models.WebhookLog, { foreignKey: 'app_id', as: 'webhookLogs' });
  };

  return App;
};
