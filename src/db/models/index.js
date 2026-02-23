'use strict';

const { Sequelize, DataTypes } = require('sequelize');
const config = require('../../config/database')[process.env.NODE_ENV || 'development'];

const sequelize = new Sequelize(config.database, config.username, config.password, {
  ...config,
  define: {
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
});

// Import models
const User = require('./user.model')(sequelize, DataTypes);
const Organization = require('./organization.model')(sequelize, DataTypes);
const Institute = require('./institute.model')(sequelize, DataTypes);
const UserOrgMap = require('./userOrgMap.model')(sequelize, DataTypes);
const UserInstituteMap = require('./userInstituteMap.model')(sequelize, DataTypes);
const App = require('./app.model')(sequelize, DataTypes);
const InstituteInstalledApp = require('./instituteInstalledApp.model')(sequelize, DataTypes);
const WebhookLog = require('./webhookLog.model')(sequelize, DataTypes);

const db = {
  sequelize,
  Sequelize,
  User,
  Organization,
  Institute,
  UserOrgMap,
  UserInstituteMap,
  App,
  InstituteInstalledApp,
  WebhookLog,
};

// Run all associations
Object.values(db).forEach((model) => {
  if (model && typeof model.associate === 'function') {
    model.associate(db);
  }
});

module.exports = db;
