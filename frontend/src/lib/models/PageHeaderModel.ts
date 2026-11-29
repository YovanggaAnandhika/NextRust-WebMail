export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface PageHeaderParams {
  breadcrumbs: BreadcrumbItem[];
  title: string;
  description: string;
  backHref?: string;
}

export class PageHeaderModel {
  readonly breadcrumbs: BreadcrumbItem[];
  readonly title: string;
  readonly description: string;
  readonly backHref?: string;

  constructor(params: PageHeaderParams) {
    this.breadcrumbs = params.breadcrumbs;
    this.title = params.title;
    this.description = params.description;
    this.backHref = params.backHref;
  }
}
