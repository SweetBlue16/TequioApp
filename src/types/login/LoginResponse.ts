export type LoginResponse =
  | { mensaje: string; token: string; challengeId?: never }
  | { mensaje: string; challengeId: string; token?: never };

export class LoginChallengeRequired extends Error {
  readonly challengeId: string;

  constructor(challengeId: string) {
    super('Ingresa el código enviado a tu correo.');
    this.challengeId = challengeId;
  }
}
