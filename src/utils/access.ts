export const hasPermissionValue = (granted: readonly string[], required: readonly string[]) =>
  granted.includes('*:*:*') || required.some((permission) => granted.includes(permission))

export const hasRoleValue = (granted: readonly string[], required: readonly string[]) =>
  granted.includes('super_admin') || required.some((role) => granted.includes(role))
