export const isPlatformRoute = (path: string): boolean =>
  path === '/platform' || path.startsWith('/platform/')

export const platformGuardRedirect = (path: string, hasPlatformToken: boolean): string | null => {
  if (!isPlatformRoute(path)) return null
  if (path === '/platform/login') return hasPlatformToken ? '/platform/tenants' : null
  return hasPlatformToken ? null : `/platform/login?redirect=${encodeURIComponent(path)}`
}

export const tenantGuardRedirect = (path: string, hasTenantToken: boolean): string | null => {
  if (isPlatformRoute(path)) return null
  if (path === '/login') return hasTenantToken ? '/admin' : null
  return hasTenantToken ? null : `/login?redirect=${encodeURIComponent(path)}`
}
