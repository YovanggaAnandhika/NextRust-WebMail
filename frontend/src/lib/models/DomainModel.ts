export interface DomainDnsRecordData {
  id: string;
  recordType: string;
  hostName: string;
  recordValue: string;
  priority: number;
  proxied: boolean;
  isVerified: boolean;
}

export interface DomainItemData {
  id: string;
  name: string;
  mailHost: string;
  cloudflareZoneId: string;
  isVerified: boolean;
  isActive: boolean;
  dnsRecords: DomainDnsRecordData[];
}

export class DomainListModel {
  readonly items: DomainItemData[];
  readonly total: number;
  readonly page: number;
  readonly perPage: number;

  constructor(items: DomainItemData[], total: number, page = 1, perPage = 25) {
    this.items = items;
    this.total = total;
    this.page = page;
    this.perPage = perPage;
  }
}

export class DomainDetailModel {
  readonly domain: DomainItemData;

  constructor(domain: DomainItemData) {
    this.domain = domain;
  }
}
