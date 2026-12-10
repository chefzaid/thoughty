import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-logs',
  category: 'stats-and-moods',
  title: 'Tenir des carnets de voyages, de livres et du reste',
  summary: 'Tenez des carnets de voyages, de livres, de séances ou de tout autre chose, chaque élément avec ses jours, son statut, ses tags et ses champs ; affichez-les en tableau, en fiches, sur un calendrier, une frise ou en records, triez-les, cherchez-les et filtrez-les, répétez-les, et comptez-les par mois.',
  route: '/life',
  related: ['life-tracking', 'life-dashboards', 'life-timeline', 'tags'],
  sections: [
    {
      heading: 'Tenir un carnet',
      steps: [
        'Sous les scores d’un domaine, dans **Carnets**, appuyez sur **Nouveau carnet**, donnez-lui un nom, comme Voyages ou Livres, et un émoji si vous voulez, puis appuyez sur **Ajouter le carnet**.',
        'Appuyez sur **Réglages**, puis sur **Ajouter un champ** pour chaque chose que ses éléments contiennent : un texte, un nombre, un montant, une note, un oui ou non, un choix, une date ou un lien.',
        'Appuyez sur **Ajouter un élément** pour en ajouter un : son titre, son statut, le jour où il a eu lieu (et son dernier jour, s’il a duré) et ses champs.',
      ],
      screenshot: {
        id: 'life-tracking-logs',
        alt: 'Un carnet Séjours en tableau : Lisbon, Marrakesh, Florence, Montreal, Naxos et Porto, chacun avec ses dates, son statut, son pays, sa région, sa compagnie, ses dépenses et sa note, puis le lac de Côme prévu et une envie de Japon, sous les boutons Tableau, Fiches et Par mois et les menus Afficher et Regrouper par.',
        caption: 'Un carnet de voyages, avec un projet et une envie.',
      },
      paragraphs: [
        'Un élément passe d’**Envie** à **Prévu**, **En cours** et **Fait**, ou est **Abandonné**. N’affichez que vos envies sous **Afficher**, et regroupez-les par un choix, comme une région, sous **Regrouper par**, pour une liste de rêves par région. Quand une envie se réalise, passez son statut à Fait et donnez-lui sa date.',
        'Affichez les éléments en **Tableau** ou en **Fiches**. Les liens s’ouvrent dans un nouvel onglet.',
        'Une fois qu’un champ est rempli par des éléments, son type ne change plus ; son nom et ses options peuvent encore changer, et renommer une option garde les éléments qui l’ont choisie.',
        'Plutôt que de partir de rien, après **Nouveau carnet**, choisissez-en un sous **Ou partez d’un carnet tout prêt** (séjours, livres, films, séances de sport, événements, rendez-vous…) et appuyez sur **Ajouter ce carnet** : il arrive avec ses champs, dans votre langue, à modifier comme vous voulez.',
        'Affichez-les sur un **Calendrier**, un mois à la fois, chaque élément sur chacun de ses jours ; appuyez sur l’un d’eux pour le modifier.',
        'Ou sur une **Frise** : une bande par année, chaque élément une barre de son premier à son dernier jour.',
        'Sous **Trier par**, rangez-les des plus récents ou des plus anciens, par titre, par statut ou par n’importe quel champ : nombres et notes du plus haut, mots de A à Z, dates du plus tôt.',
        'Tapez dans **Rechercher** pour garder les éléments dont le titre, les mots ou les choix contiennent chaque mot tapé, sans tenir compte des majuscules ni des accents.',
        'Chaque carnet s’ouvre comme vous l’avez laissé sur cet appareil : même vue, même tri, même statut et même regroupement.',
        'Sous **Seulement**, gardez les éléments qui ont une valeur d’un champ de choix ou oui ou non, comme Europe dans un champ Région.',
        'Donnez des **Tags** à un élément, les mêmes que ceux de votre journal : ils s’affichent sous son titre et **Rechercher** les trouve.',
        'Choisissez **Records** pour voir le meilleur et le dernier d’un nombre, d’un montant ou d’une note, avec leurs jours et l’écart depuis le premier : sous **Le meilleur de**, choisissez le champ, comme la charge d’un carnet de séries de musculation ou son volume (séries × répétitions × charge), et sous **Pour chaque**, un champ de mots ou de choix, comme l’exercice, ou **Tout le carnet**.',
        'Pour un élément qui revient, comme un abonnement ou une séance chaque semaine, choisissez **Chaque semaine**, **Chaque mois** ou **Chaque année** sous **Se répète**, et un dernier jour sous **Jusqu’au (facultatif)** s’il prend fin. Une copie avec les mêmes champs est ajoutée chaque jour où il tombe, jusqu’à aujourd’hui ; une copie supprimée n’est pas ajoutée de nouveau.',
      ],
    },
    {
      heading: 'Compter un carnet par mois',
      paragraphs: [
        'Appuyez sur **Par mois** pour voir combien d’éléments ont eu lieu chaque mois de chaque année, avec le total de chaque année, celui de chaque mois et sa moyenne par an. Sous **Compter**, choisissez plutôt un nombre ou un montant, comme Dépenses, pour voir leurs totaux, comme les dépenses de voyage par an.',
        'Seuls les éléments faits ou en cours comptent, au mois où ils ont commencé. Les envies, les projets et les abandons n’y sont pas.',
      ],
      screenshot: {
        id: 'life-tracking-log-matrix',
        alt: 'Le carnet Séjours par mois et par année : une ligne pour 2026, 2025 et 2024 avec le nombre de voyages de chaque mois et un total, puis les totaux de chaque mois et la moyenne par an.',
        caption: 'Les voyages comptés par mois et par année.',
      },
    },
  ],
};

export default article;
