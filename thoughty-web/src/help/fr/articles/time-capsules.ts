import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'time-capsules',
  category: 'highlights-and-memories',
  title: 'Écrire à votre moi futur avec une capsule temporelle',
  summary: 'Scellez une entrée jusqu’au jour de votre choix. Elle reste cachée, même pour vous, jusqu’à son ouverture.',
  route: '/journal',
  related: ['highlights', 'composer', 'reread-reminders'],
  sections: [
    {
      heading: 'Sceller une entrée',
      steps: [
        'Écrivez une nouvelle entrée dans l’éditeur, avec son texte et un tag.',
        'Cochez **Sceller comme capsule temporelle** sous le texte.',
        'Choisissez le jour où elle **S’ouvre le**, dans un an sauf si vous le changez, et l’heure (**À l’heure**).',
        'Appuyez sur **Enregistrer**.',
      ],
      screenshot: {
        id: 'time-capsule-composer',
        alt: 'La case Sceller comme capsule temporelle cochée, avec S’ouvre le réglé à dans un an, À l’heure réglé sur 09:00, et la note disant que l’entrée reste cachée et privée jusque-là.',
        caption: 'Une entrée scellée pour un an. Elle s’ouvre à 9 h dans votre fuseau horaire.',
      },
    },
    {
      heading: 'Tant qu’elle est scellée',
      paragraphs: [
        'Votre journal montre une carte avec le jour et l’heure d’ouverture. Son titre, son texte, ses tags, son humeur et ses fichiers restent cachés, même pour vous, et la recherche, les filtres, les moments forts et les livres la laissent de côté.',
      ],
      screenshot: {
        id: 'time-capsule-sealed-card',
        alt: 'Une capsule temporelle scellée dans le journal : Capsule temporelle, Personnel, scellée jusqu’au 11 mai 2027 à 9 h, avec les boutons Ouvrir maintenant et Supprimer.',
        caption: 'Une capsule scellée ne laisse voir que son jour d’ouverture.',
      },
    },
    {
      heading: 'À son ouverture',
      paragraphs: [
        'Le jour venu, à cette heure, la capsule s’ouvre et vous est envoyée une fois par e-mail. Pendant sept jours, les moments forts la montrent en premier, sous **Capsules temporelles ouvertes**, avec le jour où vous l’avez scellée.',
        'Impossible d’attendre ? **Ouvrir maintenant** sur la carte l’ouvre aussitôt, après confirmation avec **Ouvrir**. Aucun e-mail n’est alors envoyé.',
      ],
    },
  ],
  tips: [
    '**Choisir un modèle** › **Lettre à mon moi futur** commence une lettre et coche le scellement pour vous, à un an.',
  ],
  limits: [
    'Le jour peut aller de demain à dans 50 ans.',
    'Une capsule reste privée et ne peut pas être modifiée tant qu’elle est scellée.',
    'Une capsule dans la corbeille reste scellée, et s’ouvre une fois restaurée.',
  ],
};

export default article;
