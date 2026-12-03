import type { components } from '../generated/openapi';
import { PASSWORD_SYMBOLS } from './passwordRule';
import type { Language } from './translations';
import { importApiErrorsTranslations, type ImportApiErrorTranslationKey } from './translations.apiErrors.import';
import { journalApiErrorsTranslations, type JournalApiErrorTranslationKey } from './translations.apiErrors.journal';
import { featureApiErrorsTranslations, type FeatureApiErrorTranslationKey } from './translations.apiErrors.features';
import { socialApiErrorsTranslations, type SocialApiErrorTranslationKey } from './translations.apiErrors.social';
import { lifeApiErrorsTranslations, type LifeApiErrorTranslationKey } from './translations.apiErrors.life';

/** The stable `code` the API sends with each error (docs/architecture.md, "API error codes"). */
export type ApiErrorCode = components['schemas']['ApiErrorCode'];

/** One key per API error code, so a code added on the server fails the type check until it is translated. */
export type ApiErrorTranslationKey = `apiError_${ApiErrorCode}`;

/** The codes the files beside this one translate (`translations.apiErrors.<group>.ts`). */
type GroupedApiErrorTranslationKey =
  | ImportApiErrorTranslationKey
  | JournalApiErrorTranslationKey
  | FeatureApiErrorTranslationKey
  | SocialApiErrorTranslationKey
  | LifeApiErrorTranslationKey;

/** The general codes and those of signing in and the account; a new code lands here until it joins a group. */
export const apiErrorsTranslations: Record<Language, Record<Exclude<ApiErrorTranslationKey, GroupedApiErrorTranslationKey>, string>> = {
  en: {
    apiError_VALIDATION_FAILED: 'Some of the details sent are missing or invalid.',
    apiError_UNAUTHORIZED: 'Please sign in again.',
    apiError_FORBIDDEN: 'You are not allowed to do this.',
    apiError_NOT_FOUND: 'This could not be found.',
    apiError_CONFLICT: 'This conflicts with a change made elsewhere. Reload and try again.',
    apiError_PAYLOAD_TOO_LARGE: 'This is too large to send.',
    apiError_RATE_LIMITED: 'Too many attempts. Wait a moment and try again.',
    apiError_SERVICE_UNAVAILABLE: 'This service is unavailable right now. Try again later.',
    apiError_BAD_GATEWAY: 'An outside service did not answer. Try again later.',
    apiError_INTERNAL_ERROR: 'Something went wrong on the server. Try again later.',
    apiError_FEATURE_DISABLED: 'This feature is turned off for now. Try again later.',
    apiError_AUTH_INVALID_CREDENTIALS: 'Invalid email or password.',
    apiError_AUTH_ACCOUNT_DELETED: 'This account has been deleted. Contact support if you think this is a mistake.',
    apiError_AUTH_EMAIL_TAKEN: 'This email is already registered.',
    apiError_AUTH_USERNAME_TAKEN: 'This username is already taken.',
    apiError_AUTH_INVALID_REQUEST: 'This sign-in request could not be accepted.',
    apiError_AUTH_INVALID_TOKEN: 'Your session is no longer valid. Please sign in again.',
    apiError_AUTH_GOOGLE_NOT_CONFIGURED: 'Google sign-in is not available on this server.',
    apiError_AUTH_GOOGLE_INVALID_CREDENTIAL: 'Google sign-in failed. Try again.',
    apiError_AUTH_GOOGLE_EMAIL_UNVERIFIED: 'Your Google account email is missing or not verified.',
    apiError_AUTH_KEYCLOAK_TOKEN_MISSING: 'Single sign-on did not send a sign-in token.',
    apiError_AUTH_KEYCLOAK_TOKEN_INVALID: 'Single sign-on failed. Try again.',
    apiError_AUTH_KEYCLOAK_IDENTITY_INCOMPLETE: 'Your single sign-on account is incomplete or not verified.',
    apiError_AUTH_REFRESH_TOKEN_MISSING: 'Your session has ended. Please sign in again.',
    apiError_AUTH_REFRESH_TOKEN_INVALID: 'Your session is no longer valid. Please sign in again.',
    apiError_AUTH_REFRESH_TOKEN_EXPIRED: 'Your session has expired. Please sign in again.',
    apiError_AUTH_SESSION_NOT_FOUND: 'This session no longer exists.',
    apiError_AUTH_SESSION_IS_CURRENT: 'Use Logout to end the session you are using.',
    apiError_AUTH_CURRENT_REFRESH_TOKEN_REQUIRED: 'Your current session could not be identified. Please sign in again.',
    apiError_USER_NOT_FOUND: 'This user could not be found.',
    apiError_AUTH_INVALID_PASSWORD: 'Incorrect password.',
    apiError_AUTH_PASSWORD_REQUIRED: 'Enter your password to delete your account.',
    apiError_AUTH_PASSWORD_NOT_SET: 'This account has no password to change, as it signs in with another provider.',
    apiError_AUTH_CURRENT_PASSWORD_INCORRECT: 'Your current password is incorrect.',
    apiError_AUTH_WEAK_PASSWORD: `This password is too weak. Use at least 8 characters, with an uppercase letter, a lowercase letter, a number and one of these symbols: ${PASSWORD_SYMBOLS}`,
    apiError_AUTH_INVALID_RESET_TOKEN: 'This password reset link is invalid, has expired, or was already used.',
    apiError_AUTH_INVALID_VERIFICATION_TOKEN: 'This verification link is invalid or has expired.',
    apiError_AUTH_INVALID_SIGN_UP_TOKEN: 'This sign-up link is invalid, has expired, or was already used.',
    apiError_AUTH_EMAIL_UNDELIVERABLE: 'No email can reach this address. Enter an address you can read.',
    apiError_AUTH_EMAIL_ALREADY_SET: 'Your account already has an email address.',
    apiError_AUTH_EMAIL_MISSING: 'Add an email address to your account first.',
    apiError_EMAIL_DELIVERY_NOT_CONFIGURED: 'Email delivery is not set up on this server.',
    apiError_AUTH_2FA_PASSWORD_ACCOUNTS_ONLY:
      'Email two-factor authentication is only available for accounts with a password.',
    apiError_AUTH_2FA_EMAIL_NOT_VERIFIED: 'Verify your email before enabling two-factor authentication.',
    apiError_AUTH_2FA_ALREADY_ENABLED: 'Two-factor authentication is already enabled.',
    apiError_AUTH_2FA_NOT_ENABLED: 'Two-factor authentication is not enabled.',
    apiError_AUTH_2FA_CODE_NOT_SENT: 'The verification code could not be sent. Try again.',
    apiError_AUTH_2FA_INVALID_CHALLENGE: 'This sign-in attempt has expired. Start again.',
    apiError_AUTH_INVALID_2FA_CODE: 'Invalid or expired verification code.',
    apiError_AUTH_2FA_CHALLENGE_USED: 'This verification code has already been used.',
    apiError_AUTH_2FA_UNAVAILABLE: 'Two-factor authentication is unavailable for this account.',
  },
  fr: {
    apiError_VALIDATION_FAILED: 'Certaines informations envoyées sont manquantes ou invalides.',
    apiError_UNAUTHORIZED: 'Veuillez vous reconnecter.',
    apiError_FORBIDDEN: 'Vous n’êtes pas autorisé à faire ceci.',
    apiError_NOT_FOUND: 'Introuvable.',
    apiError_CONFLICT: 'Ceci entre en conflit avec une modification faite ailleurs. Rechargez et réessayez.',
    apiError_PAYLOAD_TOO_LARGE: 'C’est trop volumineux pour être envoyé.',
    apiError_RATE_LIMITED: 'Trop de tentatives. Patientez un instant et réessayez.',
    apiError_SERVICE_UNAVAILABLE: 'Ce service est indisponible pour le moment. Réessayez plus tard.',
    apiError_BAD_GATEWAY: 'Un service externe n’a pas répondu. Réessayez plus tard.',
    apiError_INTERNAL_ERROR: 'Une erreur est survenue sur le serveur. Réessayez plus tard.',
    apiError_FEATURE_DISABLED: 'Cette fonction est désactivée pour le moment. Réessayez plus tard.',
    apiError_AUTH_INVALID_CREDENTIALS: 'E-mail ou mot de passe invalide.',
    apiError_AUTH_ACCOUNT_DELETED:
      'Ce compte a été supprimé. Contactez le support si vous pensez qu’il s’agit d’une erreur.',
    apiError_AUTH_EMAIL_TAKEN: 'Cet e-mail est déjà enregistré.',
    apiError_AUTH_USERNAME_TAKEN: 'Ce nom d’utilisateur est déjà pris.',
    apiError_AUTH_INVALID_REQUEST: 'Cette demande de connexion n’a pas pu être acceptée.',
    apiError_AUTH_INVALID_TOKEN: 'Votre session n’est plus valide. Veuillez vous reconnecter.',
    apiError_AUTH_GOOGLE_NOT_CONFIGURED: 'La connexion avec Google n’est pas disponible sur ce serveur.',
    apiError_AUTH_GOOGLE_INVALID_CREDENTIAL: 'La connexion avec Google a échoué. Réessayez.',
    apiError_AUTH_GOOGLE_EMAIL_UNVERIFIED: 'L’e-mail de votre compte Google est absent ou non vérifié.',
    apiError_AUTH_KEYCLOAK_TOKEN_MISSING: 'L’authentification unique n’a pas envoyé de jeton de connexion.',
    apiError_AUTH_KEYCLOAK_TOKEN_INVALID: 'L’authentification unique a échoué. Réessayez.',
    apiError_AUTH_KEYCLOAK_IDENTITY_INCOMPLETE: 'Votre compte d’authentification unique est incomplet ou non vérifié.',
    apiError_AUTH_REFRESH_TOKEN_MISSING: 'Votre session est terminée. Veuillez vous reconnecter.',
    apiError_AUTH_REFRESH_TOKEN_INVALID: 'Votre session n’est plus valide. Veuillez vous reconnecter.',
    apiError_AUTH_REFRESH_TOKEN_EXPIRED: 'Votre session a expiré. Veuillez vous reconnecter.',
    apiError_AUTH_SESSION_NOT_FOUND: 'Cette session n’existe plus.',
    apiError_AUTH_SESSION_IS_CURRENT: 'Utilisez Déconnexion pour fermer la session en cours.',
    apiError_AUTH_CURRENT_REFRESH_TOKEN_REQUIRED:
      'Votre session actuelle n’a pas pu être identifiée. Veuillez vous reconnecter.',
    apiError_USER_NOT_FOUND: 'Cet utilisateur est introuvable.',
    apiError_AUTH_INVALID_PASSWORD: 'Mot de passe incorrect.',
    apiError_AUTH_PASSWORD_REQUIRED: 'Saisissez votre mot de passe pour supprimer votre compte.',
    apiError_AUTH_PASSWORD_NOT_SET:
      'Ce compte n’a pas de mot de passe à modifier, car il se connecte avec un autre fournisseur.',
    apiError_AUTH_CURRENT_PASSWORD_INCORRECT: 'Votre mot de passe actuel est incorrect.',
    apiError_AUTH_WEAK_PASSWORD: `Ce mot de passe est trop faible. Utilisez au moins 8 caractères, dont une majuscule, une minuscule, un chiffre et l’un de ces symboles : ${PASSWORD_SYMBOLS}`,
    apiError_AUTH_INVALID_RESET_TOKEN: 'Ce lien de réinitialisation est invalide, a expiré ou a déjà été utilisé.',
    apiError_AUTH_INVALID_VERIFICATION_TOKEN: 'Ce lien de vérification est invalide ou a expiré.',
    apiError_AUTH_INVALID_SIGN_UP_TOKEN: 'Ce lien d’inscription est invalide, a expiré ou a déjà été utilisé.',
    apiError_AUTH_EMAIL_UNDELIVERABLE:
      'Aucun e-mail ne peut arriver à cette adresse. Saisissez une adresse que vous pouvez lire.',
    apiError_AUTH_EMAIL_ALREADY_SET: 'Votre compte a déjà une adresse e-mail.',
    apiError_AUTH_EMAIL_MISSING: 'Ajoutez d’abord une adresse e-mail à votre compte.',
    apiError_EMAIL_DELIVERY_NOT_CONFIGURED: 'L’envoi d’e-mails n’est pas configuré sur ce serveur.',
    apiError_AUTH_2FA_PASSWORD_ACCOUNTS_ONLY:
      'La double authentification par e-mail n’est disponible que pour les comptes avec mot de passe.',
    apiError_AUTH_2FA_EMAIL_NOT_VERIFIED: 'Vérifiez votre e-mail avant d’activer la double authentification.',
    apiError_AUTH_2FA_ALREADY_ENABLED: 'La double authentification est déjà activée.',
    apiError_AUTH_2FA_NOT_ENABLED: 'La double authentification n’est pas activée.',
    apiError_AUTH_2FA_CODE_NOT_SENT: 'Le code de vérification n’a pas pu être envoyé. Réessayez.',
    apiError_AUTH_2FA_INVALID_CHALLENGE: 'Cette tentative de connexion a expiré. Recommencez.',
    apiError_AUTH_INVALID_2FA_CODE: 'Code de vérification invalide ou expiré.',
    apiError_AUTH_2FA_CHALLENGE_USED: 'Ce code de vérification a déjà été utilisé.',
    apiError_AUTH_2FA_UNAVAILABLE: 'La double authentification n’est pas disponible pour ce compte.',
  },
  es: {
    apiError_VALIDATION_FAILED: 'Faltan algunos de los datos enviados o no son válidos.',
    apiError_UNAUTHORIZED: 'Vuelve a iniciar sesión.',
    apiError_FORBIDDEN: 'No tienes permiso para hacer esto.',
    apiError_NOT_FOUND: 'No se encontró.',
    apiError_CONFLICT: 'Esto choca con un cambio hecho en otro lugar. Recarga y vuelve a intentarlo.',
    apiError_PAYLOAD_TOO_LARGE: 'Es demasiado grande para enviarlo.',
    apiError_RATE_LIMITED: 'Demasiados intentos. Espera un momento y vuelve a intentarlo.',
    apiError_SERVICE_UNAVAILABLE: 'Este servicio no está disponible en este momento. Vuelve a intentarlo más tarde.',
    apiError_BAD_GATEWAY: 'Un servicio externo no respondió. Vuelve a intentarlo más tarde.',
    apiError_INTERNAL_ERROR: 'Algo salió mal en el servidor. Vuelve a intentarlo más tarde.',
    apiError_FEATURE_DISABLED: 'Esta función está desactivada por ahora. Vuelve a intentarlo más tarde.',
    apiError_AUTH_INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
    apiError_AUTH_ACCOUNT_DELETED: 'Esta cuenta se eliminó. Contacta con el soporte si crees que es un error.',
    apiError_AUTH_EMAIL_TAKEN: 'Este correo ya está registrado.',
    apiError_AUTH_USERNAME_TAKEN: 'Este nombre de usuario ya está en uso.',
    apiError_AUTH_INVALID_REQUEST: 'No se pudo aceptar esta solicitud de inicio de sesión.',
    apiError_AUTH_INVALID_TOKEN: 'Tu sesión ya no es válida. Vuelve a iniciar sesión.',
    apiError_AUTH_GOOGLE_NOT_CONFIGURED: 'El inicio de sesión con Google no está disponible en este servidor.',
    apiError_AUTH_GOOGLE_INVALID_CREDENTIAL: 'Falló el inicio de sesión con Google. Vuelve a intentarlo.',
    apiError_AUTH_GOOGLE_EMAIL_UNVERIFIED: 'El correo de tu cuenta de Google falta o no está verificado.',
    apiError_AUTH_KEYCLOAK_TOKEN_MISSING: 'El inicio de sesión único no envió ningún token de inicio de sesión.',
    apiError_AUTH_KEYCLOAK_TOKEN_INVALID: 'Falló el inicio de sesión único. Vuelve a intentarlo.',
    apiError_AUTH_KEYCLOAK_IDENTITY_INCOMPLETE:
      'Tu cuenta de inicio de sesión único está incompleta o no está verificada.',
    apiError_AUTH_REFRESH_TOKEN_MISSING: 'Tu sesión terminó. Vuelve a iniciar sesión.',
    apiError_AUTH_REFRESH_TOKEN_INVALID: 'Tu sesión ya no es válida. Vuelve a iniciar sesión.',
    apiError_AUTH_REFRESH_TOKEN_EXPIRED: 'Tu sesión caducó. Vuelve a iniciar sesión.',
    apiError_AUTH_SESSION_NOT_FOUND: 'Esta sesión ya no existe.',
    apiError_AUTH_SESSION_IS_CURRENT: 'Usa Cerrar sesión para terminar la sesión que estás usando.',
    apiError_AUTH_CURRENT_REFRESH_TOKEN_REQUIRED: 'No se pudo identificar tu sesión actual. Vuelve a iniciar sesión.',
    apiError_USER_NOT_FOUND: 'No se encontró a este usuario.',
    apiError_AUTH_INVALID_PASSWORD: 'Contraseña incorrecta.',
    apiError_AUTH_PASSWORD_REQUIRED: 'Escribe tu contraseña para eliminar tu cuenta.',
    apiError_AUTH_PASSWORD_NOT_SET:
      'Esta cuenta no tiene contraseña que cambiar, porque inicia sesión con otro proveedor.',
    apiError_AUTH_CURRENT_PASSWORD_INCORRECT: 'Tu contraseña actual es incorrecta.',
    apiError_AUTH_WEAK_PASSWORD: `Esta contraseña es demasiado débil. Usa al menos 8 caracteres, con una mayúscula, una minúscula, un número y uno de estos símbolos: ${PASSWORD_SYMBOLS}`,
    apiError_AUTH_INVALID_RESET_TOKEN: 'Este enlace para restablecer la contraseña no es válido, caducó o ya se usó.',
    apiError_AUTH_INVALID_VERIFICATION_TOKEN: 'Este enlace de verificación no es válido o caducó.',
    apiError_AUTH_INVALID_SIGN_UP_TOKEN: 'Este enlace de registro no es válido, caducó o ya se usó.',
    apiError_AUTH_EMAIL_UNDELIVERABLE:
      'Ningún correo puede llegar a esta dirección. Escribe una dirección que puedas leer.',
    apiError_AUTH_EMAIL_ALREADY_SET: 'Tu cuenta ya tiene una dirección de correo.',
    apiError_AUTH_EMAIL_MISSING: 'Primero añade una dirección de correo a tu cuenta.',
    apiError_EMAIL_DELIVERY_NOT_CONFIGURED: 'El envío de correos no está configurado en este servidor.',
    apiError_AUTH_2FA_PASSWORD_ACCOUNTS_ONLY:
      'La autenticación en dos pasos por correo solo está disponible para las cuentas con contraseña.',
    apiError_AUTH_2FA_EMAIL_NOT_VERIFIED: 'Verifica tu correo antes de activar la autenticación en dos pasos.',
    apiError_AUTH_2FA_ALREADY_ENABLED: 'La autenticación en dos pasos ya está activada.',
    apiError_AUTH_2FA_NOT_ENABLED: 'La autenticación en dos pasos no está activada.',
    apiError_AUTH_2FA_CODE_NOT_SENT: 'No se pudo enviar el código de verificación. Vuelve a intentarlo.',
    apiError_AUTH_2FA_INVALID_CHALLENGE: 'Este intento de inicio de sesión caducó. Empieza de nuevo.',
    apiError_AUTH_INVALID_2FA_CODE: 'Código de verificación incorrecto o caducado.',
    apiError_AUTH_2FA_CHALLENGE_USED: 'Este código de verificación ya se usó.',
    apiError_AUTH_2FA_UNAVAILABLE: 'La autenticación en dos pasos no está disponible para esta cuenta.',
  },
};

const API_ERROR_TABLES = [
  apiErrorsTranslations,
  importApiErrorsTranslations,
  journalApiErrorsTranslations,
  featureApiErrorsTranslations,
  socialApiErrorsTranslations,
  lifeApiErrorsTranslations,
];

/** Whether the app translates this key: an API error code it knows, from any of the tables. */
export function isApiErrorTranslationKey(key: string): key is ApiErrorTranslationKey {
  return API_ERROR_TABLES.some((table) => Object.hasOwn(table.en, key));
}
