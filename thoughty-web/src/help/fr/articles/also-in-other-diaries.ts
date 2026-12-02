import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'also-in-other-diaries',
  category: 'diaries-and-tags',
  title: 'Montrer une entrée dans plusieurs journaux',
  summary: 'Gardez une même entrée dans Voyages et dans Famille, sans la copier.',
  route: '/journal',
  related: ['diaries', 'move-to-diary', 'shared-diaries'],
  sections: [
    {
      heading: 'Montrer une entrée dans d’autres journaux',
      steps: [
        'Sur l’entrée, appuyez sur **Plus d\'actions**, puis **Aussi dans…**.',
        'La fenêtre nomme le journal où l’entrée a été écrite, son journal d’origine. Cochez les autres journaux où la montrer.',
        'Appuyez sur **Enregistrer**.',
      ],
      paragraphs: [
        'L’entrée s’affiche alors dans le fil, les statistiques, l’objectif d’écriture, les livres et les exports de chacun de ces journaux, et une seule fois dans **Tous les journaux**. Elle reste une seule entrée : un texte, un historique, un ensemble de fichiers. Sa carte liste ses autres journaux sous **Aussi dans**.',
        'Son journal d’origine décide pour elle partout : qui la lit, l’IA, le verrou par code et le partage restent ceux de ce journal.',
      ],
      screenshot: {
        id: 'also-in-dialog',
        alt: 'La fenêtre Montrer aussi cette entrée dans : l’entrée a été écrite dans Voyages, avec un lien vers le fonctionnement d’une entrée dans plusieurs journaux, Jardin est coché et marqué Partagé, et une note dit que tous les membres de Jardin verront l’entrée.',
        caption: 'Cochez les journaux ; un journal partagé dit d’abord qui verra l’entrée.',
      },
    },
    {
      heading: 'En écrivant, ou pour plusieurs entrées',
      steps: [
        'Dans le compositeur, appuyez sur **Aussi dans…** avant **Enregistrer** : la nouvelle entrée est enregistrée dans le journal affiché et dans ceux que vous cochez.',
        'Pour des entrées déjà écrites, appuyez sur **Sélectionner** au-dessus du fil et cochez-les, puis **Aussi dans…** dans la barre. Choisissez un journal et appuyez sur **Ajouter à ce journal** ou **Retirer de ce journal**.',
      ],
    },
    {
      heading: 'Journaux partagés',
      paragraphs: [
        'Cocher un journal partagé dit, avant tout enregistrement, que tous ses membres verront l’entrée. Ils la lisent là, avec votre nom, mais personne d’autre que vous ne peut la changer : ils ne peuvent ni la modifier, ni la supprimer, ni l’archiver, et ne voient jamais le journal où elle a été écrite.',
        'Si vous quittez un journal partagé, vos entrées qui y étaient montrées le quittent aussi et restent dans leurs propres journaux.',
      ],
    },
    {
      heading: 'Supprimer un journal',
      paragraphs: [
        '**Supprimer le journal** compte d’abord vos entrées de ce journal, puis demande ce qu’elles deviennent, chaque choix disant combien d’entrées il touche. Seules les questions utiles sont posées.',
        'Les entrées qui ne sont que dans ce journal : les déplacer vers votre journal par défaut, ou les supprimer, vers la corbeille.',
        'Les entrées aussi dans d’autres journaux : les retirer de ce journal seulement, pour qu’elles restent dans leurs autres journaux, ou les supprimer partout, vers la corbeille.',
        'Chaque question commence sur le choix qui ne perd rien (déplacer, et retirer de ce journal seulement) : appuyer tout de suite sur **Supprimer** garde toutes les entrées. Les entrées envoyées à la corbeille reviennent dans votre journal par défaut quand vous les restaurez.',
      ],
      screenshot: {
        id: 'also-in-delete-diary',
        alt: 'La fenêtre Supprimer le journal pour Voyages : une question pour les entrées qui ne sont que dans Voyages, les déplacer vers le journal par défaut ou les supprimer, et une pour l’entrée aussi dans d’autres journaux, la retirer de Voyages seulement ou la supprimer partout ; le premier choix de chacune est sélectionné.',
        caption: 'Choisissez ce que devient chaque sorte d’entrée ; les choix sélectionnés les gardent toutes.',
      },
    },
    {
      heading: 'Exporter puis importer de nouveau',
      paragraphs: [
        'Un export cite chaque journal où se trouve une entrée. Importer n’importe quel export Thoughty (JSON, Markdown, texte, CSV ou l’archive Markdown) remet chaque entrée dans ses autres journaux : ils sont retrouvés par leur nom parmi vos journaux, puis les journaux partagés avec vous, et un journal privé est créé pour un nom que vous n’avez pas.',
        'Le résumé de l’import dit combien de ces liens sont revenus, combien ont été ignorés (le journal où l’entrée est importée, un journal verrouillé, celui de vos mémoires, un journal où vous ne pouvez pas écrire, ou au-delà de 10) et quels journaux il a créés.',
      ],
    },
  ],
  tips: [
    'Déplacer une entrée change son journal d’origine. Ses autres journaux restent, sauf si elle est déplacée dans l’un d’eux.',
    'Supprimer une entrée l’envoie à la corbeille depuis tous ses journaux à la fois ; la restaurer la remet dans chacun d’eux.',
  ],
  limits: [
    'Un journal verrouillé garde ses entrées pour lui : elles ne s’affichent dans aucun autre journal, et il n’affiche aucune entrée écrite ailleurs.',
    'Une entrée verrouillée ou scellée ne peut pas être montrée dans un journal partagé, et le journal de vos mémoires ne garde que les entrées des mémoires.',
    'Une entrée peut être dans 10 autres journaux au plus.',
  ],
};

export default article;
