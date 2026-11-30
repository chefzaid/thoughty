import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'unsubscribe',
  category: 'notifications-and-emails',
  title: 'Arrêter un e-mail',
  summary: 'Désactivez un e-mail depuis l’e-mail lui-même en un clic, ou depuis votre profil.',
  route: '/profile',
  related: ['email-choices', 'writing-reminder-email', 'monthly-recap-email', 'on-this-day'],
  sections: [
    {
      heading: 'Depuis l’e-mail',
      steps: [
        'En bas de l’e-mail, appuyez sur le lien pour arrêter ces e-mails. Pas besoin de vous connecter.',
        'La page **Désabonnement** indique quel e-mail a été désactivé, comme « Vous ne recevrez plus les e-mails de bilan mensuel. »',
      ],
      paragraphs: [
        'Seul cet e-mail s’arrête ; les autres restent comme ils étaient. Votre messagerie peut aussi proposer son propre bouton de désabonnement, qui fait la même chose. La question hebdomadaire des mémoires n’a pas ce lien : son e-mail renvoie aux **Réglages des mémoires**.',
      ],
    },
    {
      heading: 'Depuis votre profil',
      paragraphs: [
        'Dans **Profil**, désactivez l’interrupteur de l’e-mail, comme **M’envoyer un bilan mensuel par e-mail**. Pour la question des mémoires, désactivez **M’envoyer la question de chaque semaine par e-mail** dans **Réglages des mémoires**.',
      ],
    },
  ],
  tips: [
    'Vous en avez désactivé un par erreur ? Réactivez-le à tout moment dans votre profil.',
  ],
  limits: [
    'Le lien qui arrête les rappels d’écriture arrête aussi le rappel de chaque journal.',
    'Les e-mails sur votre compte, comme un lien de réinitialisation ou un code de connexion, ne peuvent pas être arrêtés.',
    'Un lien ancien ou abîmé dit « Ce lien de désabonnement n’est pas valide. Désactivez plutôt les e-mails dans votre profil. »',
  ],
};

export default article;
