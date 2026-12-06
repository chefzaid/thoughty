import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'time-and-calendar',
  category: 'privacy-and-account',
  title: 'Régler votre fuseau horaire et le premier jour de la semaine',
  summary: 'Votre journée et vos semaines suivent cet appareil, sauf si vous choisissez vous-même un fuseau horaire et un premier jour. L’aujourd’hui du journal, les semaines et le point du suivi de vie, les objectifs d’écriture et chaque rappel les suivent.',
  route: '/profile',
  related: ['language-and-theme', 'life-tracking', 'email-choices', 'calendar-view', 'writing-goals'],
  sections: [
    {
      heading: 'Ce qu’ils changent',
      paragraphs: [
        'Votre **Fuseau horaire** décide quand votre journée commence et finit : la date que prend une nouvelle entrée, les périodes du point, vos objectifs et séries d’écriture, et l’heure à laquelle arrivent chaque rappel et chaque e-mail.',
        'Le premier jour de la semaine décide du découpage des semaines : les grilles hebdomadaires et le point du suivi de vie, les objectifs d’écriture par semaine, la vue calendrier et les jours de la semaine dans les statistiques.',
      ],
    },
    {
      heading: 'Les choisir',
      steps: [
        'Ouvrez **Profil** › **Heure et calendrier**.',
        'Gardez **Le fuseau horaire de cet appareil**, ou choisissez **Un autre fuseau horaire** et tapez une ville ou une région dans **Rechercher un fuseau horaire**, comme Tokyo, puis choisissez-la dans la liste.',
        'Dans **La semaine commence le**, gardez le premier jour de cet appareil, ou choisissez lundi, dimanche ou samedi.',
        'Appuyez sur **Enregistrer l’heure et le calendrier**.',
      ],
      screenshot: {
        id: 'time-and-calendar',
        alt: 'La section Heure et calendrier du profil : Un autre fuseau horaire choisi avec Asia/Tokyo tapé dans Rechercher un fuseau horaire, La semaine commence le réglé sur dimanche, et le fuseau et le début de semaine en usage, au-dessus d’Enregistrer l’heure et le calendrier.',
        caption: 'Tant que vous ne choisissez pas, les deux suivent l’appareil sur lequel vous êtes.',
      },
    },
    {
      heading: 'Quand vous changez le premier jour de la semaine',
      paragraphs: [
        'Chaque valeur hebdomadaire du suivi de vie, et ses notes, passe à la nouvelle semaine qui partage le plus de jours avec elle. Rien n’est perdu : choisir à nouveau le premier jour d’avant ramène chaque valeur à sa semaine.',
      ],
    },
  ],
  tips: [
    'Suivre l’appareil convient aux voyages : votre journée suit l’horloge de l’appareil sur lequel vous écrivez.',
    'Les sections des rappels n’ont plus de fuseau horaire à elles. Chacune dit lequel elle suit.',
  ],
  limits: [
    'Quand le navigateur ne peut pas le dire, Thoughty utilise Europe/Paris et des semaines commençant le lundi.',
    'Une capsule temporelle garde le fuseau horaire dans lequel elle a été scellée, pour s’ouvrir au moment prévu.',
  ],
};

export default article;
