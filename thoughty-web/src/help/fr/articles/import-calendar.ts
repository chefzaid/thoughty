import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-calendar',
  category: 'import-and-export',
  title: 'Importer votre agenda',
  summary: 'Voyez les événements de chaque jour à côté de ce que vous écrivez, pour vous rappeler ce qui s’est passé.',
  route: '/import-export?section=import',
  related: ['composer', 'calendar-view', 'import-files'],
  sections: [
    {
      heading: 'Importer un fichier d’agenda',
      steps: [
        'Exportez votre agenda en fichier `.ics` depuis Google Agenda, Apple Calendrier ou Outlook.',
        'Ouvrez **Données** › **Import/Export** et appuyez sur **Importer**.',
        'Sous **Agenda**, appuyez sur **Choisir un fichier d’agenda (.ics)**. Thoughty dit combien d’événements il a importés.',
      ],
    },
    {
      heading: 'Voir vos événements',
      paragraphs: [
        'L’éditeur liste **Dans votre agenda** les événements du jour dont vous parlez. **En parler**, à côté de l’un d’eux, ajoute une question à son sujet dans votre entrée.',
        'Le journal montre les mêmes événements sous la date de chaque jour, trois à la fois.',
      ],
    },
  ],
  tips: [
    'Réimporter le même fichier met ses événements à jour. Les événements répétés apparaissent chaque jour où ils tombent.',
    '**Retirer les événements importés** les retire tous, après confirmation. Vos entrées restent telles quelles.',
  ],
  limits: [
    'Un fichier fait jusqu’à 5 Mo, et vous pouvez garder jusqu’à 10 000 événements.',
    'Les événements qui se répètent dans la journée, ou par numéro de semaine, ne peuvent pas être lus et sont laissés de côté ; Thoughty dit combien.',
  ],
};

export default article;
