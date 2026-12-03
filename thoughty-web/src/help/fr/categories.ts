import type { HelpCategory, HelpCategoryId } from '../types.ts';

/** Each topic's title, line and page text, in French. */
const categories: Record<HelpCategoryId, HelpCategory> = {
  'getting-started': {
    title: 'Premiers pas',
    summary: 'Créez votre compte, repérez-vous et écrivez votre première entrée.',
    intro: [
      'Thoughty est un journal privé. Tout ce que vous écrivez reste privé, sauf si vous choisissez de le partager.',
      'Ces articles vous mènent de l’inscription à votre première entrée enregistrée.',
    ],
  },
  writing: {
    title: 'Écrire et le journal',
    summary: 'L’éditeur et ses modèles, les notes rapides, Markdown et les tâches, les fichiers, les lieux, les liens entre entrées, la modification et la corbeille.',
    intro: [
      'Vous écrivez dans l’éditeur en haut de **Écriture** › **Journal**, et vos entrées sont listées en dessous, les plus récentes d’abord.',
      'Chaque entrée a une date, un texte et au moins un tag, et peut avoir un titre, une heure, une humeur, des ressentis et des fichiers.',
      'Les boutons de chaque entrée la mettent en favori, l’épinglent, l’archivent ou la lisent à voix haute, et **Sélectionner** au-dessus de la liste agit sur plusieurs entrées à la fois.',
    ],
  },
  'diaries-and-tags': {
    title: 'Journaux et tags',
    summary: 'Des journaux séparés pour chaque partie de votre vie, et des tags pour tout retrouver.',
    intro: [
      'Les journaux séparent différents fils d’écriture, comme le personnel, les voyages ou le travail. Les tags disent de quoi parle une entrée, dans tous vos journaux.',
      'Vous gérez les deux sous **Données** : **Gérer les journaux** et **Tags**.',
    ],
  },
  'search-and-filters': {
    title: 'Recherche et filtres',
    summary: 'Retrouvez n’importe quelle entrée par ses mots, ses tags, sa date, son humeur, des personnes ou une période de votre vie.',
    intro: [
      'La barre au-dessus de la liste du journal cherche dans vos titres, vos textes et vos tags. Elle ignore les accents et trouve les autres formes d’un mot. Utilisez `"expressions exactes"`, `-mot` pour exclure un mot, et `OR`.',
      'Les filtres à côté (tags, date, humeur, favoris, entrées archivées, périodes de vie et personnes) se combinent tous. **Recherches enregistrées** garde une combinaison sous un nom, et **Liste** / **Calendrier** affiche le résultat en liste ou en grille du mois.',
      '**Sens** trouve des entrées par idée plutôt que par mot, avec l’IA.',
    ],
  },
  'highlights-and-memories': {
    title: 'Moments forts et souvenirs',
    summary: 'Redécouvrez d’anciennes entrées : ce jour-là, une entrée au hasard, les capsules temporelles et les rappels de relecture.',
    intro: [
      '**Moments forts** dans les outils du journal rassemble ce qui mérite d’être relu aujourd’hui : les capsules temporelles qui viennent de s’ouvrir, les anniversaires, les entrées que vous avez demandé à relire, les entrées de ce jour les années passées et une entrée au hasard.',
      '**Lire** ouvre les entrées affichées par le journal dans une liseuse calme, comme un livre.',
      'Certains peuvent aussi arriver par e-mail, si vous les activez dans **Profil** : ce jour-là, un récapitulatif mensuel, le bilan de l’année et un rappel d’écriture.',
    ],
  },
  'stats-and-moods': {
    title: 'Statistiques et humeurs',
    summary: 'Votre écriture en chiffres, vos humeurs au fil du temps et votre bilan de l’année.',
    intro: [
      '**Analyses** › **Statistiques** montre combien et quand vous écrivez, vos séries et vos records, les tags utilisés, vos mots les plus fréquents et vos humeurs au fil du temps. Les humeurs viennent de ce que vous notez sur vos entrées, sans IA.',
      '**Analyses** › **Bilan de l’année** compare une année d’écriture à la précédente.',
      '**Analyses** › **Suivi de vie**, une fois activé dans **Profil** › **Apparence**, suit les domaines de votre vie avec vos propres notes et chiffres.',
      'Le mode calme (**Profil** › **Apparence**) masque les chiffres qui mesurent combien vous écrivez.',
    ],
  },
  ai: {
    title: 'Fonctions d’IA',
    summary: 'L’aide facultative de l’IA, votre propre clé ou modèle, et comment tenir un journal à l’écart.',
    intro: [
      'Chaque fonction d’IA est facultative, et la plupart ne s’exécutent que si vous les demandez : suggestions de tags, reformulation, résumés, discussion sur une entrée, recherche par sens, doublons, analyses et aide pour les livres.',
      'Dans **Profil** › **Configuration IA**, vous pouvez ajouter votre propre clé et choisir les modèles. Chaque journal a son propre choix **IA** dans **Gérer les journaux** : **Activée**, **Désactivée**, **Demander à chaque fois** ou **Mon propre modèle uniquement**, qui envoie l’IA du journal à un serveur de modèle que vous faites tourner, et transcrit ses enregistrements sur votre appareil.',
      'Le serveur peut désactiver l’IA pour tout le monde. La dictée et les cartes de questions n’ont pas besoin d’IA.',
    ],
  },
  'books-and-memoir': {
    title: 'Livres et mémoires',
    summary: 'Répondez à une question par semaine sur votre vie, et faites un livre de vos entrées.',
    intro: [
      '**Écriture** › **Mémoires** pose une question par semaine sur votre vie, chapitre par chapitre. Vous pouvez répondre par écrit ou à voix haute.',
      'Le convertisseur de livres, dans **Données** › **Import/Export**, transforme un journal, une recherche enregistrée ou des entrées choisies en livre : PDF, EPUB, HTML ou Markdown, avec chapitres, couverture et prose d’IA facultative.',
    ],
  },
  'import-and-export': {
    title: 'Import et export',
    summary: 'Importez des entrées depuis des fichiers et d’autres applications, exportez-les, et synchronisez avec le cloud.',
    intro: [
      '**Données** › **Import/Export** exporte vos entrées en TXT, JSON, Markdown, CSV, PDF, EPUB, HTML ou en dossier Markdown, et importe des fichiers TXT, JSON et Markdown.',
      'Il importe aussi depuis Day One, Journey, les notes quotidiennes d’Obsidian et de Logseq et Google Keep, importe un agenda, garde vos notes sur un livre que vous lisez, et peut synchroniser avec Google Drive, OneDrive ou Dropbox selon un calendrier.',
      '**Profil** propose de télécharger toutes vos données.',
    ],
  },
  'sharing-and-social': {
    title: 'Partage, fil et social',
    summary: 'Les entrées publiques, le fil, les abonnés, les commentaires et les liens privés.',
    intro: [
      'Une entrée est privée tant que vous ne la rendez pas **Public** ou ne la partagez pas avec des **Personnes choisies**. Les entrées publiques apparaissent dans **Social** › **Fil public**, où d’autres peuvent les aimer et les commenter.',
      '**Plus d\'actions** sur une entrée propose aussi un lien privé pour une personne, et une image de l’entrée à publier ailleurs.',
      'Le serveur peut mettre le partage en pause. Les entrées déjà publiques restent alors publiques.',
    ],
  },
  messages: {
    title: 'Messages',
    summary: 'Écrivez en privé aux personnes que vous suivez et qui vous suivent.',
    intro: [
      '**Social** › **Messages** contient vos conversations, à deux ou en groupe, avec les personnes que vous suivez et qui vous suivent.',
      'Dans **Profil**, vous pouvez aussi accepter les demandes de message de personnes que vous ne suivez pas.',
    ],
  },
  'privacy-and-account': {
    title: 'Confidentialité, sécurité et compte',
    summary: 'Votre profil, votre mot de passe, la double authentification, le code de verrouillage, le flou et la suppression du compte.',
    intro: [
      'Vos réglages sont dans **Profil** : votre nom et votre photo, l’apparence et la langue, le mot de passe, les codes de double authentification par e-mail, les sessions actives, l’activité du compte, les jetons d’accès, le téléchargement de vos données et la suppression du compte.',
      'Pour la discrétion : **Flouter le texte des entrées** masque le texte des entrées à l’écran, et un code peut verrouiller un journal ou une entrée.',
    ],
  },
  'notifications-and-emails': {
    title: 'Notifications et e-mails',
    summary: 'La cloche du menu, et les e-mails que vous pouvez choisir de recevoir.',
    intro: [
      'La cloche du menu vous signale les commentaires, les mentions J’aime, les nouveaux abonnés et les demandes d’abonnement, les messages non lus et les décisions de modération sur vos entrées.',
      'Chaque e-mail en dehors de ceux de votre compte est désactivé tant que vous ne l’activez pas dans **Profil** : ce jour-là, un récapitulatif mensuel, le bilan de l’année, un rappel d’écriture et la question hebdomadaire des mémoires. Chacun a un lien pour l’arrêter.',
    ],
  },
  moderation: {
    title: 'Modération et signalement',
    summary: 'Signaler une entrée du fil, et ce qui se passe ensuite.',
    intro: [
      'Dans le fil, le menu à côté du nom d’une autre personne permet de signaler une entrée. Un administrateur examine chaque signalement et décide de la suite.',
      'Si une décision vous concerne, la cloche vous prévient, avec un moyen de faire appel.',
    ],
  },
  troubleshooting: {
    title: 'Dépannage et questions',
    summary: 'Écrire hors ligne, une fonction absente, des e-mails qui n’arrivent pas, et d’autres questions fréquentes.',
    intro: [
      'Thoughty continue de marcher sans connexion une fois ouvert en ligne : votre brouillon reste sur l’appareil et est enregistré dès que Thoughty est de nouveau joignable.',
      'Si une fonction attendue manque, elle est peut-être désactivée sur votre serveur, ou pour le journal où vous êtes. Si un e-mail n’arrive pas, regardez dans les indésirables et vérifiez que votre adresse est confirmée.',
    ],
  },
};

export default categories;
