import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'first-entry',
  category: 'getting-started',
  title: 'Écrire votre première entrée',
  summary: 'Écrivez quelques lignes dans le journal, ajoutez un tag et enregistrez.',
  route: '/journal',
  related: ['composer', 'diaries', 'tags', 'templates'],
  sections: [
    {
      heading: 'Écrire et enregistrer',
      steps: [
        'Ouvrez **Écriture** › **Journal**. La zone d’écriture, l’éditeur, est en haut de la page.',
        'Cliquez dans **Qu\'avez-vous à l\'esprit ?** et écrivez.',
        'Dans le champ **tags...**, tapez un mot qui dit de quoi parle l’entrée et appuyez sur `Entrée`.',
        'Appuyez sur **Enregistrer**.',
      ],
      paragraphs: [
        'Votre entrée apparaît dans la liste en dessous, à la date du jour.',
      ],
      screenshot: {
        id: 'first-entry-composer',
        alt: 'L’éditeur avec une courte entrée sur une promenade, le titre Balade du soir, le tag balades et le bouton Enregistrer.',
        caption: 'Une première entrée, prête à être enregistrée.',
      },
    },
    {
      heading: 'Ce qui est rempli pour vous',
      paragraphs: [
        'La date est celle du jour. Changez-la dans le champ de date pour écrire sur un autre jour.',
        'L’entrée va dans le journal choisi dans les onglets au-dessus de l’éditeur. Avec **Tous les journaux**, elle va dans votre journal par défaut.',
        'Une nouvelle entrée est privée : vous seul pouvez la lire, sauf si la visibilité par défaut du journal en décide autrement.',
      ],
    },
    {
      heading: 'Ajouter plus si vous voulez',
      paragraphs: [
        'Tout ceci est facultatif : un **Titre (facultatif)**, une heure, une humeur de **Très basse** à **Très bonne**, et quelques ressentis. L’article sur l’éditeur explique chacun.',
      ],
    },
  ],
  tips: [
    'Appuyez sur `Ctrl+N` dans le journal pour commencer une nouvelle entrée.',
    'Ce que vous tapez est gardé comme brouillon pendant que vous écrivez : vous pouvez fermer la page et reprendre plus tard.',
  ],
  limits: [
    'Une entrée a besoin d’au moins un tag, sauf si le tag automatique est activé (**Profil** › **Configuration IA** › **Limite de tags automatiques** au-dessus de 0).',
  ],
};

export default article;
