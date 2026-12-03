import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'records-and-habits',
  category: 'stats-and-moods',
  title: 'Quand vous écrivez, vos records et vos mots',
  summary: 'Les heures et les jours où vous écrivez le plus, votre plus longue entrée et votre plus longue série, et vos mots du mois.',
  route: '/stats',
  related: ['stats-overview', 'moods', 'search-entries'],
  sections: [
    {
      heading: 'Quand vous écrivez',
      paragraphs: [
        'Dans **Analyses** › **Statistiques**, **Quand vous écrivez** montre les heures de la journée et les jours de la semaine où vous écrivez le plus, avec une phrase qui les nomme. Une entrée compte à son heure, ou à l’heure où vous l’avez enregistrée si elle n’en a pas.',
      ],
    },
    {
      heading: 'Records personnels',
      paragraphs: [
        '**Records personnels** rassemble les repères de votre journal : votre **Entrée la plus longue**, votre **Journée la plus remplie**, votre **Plus longue série** de jours d’affilée, votre **Heure la plus matinale** et votre **Heure la plus tardive**, et **Là où tout a commencé**, votre première entrée. Cliquez sur l’un d’eux pour ouvrir l’entrée ou le jour.',
      ],
      screenshot: {
        id: 'stats-records',
        alt: 'La carte Records personnels avec six tuiles : la plus longue entrée, la journée la plus remplie, la plus longue série de jours d’affilée, l’heure la plus matinale et la plus tardive, et là où tout a commencé, chacune avec un lien vers son entrée ou son jour.',
        caption: 'Chaque record renvoie à l’entrée ou au jour qui l’a établi.',
      },
    },
    {
      heading: 'Les mots que vous employez le plus',
      paragraphs: [
        '**Les mots que vous employez le plus** classe les dix mots que vous avez le plus employés ce mois-ci, sans les mots courants du français, de l’anglais et de l’espagnol. Cliquez sur un mot pour le chercher dans votre journal.',
      ],
    },
  ],
  tips: [
    'Les trois suivent le journal choisi en haut des statistiques.',
  ],
  limits: [
    'Les entrées importées sans heure sont laissées hors de **Quand vous écrivez** : elles ont été enregistrées au moment de l’import. Une note dit combien.',
    'Le mode calme garde les heures et votre première entrée, et masque les nombres.',
  ],
};

export default article;
