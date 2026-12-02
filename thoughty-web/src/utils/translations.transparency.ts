import type { Language } from './translations';

/**
 * The transparency part of the Privacy Policy: what stays on the device, where data is hosted, who receives what and
 * how long each kind of data is kept. Facts from the code and the infrastructure only, said plainly.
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
  | 'privacyRetentionBackups';

export const transparencyTranslations: Record<Language, Record<TransparencyTranslationKey, string>> = {
  en: {
    privacyDeviceTitle: 'Cookies and your device',
    privacyDeviceBody:
      'Thoughty sets one cookie, to keep you signed in for up to 7 days. Your browser also keeps your theme and language, the entry you are writing until it is saved, and what lets the app open offline. There are no advertising or tracking cookies and no outside analytics.',
    privacyHostingTitle: 'Where your data is hosted',
    privacyHostingBody:
      'Your data is stored in Thoughty’s database, on a server cluster in the European Union. The files you attach and the database backups are kept in the European Union too.',
    privacyProcessorsTitle: 'Who receives your data',
    privacyProcessorsBody: 'Only these services receive any of your data, each only for the feature that needs it:',
    privacyProcessorNetwork: 'Cloudflare, the network in front of Thoughty, carries every request between your browser and Thoughty.',
    privacyProcessorAi:
      'OpenRouter, and the maker of the AI model it passes the request to (OpenAI for the default models), receive the text an AI feature needs, only when you use one. A diary can keep its entries away from AI, or send them only to your own model.',
    privacyProcessorEmail:
      'Our email delivery provider sends Thoughty’s emails: those about your account, Contact page messages, and the emails you turn on, some of which quote your entries.',
    privacyProcessorFiles: 'The file store holds the pictures, recordings, videos and documents you attach.',
    privacyProcessorGoogle: 'Google, if you sign in with Google, confirms who you are and gives Thoughty your name and email address.',
    privacyProcessorCloud: 'Google Drive, OneDrive or Dropbox receive the exports you choose to sync there, once you connect one.',
    privacyProcessorPush:
      'Your browser’s push service (Google, Mozilla, Microsoft or Apple) carries the writing reminder to a device where you turned it on, encrypted so that it cannot read it.',
    privacyRetentionTitle: 'How long we keep it',
    privacyRetentionBody: 'Each kind of data is kept only as long as this:',
    privacyRetentionJournal: 'Your entries, their history, files, diaries and settings: until you delete them or your account.',
    privacyRetentionBin:
      'Deleted entries: 30 days in the recycle bin, then erased with everything attached to them. Deleting forever erases them at once.',
    privacyRetentionAccount: 'A deleted account: erased within 30 days, with everything it owns or wrote. Reports you sent stay, without your name.',
    privacyRetentionActivity: 'Account activity (sign-ins and security changes, never your IP address): one year.',
    privacyRetentionSessions:
      'A session works for 7 days after you last used it. Signing out, or ending it in your profile, erases it at once; one left to expire is erased within the hour.',
    privacyRetentionSignUp: 'A sign-up that was never finished: 24 hours.',
    privacyRetentionLinks: 'Private share links and access tokens: until you revoke them or they expire (expired ones are removed the next time you open their list).',
    privacyRetentionLogs:
      'Server logs (the address asked for, the answer, the time taken and your account number, never your entries or your IP address): a limited time. A Contact page message is emailed and not kept.',
    privacyRetentionBackups: 'Database backups: 35 days. Data you delete can remain in a backup for up to 35 days before it is gone.',
  },
  fr: {
    privacyDeviceTitle: 'Cookies et votre appareil',
    privacyDeviceBody:
      'Thoughty dépose un seul cookie, pour vous garder connecté jusqu’à 7 jours. Votre navigateur garde aussi votre thème et votre langue, l’entrée que vous écrivez tant qu’elle n’est pas enregistrée, et ce qui permet d’ouvrir l’application hors connexion. Il n’y a ni cookie publicitaire ou de suivi, ni mesure d’audience extérieure.',
    privacyHostingTitle: 'Où vos données sont hébergées',
    privacyHostingBody:
      'Vos données sont stockées dans la base de données de Thoughty, sur un cluster de serveurs dans l’Union européenne. Les fichiers que vous joignez et les sauvegardes de la base de données sont aussi gardés dans l’Union européenne.',
    privacyProcessorsTitle: 'Qui reçoit vos données',
    privacyProcessorsBody: 'Seuls ces services reçoivent une partie de vos données, chacun pour la seule fonction qui en a besoin :',
    privacyProcessorNetwork:
      'Cloudflare, le réseau placé devant Thoughty, transporte chaque requête entre votre navigateur et Thoughty.',
    privacyProcessorAi:
      'OpenRouter, et l’éditeur du modèle d’IA auquel il transmet la demande (OpenAI pour les modèles par défaut), reçoivent le texte dont une fonction d’IA a besoin, seulement quand vous en utilisez une. Un journal peut tenir ses entrées à l’écart de l’IA, ou ne les envoyer qu’à votre propre modèle.',
    privacyProcessorEmail:
      'Notre prestataire d’envoi d’e-mails envoie les e-mails de Thoughty : ceux qui concernent votre compte, les messages de la page Contact, et les e-mails que vous activez, dont certains citent vos entrées.',
    privacyProcessorFiles: 'Le stockage de fichiers garde les photos, enregistrements, vidéos et documents que vous joignez.',
    privacyProcessorGoogle: 'Google, si vous vous connectez avec Google, confirme votre identité et donne à Thoughty votre nom et votre adresse e-mail.',
    privacyProcessorCloud:
      'Google Drive, OneDrive ou Dropbox reçoivent les exports que vous choisissez d’y synchroniser, une fois l’un d’eux connecté.',
    privacyProcessorPush:
      'Le service de notifications de votre navigateur (Google, Mozilla, Microsoft ou Apple) porte le rappel d’écriture jusqu’à l’appareil où vous l’avez activé, chiffré pour qu’il ne puisse pas le lire.',
    privacyRetentionTitle: 'Combien de temps nous les gardons',
    privacyRetentionBody: 'Chaque type de données n’est gardé que ce temps-là :',
    privacyRetentionJournal: 'Vos entrées, leur historique, vos fichiers, journaux et réglages : jusqu’à ce que vous les supprimiez, ou votre compte.',
    privacyRetentionBin:
      'Les entrées supprimées : 30 jours dans la corbeille, puis effacées avec tout ce qui y est rattaché. Supprimer définitivement les efface aussitôt.',
    privacyRetentionAccount:
      'Un compte supprimé : effacé sous 30 jours, avec tout ce qu’il possède ou a écrit. Les signalements que vous avez envoyés restent, sans votre nom.',
    privacyRetentionActivity: 'L’activité du compte (connexions et changements de sécurité, jamais votre adresse IP) : un an.',
    privacyRetentionSessions:
      'Une session fonctionne 7 jours après sa dernière utilisation. Vous déconnecter, ou y mettre fin dans votre profil, l’efface aussitôt ; une session laissée expirer est effacée dans l’heure.',
    privacyRetentionSignUp: 'Une inscription jamais terminée : 24 heures.',
    privacyRetentionLinks: 'Les liens privés et les jetons d’accès : jusqu’à leur révocation ou leur expiration (ceux qui ont expiré sont retirés la prochaine fois que vous ouvrez leur liste).',
    privacyRetentionLogs:
      'Les journaux du serveur (l’adresse demandée, la réponse, le temps de réponse et votre numéro de compte, jamais vos entrées ni votre adresse IP) : un temps limité. Un message de la page Contact est envoyé par e-mail et n’est pas conservé.',
    privacyRetentionBackups:
      'Les sauvegardes de la base de données : 35 jours. Une donnée que vous supprimez peut rester jusqu’à 35 jours dans une sauvegarde avant de disparaître.',
  },
  es: {
    privacyDeviceTitle: 'Cookies y tu dispositivo',
    privacyDeviceBody:
      'Thoughty usa una sola cookie, para mantener tu sesión iniciada hasta 7 días. Tu navegador también guarda tu tema y tu idioma, la entrada que estás escribiendo hasta que se guarda, y lo que permite que la aplicación se abra sin conexión. No hay cookies de publicidad ni de seguimiento, ni analítica externa.',
    privacyHostingTitle: 'Dónde se alojan tus datos',
    privacyHostingBody:
      'Tus datos se guardan en la base de datos de Thoughty, en un clúster de servidores de la Unión Europea. Los archivos que adjuntas y las copias de seguridad de la base de datos también se guardan en la Unión Europea.',
    privacyProcessorsTitle: 'Quién recibe tus datos',
    privacyProcessorsBody:
      'Solo estos servicios reciben alguno de tus datos, cada uno solo para la función que lo necesita:',
    privacyProcessorNetwork:
      'Cloudflare, la red que está delante de Thoughty, transporta cada solicitud entre tu navegador y Thoughty.',
    privacyProcessorAi:
      'OpenRouter, y el creador del modelo de IA al que pasa la solicitud (OpenAI para los modelos predeterminados), reciben el texto que necesita una función de IA, solo cuando la usas. Un diario puede mantener sus entradas lejos de la IA, o enviarlas solo a tu propio modelo.',
    privacyProcessorEmail:
      'Nuestro proveedor de envío de correos envía los correos de Thoughty: los de tu cuenta, los mensajes de la página de Contacto y los correos que activas, algunos de los cuales citan tus entradas.',
    privacyProcessorFiles: 'El almacén de archivos guarda las imágenes, grabaciones, videos y documentos que adjuntas.',
    privacyProcessorGoogle:
      'Google, si inicias sesión con Google, confirma quién eres y le da a Thoughty tu nombre y tu dirección de correo.',
    privacyProcessorCloud:
      'Google Drive, OneDrive o Dropbox reciben las exportaciones que decides sincronizar allí, una vez que conectas uno.',
    privacyProcessorPush:
      'El servicio push de tu navegador (Google, Mozilla, Microsoft o Apple) lleva el recordatorio de escritura a un dispositivo en el que lo activaste, cifrado para que no pueda leerlo.',
    privacyRetentionTitle: 'Cuánto tiempo los guardamos',
    privacyRetentionBody: 'Cada tipo de datos se guarda solo durante este tiempo:',
    privacyRetentionJournal:
      'Tus entradas, su historial, tus archivos, tus diarios y tus ajustes: hasta que los elimines o elimines tu cuenta.',
    privacyRetentionBin:
      'Entradas eliminadas: 30 días en la papelera; después se borran con todo lo que tienen adjunto. Eliminar para siempre las borra de inmediato.',
    privacyRetentionAccount:
      'Una cuenta eliminada: se borra en un plazo de 30 días, con todo lo que posee o escribió. Los reportes que enviaste se quedan, sin tu nombre.',
    privacyRetentionActivity:
      'Actividad de la cuenta (inicios de sesión y cambios de seguridad, nunca tu dirección IP): un año.',
    privacyRetentionSessions:
      'Una sesión funciona durante 7 días después de la última vez que la usaste. Cerrar sesión, o terminarla en tu perfil, la borra de inmediato; una que se deja caducar se borra en menos de una hora.',
    privacyRetentionSignUp: 'Un registro que nunca se terminó: 24 horas.',
    privacyRetentionLinks:
      'Enlaces privados para compartir y tokens de acceso: hasta que los revoques o caduquen (los caducados se quitan la próxima vez que abres su lista).',
    privacyRetentionLogs:
      'Registros del servidor (la dirección pedida, la respuesta, el tiempo empleado y tu número de cuenta, nunca tus entradas ni tu dirección IP): un tiempo limitado. Un mensaje de la página de Contacto se envía por correo y no se guarda.',
    privacyRetentionBackups:
      'Copias de seguridad de la base de datos: 35 días. Los datos que eliminas pueden permanecer en una copia de seguridad hasta 35 días antes de desaparecer.',
  },
};
