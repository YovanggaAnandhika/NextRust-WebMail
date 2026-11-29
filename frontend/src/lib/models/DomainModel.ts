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

  constructor(items: DomainItemData[], total: number) {
    this.items = items;
    this.total = total;
  }
}

export class DomainDetailModel {
  readonly domain: DomainItemData;

  constructor(domain: DomainItemData) {
    this.domain = domain;
  }
}
