export const ROLES = {
  CUSTOMER: 'ROLE_CUSTOMER',
  STAFF: 'ROLE_STAFF',
  ADMIN: 'ROLE_ADMIN',
};

export const ROLE_LABELS = {
  [ROLES.CUSTOMER]: 'Khách hàng',
  [ROLES.STAFF]: 'Nhân viên',
  [ROLES.ADMIN]: 'Quản trị viên',
};

export const ROLE_BADGE_STYLES = {
  [ROLES.CUSTOMER]: 'bg-slate-100 text-slate-700',
  [ROLES.STAFF]: 'bg-blue-50 text-blue-700 border border-blue-200',
  [ROLES.ADMIN]: 'bg-amber-50 text-amber-800 border border-amber-200',
};

export function getDefaultRouteForRole(role) {
  if (role === ROLES.ADMIN) return '/admin';
  if (role === ROLES.STAFF) return '/staff';
  return '/';
}

export function isStaffOrAdmin(role) {
  return role === ROLES.STAFF || role === ROLES.ADMIN;
}
