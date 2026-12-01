import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'group-conversations',
  category: 'messages',
  title: 'Discuter en groupe',
  summary: 'Créez un groupe de 20 auteurs au plus, nommez-le, ajoutez des membres, ou quittez-le.',
  route: '/messages',
  related: ['messages', 'share-in-a-message', 'delete-messages', 'messages-notifications'],
  sections: [
    {
      heading: 'Créer un groupe',
      steps: [
        'Dans **Social** › **Messages**, appuyez sur **Nouveau groupe** sous **Écrire à**.',
        'Cochez au moins 2 **Membres** parmi les auteurs que vous suivez et qui vous suivent aussi.',
        'Si vous le souhaitez, donnez-lui un **Nom**, jusqu’à 80 caractères. Sans nom, le groupe affiche les noms de ses membres.',
        'Écrivez le **Premier message** et appuyez sur **Créer le groupe**.',
      ],
      paragraphs: [
        'Les membres n’ont pas besoin de se suivre entre eux, et chacun peut écrire.',
      ],
    },
    {
      heading: 'Dans le groupe',
      paragraphs: [
        '**Membres**, au-dessus des messages, vous liste avec les autres, l’auteur qui l’a créé marqué « a créé le groupe ». Chaque message montre le nom de son auteur.',
      ],
      screenshot: {
        id: 'messages-group',
        alt: 'Le groupe Marcheurs du dimanche : Membres avec Vous (a créé le groupe), maya et sam, les boutons Renommer et Quitter le groupe, et trois messages, un de vous et un de sam et de maya.',
        caption: 'L’auteur qui a créé le groupe peut le renommer et y ajouter des membres.',
      },
    },
    {
      heading: 'Le renommer ou ajouter un membre',
      paragraphs: [
        'Seul l’auteur qui a créé le groupe peut le **Renommer** (un nom vide retire le nom) et y ajouter un auteur qui le suit aussi, avec **Auteur à ajouter** et **Ajouter**. Un nouveau membre reçoit les messages envoyés à partir de ce moment.',
      ],
    },
    {
      heading: 'Quitter un groupe',
      paragraphs: [
        'Appuyez sur **Quitter le groupe** et confirmez. Le groupe disparaît de vos Messages, de la cloche et du compte des non-lus, et vous n’en recevez plus rien. Les messages que vous avez écrits restent chez les autres, sous votre nom.',
        'Une fois que son créateur l’a quitté, le groupe continue, mais plus personne ne peut ajouter de membres ni le renommer.',
      ],
    },
  ],
  limits: [
    'Un groupe compte 20 auteurs au plus, vous compris, sauf si les administrateurs de votre serveur fixent un autre nombre ; un groupe pour lequel ils l’ont baissé garde ses membres.',
    'Un auteur bloqué par le créateur du groupe, ou qui l’a bloqué, ne peut pas y être ajouté. Deux membres bloqués dans un sens ou dans l’autre restent dans le groupe, et aucun ne voit les messages de l’autre.',
  ],
};

export default article;
