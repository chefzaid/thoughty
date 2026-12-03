import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'search-entries',
  category: 'search-and-filters',
  title: 'Chercher dans vos entrées',
  summary: 'Retrouvez des entrées par les mots de leur titre, de leur texte ou de leurs tags, avec expressions exactes, mots exclus et OR.',
  route: '/journal',
  related: ['filters', 'saved-searches', 'meaning-search', 'tags'],
  sections: [
    {
      heading: 'Chercher par mots',
      steps: [
        'Ouvrez **Écriture** › **Journal**. La barre de recherche est au-dessus de vos entrées.',
        'Tapez un mot dans **Rechercher...**. La liste affiche les entrées trouvées au fil de la frappe, les mots trouvés surlignés en jaune.',
        'Choisissez l’ordre : **Pertinence** met les entrées les plus proches en premier, **Plus récentes** les trie par date.',
      ],
      paragraphs: [
        'La recherche porte sur les titres, les textes et les tags, dans le journal où vous êtes ou dans **Tous les journaux**.',
      ],
      screenshot: {
        id: 'journal-search',
        alt: 'La barre de recherche avec le mot jardin, la ligne d’aide en dessous, les boutons Pertinence et Plus récentes, et la première entrée trouvée avec jardin surligné en jaune.',
        caption: 'Une recherche sur un mot. La ligne d’aide s’affiche pendant la recherche.',
      },
    },
    {
      heading: 'Chercher plus précisément',
      paragraphs: [
        'La recherche comprend le français, l’anglais et l’espagnol. Elle trouve les autres formes d’un mot (`marcher` trouve aussi `marchait`), ignore les accents et complète le dernier mot tapé.',
      ],
      steps: [
        'Mettez des mots entre guillemets pour les trouver ensemble : `"vieux pont"`.',
        'Mettez un moins devant un mot pour exclure les entrées qui le contiennent : `jardin -tomates`.',
        'Écrivez `OR` entre deux mots pour trouver l’un ou l’autre : `plage OR lac`.',
      ],
    },
  ],
  tips: [
    'Combinez une recherche avec les filtres à côté, comme un tag, une humeur ou une période de votre vie.',
    'Cherchez une idée plutôt qu’un mot avec **Sens**, quand l’IA est activée.',
  ],
  limits: [
    'Les entrées de la corbeille et les capsules temporelles scellées ne sont jamais trouvées.',
    'La recherche reste rapide sur les très grands journaux. Elle porte sur vos propres entrées et sur celles des journaux partagés avec vous, chacune avec son auteur.',
  ],
};

export default article;
