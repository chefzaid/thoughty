import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'templates',
  category: 'writing',
  title: 'Partir d’un modèle ou d’une carte question',
  summary: 'Remplissez l’éditeur avec les questions d’un modèle, enregistrez les vôtres, donnez un modèle à un journal, ou tirez une question sur laquelle écrire.',
  route: '/journal',
  related: ['composer', 'first-entry', 'diaries', 'get-inspired', 'time-capsules', 'link-entries'],
  sections: [
    {
      heading: 'Utiliser un modèle',
      steps: [
        'Dans l’éditeur, ouvrez **Choisir un modèle** et choisissez-en un, comme **Journal de gratitude** ou **Bilan de la semaine**.',
        'Ses questions, ses tags et son format remplissent l’éditeur. Écrivez sous chaque question, puis appuyez sur **Enregistrer**.',
      ],
      paragraphs: [
        'Thoughty a treize modèles à lui, de la réflexion du jour ou la note de décision au journal de rêves ou à la **Lettre à mon moi futur**, écrits dans votre langue. Une fois dans l’éditeur, les mots sont à vous : changez-les à votre guise.',
      ],
    },
    {
      heading: 'Enregistrer les vôtres',
      steps: [
        'Écrivez le brouillon que vous voulez réutiliser : son texte, ses tags, sa visibilité et son format.',
        'Appuyez sur **Enregistrer le modèle**, donnez-lui un **Nom du modèle** (jusqu’à 100 caractères) et confirmez.',
        'Il apparaît alors dans **Choisir un modèle**. Pour retirer l’un des vôtres, choisissez-le là et appuyez sur **Supprimer le modèle**.',
      ],
    },
    {
      heading: 'Donner un modèle à un journal',
      steps: [
        'Ouvrez **Données** › **Gérer les journaux** et appuyez sur **Modifier** sur le journal, ou créez-en un nouveau.',
        'Choisissez son **Modèle par défaut**, ou **Aucun modèle**, et enregistrez.',
      ],
      paragraphs: [
        'Choisir ce journal dans les onglets ouvre alors un éditeur vide sur son modèle, avec une ligne discrète qui le dit, et de même pour chaque nouvelle entrée après l’enregistrement. Le modèle ne va que dans un éditeur vide : il ne remplace jamais ce que vous avez écrit, et un éditeur que vous avez vidé reste vide.',
      ],
    },
    {
      heading: 'Tirer une carte question',
      steps: [
        'Dans l’éditeur, appuyez sur **Tirer une carte**. Une courte question écrite à la main apparaît.',
        'Choisissez un **Thème** si vous voulez (gratitude, décisions, les gens, lieux ou petits bonheurs), ou gardez **Tous les thèmes**.',
        'Appuyez sur **Écrire à ce sujet** pour mettre la question dans votre entrée, ou sur **Tirer une autre carte**.',
      ],
      screenshot: {
        id: 'prompt-card',
        alt: 'Le panneau Cartes questions au-dessus de l’éditeur, avec une carte Les gens qui demande de décrire un inconnu croisé aujourd’hui, le menu des thèmes sur Tous les thèmes, les 59 cartes restantes avant de remélanger le paquet, et les boutons Écrire à ce sujet et Tirer une autre carte.',
        caption: 'Une carte du paquet, prête à inspirer une entrée.',
      },
      paragraphs: [
        'Aucune carte ne revient avant que vous ayez tiré toutes celles de son paquet, et le paquet vous suit sur vos autres appareils.',
      ],
    },
  ],
  tips: [
    '**Lettre à mon moi futur** coche aussi **Sceller comme capsule temporelle**, un an plus tard.',
    'La page d’accueil vous propose un premier modèle à vos débuts, et en fait le modèle de votre journal par défaut.',
  ],
  limits: [
    'Les cartes questions n’utilisent pas l’IA et n’envoient rien d’autre que les cartes tirées. **S\'inspirer**, à côté, demande une question à l’IA.',
    'Un modèle que vous avez enregistré reste exactement tel que vous l’avez écrit ; ceux de Thoughty suivent la langue de l’app.',
  ],
};

export default article;
