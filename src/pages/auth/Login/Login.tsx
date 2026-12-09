import type { LoginRequest } from '@/types/login/LoginRequest';
import { useSession } from '@/contexts/AuthContext';
import { LoginChallengeRequired } from '@/types/login/LoginResponse';
import React, { useState } from 'react';
import styles from './Login.module.css';
import InputField from '@/components/common/InputField';
import Button from '@/components/common/Button';
import TextLink from '@/components/common/TextLink';
import Toast from '@/components/common/Toast';
import { ROUTES } from '@/constants/routes';
import logoTequio from '@/assets/images/logoTequio.png';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  executeFieldValidation,
  validateRequiredField,
  validateEmailAddress,
  validateMaximumLength,
} from '@/utils/formValidators';

const ROLE_DEFAULT_ROUTES: Record<number, string> = {
  1: ROUTES.PUBLIC.HOME,
  2: ROUTES.PUBLIC.HOME,
  3: `${ROUTES.ADMIN.ROOT}/`,
  4: `${ROUTES.ADMIN.ROOT}/`,
};

export const Login: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [challengeId, setChallengeId] = useState<string>();
  const [code, setCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [notification, setNotification] = useState<{
    message: string;
    variant: 'info' | 'error';
  } | null>(null);
  const { login } = useSession();
  const navigate = useNavigate();
  const location = useLocation();

  /**
   * Valida los campos obligatorios en el cliente antes de llamar a la red.
   */
  const validateLoginForm = (): boolean => {
    const errors: Record<string, string> = {};

    const identifierError = executeFieldValidation(identifier, [
      validateRequiredField('Correo electrónico'),
      validateEmailAddress,
      validateMaximumLength('Correo electrónico', 80),
    ]);

    const passwordError = executeFieldValidation(password, [
      validateRequiredField('Contraseña'),
      validateMaximumLength('Contraseña', 64),
    ]);

    if (identifierError) {
      errors.identifier = identifierError;
    }
    if (passwordError) {
      errors.password = passwordError;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Manejador de envío con compuerta de validación previa.
   */
  const handleLoginSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateLoginForm()) {
      return;
    }

    setIsLoggingIn(true);

    try {
      const loginRequest: LoginRequest = {
        email: identifier.trim(),
        password,
        ...(challengeId && { challengeId, verificationCode: code }),
      };

      const session = await login(loginRequest);
      const defaultRoute = ROLE_DEFAULT_ROUTES[session.roleId] ?? ROUTES.PUBLIC.HOME;
      const from = (location.state as { from?: string } | null)?.from;
      void navigate(from?.startsWith('/') && !from.startsWith('//') ? from : defaultRoute, {
        replace: true,
      });
    } catch (error) {
      if (error instanceof LoginChallengeRequired) {
        setChallengeId(error.challengeId);
        setCode('');
        setNotification(null);
        return;
      }
      setNotification({
        message: challengeId ? 'Verifica el código o solicita uno nuevo.' : 'Credenciales incorrectas o error de conexión.',
        variant: 'error',
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className={styles.layout}>
      <div className={styles.leftDivision}>
        <div className={styles.logoContainer}>
          <img src={logoTequio} alt="Tequio Logo" className={styles.logo} />
        </div>

        <div className={styles.greetingContainer}>
          <span className={styles.greetingMedium}>Hola</span>
          <span className={styles.greetingLarge}>Tequio!</span>
          <span className={styles.greetingItalic}>El lugar donde apoyas el comercio local</span>
        </div>

        <div className={styles.footerText}>@2026 Tequio. All rights reserved.</div>
      </div>

      <div className={styles.rightDivision}>
        <div className={styles.formContainer}>
          <h1 className={styles.title}>¡Bienvenid@ de vuelta!</h1>

          <form onSubmit={handleLoginSubmit} noValidate className={styles.inputGroup}>
            <InputField
              type="text"
              placeholder="Correo electrónico"
              aria-label="Correo electrónico"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (fieldErrors.identifier) {
                  setFieldErrors((prev) => ({ ...prev, identifier: '' }));
                }
              }}
              errorMessage={fieldErrors.identifier}
              maxLength={80}
            />

            <InputField
              type="password"
              placeholder="Contraseña"
              aria-label="Contraseña"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                }
              }}
              errorMessage={fieldErrors.password}
              maxLength={64}
            />

            {challengeId && <>
              <InputField aria-label="Código de acceso" placeholder="Código de acceso"
                value={code} onChange={event => setCode(event.target.value)} maxLength={6} />
              <Button type="button" variant="outline" onClick={() => {
                setChallengeId(undefined);
                setCode('');
                setNotification(null);
              }}>Volver a iniciar sesión para solicitar otro código</Button>
            </>}
            <div className={styles.buttonWrapper}>
              <Button
                type="submit"
                variant="primary"
                className={styles.loginButton}
                isLoading={isLoggingIn}
              >
                {challengeId ? 'Verificar código' : 'Iniciar Sesión'}
              </Button>
            </div>
          </form>

          <div className={styles.forgotPasswordWrapper}>
            <TextLink variant="terracotta" to="/recuperar">
              Olvidé mi contraseña
            </TextLink>
          </div>

          <div className={styles.registerSection}>
            <span className={styles.registerText}>¿No tienes cuenta?</span>
            <div className={styles.registerLinkWrapper}>
              <TextLink to="/registro" variant="terracotta">
                Regístrate aquí
              </TextLink>
            </div>
          </div>

          {notification && (
            <div className={styles.toastViewport}>
              <Toast
                message={notification.message}
                variant={notification.variant}
                duration={5000}
                onClose={() => setNotification(null)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
