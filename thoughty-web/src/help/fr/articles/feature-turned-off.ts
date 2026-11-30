import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'feature-turned-off',
  category: 'troubleshooting',
  title: 'Une fonction se dit désactivée pour le moment',
  summary: 'Votre serveur peut mettre en pause l’IA, le convertisseur de livres, la synchronisation cloud ou le partage pour tout le monde, et garde tout ce que vous avez fait avec.',
  related: ['ai-not-available', 'sharing-paused', 'cloud-sync', 'make-a-book'],
  sections: [
    {
      heading: 'Ce qui peut être désactivé',
      paragraphs: [
        'La personne qui gère votre serveur peut désactiver quatre fonctions pour tout le monde, sans mise à jour. Là où vous la chercheriez, une courte note le dit :',
      ],
      steps: [
        'L’IA : « Les fonctions d’IA sont désactivées pour le moment. Tout le reste fonctionne normalement, et vos réglages d’IA sont conservés. »',
        'Le convertisseur de livres : « Le convertisseur de livres est désactivé pour le moment. Vos entrées et les versions enregistrées de vos livres sont conservées. »',
        'La synchronisation cloud : « La synchronisation cloud est désactivée pour le moment. Vos connexions et vos planifications sont conservées, et la synchronisation reprendra à son retour. »',
        'Le partage : « Le partage est désactivé pour le moment : le fil et les liens privés sont en pause. Rien de ce que vous avez partagé n’a changé, et tout revient quand le partage est réactivé. »',
      ],
    },
    {
      heading: 'Que faire',
      paragraphs: [
        'Rien de votre côté : vos réglages, clés, livres enregistrés, connexions cloud, liens privés et entrées publiques sont gardés tels quels, et reviennent quand la fonction est réactivée. Une requête qui atteint le serveur entre-temps dit « Cette fonction est désactivée pour le moment. Réessayez plus tard. »',
      ],
    },
  ],
  limits: [
    'Seule la personne qui gère votre serveur peut réactiver une fonction.',
    'Une synchronisation cloud planifiée attend, et s’exécute une fois la synchronisation revenue.',
  ],
};

export default article;
