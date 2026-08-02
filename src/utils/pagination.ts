export interface PaginationEvent {
  page: number
  limit: number
}

export const toApiPagination = ({ page, limit }: PaginationEvent) => ({ page, per_page: limit })
