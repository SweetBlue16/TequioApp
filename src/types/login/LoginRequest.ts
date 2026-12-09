
export type LoginRequest = {
    email: string;
    password: string;
    challengeId?: string;
    verificationCode?: string;
}
