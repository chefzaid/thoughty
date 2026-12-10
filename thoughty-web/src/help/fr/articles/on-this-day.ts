import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'on-this-day',
  category: 'highlights-and-memories',
  title: 'Ce jour-là, dans les moments forts et par e-mail',
  summary: 'Voyez ce que vous avez écrit ce jour-là les années passées, et recevez-le par e-mail si vous le souhaitez.',
  route: '/journal',
  related: ['highlights', 'read-like-a-book', 'year-in-review', 'email-choices', 'unsubscribe'],
  sections: [
    {
      heading: 'Dans les moments forts',
      paragraphs: [
        'Appuyez sur **Moments forts** dans le journal. Sous **Ce jour-là**, les entrées datées du même jour et du même mois les années passées sont regroupées selon leur ancienneté.',
        'Les entrées des journaux partagés avec vous comptent aussi, chacune avec son auteur. L’e-mail ne contient que les vôtres.',
        'Avec le Suivi de vie activé, **Ce jour-là dans votre suivi de vie** suit : les éléments de vos carnets qui avaient lieu ce jour-là les années passées, un voyage par n’importe lequel de ses jours, et ce que vous avez noté ce jour-là pour vos notes, nombres, durées, oui ou non et choix quotidiens, comme une humeur de 4, chacun ouvrant son domaine.',
      ],
      screenshot: {
        id: 'on-this-day',
        alt: 'La partie Ce jour-là des moments forts : une entrée d’il y a un an sur le rempotage d’un citronnier, et la première page du journal, d’il y a deux ans.',
        caption: 'Ce jour-là, il y a un et deux ans.',
      },
    },
    {
      heading: 'Par e-mail',
      steps: [
        'Ouvrez **Profil** et trouvez **Ce jour-là par e-mail**.',
        'Activez **M’envoyer « Ce jour-là » par e-mail**.',
        'Choisissez l’heure et le journal, ou tous. Chaque changement est enregistré aussitôt. L’heure est celle de votre fuseau horaire, réglé dans **Profil** › **Heure et calendrier**.',
      ],
      paragraphs: [
        'Les jours qui ont des entrées passées, un e-mail arrive à cette heure, avec le titre de chaque entrée, ses premières lignes et un lien pour l’ouvrir. Les jours sans entrées passées, rien n’est envoyé.',
        'Avec le Suivi de vie activé, l’e-mail donne aussi ce que vos carnets contenaient ce jour-là les années passées, et arrive un jour qui en a, même sans entrée passée.',
      ],
    },
  ],
  tips: [
    'La même partie de **Profil** propose un **Bilan mensuel par e-mail**, avec un souvenir du même mois une année passée, et un **Bilan de l’année par e-mail** le 1er janvier.',
    'Chaque e-mail a un lien qui l’arrête en un clic, sans vous connecter.',
  ],
  limits: [
    'Les e-mails sont désactivés tant que vous ne les activez pas, et demandent une adresse e-mail vérifiée.',
    'L’e-mail ne va qu’à vous et peut contenir des entrées privées, jamais plus que leur titre et leurs 200 premiers caractères.',
    'Les entrées de la corbeille et les capsules temporelles scellées sont laissées de côté.',
  ],
};

export default article;
