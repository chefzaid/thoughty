import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'share-as-image',
  category: 'sharing-and-social',
  title: 'Partager une entrée en image',
  summary: 'Transformez une entrée, ou quelques lignes, en image à publier ailleurs.',
  route: '/journal',
  related: ['private-share-links', 'entry-visibility', 'the-feed'],
  sections: [
    {
      heading: 'Créer l’image',
      steps: [
        'Sur l’entrée, ouvrez **Plus d\'actions** › **Partager en image**. Sur vos propres entrées dans le fil, appuyez sur **Partager en image** sous l’entrée.',
        'Réduisez le **Texte de la carte** à l’extrait voulu, ou gardez toute l’entrée. **Reprendre toute l\'entrée** remet tout le texte.',
        'Choisissez d’**Afficher le titre**, et la mention « — Thoughty ».',
        'Choisissez les **Couleurs** (**Clair**, **Sombre** ou **Violet**) et le **Format** (**Carré** ou **Portrait**).',
        'Appuyez sur **Télécharger le PNG**, **Copier l\'image**, ou **Partager…** là où votre appareil sait partager.',
      ],
      screenshot: {
        id: 'share-image-dialog',
        alt: 'La fenêtre Partager en image : une carte carrée claire citant Balade au bord de la rivière avec sa date, le 13 mai 2026, et la mention Thoughty, à côté du champ Texte de la carte, d’Afficher le titre, de la mention Thoughty, des Couleurs et du Format, et des boutons Fermer, Copier l’image et Télécharger le PNG.',
        caption: 'Sélectionnez d’abord du texte dans l’entrée, et la carte commence avec lui.',
      },
    },
  ],
  tips: [
    'Si l’entrée nomme des personnes, Thoughty propose de remplacer leurs noms sur la carte avant qu’elle quitte la fenêtre. Seul le texte de la carte change, pas l’entrée.',
  ],
  limits: [
    'L’image est dessinée dans votre navigateur : rien n’est envoyé à Thoughty ni ailleurs.',
    'Quiconque voit l’image peut en lire le texte, même quand l’entrée est privée.',
  ],
};

export default article;
