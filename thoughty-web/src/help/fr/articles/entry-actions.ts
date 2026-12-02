import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entry-actions',
  category: 'writing',
  title: 'Mettre en favori, épingler, archiver ou écouter une entrée',
  summary: 'Les boutons de chaque entrée et son menu Plus d’actions : favoris, entrées épinglées, archives, lecture à voix haute et liens.',
  route: '/journal',
  related: ['editing-and-history', 'select-entries', 'filters', 'recycle-bin', 'reading-comfort', 'link-entries'],
  sections: [
    {
      heading: 'Les boutons d’une entrée',
      steps: [
        '**Ajouter aux favoris** (l’étoile) marque une entrée qui vous tient à cœur. Le filtre **Favoris** n’affiche alors qu’elles.',
        '**Épingler l\'entrée** (l’épingle) la garde en haut du journal, marquée **Épinglée**. **Désépingler l\'entrée** la renvoie à son jour.',
        '**Écouter** lit l’entrée à voix haute. **Lire à partir d\'ici** continue avec les entrées suivantes ; **Arrêter l\'écoute** l’arrête.',
        '**Modifier**, **Écrire une réponse**, **Discuter de cette entrée** et **Reformuler l\'entrée** sont à côté, et **Plus d\'actions** (les trois points) contient le reste.',
      ],
      paragraphs: [
        'Chaque entrée indique aussi en combien de minutes elle se lit.',
      ],
    },
    {
      heading: 'Plus d’actions',
      paragraphs: [
        'Le menu rassemble ce que vous faites moins souvent : ouvrir ou partager le lien de l’entrée, la partager en image, en privé ou avec des personnes choisies, l’imprimer, demander un rappel pour la relire, voir son historique, la résumer, partir d’elle pour une nouvelle entrée, la déplacer ou l’afficher dans d’autres journaux, l’archiver, la verrouiller par votre code ou la supprimer.',
      ],
      screenshot: {
        id: 'entry-more-actions',
        alt: 'Une entrée avec son menu Plus d’actions ouvert, qui liste Ouvrir le permalien de l’entrée, Partager l’entrée, Partager en image, Partager en privé…, Partager avec des personnes choisies, Imprimer, Me rappeler de relire…, Voir l’historique, Résumer l’entrée, Utiliser comme point de départ, Déplacer vers un journal…, Aussi dans…, Archiver l’entrée, Verrouiller par code et Supprimer.',
        caption: 'Tout ce que vous pouvez faire d’une entrée, dans un seul menu.',
      },
    },
    {
      heading: 'Archiver une entrée',
      steps: [
        'Ouvrez **Plus d\'actions** et choisissez **Archiver l\'entrée**.',
        'L’entrée quitte le journal, qui montre les entrées **Actives** sauf si vous choisissez autrement.',
        'Pour la revoir, mettez le bouton d’archives sur **Archivée** ou **Tous**, puis choisissez **Restaurer l\'entrée** dans son menu.',
      ],
      paragraphs: [
        'Archiver cache une entrée sans la supprimer : elle garde son texte, ses fichiers et son historique, et ses tâches à faire comptent toujours.',
      ],
    },
    {
      heading: 'Son lien',
      paragraphs: [
        '**Ouvrir le permalien de l\'entrée** ouvre le journal sur cette entrée, avec une adresse à mettre en favori. **Partager l\'entrée** la propose par le menu de partage de votre appareil, ou copie le lien s’il n’y en a pas. Le lien ne s’ouvre que pour vous, ou pour les membres du journal partagé où se trouve l’entrée : pour la faire lire à quelqu’un d’autre, utilisez **Partager en privé…**.',
      ],
    },
  ],
  tips: [
    'Vous choisissez combien d’entrées peuvent rester épinglées dans **Profil** › **Apparence** › **Limite des entrées épinglées** : 3 sauf si vous changez, jusqu’à 20.',
    'La voix de lecture, et le choix de lire ou non les dates, sont dans **Profil** › **Apparence**.',
    'Pour archiver ou supprimer plusieurs entrées à la fois, appuyez sur **Sélectionner** au-dessus de la liste.',
  ],
  limits: [
    'Une fois la limite atteinte, épingler une autre entrée indique « Vous avez atteint la limite d’entrées épinglées. Désépinglez-en une d’abord. »',
    'Les entrées archivées restent hors du fil public et d’un livre de votre journal.',
    'La lecture à voix haute utilise les voix de votre navigateur, qui dépendent de votre appareil et de ses langues.',
  ],
};

export default article;
