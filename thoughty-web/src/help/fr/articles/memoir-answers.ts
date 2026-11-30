import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'memoir-answers',
  category: 'books-and-memoir',
  title: 'Répondre à voix haute, avec des questions de relance ou une photo',
  summary: 'Enregistrez vos réponses, laissez l’IA demander quoi raconter ensuite, et racontez l’histoire d’une vieille photo.',
  route: '/memoir',
  related: ['memoir', 'simple-memoir', 'own-model', 'life-eras'],
  sections: [
    {
      heading: 'Écrire ou enregistrer une réponse',
      steps: [
        'Appuyez sur **Répondre** sous une question, et écrivez dans **Votre réponse**.',
        'Ou appuyez sur **Enregistrer ma réponse à voix haute**, parlez, puis **Arrêter l’enregistrement**. Vous pouvez aussi **Importer un enregistrement** fait ailleurs.',
        'Avec l’IA, **Transcrire l’enregistrement en texte** l’écrit dans votre réponse, pour que vous le corrigiez.',
        'Si le souvenir appartient à une autre époque de votre vie, choisissez-la sous **Période de vie de ce souvenir**.',
        'Appuyez sur **Enregistrer la réponse**.',
      ],
    },
    {
      heading: 'Laisser l’IA vous poser des questions de relance',
      steps: [
        'Écrivez une partie de votre réponse.',
        'Sous **Mode entretien**, appuyez sur **Me poser des questions de relance**. Jusqu’à trois questions sur ce que vous avez écrit apparaissent sous **Pour en dire plus**.',
        'Appuyez sur **Y répondre** à côté d’une question : elle s’ajoute à la fin de votre réponse, prête pour que vous écriviez dessous.',
        '**Me poser d’autres questions** demande une nouvelle série.',
      ],
      screenshot: {
        id: 'memoir-follow-ups',
        alt: 'Une réponse sur une maison de pierre avec un figuier et une boulangerie en bas, et sous Mode entretien deux questions de relance, chacune avec un bouton Y répondre.',
        caption: 'Des questions de relance sur ce que dit la réponse, pour aider à en dire plus.',
      },
      paragraphs: [
        'Les questions restent sur ce que vous avez écrit : elles n’inventent jamais un nom, un lieu ou un sentiment. Rien n’est gardé une fois le formulaire fermé.',
      ],
    },
    {
      heading: 'Raconter l’histoire d’une photo',
      steps: [
        'Sous **Questions photo**, appuyez sur **Raconter une photo**.',
        '**Choisir une photo**, et si vous voulez **Décrire la photo (facultatif)**.',
        'Sous **Que se passe-t-il ici ?**, racontez l’histoire, et choisissez son **Chapitre de vie**.',
        'Appuyez sur **Enregistrer le récit**. Votre livre place la photo à côté.',
      ],
    },
  ],
  tips: [
    'Les questions de relance sont dans la langue de votre réponse.',
  ],
  limits: [
    'Un enregistrement dure jusqu’à 15 minutes, et un enregistrement importé fait jusqu’à 5 Mo. Une photo est en JPEG, PNG, GIF ou WebP, jusqu’à 5 Mo.',
    'Le mode entretien et la transcription demandent l’IA, et ne sont pas proposés quand l’**IA** du journal de vos mémoires est **Désactivée**. Avec **Mon propre modèle uniquement**, un enregistrement est transcrit sur votre appareil dès qu’il est là.',
  ],
};

export default article;
