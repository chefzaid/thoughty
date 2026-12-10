import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'year-in-review',
  category: 'stats-and-moods',
  title: 'Votre bilan de l’année',
  summary: 'Une année d’écriture comparée à la précédente, avec vos thèmes, des moments à relire et l’humeur de votre année.',
  route: '/review',
  related: ['stats-overview', 'moods', 'on-this-day', 'email-choices'],
  sections: [
    {
      heading: 'Ouvrir votre bilan',
      steps: [
        'Ouvrez **Analyses** › **Bilan de l’année**.',
        'Choisissez l’**Année**, et les **Journaux** à inclure.',
      ],
      paragraphs: [
        'En haut : vos entrées, vos mots et vos jours d’écriture, comparés à l’année précédente quand elle a des entrées, puis votre plus longue série, vos favoris, et vos photos et fichiers.',
      ],
      screenshot: {
        id: 'year-in-review',
        alt: 'Le haut du bilan de l’année 2025 : les menus Année et Journaux, et les entrées, les mots, les jours d’écriture, la plus longue série, les favoris et les fichiers de l’année.',
        caption: 'Votre année en chiffres. Choisissez une autre année en haut.',
      },
    },
    {
      heading: 'Ce qui suit',
      steps: [
        '**Ce qui a rempli vos pages** : vos tags les plus utilisés, et les **Nouveaux cette année**.',
        '**Des moments à relire** : vos première et dernière entrées de l’année, la plus longue, et des favoris. **Lire dans le journal** en ouvre une.',
        '**Mois par mois** et **Quand vous écrivez**.',
        '**L’humeur de votre année** : tracée d’après les humeurs que vous avez notées. Sans elles, **Lire l’humeur de mon année** demande à l’IA de lire un échantillon de vos entrées.',
      ],
    },
    {
      heading: 'Le garder ou le partager',
      paragraphs: [
        'Votre bilan est privé. Sous **Partager ou garder**, **Imprimer ou enregistrer en PDF** l’imprime comme un petit livret. **Partager un résumé** vous laisse modifier un court texte et le publier dans le fil public comme une entrée, avec ou sans vos thèmes principaux.',
      ],
    },
  ],
  tips: [
    'Avec le Suivi de vie activé, une partie sur le suivi de vie de l’année suit les moments à relire : votre score de vie et celui de chaque domaine pour l’année, votre meilleur et votre plus difficile mois, et ce que vous avez fait dans chaque carnet. Le mode calme retire le nombre d’éléments de chaque carnet.',
    'Activez **Bilan de l’année par e-mail** dans **Profil** pour recevoir un résumé de votre année le 1er janvier.',
  ],
  limits: [
    'Lire l’humeur avec l’IA ne marche que si l’IA est activée, et envoie jusqu’à cinq entrées par mois, leurs 600 premiers caractères.',
    'Le partage d’un résumé n’est pas proposé tant que le partage public est en pause.',
  ],
};

export default article;
