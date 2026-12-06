import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'email-not-arriving',
  category: 'troubleshooting',
  title: 'Un e-mail de Thoughty n’est pas arrivé',
  summary: 'Où peut être un lien d’inscription, un lien de réinitialisation, un code ou un e-mail choisi qui manque, et comment le redemander.',
  related: ['verify-email', 'create-account', 'change-password', 'email-choices', 'cant-sign-in'],
  sections: [
    {
      heading: 'Premières vérifications',
      steps: [
        'Attendez quelques minutes, puis regardez dans vos courriers indésirables.',
        'Vérifiez que vous avez tapé la bonne adresse. Sur la page d’inscription, **Utiliser une autre adresse** vous ramène au formulaire.',
        'Redemandez-le : **Renvoyer l’e-mail** après l’inscription (une fois par minute), **Renvoyer le code** pour un code de connexion, **Renvoyer l\'email de vérification** dans **Profil**, ou de nouveau **Mot de passe oublié ?** pour un lien de réinitialisation.',
      ],
    },
    {
      heading: 'Un lien qui ne marche pas',
      paragraphs: [
        'Chaque lien ne marche qu’une fois : les liens d’inscription et de vérification pendant 24 heures, un lien de réinitialisation pendant une heure. Seul le lien de réinitialisation le plus récent marche : utilisez le dernier e-mail reçu.',
      ],
    },
    {
      heading: 'Un e-mail que vous avez activé',
      paragraphs: [
        '« Ce jour-là », le bilan mensuel, le bilan de l’année, le rappel d’écriture et la question des mémoires ne partent que vers une adresse vérifiée. Si la section de **Profil** dit « Nous ne pouvons pas encore vous écrire : votre adresse e-mail doit être vérifiée et ce serveur doit pouvoir envoyer des e-mails. », vérifiez d’abord votre adresse.',
        'Chacun indique aussi quand il peut arriver. Un jour, un mois ou une année sans rien à raconter n’envoie rien, et le rappel d’écriture n’arrive pas un jour où vous avez déjà écrit. Vérifiez l’**Heure d’envoi**, et votre fuseau horaire dans **Profil** › **Heure et calendrier**.',
      ],
    },
  ],
  tips: [
    'Ajoutez l’adresse de Thoughty à vos contacts pour que ses e-mails ne soient pas filtrés.',
  ],
  limits: [
    'Un lien de réinitialisation n’est envoyé que si un compte a cette adresse, mais la page dit la même chose dans les deux cas, par discrétion.',
    '« L’envoi d’e-mails n’est pas configuré sur ce serveur. » Votre serveur ne peut envoyer aucun e-mail : demandez à la personne qui le gère.',
    'Trop de demandes d’e-mail disent « Trop de tentatives. Patientez un instant et réessayez. »',
  ],
};

export default article;
