import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'comment-controls',
  category: 'sharing-and-social',
  title: 'Choisir qui commente, et masquer ou épingler un commentaire',
  summary: 'Sur vos entrées publiques, acceptez les commentaires de tout le monde, de vos abonnés ou de personne, et gardez la conversation en ordre.',
  route: '/feed',
  related: ['likes-and-comments', 'mute-and-block', 'report-an-entry'],
  sections: [
    {
      heading: 'Qui peut commenter',
      steps: [
        'Dans le fil, ouvrez **Mes entrées publiques** puis les commentaires de votre entrée.',
        'Choisissez dans **Qui peut commenter** : **Tout le monde**, **Vos abonnés** ou **Personne (fermés)**.',
      ],
      paragraphs: [
        'Les commentaires fermés restent lisibles, mais personne, vous compris, ne peut en ajouter. Les lecteurs qui ne peuvent pas commenter voient pourquoi à la place du champ.',
      ],
      screenshot: {
        id: 'comment-controls',
        alt: 'Les commentaires de l’entrée de Robin : Qui peut commenter réglé sur Tout le monde, le commentaire de maya marqué Épinglé avec Désépingler et Masquer, celui de sam avec Épingler et Masquer, et celui d’ines marqué Masqué : seuls vous et ines le voyez, avec Afficher.',
        caption: 'Un commentaire épinglé en haut, et un commentaire masqué que seuls vous et son auteur voyez.',
      },
    },
    {
      heading: 'Masquer ou épingler un commentaire',
      paragraphs: [
        '**Masquer** ne laisse un commentaire visible que de vous et de son auteur, marqué masqué pour vous deux ; **Afficher** le fait revenir.',
        '**Épingler** garde un commentaire au-dessus des autres ; **Désépingler** le remet à sa place. Épingler un commentaire remplace celui épinglé avant.',
      ],
    },
    {
      heading: 'Un choix par défaut pour chaque entrée',
      paragraphs: [
        '**Profil** › **Entrées publiques** › **Qui peut commenter** règle le choix pour toutes vos entrées publiques. Une entrée le suit tant que vous n’en choisissez pas un autre sur elle.',
      ],
    },
  ],
  limits: [
    'Un commentaire masqué doit être affiché de nouveau avant d’être épinglé.',
    'Les commentaires masqués ne comptent dans aucun total, classement ni badge pour les autres.',
  ],
};

export default article;
