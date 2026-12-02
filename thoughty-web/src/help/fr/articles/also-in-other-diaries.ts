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
        alt: 'La fenêtre Montrer aussi cette entrée dans : l’entrée a été écrite dans Voyages, Jardin est coché et marqué Partagé, et une note dit que tous les membres de Jardin verront l’entrée.',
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
        'Quand certaines entrées d’un journal que vous supprimez sont aussi dans d’autres journaux, **Supprimer le journal** demande ce qu’elles deviennent, en disant combien chaque choix en touche : les retirer de ce journal seulement, pour qu’elles restent dans leurs autres journaux, ou les supprimer partout, vers la corbeille. Les entrées qui ne sont que dans ce journal vont dans votre journal par défaut, comme avant.',
      ],
      screenshot: {
        id: 'also-in-delete-diary',
        alt: 'La fenêtre Supprimer le journal pour Voyages : une entrée est aussi dans d’autres journaux, avec les deux choix, la retirer de Voyages seulement ou la supprimer partout.',
        caption: 'Choisissez ce que deviennent les entrées aussi dans d’autres journaux.',
      },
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
