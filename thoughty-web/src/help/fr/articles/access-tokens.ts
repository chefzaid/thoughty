import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'access-tokens',
  category: 'privacy-and-account',
  title: 'Ouvrir l’accès à vos scripts avec un jeton',
  summary: 'Créez un jeton pour que vos scripts, vos Raccourcis iOS ou Zapier écrivent ou lisent des entrées, sans votre mot de passe.',
  route: '/profile',
  related: ['account-activity', 'active-sessions', 'delete-account', 'what-is-encrypted'],
  sections: [
    {
      heading: 'Créer un jeton',
      steps: [
        'Ouvrez **Profil** et trouvez **Jetons d’accès**.',
        'Sous **Nouveau jeton d’accès**, donnez-lui un **Nom**, puis cochez ce qu’il peut faire : **Écrire de nouvelles entrées**, **Lire les entrées** ou les deux.',
        'Choisissez quand il **Expire** : dans 30 jours, 90 jours, un an, ou **Jamais**.',
        'Appuyez sur **Créer le jeton**, puis sur **Copier**. C’est la seule fois où le jeton s’affiche : gardez-le en lieu sûr, par exemple dans votre gestionnaire de mots de passe, et appuyez sur **Terminé**.',
      ],
    },
    {
      heading: 'Ce qu’un jeton peut faire',
      paragraphs: [
        'Un jeton n’ouvre que la petite API publique de Thoughty : écrire une entrée privée, lister vos entrées et lister vos journaux. Envoyez-le sous la forme `Authorization: Bearer` suivi du jeton ; la section de votre profil donne l’adresse.',
        'La liste montre ensuite le nom de chaque jeton, ses premiers caractères, ce qu’il peut faire, et quand il a été créé, utilisé pour la dernière fois et quand il expire.',
      ],
    },
    {
      heading: 'Révoquer un jeton',
      paragraphs: [
        'Appuyez sur **Révoquer** à côté de lui et confirmez. Il cesse de fonctionner aussitôt ; tout ce qui l’utilise aura besoin d’un nouveau jeton.',
      ],
    },
  ],
  limits: [
    'Vous pouvez détenir jusqu’à 10 jetons.',
    'Un jeton ne déverrouille jamais rien : les entrées verrouillées et scellées arrivent sans leur texte.',
    'La création et la révocation des jetons apparaissent dans l’activité du compte. Supprimer votre compte les révoque tous.',
  ],
};

export default article;
