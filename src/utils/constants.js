const ORG_ROLES = {
  ORG_ADMIN: 'org_admin',
  INSTITUTE_ADMIN: 'institute_admin',
  USER: 'user',
};

const INSTITUTE_ROLES = {
  INSTITUTE_ADMIN: 'institute_admin',
  USER: 'user',
};

const PERMISSIONS = {
  APP_MANAGE: 'app.manage',
  APP_INSTALL: 'app.install',
  APP_LAUNCH: 'app.launch',
  ORG_MANAGE: 'organization.manage',
  INSTITUTE_MANAGE: 'institute.manage',
  USER_VIEW: 'user.view',
  USER_MANAGE: 'user.manage',
  WEBHOOK_VIEW: 'webhook.view',
};

const APP_CATEGORIES = {
  STUDENT: 'student',
  FINANCE: 'finance',
  HR: 'hr',
  COMMUNICATION: 'communication',
  ANALYTICS: 'analytics',
  OTHER: 'other',
};

const WEBHOOK_EVENTS = {
  APP_INSTALLED: 'institute_app_installed',
  APP_UNINSTALLED: 'institute_app_uninstalled',
  APP_CONFIGURED: 'institute_app_configured',
};

// Role → permissions mapping
const ROLE_PERMISSIONS = {
  super_admin: Object.values(PERMISSIONS),
  [ORG_ROLES.ORG_ADMIN]: [
    PERMISSIONS.ORG_MANAGE,
    PERMISSIONS.INSTITUTE_MANAGE,
    PERMISSIONS.USER_VIEW,
    PERMISSIONS.USER_MANAGE,
    PERMISSIONS.APP_MANAGE,
    PERMISSIONS.APP_INSTALL,
    PERMISSIONS.APP_LAUNCH,
    PERMISSIONS.WEBHOOK_VIEW,
  ],
  [ORG_ROLES.INSTITUTE_ADMIN]: [
    PERMISSIONS.INSTITUTE_MANAGE,
    PERMISSIONS.USER_VIEW,
    PERMISSIONS.APP_INSTALL,
    PERMISSIONS.APP_LAUNCH,
  ],
  [ORG_ROLES.USER]: [
    PERMISSIONS.APP_LAUNCH,
    PERMISSIONS.USER_VIEW,
  ],
};

module.exports = { ORG_ROLES, INSTITUTE_ROLES, PERMISSIONS, APP_CATEGORIES, WEBHOOK_EVENTS, ROLE_PERMISSIONS };
