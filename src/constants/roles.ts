export const ROLES = {
  ADMIN: 'admin',
  STM: 'stm',
  BILLING: 'billing',
  YURIST: 'yurist',
  GPS: 'gps',
  PRODUCT_ADMIN: 'product_admin',
  RAHBAR: 'rahbar',
  MUROJAAT_NAZORATCHI: 'murojaat_nazoratchi',
  DISPATCHER: 'dispatcher'
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: readonly Role[] = Object.values(ROLES);
