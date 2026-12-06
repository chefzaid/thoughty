import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'email-choices',
  category: 'notifications-and-emails',
  title: 'Choisir les e-mails que vous recevez',
  summary: 'Les e-mails que Thoughty envoie toujours sur votre compte, ceux que vous pouvez activer, et quand chacun arrive.',
  route: '/profile',
  related: ['writing-reminder-email', 'monthly-recap-email', 'on-this-day', 'unsubscribe', 'email-not-arriving'],
  sections: [
    {
      heading: 'Les e-mails sur votre compte',
      paragraphs: [
        'Ils arrivent quand vous en avez besoin : le lien pour terminer l’inscription ou vérifier une adresse, un lien de réinitialisation du mot de passe, un code de double authentification, la confirmation de la suppression de votre compte, et un avis quand votre compte est ouvert depuis un nouveau navigateur. Seul ce dernier peut être désactivé, avec **M’avertir par e-mail d’une connexion depuis un nouveau navigateur** dans **Profil** › **Confidentialité**.',
      ],
    },
    {
      heading: 'Les e-mails que vous choisissez',
      paragraphs: [
        'Chacun est désactivé tant que vous ne l’activez pas. Les quatre premiers ont chacun leur section dans **Profil** :',
      ],
      steps: [
        '**Ce jour-là par e-mail** : les jours où vous avez écrit les années passées, ces entrées, chacune avec son titre et ses premières lignes.',
        '**Bilan mensuel par e-mail** : le 1er, quelques chiffres et un souvenir sur le mois écoulé.',
        '**Bilan de l’année par e-mail** : le 1er janvier, l’année écoulée en chiffres, en tags et en humeurs.',
        '**Rappel d’écriture par e-mail** : chaque jour où vous n’avez pas encore écrit, un petit coup de pouce.',
        'La question hebdomadaire des mémoires : **M’envoyer la question de chaque semaine par e-mail**, dans **Réglages des mémoires**.',
      ],
    },
    {
      heading: 'Choisir l’heure et le journal',
      steps: [
        'Activez l’e-mail avec son interrupteur, comme **Me rappeler d’écrire par e-mail**.',
        'Choisissez l’**Heure d’envoi**. C’est une heure de votre fuseau horaire, réglé dans **Profil** › **Heure et calendrier**.',
        'Choisissez le **Journal** qu’il lit, ou **Tous les journaux**. Chaque changement est enregistré aussitôt.',
      ],
      screenshot: {
        id: 'email-settings',
        alt: 'La section Rappel d’écriture par e-mail, activée, avec l’Heure d’envoi 20:00 dans le fuseau horaire Europe/Paris, le Journal Tous les journaux, le prochain rappel possible le jeudi 14 mai 2026 à 20:00, et ce que contient l’e-mail.',
        caption: 'Chaque e-mail dit quand il peut arriver, et ce qu’il contient.',
      },
    },
  ],
  tips: [
    'Les e-mails sont écrits dans la langue de **Profil** › **Apparence**.',
    'Les quatre e-mails de **Profil** ont chacun un lien pour les arrêter en un clic. La question des mémoires s’arrête dans **Réglages des mémoires**.',
  ],
  limits: [
    'Ils ne partent que vers une adresse vérifiée. D’ici là, et sur un serveur qui ne peut pas envoyer d’e-mails, la section dit « Nous ne pouvons pas encore vous écrire : votre adresse e-mail doit être vérifiée et ce serveur doit pouvoir envoyer des e-mails. »',
    'Un jour, un mois ou une année sans rien à raconter n’envoie rien.',
  ],
};

export default article;
