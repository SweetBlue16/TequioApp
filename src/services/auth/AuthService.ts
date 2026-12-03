import type { AuthServiceInterface } from "@/services/auth/AuthServiceInterface";
import type { TokenStorageInterface } from "./TokenStorageInterface";
import type { LoginRequest } from "@/types/login/LoginRequest";
import type { LoginResponse } from "@/types/login/LoginResponse";
import type { RegistrationRequest } from "@/types/registration/RegistrationRequest";
import type { VerificationRequest } from "@/types/registration/VerificationRequest";
import type { AxiosInstance } from "axios";
import type { ResetPasswordRequest } from "@/types/passwordRecovery/ResetPasswordrequest";
import type { PasswordRecoveryRequest } from "@/types/passwordRecovery/PasswordRecoveryRequest";
import type {
    AdminUser,
    AuthorizeAdminRequest,
    RegisterAdminRequest,
} from "@/types/admin/AdminUser";

export class AuthService implements AuthServiceInterface {
    private readonly serviceBaseUrl = "/auth";
    private readonly client: AxiosInstance;
    private readonly tokenStorage: TokenStorageInterface;

    constructor(
        client: AxiosInstance,
        tokenStorage: TokenStorageInterface
    ) {
        this.client = client;
        this.tokenStorage = tokenStorage;
    }

    async login(request: LoginRequest): Promise<LoginResponse> {
        const response = await this.client.post<LoginResponse>(`${this.serviceBaseUrl}/login`, request);
        if (response.data.token) {
            this.tokenStorage.setToken(response.data.token);
        }
        return response.data;
    }

    async register(request: RegistrationRequest): Promise<void> {
        await this.client.post(`${this.serviceBaseUrl}/register`, request);
    }

    async verify(request: VerificationRequest): Promise<void> {
        await this.client.post(`${this.serviceBaseUrl}/verify`, request);
    }

    async requestPasswordReset(request: PasswordRecoveryRequest): Promise<void> {
        await this.client.post(`${this.serviceBaseUrl}/recover`, request);
    }

    async resetPassword(request: ResetPasswordRequest): Promise<void> {
        await this.client.post(`${this.serviceBaseUrl}/reset-password`, request);
    }

    async resendVerificationCode(email: string): Promise<void> {
        await this.client.post(`${this.serviceBaseUrl}/resend-verification-code`, { email });
    }

    async getAdmins(): Promise<AdminUser[]> {
        const response = await this.client.get<AdminUser[]>(`${this.serviceBaseUrl}/admins`);
        return response.data;
    }

    async registerAdmin(request: RegisterAdminRequest): Promise<{ mensaje: string }> {
        const response = await this.client.post<{ mensaje: string }>(
            `${this.serviceBaseUrl}/register-admin`,
            request
        );
        return response.data;
    }

    async authorizeAdmin(request: AuthorizeAdminRequest): Promise<{ mensaje: string }> {
        const response = await this.client.post<{ mensaje: string }>(
            `${this.serviceBaseUrl}/authorize-admin`,
            request
        );
        return response.data;
    }

    async resendAdminAuthorization(newAdminEmail: string): Promise<{ mensaje: string }> {
        const response = await this.client.post<{ mensaje: string }>(
            `${this.serviceBaseUrl}/resend-admin-authorization`,
            { email: newAdminEmail }
        );
        return response.data;
    }

    async deleteAdmin(adminId: number): Promise<{ mensaje: string }> {
        const response = await this.client.delete<{ mensaje: string }>(
            `${this.serviceBaseUrl}/admins/${adminId}`
        );
        return response.data;
    }
}