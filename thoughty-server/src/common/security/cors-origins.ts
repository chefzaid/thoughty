/** The web app's addresses in development (Vite, then a local production build). */
export const DEVELOPMENT_CORS_ORIGINS = ['http://localhost:5173', 'http://localhost:3000'];

/**
 * The origins the web app is served from (`CORS_ORIGIN`, comma separated; the development ones when unset):
 * the API's CORS policy allows them, and the real-time socket accepts only a browser on one of them.
 */
export function getCorsOrigins(value: string | undefined = process.env.CORS_ORIGIN): string[] {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length > 0 ? origins : [...DEVELOPMENT_CORS_ORIGINS];
}
