'use strict';

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const SUPER_ADMIN_ID = uuidv4();
const ORG_ADMIN_ID = uuidv4();
const ORG_ID = uuidv4();
const INSTITUTE_1_ID = uuidv4();
const INSTITUTE_2_ID = uuidv4();
const APP_1_ID = uuidv4();
const APP_2_ID = uuidv4();
const APP_3_ID = uuidv4();

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const passwordHash = await bcrypt.hash('Admin@1234', 12);

    // ── Users ──────────────────────────────────────────────────────────────
    await queryInterface.bulkInsert('users', [
      {
        id: SUPER_ADMIN_ID,
        name: 'Platform Super Admin',
        email: 'superadmin@appstore.com',
        password_hash: passwordHash,
        is_super_admin: true,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: ORG_ADMIN_ID,
        name: 'Horizon Org Admin',
        email: 'admin@horizon.com',
        password_hash: passwordHash,
        is_super_admin: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // ── Organization ───────────────────────────────────────────────────────
    await queryInterface.bulkInsert('organizations', [
      {
        id: ORG_ID,
        name: 'Horizon Education Group',
        slug: 'horizon-education',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // ── User <-> Org mapping ───────────────────────────────────────────────
    await queryInterface.bulkInsert('user_org_maps', [
      {
        id: uuidv4(),
        user_id: ORG_ADMIN_ID,
        organization_id: ORG_ID,
        role: 'org_admin',
        created_at: now,
      },
    ]);

    // ── Institutes ─────────────────────────────────────────────────────────
    await queryInterface.bulkInsert('institutes', [
      {
        id: INSTITUTE_1_ID,
        organization_id: ORG_ID,
        name: 'Delhi Campus',
        slug: 'delhi-campus',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: INSTITUTE_2_ID,
        organization_id: ORG_ID,
        name: 'Mumbai Campus',
        slug: 'mumbai-campus',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // ── User <-> Institute mapping ─────────────────────────────────────────
    await queryInterface.bulkInsert('user_institute_maps', [
      {
        id: uuidv4(),
        user_id: ORG_ADMIN_ID,
        institute_id: INSTITUTE_1_ID,
        role: 'institute_admin',
        created_at: now,
      },
      {
        id: uuidv4(),
        user_id: ORG_ADMIN_ID,
        institute_id: INSTITUTE_2_ID,
        role: 'institute_admin',
        created_at: now,
      },
    ]);

    // ── Apps ───────────────────────────────────────────────────────────────
    await queryInterface.bulkInsert('apps', [
      {
        id: APP_1_ID,
        name: 'EduTrack Pro',
        description: 'Real-time student attendance tracking and progress analytics with AI-powered insights.',
        category: 'student',
        launch_url: 'https://edutrack.example.com/launch',
        webhook_url: 'https://edutrack.example.com/webhooks',
        required_permissions: JSON.stringify(['app.launch', 'user.view']),
        is_active: true,
        created_by: SUPER_ADMIN_ID,
        created_at: now,
        updated_at: now,
      },
      {
        id: APP_2_ID,
        name: 'PayFlow',
        description: 'Automated fee collection, invoicing, and financial reporting for educational institutions.',
        category: 'finance',
        launch_url: 'https://payflow.example.com/launch',
        webhook_url: 'https://payflow.example.com/webhooks',
        required_permissions: JSON.stringify(['app.launch']),
        is_active: true,
        created_by: SUPER_ADMIN_ID,
        created_at: now,
        updated_at: now,
      },
      {
        id: APP_3_ID,
        name: 'StaffSync',
        description: 'HR management, payroll processing, and leave tracking for institutional staff.',
        category: 'hr',
        launch_url: 'https://staffsync.example.com/launch',
        webhook_url: null,
        required_permissions: JSON.stringify(['app.launch', 'user.view']),
        is_active: true,
        created_by: SUPER_ADMIN_ID,
        created_at: now,
        updated_at: now,
      },
    ]);

    // ── Installed Apps (Delhi gets 2, Mumbai gets 1, different settings) ───
    await queryInterface.bulkInsert('institute_installed_apps', [
      {
        id: uuidv4(),
        institute_id: INSTITUTE_1_ID,
        app_id: APP_1_ID,
        settings: JSON.stringify({
          themeColor: '#FF0000',
          apiKey: 'delhi-edutrack-key-abc123',
          language: 'Hindi',
          maxStudents: 800,
        }),
        installed_by: ORG_ADMIN_ID,
        is_active: true,
        installed_at: now,
        updated_at: now,
      },
      {
        id: uuidv4(),
        institute_id: INSTITUTE_1_ID,
        app_id: APP_2_ID,
        settings: JSON.stringify({
          currency: 'INR',
          taxRate: 18,
          bankAccount: 'HDFC-XXXX-1234',
        }),
        installed_by: ORG_ADMIN_ID,
        is_active: true,
        installed_at: now,
        updated_at: now,
      },
      {
        id: uuidv4(),
        institute_id: INSTITUTE_2_ID,
        app_id: APP_1_ID,
        settings: JSON.stringify({
          themeColor: '#0000FF',
          apiKey: 'mumbai-edutrack-key-xyz789',
          language: 'Marathi',
          maxStudents: 1200,
        }),
        installed_by: ORG_ADMIN_ID,
        is_active: true,
        installed_at: now,
        updated_at: now,
      },
    ]);

    console.log('\n✅ Seed complete. Demo accounts:');
    console.log('   Super Admin: superadmin@appstore.com / Admin@1234');
    console.log('   Org Admin:   admin@horizon.com / Admin@1234\n');
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('institute_installed_apps', null, {});
    await queryInterface.bulkDelete('apps', null, {});
    await queryInterface.bulkDelete('user_institute_maps', null, {});
    await queryInterface.bulkDelete('institutes', null, {});
    await queryInterface.bulkDelete('user_org_maps', null, {});
    await queryInterface.bulkDelete('organizations', null, {});
    await queryInterface.bulkDelete('users', null, {});
  },
};
