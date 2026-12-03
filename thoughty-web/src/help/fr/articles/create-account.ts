import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'create-account',
  category: 'getting-started',
  title: 'Créer votre compte',
  summary: 'Inscrivez-vous avec votre e-mail, confirmez-le grâce au lien envoyé, puis choisissez comment commencer.',
  route: '/register',
  related: ['the-menu', 'first-entry', 'diaries', 'sign-in', 'verify-email'],
  sections: [
    {
      heading: 'S’inscrire',
      steps: [
        'Sur la page d’accueil, appuyez sur **S\'inscrire**.',
        'Choisissez un **Nom d\'utilisateur**, puis saisissez votre **Email** et un **Mot de passe**.',
        'Retapez le mot de passe dans **Confirmer le mot de passe**, puis appuyez sur **S\'inscrire**.',
      ],
      paragraphs: [
        'Le mot de passe doit compter au moins 8 caractères, avec une majuscule, une minuscule, un chiffre et un symbole. Le formulaire affiche cette règle sous le champ et vous prévient avant l’envoi si le mot de passe ne la respecte pas.',
      ],
      screenshot: {
        id: 'sign-up-form',
        alt: 'Le formulaire d’inscription avec les champs Nom d’utilisateur, Email, Mot de passe et Confirmer le mot de passe, la règle du mot de passe sous le champ et le bouton S’inscrire.',
        caption: 'Le formulaire d’inscription. La règle du mot de passe est écrite sous le champ.',
      },
    },
    {
      heading: 'Confirmer votre e-mail',
      paragraphs: [
        'Après l’inscription, la page indique **Vérifiez vos e-mails**. L’e-mail contient un lien valable une fois, pendant 24 heures.',
        'Ouvrez le lien. La page **Terminez la création de votre compte** demande le mot de passe que vous venez de choisir. Saisissez-le et appuyez sur **Créer mon compte** : votre compte est créé et votre adresse est déjà confirmée.',
        'Pas d’e-mail ? Regardez dans les indésirables, puis utilisez **Renvoyer l’e-mail** (une fois par minute). Si vous vous êtes trompé d’adresse, **Utiliser une autre adresse** vous ramène au formulaire.',
      ],
    },
    {
      heading: 'Choisir comment commencer',
      paragraphs: [
        'À la première connexion, **Bienvenue sur Thoughty** vous demande ce qui vous amène :',
      ],
      steps: [
        '**Un journal quotidien** : choisissez un premier modèle, ou **Une page blanche**, puis appuyez sur **Commencer à écrire**. Le modèle devient celui de votre journal par défaut : chaque nouvelle entrée part de lui.',
        '**L’histoire de ma vie** : ouvre les mémoires guidées.',
        '**Je viens d’une autre application** : ouvre les imports depuis Day One, Journey, les notes quotidiennes d’Obsidian ou de Logseq, et Google Keep.',
        '**Passer et ouvrir mon journal** : ouvre le journal tel quel.',
      ],
      screenshot: {
        id: 'welcome-page',
        alt: 'La page Bienvenue sur Thoughty avec trois choix : Un journal quotidien, L’histoire de ma vie et Je viens d’une autre application, et un lien pour passer.',
        caption: 'La page de bienvenue n’apparaît qu’une fois, à la première connexion.',
      },
    },
  ],
  tips: [
    'Les pages d’inscription suivent la langue et le thème de votre navigateur. Le sélecteur **EN** / **FR** / **ES** en haut change la langue, et votre nouveau compte la garde.',
    'Vous pouvez changer de modèle plus tard dans **Gérer les journaux**.',
  ],
  limits: [
    'Par confidentialité, la page dit la même chose pour toutes les adresses. Si l’adresse a déjà un compte, l’e-mail explique à son titulaire comment se connecter ou réinitialiser son mot de passe.',
    'Certains serveurs proposent aussi **Continuer avec SSO** ou un bouton Google. Ils n’apparaissent que si le serveur est configuré pour.',
  ],
};

export default article;
