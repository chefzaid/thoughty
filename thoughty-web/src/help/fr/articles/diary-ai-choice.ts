import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'diary-ai-choice',
  category: 'ai',
  title: 'Tenir un journal à l’écart de l’IA',
  summary: 'Choisissez, journal par journal, si l’IA peut le lire, doit vous demander d’abord, ou n’utilise que votre propre modèle.',
  route: '/diaries',
  related: ['diaries', 'own-model', 'ai-overview', 'ai-chat', 'ai-not-available'],
  sections: [
    {
      heading: 'Choisir le réglage d’IA d’un journal',
      steps: [
        'Ouvrez **Données** › **Gérer les journaux**.',
        'Appuyez sur **Modifier** (le crayon) sur le journal, ou commencez-en un nouveau.',
        'Choisissez son **IA** : **Activée**, **Désactivée**, **Demander à chaque fois** ou **Mon propre modèle uniquement**.',
        'Appuyez sur **Enregistrer**. La carte du journal dit alors ce que son choix signifie.',
      ],
    },
    {
      heading: 'Ce que fait chaque choix',
      paragraphs: [
        '**Activée**, par défaut : les fonctions d’IA peuvent lire le journal quand vous les utilisez.',
        '**Désactivée** : aucune fonction d’IA ne lit ses entrées, leurs tags ni leurs enregistrements. Les boutons d’IA quittent son éditeur et ses entrées, et les fonctions qui lisent tout votre journal le laissent de côté.',
        '**Demander à chaque fois** : une action d’IA sur une entrée ou un brouillon montre d’abord exactement ce qui serait envoyé et à quel modèle, et n’envoie rien tant que vous n’appuyez pas sur **Envoyer**. Dans une discussion, chaque message est montré. Les fonctions qui lisent beaucoup d’entrées à la fois laissent ce journal de côté, faute d’un texte unique à vous montrer.',
        '**Mon propre modèle uniquement** : l’IA du journal part de votre navigateur vers un serveur de modèle que vous faites tourner, et l’IA de Thoughty ne le lit jamais. Voyez l’article sur votre propre modèle.',
      ],
      screenshot: {
        id: 'ai-consent-dialog',
        alt: 'La fenêtre Envoyer ceci à l’IA ? montrant le brouillon sur une longue journée de travail et un retour par la rivière, une ligne disant qu’il part chez OpenRouter pour le modèle openai/gpt-4o-mini, et les boutons Annuler et Envoyer.',
        caption: 'Un journal qui demande à chaque fois : le texte exact, et où il irait.',
      },
    },
  ],
  tips: [
    'Avec **Tous les journaux**, les fonctions qui lisent votre journal disent quand des journaux ont été laissés de côté à cause de leur choix d’IA.',
    'Une entrée déplacée dans un autre journal suit le choix de ce journal.',
  ],
  limits: [
    'Le serveur vérifie aussi ce choix, et refuse une requête d’IA sur une entrée d’un journal qui tient l’IA à l’écart.',
    'Il décide de ce que l’IA peut lire. Il ne chiffre rien : utilisez un code de verrouillage pour cacher des entrées à l’écran.',
  ],
};

export default article;
