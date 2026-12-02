import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'reading-comfort',
  category: 'privacy-and-account',
  title: 'Rendre vos entrées plus faciles à lire',
  summary: 'Choisissez la police, sa taille et sa couleur, l’espace entre les lignes et les lettres, le contraste élevé et la voix qui lit à voix haute.',
  route: '/profile',
  related: ['language-and-theme', 'entry-actions', 'focus-mode', 'read-like-a-book', 'your-profile'],
  sections: [
    {
      heading: 'Police et espacement',
      steps: [
        'Ouvrez **Profil** › **Apparence**.',
        'Choisissez un **Style de police** : **Interface système**, **Serif classique**, **Sans moderne**, **Monospace**, ou **Facile à lire (Atkinson Hyperlegible)**, une police conçue pour bien distinguer les lettres qui se ressemblent.',
        'Réglez la **Taille du texte** avec son curseur, et une **Couleur du texte** si vous voulez.',
        'Donnez plus d’air à vos entrées avec l’**Interligne** (**Normal**, **Aéré**, **Très aéré**) et l’**Espacement des lettres** (**Normal**, **Large**, **Très large**).',
        'Vérifiez l’**Aperçu** en dessous, puis appuyez sur **Enregistrer**.',
      ],
      screenshot: {
        id: 'reading-comfort',
        alt: 'La section Apparence avec Facile à lire (Atkinson Hyperlegible) comme style de police, le curseur de taille du texte, un interligne Aéré et un espacement des lettres Large, la couleur du texte, et l’Aperçu d’une entrée d’exemple avec ces réglages.',
        caption: 'L’aperçu montre vos choix ensemble avant d’enregistrer.',
      },
      paragraphs: [
        'La police s’applique à toute l’app. L’espacement s’applique partout où des entrées se lisent ou s’écrivent : l’éditeur et la modification d’une entrée, le journal, le mode concentration, la liseuse et l’impression.',
      ],
    },
    {
      heading: 'Contraste élevé',
      paragraphs: [
        'Activez **Contraste élevé** dans la même section pour des contours et des contrastes plus marqués dans toute l’app, puis appuyez sur **Enregistrer**.',
      ],
    },
    {
      heading: 'Lecture à voix haute',
      paragraphs: [
        '**Écouter** sur une entrée la lit avec la voix de votre navigateur. Choisissez la **Voix de lecture** et essayez-la avec **Écouter un aperçu**, et activez ou non **Lire les dates à voix haute** pour entendre d’abord la date de chaque entrée.',
      ],
    },
  ],
  tips: [
    'Vos réglages vous suivent sur tous vos appareils.',
    'Le thème et la langue sont dans la même section : voir Choisir la langue et le thème.',
  ],
  limits: [
    'L’espacement **Normal** laisse chaque vue telle qu’elle était : la liseuse et le mode concentration ont déjà des lignes plus aérées.',
    'Les voix proposées dépendent de votre navigateur et de votre système.',
  ],
};

export default article;
