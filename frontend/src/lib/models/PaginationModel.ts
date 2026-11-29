export interface PaginationParams {
  page: number;
  perPage: number;
  total: number;
  basePath: string;
}

export class PaginationModel {
  readonly page: number;
  readonly perPage: number;
  readonly total: number;
  readonly basePath: string;

  constructor(params: PaginationParams) {
    this.page = Math.max(1, params.page);
    this.perPage = Math.max(1, params.perPage);
    this.total = Math.max(0, params.total);
    this.basePath = params.basePath;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.total / this.perPage));
  }

  get startItem(): number {
    if (this.total === 0) return 0;
    return (this.page - 1) * this.perPage + 1;
  }

  get endItem(): number {
    return Math.min(this.total, this.page * this.perPage);
  }

  pageHref(targetPage: number): string {
    const safe = Math.min(Math.max(1, targetPage), this.totalPages);
    return `${this.basePath}?page=${safe}`;
  }
}
