import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'recycle-bin',
  category: 'writing',
  title: 'Supprimer, annuler et restaurer des entrées',
  summary: 'Les entrées supprimées attendent 30 jours dans la corbeille, d’où vous pouvez les récupérer.',
  route: '/recycle-bin',
  related: ['editing-and-history', 'diaries', 'the-menu', 'download-your-data', 'select-entries'],
  sections: [
    {
      heading: 'Supprimer une entrée',
      steps: [
        'Sur l’entrée, appuyez sur **Plus d\'actions**, puis **Supprimer**.',
        'Confirmez avec **Supprimer**. L’entrée part dans la corbeille.',
        'Un message propose **Annuler** pendant 10 secondes. Appuyez dessus pour remettre l’entrée à sa place.',
      ],
    },
    {
      heading: 'Restaurer depuis la corbeille',
      steps: [
        'Ouvrez **Données** › **Corbeille**.',
        'Trouvez l’entrée. Elle indique quand elle a été supprimée et combien de jours il reste.',
        'Appuyez sur **Restaurer**. L’entrée retourne dans son journal, avec son historique et ses fichiers.',
      ],
      paragraphs: [
        '**Tout restaurer** récupère toutes les entrées d’un coup.',
      ],
      screenshot: {
        id: 'recycle-bin',
        alt: 'La corbeille avec une entrée supprimée, sa date, son titre et son texte, les jours restants avant sa suppression, et les boutons Restaurer et Supprimer définitivement.',
        caption: 'La corbeille. Chaque entrée indique le journal où elle retournera.',
      },
    },
    {
      heading: 'Supprimer toutes les entrées d’un coup',
      steps: [
        'Dans le journal, choisissez un journal dans les onglets, ou **Tous les journaux** pour tout.',
        'Ouvrez **Données** › **Import/Export** et descendez jusqu’à la **Zone de danger**.',
        'Appuyez sur **Supprimer toutes les entrées**, puis sur **Oui, tout supprimer** pour confirmer.',
      ],
      paragraphs: [
        'Toutes les entrées de ce journal, ou de tout votre journal, vont à la corbeille, où **Tout restaurer** les récupère pendant 30 jours. Ici, pas de message avec **Annuler**.',
      ],
    },
    {
      heading: 'Supprimer pour de bon',
      paragraphs: [
        '**Supprimer définitivement** efface une entrée avec son historique et ses fichiers, après confirmation. **Vider la corbeille** fait de même pour toutes. C’est irréversible.',
      ],
    },
  ],
  tips: [
    'Vous pouvez supprimer plusieurs entrées d’un coup : appuyez sur **Sélectionner** au-dessus de la liste, cochez-les, puis supprimez.',
    'Si le journal de l’entrée a été supprimé entre-temps, elle retourne dans votre journal par défaut.',
  ],
  limits: [
    'Après 30 jours dans la corbeille, une entrée est supprimée pour de bon.',
    'Les entrées de la corbeille sont cachées partout ailleurs : la recherche, les statistiques, les livres et les exports les ignorent.',
  ],
};

export default article;
