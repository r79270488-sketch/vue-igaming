import type { App } from 'vue'
import { useUserStore } from '@/store/modules/user'
import { hasPermissionValue } from '@/utils/access'
import { i18n } from '@/plugins/vueI18n'

const translate = (key: string, fallback: string) => i18n ? String((i18n.global.t as any)(key)) : fallback

/** 判断权限的指令 directive */
export function hasPermi(app: App<Element>) {
  app.directive('hasPermi', (el, binding) => {
    const { value } = binding

    if (value && value instanceof Array && value.length > 0) {
      const hasPermissions = hasPermission(value)

      if (!hasPermissions) {
        el.parentNode && el.parentNode.removeChild(el)
      }
    } else {
      throw new Error(translate('permission.hasPermission', 'Please set the operation permission label value'))
    }
  })
}

/** 判断权限的方法 function */
export const hasPermission = (permissions: readonly string[]) =>
  hasPermissionValue(useUserStore().permissions, permissions)
