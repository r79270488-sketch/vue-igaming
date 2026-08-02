export const safeRedirect = (value: unknown, fallback: string) => {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/login')) return fallback
  return value
}
