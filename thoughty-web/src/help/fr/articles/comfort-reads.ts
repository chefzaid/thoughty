import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'comfort-reads',
  category: 'highlights-and-memories',
  title: 'Des relectures douces les jours difficiles',
  summary: 'Après une humeur très basse, Thoughty peut vous proposer de relire quelques-unes de vos pages favorites ou de gratitude.',
  route: '/journal',
  related: ['moods', 'read-like-a-book', 'highlights'],
  sections: [
    {
      heading: 'Ce que vous voyez',
      paragraphs: [
        'Quand vous enregistrez une entrée depuis l’éditeur avec l’humeur **Très basse**, une carte calme peut apparaître sous l’éditeur : **Quelques pages qui vous sont chères**. Elle propose jusqu’à trois entrées marquées en favori ou avec le tag `gratitude`, tirées au hasard : les vôtres, et celles des journaux partagés avec vous, qui montrent leur auteur.',
      ],
      steps: [
        'Cliquez sur l’une d’elles pour la lire dans la liseuse. **Suivante** passe aux autres entrées proposées.',
        'Ou appuyez sur **Pas maintenant** pour ranger la carte.',
      ],
      screenshot: {
        id: 'comfort-reads-card',
        alt: 'La carte Quelques pages qui vous sont chères, avec trois anciennes entrées à relire, chacune avec sa date, son titre et ses premiers mots, et un bouton Pas maintenant.',
        caption: 'Trois de vos propres pages, proposées après une journée difficile.',
      },
    },
    {
      heading: 'La désactiver',
      steps: [
        'Ouvrez **Profil** › **Apparence**.',
        'Désactivez **Relectures douces les jours difficiles**.',
        'Appuyez sur **Enregistrer**.',
      ],
    },
  ],
  tips: [
    'La carte ne propose jamais l’entrée que vous venez d’écrire, une capsule temporelle scellée ou une entrée de la corbeille.',
  ],
  limits: [
    'Elle est proposée au plus une fois par jour sur chaque navigateur, et seulement si vous avez des entrées favorites ou de gratitude.',
    'Elle ne donne aucun conseil. Si vous traversez un moment difficile, la page **Nous contacter** liste des lignes d’écoute sous **En cas de crise**.',
  ],
};

export default article;
