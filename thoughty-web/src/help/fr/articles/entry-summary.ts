import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'entry-summary',
  category: 'ai',
  title: 'Résumer une longue entrée',
  summary: 'Obtenez un court résumé d’une entrée, et dites ce qu’il faut mettre en avant ou laisser de côté.',
  route: '/journal',
  related: ['ai-chat', 'ai-overview', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Résumer une entrée',
      steps: [
        'Sur l’entrée, ouvrez **Plus d\'actions** et choisissez **Résumer l\'entrée**.',
        'Si vous voulez, écrivez dans **Mettre en avant** ce que le résumé doit faire ressortir, et dans **Exclure** ce qu’il doit laisser de côté, comme des noms.',
        'Appuyez sur **Générer le résumé**.',
      ],
      paragraphs: [
        'Le résumé s’affiche dans la fenêtre. **Copier le résumé** le copie, et **Regénérer** en écrit un autre avec les mêmes choix. L’entrée elle-même ne change pas.',
      ],
    },
  ],
  tips: [
    '**Exclure** est utile avant de partager le résumé de quelque chose de personnel.',
  ],
  limits: [
    'Seule cette entrée est envoyée, avec ce que vous avez écrit dans **Mettre en avant** et **Exclure**.',
    'Les entrées d’un journal dont l’**IA** est **Désactivée** n’ont pas de **Résumer l\'entrée**. Avec **Demander à chaque fois**, la fenêtre montre d’abord ce qui serait envoyé.',
  ],
};

export default article;
