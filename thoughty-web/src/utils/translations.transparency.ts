import type { Language } from './translations';

/**
 * The transparency part of the Privacy Policy: what stays on the device, where data is hosted, who receives what,
 * how long each kind of data is kept, and requests from authorities. Facts from the code and the infrastructure only.
 */
export type TransparencyTranslationKey =
  | 'privacyDeviceTitle'
  | 'privacyDeviceBody'
  | 'privacyHostingTitle'
  | 'privacyHostingBody'
  | 'privacyProcessorsTitle'
  | 'privacyProcessorsBody'
  | 'privacyProcessorNetwork'
  | 'privacyProcessorAi'
  | 'privacyProcessorEmail'
  | 'privacyProcessorFiles'
  | 'privacyProcessorGoogle'
  | 'privacyProcessorCloud'
  | 'privacyProcessorPush'
  | 'privacyProcessorsNone'
  | 'privacyRetentionTitle'
  | 'privacyRetentionBody'
  | 'privacyRetentionJournal'
  | 'privacyRetentionBin'
  | 'privacyRetentionAccount'
  | 'privacyRetentionActivity'
  | 'privacyRetentionSessions'
  | 'privacyRetentionSignUp'
  | 'privacyRetentionLinks'
  | 'privacyRetentionLogs'
  | 'privacyRetentionBackups'
  | 'privacyAuthoritiesTitle'
  | 'privacyAuthoritiesBody';

export const transparencyTranslations: Record<Language, Record<TransparencyTranslationKey, string>> = {
  en: {
    privacyDeviceTitle: 'Cookies and your device',
    privacyDeviceBody:
      'Thoughty sets one cookie: your sign-in, which keeps you signed in for up to 7 days and which the page itself cannot read. Your browser also keeps, for you alone, your theme and language, the entry you are writing until it is saved, and what lets the app open while you are offline. There are no advertising or tracking cookies, and no outside analytics.',
    privacyHostingTitle: 'Where your data is hosted',
    privacyHostingBody:
      'Your account, your journal and everything else in this policy are stored in Thoughty’s own database, on the server cluster that runs Thoughty (the swirl-cloud platform). The pictures, recordings and other files you attach are kept in a separate file store, and copies of the database are made to recover from a disaster. Nothing is stored on a third party’s service unless this policy names it below.',
    privacyProcessorsTitle: 'Who receives your data',
    privacyProcessorsBody: 'Only these services receive any of your data, and each only for the feature that needs it:',
    privacyProcessorNetwork:
      'Cloudflare, the network in front of Thoughty’s servers, carries every request between your browser and Thoughty.',
    privacyProcessorAi:
      'OpenRouter, and the company behind the AI model it passes the request to (OpenAI for the default models), receives the text an AI feature needs, only when you use one: tagging, rephrasing, summaries, chats, search by meaning, transcription, books and memoir follow-up questions. A diary can keep its entries away from AI, or send them only to your own model, which Thoughty’s providers never see. The title and text of an entry someone reported may be sent for a first severity reading.',
    privacyProcessorEmail:
      'Thoughty’s email provider delivers the emails Thoughty sends: sign-up, verification, password and sign-in codes, new-browser warnings, Contact page messages, and the emails you turn on, some of which quote your entries (On this day and the monthly recap show titles and first lines, and an opened time capsule is sent to you).',
    privacyProcessorFiles: 'The file store holds the pictures, recordings, videos and documents you attach.',
    privacyProcessorGoogle: 'Google, if you sign in with Google, confirms who you are and tells Thoughty your name and email address.',
    privacyProcessorCloud:
      'Google Drive, OneDrive or Dropbox receive the exports you choose to sync there, only once you connect one of them.',
    privacyProcessorPush:
      'Your browser’s push service (Google, Mozilla, Microsoft or Apple) carries the writing reminder to a device where you turned it on, encrypted so that the service cannot read it.',
    privacyProcessorsNone:
      'Thoughty takes no payments and prints no books yet, so no payment or printing company receives anything.',
    privacyRetentionTitle: 'How long we keep it',
    privacyRetentionBody: 'Each kind of data is kept for as long as it is useful to you, and no longer:',
    privacyRetentionJournal:
      'Your entries, their history, files, diaries and settings: until you delete them or your account.',
    privacyRetentionBin:
      'Deleted entries: 30 days in the recycle bin, then erased with their history, files, AI chat, comments and likes. Deleting forever erases them at once.',
    privacyRetentionAccount:
      'A deleted account: erased within 30 days, with everything it owns or wrote. Reports you sent stay, without your name.',
    privacyRetentionActivity: 'Account activity (sign-ins and security changes, with the browser and system, never your IP address): one year.',
    privacyRetentionSessions:
      'A session works for 7 days after you last used it. Signing out, or ending it in your profile, erases it; one left to expire is kept only as an unusable fingerprint until your account is deleted.',
    privacyRetentionSignUp: 'A sign-up that was never finished: 24 hours.',
    privacyRetentionLinks: 'Private share links and access tokens: until you revoke them, or until they expire, after which they are removed the next time you open their list.',
    privacyRetentionLogs:
      'Server logs record the address asked for, the answer, the time taken and your account number, never your entries or your IP address. A Contact page message is emailed and not kept.',
    privacyRetentionBackups: 'Database backups, kept to recover from a disaster, may still hold deleted data until they are replaced.',
    privacyAuthoritiesTitle: 'Requests from authorities',
    privacyAuthoritiesBody:
      'Thoughty has not published a report of requests from public authorities for its users’ data yet.',
  },
  fr: {
    privacyDeviceTitle: 'Cookies et votre appareil',
    privacyDeviceBody:
      'Thoughty dépose un seul cookie : votre connexion, qui vous garde connecté jusqu’à 7 jours et que la page elle-même ne peut pas lire. Votre navigateur garde aussi, pour vous seul, votre thème et votre langue, l’entrée que vous écrivez tant qu’elle n’est pas enregistrée, et ce qui permet d’ouvrir l’application hors connexion. Il n’y a ni cookie publicitaire ou de suivi, ni mesure d’audience extérieure.',
    privacyHostingTitle: 'Où vos données sont hébergées',
    privacyHostingBody:
      'Votre compte, votre journal et tout ce que décrit cette politique sont stockés dans la base de données de Thoughty, sur le cluster de serveurs qui fait tourner Thoughty (la plateforme swirl-cloud). Les photos, enregistrements et autres fichiers que vous joignez sont gardés dans un stockage de fichiers à part, et des copies de la base de données sont faites pour la restaurer après un sinistre. Rien n’est stocké chez un tiers sauf ce que cette politique nomme ci-dessous.',
    privacyProcessorsTitle: 'Qui reçoit vos données',
    privacyProcessorsBody: 'Seuls ces services reçoivent une partie de vos données, chacun pour la seule fonction qui en a besoin :',
    privacyProcessorNetwork:
      'Cloudflare, le réseau placé devant les serveurs de Thoughty, transporte chaque requête entre votre navigateur et Thoughty.',
    privacyProcessorAi:
      'OpenRouter, et l’entreprise derrière le modèle d’IA auquel il transmet la demande (OpenAI pour les modèles par défaut), reçoit le texte dont une fonction d’IA a besoin, seulement quand vous en utilisez une : tags, reformulation, résumés, discussions, recherche par le sens, transcription, livres et questions de relance des mémoires. Un journal peut tenir ses entrées à l’écart de l’IA, ou ne les envoyer qu’à votre propre modèle, que les fournisseurs de Thoughty ne voient jamais. Le titre et le texte d’une entrée signalée peuvent être envoyés pour une première évaluation de la gravité.',
    privacyProcessorEmail:
      'Le fournisseur d’e-mails de Thoughty achemine les e-mails que Thoughty envoie : inscription, vérification, mot de passe et codes de connexion, alertes de nouveau navigateur, messages de la page Contact, et les e-mails que vous activez, dont certains citent vos entrées (Ce jour-là et le bilan mensuel montrent des titres et des premières lignes, et une capsule temporelle ouverte vous est envoyée).',
    privacyProcessorFiles: 'Le stockage de fichiers garde les photos, enregistrements, vidéos et documents que vous joignez.',
    privacyProcessorGoogle: 'Google, si vous vous connectez avec Google, confirme votre identité et donne à Thoughty votre nom et votre adresse e-mail.',
    privacyProcessorCloud:
      'Google Drive, OneDrive ou Dropbox reçoivent les exports que vous choisissez d’y synchroniser, seulement une fois l’un d’eux connecté.',
    privacyProcessorPush:
      'Le service de notifications de votre navigateur (Google, Mozilla, Microsoft ou Apple) porte le rappel d’écriture jusqu’à l’appareil où vous l’avez activé, chiffré pour que ce service ne puisse pas le lire.',
    privacyProcessorsNone:
      'Thoughty ne prend encore aucun paiement et n’imprime aucun livre : aucune entreprise de paiement ou d’impression ne reçoit quoi que ce soit.',
    privacyRetentionTitle: 'Combien de temps nous les gardons',
    privacyRetentionBody: 'Chaque type de données est gardé tant qu’il vous est utile, et pas plus :',
    privacyRetentionJournal:
      'Vos entrées, leur historique, vos fichiers, journaux et réglages : jusqu’à ce que vous les supprimiez, ou votre compte.',
    privacyRetentionBin:
      'Les entrées supprimées : 30 jours dans la corbeille, puis effacées avec leur historique, leurs fichiers, leur discussion avec l’IA, leurs commentaires et leurs j’aime. Supprimer définitivement les efface aussitôt.',
    privacyRetentionAccount:
      'Un compte supprimé : effacé sous 30 jours, avec tout ce qu’il possède ou a écrit. Les signalements que vous avez envoyés restent, sans votre nom.',
    privacyRetentionActivity:
      'L’activité du compte (connexions et changements de sécurité, avec le navigateur et le système, jamais votre adresse IP) : un an.',
    privacyRetentionSessions:
      'Une session fonctionne 7 jours après sa dernière utilisation. Vous déconnecter, ou y mettre fin dans votre profil, l’efface ; une session laissée expirer n’est gardée que sous forme d’empreinte inutilisable jusqu’à la suppression de votre compte.',
    privacyRetentionSignUp: 'Une inscription jamais terminée : 24 heures.',
    privacyRetentionLinks: 'Les liens privés et les jetons d’accès : jusqu’à leur révocation, ou jusqu’à leur expiration, après laquelle ils sont retirés la prochaine fois que vous ouvrez leur liste.',
    privacyRetentionLogs:
      'Les journaux du serveur notent l’adresse demandée, la réponse, le temps de réponse et votre numéro de compte, jamais vos entrées ni votre adresse IP. Un message de la page Contact est envoyé par e-mail et n’est pas conservé.',
    privacyRetentionBackups:
      'Les sauvegardes de la base de données, gardées pour la restaurer après un sinistre, peuvent encore contenir des données supprimées jusqu’à leur remplacement.',
    privacyAuthoritiesTitle: 'Demandes des autorités',
    privacyAuthoritiesBody:
      'Thoughty n’a pas encore publié de rapport sur les demandes des autorités publiques concernant les données de ses utilisateurs.',
  },
};
