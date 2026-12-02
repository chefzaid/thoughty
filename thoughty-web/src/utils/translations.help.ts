import type { Language } from './translations';

/** The help centre's own words (its articles are in src/help/<language>/), its menu entry and its footer link. */
export type HelpTranslationKey =
  | 'helpNav'
  | 'helpCenterTitle'
  | 'helpMetaDescription'
  | 'helpHeaderNavLabel'
  | 'helpOtherLanguage'
  | 'helpBackToApp'
  | 'helpHomeTitle'
  | 'helpHomeIntro'
  | 'helpSearchLabel'
  | 'helpSearchPlaceholder'
  | 'helpSearchResults_one'
  | 'helpSearchResults_other'
  | 'helpSearchNoResults'
  | 'helpSearchResultsHeading'
  | 'helpTopicsHeading'
  | 'helpArticleCount_one'
  | 'helpArticleCount_other'
  | 'helpArticlesHeading'
  | 'helpBreadcrumbLabel'
  | 'helpTipsHeading'
  | 'helpLimitsHeading'
  | 'helpRelatedHeading'
  | 'helpOpenInApp'
  | 'helpSignInToOpen'
  | 'helpStillStuck'
  | 'helpContactLink'
  | 'helpLoadError'
  | 'helpRetry'
  | 'helpNotFoundTitle'
  | 'helpNotFoundBody'
  | 'helpBackHome'
  | 'helpLinkSharedDiaries'
  | 'helpLinkAlsoIn'
  | 'helpLinkImport'
  | 'helpLinkPublicFeed';

export const helpTranslations: Record<Language, Record<HelpTranslationKey, string>> = {
  en: {
    helpNav: 'Help',
    helpCenterTitle: 'Help center',
    helpMetaDescription: 'How to use Thoughty, step by step and with screenshots: writing, diaries and tags, search, books, sharing, privacy and more.',
    helpHeaderNavLabel: 'Help center',
    helpOtherLanguage: 'Français',
    helpBackToApp: 'Back to your journal',
    helpHomeTitle: 'How can we help?',
    helpHomeIntro: 'Guides to each part of Thoughty, with the steps to follow and what you will see on screen.',
    helpSearchLabel: 'Search the help center',
    helpSearchPlaceholder: 'For example: recycle bin',
    helpSearchResults_one: '{count} article found',
    helpSearchResults_other: '{count} articles found',
    helpSearchNoResults: 'No article matches “{query}”. Try another word, or browse the topics below.',
    helpSearchResultsHeading: 'Search results',
    helpTopicsHeading: 'Topics',
    helpArticleCount_one: '{count} article',
    helpArticleCount_other: '{count} articles',
    helpArticlesHeading: 'Articles',
    helpBreadcrumbLabel: 'You are here',
    helpTipsHeading: 'Tips',
    helpLimitsHeading: 'Good to know',
    helpRelatedHeading: 'Related articles',
    helpOpenInApp: 'Open this in Thoughty',
    helpSignInToOpen: 'Sign in to open this in Thoughty',
    helpStillStuck: 'Still stuck?',
    helpContactLink: 'Write to us',
    helpLoadError: 'The help center could not be loaded. Check your connection and try again.',
    helpRetry: 'Try again',
    helpNotFoundTitle: 'This help page does not exist',
    helpNotFoundBody: 'The link may be old or mistyped. The help center home lists every topic.',
    helpBackHome: 'Go to the help center',
    helpLinkSharedDiaries: 'How shared diaries work',
    helpLinkAlsoIn: 'How an entry in several diaries works',
    helpLinkImport: 'What each import brings back',
    helpLinkPublicFeed: 'What leaving the public feed changes',
  },
  fr: {
    helpNav: 'Aide',
    helpCenterTitle: 'Centre d’aide',
    helpMetaDescription: 'Comment utiliser Thoughty, pas à pas et en images : écriture, journaux et tags, recherche, livres, partage, confidentialité et plus.',
    helpHeaderNavLabel: 'Centre d’aide',
    helpOtherLanguage: 'English',
    helpBackToApp: 'Retour à votre journal',
    helpHomeTitle: 'Comment pouvons-nous vous aider ?',
    helpHomeIntro: 'Des guides pour chaque partie de Thoughty, avec les étapes à suivre et ce que vous verrez à l’écran.',
    helpSearchLabel: 'Rechercher dans le centre d’aide',
    helpSearchPlaceholder: 'Par exemple : corbeille',
    helpSearchResults_one: '{count} article trouvé',
    helpSearchResults_other: '{count} articles trouvés',
    helpSearchNoResults: 'Aucun article ne correspond à « {query} ». Essayez un autre mot, ou parcourez les rubriques ci-dessous.',
    helpSearchResultsHeading: 'Résultats de la recherche',
    helpTopicsHeading: 'Rubriques',
    helpArticleCount_one: '{count} article',
    helpArticleCount_other: '{count} articles',
    helpArticlesHeading: 'Articles',
    helpBreadcrumbLabel: 'Vous êtes ici',
    helpTipsHeading: 'Astuces',
    helpLimitsHeading: 'Bon à savoir',
    helpRelatedHeading: 'Articles liés',
    helpOpenInApp: 'Ouvrir dans Thoughty',
    helpSignInToOpen: 'Se connecter pour l’ouvrir dans Thoughty',
    helpStillStuck: 'Toujours bloqué ?',
    helpContactLink: 'Écrivez-nous',
    helpLoadError: 'Le centre d’aide n’a pas pu être chargé. Vérifiez votre connexion et réessayez.',
    helpRetry: 'Réessayer',
    helpNotFoundTitle: 'Cette page d’aide n’existe pas',
    helpNotFoundBody: 'Le lien est peut-être ancien ou mal saisi. L’accueil du centre d’aide liste toutes les rubriques.',
    helpBackHome: 'Aller au centre d’aide',
    helpLinkSharedDiaries: 'Comment fonctionnent les journaux partagés',
    helpLinkAlsoIn: 'Comment fonctionne une entrée dans plusieurs journaux',
    helpLinkImport: 'Ce que ramène chaque import',
    helpLinkPublicFeed: 'Ce que change le fait de quitter le fil public',
  },
};
