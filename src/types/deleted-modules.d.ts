declare module '@/components/UploadFile/src/useUpload' {
  export const useUpload: (directory: string) => {
    uploadUrl: string
    httpRequest: (...args: unknown[]) => unknown
  }
}

declare module '@/components/UploadFile' {
  import type { Component } from 'vue'
  export const UploadImg: Component
  export const UploadImgs: Component
  export const UploadFile: Component
}

declare module '@/store/modules/dict' {
  interface DeletedDictData {
    dictType: string
    label: string
    value: string | number | boolean
    colorType: '' | 'success' | 'warning' | 'info' | 'danger'
    cssClass: string
  }
  export const useDictStoreWithOut: () => {
    getDictByType: (type: string) => DeletedDictData[] | undefined
  }
}
