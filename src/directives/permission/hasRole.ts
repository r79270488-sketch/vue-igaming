import type { App } from 'vue'
import { useUserStore } from '@/store/modules/user'
import { hasRoleValue as hasRoleAccess } from '@/utils/access'
import { i18n } from '@/plugins/vueI18n'

const translate = (key: string, fallback: string) => i18n ? String((i18n.global.t as any)(key)) : fallback

export const hasRoleValue = (roles: readonly string[]) =>
  hasRoleAccess(useUserStore().roles.map((role) => role.name), roles)

export function hasRole(app: App<Element>) {
  app.directive('hasRole', (el, binding) => {
    const roles = binding.value
    if (!Array.isArray(roles) || roles.length === 0 || !roles.every((role) => typeof role === 'string')) {
      throw new Error(translate('permission.hasRole', 'Please set the role permission tag value'))
    }
    if (!hasRoleValue(roles)) el.remove()
  })
}
