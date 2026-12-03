import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'dictation',
  category: 'writing',
  title: 'Dicter au lieu de taper',
  summary: 'Parlez, et vos mots s’écrivent là où se trouve le curseur.',
  route: '/journal',
  related: ['composer', 'focus-mode', 'attachments', 'own-model'],
  sections: [
    {
      heading: 'Commencer la dictée',
      steps: [
        'Cliquez dans le texte, là où les mots doivent aller.',
        'Appuyez sur **Dicter** (le micro), à côté du bouton du mode concentration.',
        'La première fois, une courte note explique où va votre voix. Appuyez sur **Commencer la dictée**.',
        'Parlez. Vos mots apparaissent au curseur. Les mots encore en cours de reconnaissance s’affichent en gris sous le champ.',
        'Appuyez de nouveau sur **Dicter**, ou sur `Échap`, pour arrêter.',
      ],
      screenshot: {
        id: 'dictation-notice',
        alt: 'La note affichée avant la première dictée, qui dit que le navigateur transforme la parole en texte et peut envoyer l’audio à son éditeur, avec les boutons Commencer la dictée et Annuler.',
        caption: 'La note affichée avant votre première dictée dans un navigateur.',
      },
    },
    {
      heading: 'Où elle fonctionne',
      paragraphs: [
        'La dictée est dans l’éditeur, l’édition d’une entrée et le mode concentration, en texte brut comme en Markdown.',
        'Elle écoute dans la langue de l’application : français, anglais ou espagnol.',
      ],
    },
  ],
  tips: [
    'Sélectionnez du texte avant de dicter pour le remplacer.',
    'La dictée ne démarre jamais seule. Le navigateur peut l’arrêter après un silence : appuyez sur **Dicter** pour continuer.',
  ],
  limits: [
    'La dictée utilise la reconnaissance vocale de votre navigateur. Elle marche dans Chrome, Edge et Safari, pas dans Firefox ; le bouton n’apparaît pas là où elle ne peut pas marcher.',
    'Elle n’a besoin d’aucune clé d’IA et n’envoie rien à Thoughty, mais le navigateur peut envoyer l’audio au service vocal de son éditeur (Chrome l’envoie à Google).',
    'Si le micro est refusé, autorisez-le pour ce site dans les réglages du navigateur.',
  ],
};

export default article;
