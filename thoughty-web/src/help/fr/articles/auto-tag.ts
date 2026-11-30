import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'auto-tag',
  category: 'ai',
  title: 'Ajouter des tags avec l’IA',
  summary: 'Laissez l’IA proposer des tags pour ce que vous écrivez, ou taguer chaque nouvelle entrée à l’enregistrement.',
  route: '/journal',
  related: ['tags', 'rephrase', 'ai-key-and-models', 'diary-ai-choice'],
  sections: [
    {
      heading: 'Proposer des tags pour un brouillon',
      steps: [
        'Écrivez votre entrée dans l’éditeur.',
        'Appuyez sur **Auto Tag** à côté du champ des tags.',
        'Les tags proposés rejoignent ceux que vous aviez choisis. Retirez ceux que vous ne voulez pas avant d’enregistrer.',
      ],
      paragraphs: [
        'L’IA lit le brouillon et ses tags, et propose des tags sur le sujet de l’entrée et ce qu’elle signifie pour vous.',
      ],
    },
    {
      heading: 'Taguer chaque entrée à l’enregistrement',
      steps: [
        'Ouvrez **Profil** › **Configuration IA**.',
        'Réglez **Limite de tags automatiques** sur le nombre maximal de tags que l’IA peut ajouter à une entrée, jusqu’à 10.',
        'Appuyez sur **Enregistrer** en bas de la page.',
      ],
      paragraphs: [
        'Désormais, chaque entrée enregistrée reçoit jusqu’à ce nombre de tags de l’IA. À 0, la valeur par défaut, rien n’est tagué à l’enregistrement, et **Auto Tag** propose jusqu’à 5 tags.',
      ],
    },
  ],
  tips: [
    '**Organiser les tags du journal**, sur la page des tags, va plus loin : il propose un ensemble compact de tags pour vos 300 entrées les plus récentes, et vous vérifiez chaque changement avant de l’appliquer.',
  ],
  limits: [
    '**Auto Tag** a besoin d’un peu de texte.',
    'Dans un journal dont l’**IA** est **Désactivée** ou sur **Demander à chaque fois**, les entrées ne sont pas taguées à l’enregistrement. Avec **Demander à chaque fois**, **Auto Tag** montre d’abord ce qu’il enverrait.',
    'Dans un journal sur **Mon propre modèle uniquement**, les tags à l’enregistrement sont ajoutés par votre navigateur une fois l’entrée enregistrée, donc seulement tant que Thoughty est ouvert.',
  ],
};

export default article;
