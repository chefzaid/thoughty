import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'find-duplicates',
  category: 'ai',
  title: 'Trouver les doublons et ranger vos tags avec l’IA',
  summary: 'Laissez l’IA repérer les entrées qui disent la même chose, et proposer un ensemble de tags plus court pour votre journal. Vous décidez de chaque changement.',
  route: '/journal',
  related: ['tags', 'auto-tag', 'import-problems', 'recycle-bin', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Trouver les entrées en double',
      steps: [
        'Dans **Écriture** › **Journal**, choisissez un journal ou **Tous les journaux**, puis appuyez sur **Rechercher les doublons** dans les outils du journal.',
        'L’IA compare vos 40 entrées les plus récentes et liste les paires qui reprennent le même sujet et la même conclusion, chacune avec son degré de confiance et la raison.',
        'Appuyez sur **Ouvrir l’entrée** pour en lire une dans le journal, ou sur **Supprimer l’entrée en double** pour l’envoyer à la corbeille, avec **Annuler** pendant 10 secondes.',
      ],
      screenshot: {
        id: 'duplicates-dialog',
        alt: 'La fenêtre Entrées similaires : 6 entrées analysées sur 6, une paire à 91 % de confiance avec la raison, le même voyage sur la côte, puis les deux entrées du 12 et du 6 mai, chacune avec ses boutons pour l’ouvrir et la supprimer.',
        caption: 'Un doublon probable, avec la raison que donne l’IA.',
      },
      paragraphs: [
        'Seules les correspondances dont l’IA est sûre sont listées. Quand il n’y en a pas, elle indique **Aucun doublon suffisamment fiable n’a été trouvé.**',
      ],
    },
    {
      heading: 'Ranger vos tags',
      steps: [
        'Ouvrez **Données** › **Tags** et appuyez sur **Organiser les tags du journal**.',
        'L’IA lit vos 300 entrées les plus récentes et propose jusqu’à 12 tags, jusqu’à trois par entrée, sous **Tags proposés**.',
        'Choisissez le **Mode de mise à jour des tags** : **Remplacer les tags** remplace les tags de chaque entrée par ceux suggérés, **Ajouter des tags** garde ses tags et les y ajoute.',
        'Pour chaque entrée, comparez ses **Tags actuels** et les **Tags suggérés**, cochez les entrées à changer (ou **Tout sélectionner**), puis appuyez sur **Appliquer les changements sélectionnés**.',
      ],
      paragraphs: [
        'Rien ne change avant que vous appliquiez, et seulement sur les entrées cochées.',
      ],
    },
  ],
  tips: [
    'Choisissez d’abord un journal pour ne comparer que ses entrées : avec **Tous les journaux**, ce sont les 40 plus récentes de tous vos journaux.',
    'Mieux vaut écarter les doublons d’un import dès le départ : gardez **Ignorer les entrées en double** coché dans l’aperçu de l’import.',
  ],
  limits: [
    'Les deux utilisent l’IA, et ne s’affichent donc que si l’IA est activée. Les journaux dont l’**IA** est **Désactivée**, **Demander à chaque fois** ou **Mon propre modèle uniquement** sont laissés de côté.',
    'Supprimer un doublon est une suppression comme une autre : l’entrée attend 30 jours dans la corbeille.',
  ],
};

export default article;
