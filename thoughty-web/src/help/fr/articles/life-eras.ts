import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-eras',
  category: 'highlights-and-memories',
  title: 'Nommer les périodes de votre vie',
  summary: 'Nommez les périodes de votre vie, comme Les études ou Les années parisiennes, puis relisez et filtrez par période.',
  route: '/profile#life-eras',
  related: ['filters', 'read-like-a-book', 'saved-searches', 'memoir', 'life-timeline'],
  sections: [
    {
      heading: 'Ajouter une période',
      steps: [
        'Ouvrez **Profil** et allez à **Périodes de vie**.',
        'Sous **Ajouter une période de vie**, tapez un **Nom** et choisissez une **Date de début**.',
        'Choisissez une **Date de fin**, ou laissez-la vide tant que la période continue.',
        'Si vous le souhaitez, ajoutez un **Émoji**, cochez **Lui donner une couleur** et écrivez une **Note**.',
        'Appuyez sur **Ajouter la période**.',
      ],
      screenshot: {
        id: 'life-eras-profile',
        alt: 'La section Périodes de vie du profil avec trois périodes, Les études, Les années lyonnaises et Les années jardin, chacune avec ses dates et ses boutons modifier et supprimer, puis le formulaire Ajouter une période de vie.',
        caption: 'Trois périodes. La dernière continue encore.',
      },
    },
    {
      heading: 'Utiliser vos périodes',
      paragraphs: [
        'Dans le journal, le menu **Période de vie** des filtres n’affiche que les entrées d’une période, dans la liste comme dans le calendrier. Avec **Lire**, vous relisez toute une période de votre vie comme un livre.',
        'Les périodes peuvent se chevaucher : un voyage peut tenir dans les années passées dans une ville.',
      ],
    },
    {
      heading: 'Modifier ou supprimer une période',
      paragraphs: [
        'Appuyez sur le crayon à côté d’une période pour la modifier, puis sur **Enregistrer les modifications**. Appuyez sur la corbeille pour la supprimer, après confirmation. Vos entrées restent telles quelles, et les recherches enregistrées filtrées par elle affichent alors toutes les dates.',
      ],
    },
  ],
  tips: [
    'Un livre peut avoir un chapitre par période, et les réponses des mémoires peuvent être placées dans une période.',
  ],
  limits: [
    'Vous pouvez nommer jusqu’à 100 périodes.',
  ],
};

export default article;
