import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'memoir',
  category: 'books-and-memoir',
  title: 'Écrire vos mémoires, une question par semaine',
  summary: 'Répondez chaque semaine à une question sur votre vie, chapitre par chapitre, et faites un livre de vos réponses.',
  route: '/memoir',
  related: ['memoir-answers', 'simple-memoir', 'book-sources', 'life-eras'],
  sections: [
    {
      heading: 'Commencer vos mémoires',
      steps: [
        'Ouvrez **Écriture** › **Mémoires**.',
        'Sous **Où ranger vos réponses ?**, choisissez **Un nouveau journal privé** et donnez-lui un **Nom du journal**, ou choisissez un de vos journaux.',
        'Choisissez le jour de la semaine sous **Nouvelle question chaque**, et si vous voulez la recevoir par e-mail (**M’envoyer la question de chaque semaine par e-mail**).',
        'Sous **Thèmes à ajouter**, cochez les thèmes qui appartiennent à votre vie, comme être parent ou la migration. Aucun n’est coché par défaut.',
        'Appuyez sur **Commencer mes mémoires**.',
      ],
    },
    {
      heading: 'La question de la semaine',
      paragraphs: [
        'Chaque semaine, une nouvelle question arrive à 9 h dans votre fuseau horaire, le jour choisi. Elle attend sur la page Mémoires, et par e-mail si vous l’avez demandé.',
      ],
      steps: [
        '**Répondre** ouvre le formulaire de réponse sous la question.',
        '**Pas cette semaine** met la question de côté : elle revient dans quatre semaines, et la suivante est proposée tout de suite.',
        '**Passer cette question** passe à la suite : elle ne revient qu’après toutes les autres.',
      ],
      screenshot: {
        id: 'memoir-week',
        alt: 'La question de la semaine, dans le chapitre Enfance : à quoi ressemblait la maison de votre enfance, avec le jour de la prochaine question et les boutons Répondre, Pas cette semaine et Passer cette question.',
        caption: 'La question de la semaine, et ce que vous pouvez en faire.',
      },
    },
    {
      heading: 'N’importe quelle question, à tout moment',
      paragraphs: [
        '**Toutes les questions** liste chaque question par chapitre de vie : l’enfance, la jeunesse, la famille, l’amour et l’amitié, le travail, les lieux et les leçons, plus les thèmes ajoutés. Répondez à n’importe laquelle, dans l’ordre que vous voulez.',
        '**Votre progression** compte les questions répondues, les mots, une estimation des pages du livre et les chapitres commencés. **Faire de mes mémoires un livre** ouvre le convertisseur de livres sur vos mémoires.',
      ],
    },
  ],
  tips: [
    'Les réponses sont des entrées privées dans le journal de vos mémoires, taguées par chapitre : elles apparaissent dans votre journal comme toute entrée.',
    'Sous **Réglages des mémoires**, changez le jour, l’e-mail ou les thèmes, **Mettre les questions en pause**, ou **Arrêter les mémoires**. Arrêter garde toutes les réponses.',
  ],
  limits: [
    'L’e-mail de la semaine ne part que vers une adresse confirmée.',
    'Retirer un thème retire ses questions de la liste ; les réponses déjà écrites restent dans le journal de vos mémoires.',
  ],
};

export default article;
