'use strict';

module.exports = (sequelize, DataTypes) => {
  const WebhookLog = sequelize.define('WebhookLog', {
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
    event_type: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    payload: {
      type: DataTypes.JSONB,
      allowNull: false,
    },
    status_code: {
      type: DataTypes.INTEGER,
    },
    response_body: {
      type: DataTypes.TEXT,
    },
    error_message: {
      type: DataTypes.TEXT,
    },
  }, {
    tableName: 'webhook_logs',
    updatedAt: false,
    createdAt: 'received_at',
    indexes: [
      { fields: ['institute_id'] },
      { fields: ['app_id'] },
      { fields: ['event_type'] },
      { fields: ['status_code'] },
      { fields: ['received_at'] },
    ],
  });

  WebhookLog.associate = (models) => {
    WebhookLog.belongsTo(models.Institute, { foreignKey: 'institute_id', as: 'institute' });
    WebhookLog.belongsTo(models.App, { foreignKey: 'app_id', as: 'app' });
  };

  return WebhookLog;
};
