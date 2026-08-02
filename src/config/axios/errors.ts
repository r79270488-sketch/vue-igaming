import type { AxiosError } from 'axios'

export const isLoginRequest = (error: AxiosError) => error.config?.url?.includes('/auth/login') === true

export const extractFieldErrors = (data: unknown): Record<string, string[]> => {
  if (!data || typeof data !== 'object') return {}
  const errors = (data as { errors?: Record<string, unknown> }).errors
  if (!errors || typeof errors !== 'object') return {}
  return Object.fromEntries(Object.entries(errors).flatMap(([field, value]) => {
    const messages = (Array.isArray(value) ? value : [value]).filter((message): message is string => typeof message === 'string')
    return messages.length ? [[field, messages]] : []
  }))
}

export const extractValidationMessage = (data: unknown) => {
  if (!data || typeof data !== 'object') return 'Validation failed.'
  const payload = data as { message?: unknown }
  const firstError = Object.values(extractFieldErrors(data))[0]?.[0]
  if (firstError) return firstError
  return typeof payload.message === 'string' ? payload.message : 'Validation failed.'
}
