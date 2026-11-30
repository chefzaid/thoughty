import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'share-in-a-message',
  category: 'messages',
  title: 'Partager une entrée dans un message',
  summary: 'Envoyez l’une de vos entrées publiques à un auteur ou à un groupe, avec un message, pour en parler.',
  route: '/journal',
  related: ['messages', 'group-conversations', 'entry-visibility', 'share-with-selected-people'],
  sections: [
    {
      heading: 'La partager',
      steps: [
        'Sur une entrée publique de votre journal, appuyez sur **Discuter de cette entrée** › **Avec quelqu’un**. Là où l’IA est désactivée, le bouton ouvre directement la fenêtre.',
        'Écrivez **Votre message**.',
        'Choisissez un auteur sous **Écrire à**, ou un groupe sous **Ou dans un groupe**.',
        'Appuyez sur **Envoyer et ouvrir la conversation**.',
      ],
      screenshot: {
        id: 'discuss-with-someone',
        alt: 'La fenêtre Discuter avec quelqu’un pour Balade au bord de la rivière, le 13 mai 2026 : sa règle, un message dans Votre message, maya choisie sous Écrire à, Marcheurs du dimanche sous Ou dans un groupe, et le bouton Envoyer et ouvrir la conversation.',
        caption: 'Chacun ne voit l’entrée que tant qu’il peut la lire dans le fil.',
      },
    },
    {
      heading: 'Dans la conversation',
      paragraphs: [
        'Le message affiche « Entrée partagée : » avec le titre ou le jour de l’entrée, et **Ouvrir dans le fil**, qui l’ouvre avec ses commentaires.',
        'Une fois l’entrée rendue privée, archivée, modérée ou supprimée, le message dit « L’entrée partagée ici n’est plus publique. » et garde son texte.',
      ],
    },
  ],
  limits: [
    'Seule une entrée publique peut être partagée, ou une entrée partagée avec des personnes choisies, et alors seulement avec l’une d’elles ou un groupe dont tous les autres membres en font partie.',
  ],
};

export default article;
