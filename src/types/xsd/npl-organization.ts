/**
 * TypeScript interfaces for NPL organization files
 * Based on npl-organization_4.0.xsd
 * Namespace: urn:schemas-npl:instance:4
 */

export interface Organization {
  '@_id': string; // 6-18 chars, required
  '@_vat-no'?: string; // 6-20 chars, optional
  orgname: string; // 1-100 chars, required
  orgunitname?: string; // 1-100 chars, optional
  orgaddress: {
    addr1?: string; // 1-60 chars, optional
    addr2?: string; // 1-60 chars, optional
    addr3?: string; // 1-60 chars, optional
    addr4?: string; // 1-60 chars, optional
    country: string; // 1-6 chars, required
  };
}

export interface Organizations {
  organization: Organization | Organization[];
}
