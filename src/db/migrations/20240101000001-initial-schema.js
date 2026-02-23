'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {

    // ── 1. Users ────────────────────────────────────────────────────────────
    await queryInterface.createTable('users', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      name: { type: Sequelize.STRING(255), allowNull: false },
      email: { type: Sequelize.STRING(255), allowNull: false, unique: true },
      password_hash: { type: Sequelize.STRING(255), allowNull: false },
      is_super_admin: { type: Sequelize.BOOLEAN, defaultValue: false, allowNull: false },
      is_active: { type: Sequelize.BOOLEAN, defaultValue: true, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex('users', ['email'], { unique: true, name: 'users_email_unique' });
    await queryInterface.addIndex('users', ['is_active'], { name: 'users_is_active_idx' });

    // ── 2. Organizations ─────────────────────────────────────────────────────
    await queryInterface.createTable('organizations', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      name: { type: Sequelize.STRING(255), allowNull: false },
      slug: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      is_active: { type: Sequelize.BOOLEAN, defaultValue: true, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex('organizations', ['slug'], { unique: true, name: 'organizations_slug_unique' });
    await queryInterface.addIndex('organizations', ['is_active'], { name: 'organizations_is_active_idx' });

    // ── 3. Institutes ─────────────────────────────────────────────────────────
    await queryInterface.createTable('institutes', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'organizations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      name: { type: Sequelize.STRING(255), allowNull: false },
      slug: { type: Sequelize.STRING(100), allowNull: false },
      is_active: { type: Sequelize.BOOLEAN, defaultValue: true, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex('institutes', ['organization_id'], { name: 'institutes_org_id_idx' });
    await queryInterface.addIndex('institutes', ['organization_id', 'slug'], {
      unique: true,
      name: 'institutes_org_slug_unique',
    });
    await queryInterface.addIndex('institutes', ['is_active'], { name: 'institutes_is_active_idx' });

    // ── 4. User <-> Organization mapping ─────────────────────────────────────
    await queryInterface.createTable('user_org_maps', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'organizations', key: 'id' },
        onDelete: 'CASCADE',
      },
      role: {
        type: Sequelize.ENUM('org_admin', 'institute_admin', 'user'),
        allowNull: false,
        defaultValue: 'user',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex('user_org_maps', ['user_id', 'organization_id'], {
      unique: true,
      name: 'user_org_maps_user_org_unique',
    });
    await queryInterface.addIndex('user_org_maps', ['organization_id'], { name: 'user_org_maps_org_id_idx' });
    await queryInterface.addIndex('user_org_maps', ['role'], { name: 'user_org_maps_role_idx' });

    // ── 5. User <-> Institute mapping ─────────────────────────────────────────
    await queryInterface.createTable('user_institute_maps', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      institute_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'institutes', key: 'id' },
        onDelete: 'CASCADE',
      },
      role: {
        type: Sequelize.ENUM('institute_admin', 'user'),
        allowNull: false,
        defaultValue: 'user',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex('user_institute_maps', ['user_id', 'institute_id'], {
      unique: true,
      name: 'user_institute_maps_user_inst_unique',
    });
    await queryInterface.addIndex('user_institute_maps', ['institute_id'], { name: 'user_institute_maps_inst_id_idx' });
    await queryInterface.addIndex('user_institute_maps', ['role'], { name: 'user_institute_maps_role_idx' });

    // ── 6. Apps ────────────────────────────────────────────────────────────────
    await queryInterface.createTable('apps', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      name: { type: Sequelize.STRING(255), allowNull: false },
      description: { type: Sequelize.TEXT },
      category: {
        type: Sequelize.ENUM('student', 'finance', 'hr', 'communication', 'analytics', 'other'),
        allowNull: false,
      },
      launch_url: { type: Sequelize.STRING(2048), allowNull: false },
      webhook_url: { type: Sequelize.STRING(2048) },
      logo_url: { type: Sequelize.STRING(2048) },
      required_permissions: { type: Sequelize.JSONB, defaultValue: [] },
      is_active: { type: Sequelize.BOOLEAN, defaultValue: true, allowNull: false },
      created_by: {
        type: Sequelize.UUID,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex('apps', ['category'], { name: 'apps_category_idx' });
    await queryInterface.addIndex('apps', ['is_active'], { name: 'apps_is_active_idx' });
    await queryInterface.addIndex('apps', ['created_by'], { name: 'apps_created_by_idx' });
    // GIN index for fast JSONB search on required_permissions
    await queryInterface.sequelize.query(
      'CREATE INDEX apps_required_permissions_gin ON apps USING gin(required_permissions);'
    );

    // ── 7. Institute Installed Apps (core multi-tenancy table) ─────────────────
    await queryInterface.createTable('institute_installed_apps', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      institute_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'institutes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      app_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'apps', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      settings: { type: Sequelize.JSONB, defaultValue: {} },
      installed_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        // RESTRICT: prevent deleting a user who installed an app.
        // This preserves audit trail integrity.
        onDelete: 'RESTRICT',
      },
      is_active: { type: Sequelize.BOOLEAN, defaultValue: true, allowNull: false },
      installed_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex('institute_installed_apps', ['institute_id', 'app_id'], {
      unique: true,
      name: 'institute_installed_apps_inst_app_unique',
    });
    await queryInterface.addIndex('institute_installed_apps', ['institute_id'], {
      name: 'institute_installed_apps_inst_id_idx',
    });
    await queryInterface.addIndex('institute_installed_apps', ['app_id'], {
      name: 'institute_installed_apps_app_id_idx',
    });
    await queryInterface.addIndex('institute_installed_apps', ['installed_by'], {
      name: 'institute_installed_apps_installed_by_idx',
    });
    // GIN index for JSONB settings queries
    await queryInterface.sequelize.query(
      'CREATE INDEX institute_installed_apps_settings_gin ON institute_installed_apps USING gin(settings);'
    );

    // ── 8. Webhook Logs ────────────────────────────────────────────────────────
    await queryInterface.createTable('webhook_logs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      institute_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'institutes', key: 'id' },
        onDelete: 'CASCADE',
      },
      app_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'apps', key: 'id' },
        onDelete: 'CASCADE',
      },
      event_type: { type: Sequelize.STRING(100), allowNull: false },
      payload: { type: Sequelize.JSONB, allowNull: false },
      status_code: { type: Sequelize.INTEGER },
      response_body: { type: Sequelize.TEXT },
      error_message: { type: Sequelize.TEXT },
      received_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex('webhook_logs', ['institute_id'], { name: 'webhook_logs_inst_id_idx' });
    await queryInterface.addIndex('webhook_logs', ['app_id'], { name: 'webhook_logs_app_id_idx' });
    await queryInterface.addIndex('webhook_logs', ['event_type'], { name: 'webhook_logs_event_type_idx' });
    await queryInterface.addIndex('webhook_logs', ['received_at'], { name: 'webhook_logs_received_at_idx' });
    await queryInterface.addIndex('webhook_logs', ['status_code'], { name: 'webhook_logs_status_code_idx' });
  },

  async down(queryInterface) {
    // Drop in reverse order to respect FK constraints
    await queryInterface.dropTable('webhook_logs');
    await queryInterface.dropTable('institute_installed_apps');
    await queryInterface.dropTable('apps');
    await queryInterface.dropTable('user_institute_maps');
    await queryInterface.dropTable('user_org_maps');
    await queryInterface.dropTable('institutes');
    await queryInterface.dropTable('organizations');
    await queryInterface.dropTable('users');
  },
};
