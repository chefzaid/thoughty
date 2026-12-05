import { apiErrorsTranslations, type ApiErrorTranslationKey } from './translations.apiErrors';
import { importApiErrorsTranslations } from './translations.apiErrors.import';
import { journalApiErrorsTranslations } from './translations.apiErrors.journal';
import { featureApiErrorsTranslations } from './translations.apiErrors.features';
import { socialApiErrorsTranslations } from './translations.apiErrors.social';
import { lifeApiErrorsTranslations } from './translations.apiErrors.life';

/** Every table of API error translations; the `translations.*.ts` files hold data only. */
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
