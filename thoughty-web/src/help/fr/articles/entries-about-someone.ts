import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entries-about-someone',
  category: 'search-and-filters',
  title: 'Retrouver les entrées sur quelqu’un',
  summary: 'Mentionnez des personnes avec @ et leur nom, puis voyez toutes les entrées sur elles au même endroit.',
  route: '/people',
  related: ['filters', 'highlights', 'search-entries', 'book-sources'],
  sections: [
    {
      heading: 'Mentionner quelqu’un',
      steps: [
        'Dans une entrée, tapez `@` et le début d’un nom. Thoughty liste les personnes que vous mentionnez déjà, les plus mentionnées en premier.',
        'Choisissez-en une avec les flèches et `Entrée`, ou continuez à taper un nouveau nom, comme `@Marie`.',
        'Enregistrez l’entrée. Toute nouvelle personne mentionnée est ajoutée à vos personnes.',
      ],
    },
    {
      heading: 'Voir toutes les entrées sur elle',
      steps: [
        'Dans le journal, cliquez sur une mention pour ouvrir la vue de la personne : toutes les entrées qui la mentionnent, dans tous vos journaux.',
        'Ou choisissez-la dans le menu **Personne** des filtres, pour la combiner avec un tag, une humeur ou une date.',
        '**Afficher toutes les entrées** vous ramène à tout votre journal.',
      ],
      paragraphs: [
        '**Social** › **Personnes** liste tous ceux que vous mentionnez, combien d’entrées les mentionnent et quand vous l’avez fait pour la dernière fois. Vous pouvez y changer leur nom, garder des notes, ajouter leur anniversaire et voir mois par mois combien vous les mentionnez.',
      ],
    },
  ],
  tips: [
    '`@marie` et `@Marie` sont la même personne.',
    'Écrivez `\\@nom` pour garder un @ en simple texte.',
  ],
  limits: [
    'Les personnes sont vos notes privées. Elles ne sont jamais liées au compte de quelqu’un, et dans le fil public une mention n’est que du texte.',
    'Vous pouvez avoir jusqu’à 1 000 personnes.',
  ],
};

export default article;
