import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'filters',
  category: 'search-and-filters',
  title: 'Affiner le journal avec les filtres',
  summary: 'N’affichez que les entrées avec certains tags, à une date, avec une humeur, d’une période de votre vie ou sur quelqu’un.',
  route: '/journal',
  related: ['search-entries', 'saved-searches', 'life-eras', 'tags'],
  sections: [
    {
      heading: 'Les filtres',
      paragraphs: [
        'Les filtres sont sous la barre de recherche, dans **Écriture** › **Journal**. Ils se combinent tous entre eux, avec la recherche et avec le journal où vous êtes.',
      ],
      steps: [
        '**Filtrer par tags...** : choisissez un ou plusieurs de vos tags.',
        '**Filtrer par date** : choisissez un jour. Le calendrier ne propose que les jours qui ont des entrées.',
        'Le bouton de visibilité passe par **Tous**, **Public**, **Privé** et **Personnes choisies**.',
        'Le bouton d’archives passe par **Actives** (par défaut, sans les entrées archivées), **Archivée** et **Tous**.',
        '**Favoris** : seulement les entrées marquées d’une étoile.',
        '**Filtrer par humeur** : **Avec une humeur**, **Sans humeur**, **Bonne ou très bonne**, **Basse ou très basse**, ou une humeur précise.',
        '**Période de vie** : les entrées d’une période de votre vie. Le menu apparaît dès que vous avez nommé des périodes dans **Profil**.',
        '**Personne** : les entrées qui mentionnent quelqu’un. Le menu apparaît dès que vos entrées mentionnent des personnes avec `@`.',
      ],
      screenshot: {
        id: 'journal-filters',
        alt: 'La barre de filtres avec le tag balades, l’humeur Bonne ou très bonne et la période Les années jardin choisis, à côté de Favoris, Actives, du menu Personne et de Réinitialiser.',
        caption: 'Trois filtres à la fois : un tag, une humeur et une période de vie.',
      },
    },
    {
      heading: 'Tout effacer',
      paragraphs: [
        '**Réinitialiser** efface d’un coup la recherche et tous les filtres, et réaffiche vos entrées actives.',
      ],
    },
  ],
  tips: [
    'La roue dentée à côté de **Période de vie** ouvre vos périodes dans **Profil**, et le bouton à côté de **Personne** ouvre **Personnes**.',
    'Pour revenir souvent à une combinaison, gardez-la avec **Recherches enregistrées**.',
    '**Entrée au hasard** et **Lire** piochent parmi les entrées que les filtres affichent.',
  ],
  limits: [
    'Les filtres affichent les entrées du journal où vous êtes. Choisissez **Tous les journaux** pour filtrer dans tous.',
  ],
};

export default article;
