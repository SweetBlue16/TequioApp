import type { LoginRequest } from "@/types/login/LoginRequest"
import type { LoginResponse } from "@/types/login/LoginResponse"
import type { PasswordRecoveryRequest } from "@/types/passwordRecovery/PasswordRecoveryRequest"
import type { ResetPasswordRequest } from "@/types/passwordRecovery/ResetPasswordrequest"
import type { RegistrationRequest } from "@/types/registration/RegistrationRequest"
import type { VerificationRequest } from "@/types/registration/VerificationRequest"
import type {
    AdminUser,
    AuthorizeAdminRequest,
    RegisterAdminRequest,
} from '@/types/admin/AdminUser';

export interface AuthServiceInterface {
    login(request: LoginRequest): Promise<LoginResponse>
    register(request: RegistrationRequest): Promise<void>
    verify(request: VerificationRequest): Promise<void>
    resendVerificationCode(email: string): Promise<void>;
    requestPasswordReset(request: PasswordRecoveryRequest): Promise<void>;
    resetPassword(request: ResetPasswordRequest): Promise<void>;
    getAdmins(): Promise<AdminUser[]>;
    registerAdmin(request: RegisterAdminRequest): Promise<{ mensaje: string }>;
    authorizeAdmin(request: AuthorizeAdminRequest): Promise<{ mensaje: string }>;
    resendAdminAuthorization(newAdminEmail: string): Promise<{ mensaje: string }>;
    deleteAdmin(adminId: number): Promise<{ mensaje: string }>;
}
