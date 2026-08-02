import { describe, expect, it, vi } from 'vitest'
import type { AxiosError } from 'axios'
import { safeRedirect } from '@/utils/safeRedirect'
import { toApiPagination } from '@/utils/pagination'
import { extractValidationMessage, isLoginRequest } from '@/config/axios/errors'
import { convertNavigationToRoutes } from '@/store/modules/permission'
import { hasPermissionValue, hasRoleValue } from '@/utils/access'
import * as request from '@/config/axios'
import { updateRole } from '@/api/admin/role'
import { updateStaff } from '@/api/admin/staff'

vi.mock('@/views/admin/dashboard/index.vue', () => ({}))
vi.mock('@/views/admin/staff/index.vue', () => ({}))
vi.mock('@/views/admin/roles/index.vue', () => ({}))
vi.mock('@/views/admin/permissions/index.vue', () => ({}))

describe('Phase 5 contracts', () => {
  it('accepts only safe internal redirects', () => {
    expect(safeRedirect('/admin/staff?active=1', '/admin')).toBe('/admin/staff?active=1')
    expect(safeRedirect('//evil.test', '/admin')).toBe('/admin')
    expect(safeRedirect('https://evil.test', '/admin')).toBe('/admin')
    expect(safeRedirect('/login?redirect=/login', '/admin')).toBe('/admin')
  })

  it('distinguishes login 401 requests', () => {
    expect(isLoginRequest({ config: { url: '/admin/auth/login' } } as AxiosError)).toBe(true)
    expect(isLoginRequest({ config: { url: '/admin/auth/me' } } as AxiosError)).toBe(false)
  })

  it('extracts Laravel 422 validation messages', () => {
    expect(extractValidationMessage({ errors: { email: ['Invalid email'] } })).toBe('Invalid email')
    expect(extractValidationMessage({ message: 'Invalid request' })).toBe('Invalid request')
  })

  it('adapts pagination parameters', () => {
    expect(toApiPagination({ page: 2, limit: 15 })).toEqual({ page: 2, per_page: 15 })
  })

  it('evaluates array permissions and roles', () => {
    expect(hasPermissionValue(['staff.update'], ['staff.update', 'staff.create'])).toBe(true)
    expect(hasPermissionValue(['staff.view'], ['staff.update'])).toBe(false)
    expect(hasRoleValue(['super_admin'], ['owner'])).toBe(true)
    expect(hasRoleValue(['support'], ['owner'])).toBe(false)
  })

  it('uses PATCH for staff and role updates', async () => {
    const patch = vi.spyOn(request.default, 'patch').mockResolvedValue({ data: {} })
    await updateStaff(4, { name: 'Staff' })
    await updateRole(5, { display_name: 'Role' })
    expect(patch).toHaveBeenNthCalledWith(1, { url: '/admin/staff/4', data: { name: 'Staff' } })
    expect(patch).toHaveBeenNthCalledWith(2, { url: '/admin/roles/5', data: { display_name: 'Role' } })
  })

  it('omits unsupported navigation and redirects to the first authorized route', () => {
    const routes = convertNavigationToRoutes([
      { key: 'bad', title: 'Bad', path: '/bad', component: 'bad.index', icon: '', permission: null, children: [] },
      { key: 'group', title: 'Group', path: '/group', component: '', icon: '', permission: 'group.view', children: [
        { key: 'staff', title: 'Staff', path: '/staff', component: 'staff.index', icon: '', permission: 'staff.view', children: [] }
      ] }
    ], '/admin')
    expect(routes).toHaveLength(1)
    expect(routes[0].redirect).toBe('/admin/group/staff')
    expect(routes[0].meta?.permission).toBe('group.view')
  })
})
