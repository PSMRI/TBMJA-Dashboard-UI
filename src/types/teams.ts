export interface UserRow {
  id?: string;
  name: string;
  employeeId: string;
  username: string;
  role: string;
  blockDistrict: string;
  /** Last four digits only (BRD section 10). */
  maskedContact: string;
  active: boolean;
}
