/**
 * Represents a standard administrator account retrieved from the backend.
 */
export interface AdminUser {
  readonly id: number;
  readonly email: string;
  readonly firstName: string;
  readonly paternalLastName: string;
  readonly maternalLastName: string | null;
  readonly phoneNumber: string | null;
  readonly isVerified: boolean;
  readonly registrationDate: string;
}

/**
 * Request payload to register a new administrator (RoleId = 3).
 */
export interface RegisterAdminRequest {
  readonly email: string;
  readonly password: string;
  readonly firstName: string;
  readonly paternalLastName: string;
  readonly maternalLastName?: string;
  readonly birthDate: string;
  readonly phoneNumber?: string;
  readonly roleId: number;
}

/**
 * Request payload to authorize a pending administrator account via OTP.
 */
export interface AuthorizeAdminRequest {
  readonly newAdminEmail: string;
  readonly verificationCode: string;
}