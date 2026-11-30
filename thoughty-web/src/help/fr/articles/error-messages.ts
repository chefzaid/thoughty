import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'error-messages',
  category: 'troubleshooting',
  title: 'Ce que veut dire un message d’erreur',
  summary: 'Les messages que Thoughty affiche quand quelque chose ne va pas, ce que veut dire chacun et que faire.',
  related: ['offline', 'cant-sign-in', 'feature-turned-off', 'contact-support'],
  sections: [
    {
      heading: 'Réessayez plus tard',
      paragraphs: [
        '« Une erreur est survenue sur le serveur. Réessayez plus tard. », « Ce service est indisponible pour le moment. Réessayez plus tard. » et « Un service externe n’a pas répondu. Réessayez plus tard. » Le problème vient du serveur ou d’un service qu’il utilise, comme l’e-mail, l’IA ou le stockage cloud. Vous n’y êtes pour rien : patientez un instant, puis réessayez.',
        '« Trop de tentatives. Patientez un instant et réessayez. » Thoughty limite la fréquence de certaines actions, comme la connexion ou l’envoi d’e-mails. Patientez quelques minutes.',
      ],
    },
    {
      heading: 'Rechargez et réessayez',
      paragraphs: [
        '« Ceci entre en conflit avec une modification faite ailleurs. Rechargez et réessayez. » Quelque chose a changé dans un autre onglet ou sur un autre appareil : rechargez la page pour le voir.',
        '« Ce brouillon a été modifié sur un autre appareil. » L’éditeur demande s’il faut **Prendre cette version** ou **Garder cette version**.',
        '« Vos paramètres n\'ont pas encore pu être lus : ce changement n\'a pas été enregistré. Rechargez la page et réessayez. » La page s’est ouverte avant que vos réglages puissent être lus : rechargez-la avant de les changer.',
      ],
    },
    {
      heading: 'Connectez-vous ou déverrouillez',
      paragraphs: [
        '« Veuillez vous reconnecter. » Votre session est terminée : reconnectez-vous. « Ce contenu est verrouillé. Défloutez-le avec votre code pour le voir. » L’entrée ou son journal est verrouillé par votre code. « Choisissez d’abord un code dans votre profil. » Verrouiller demande un code.',
      ],
    },
    {
      heading: 'Vérifiez ce que vous avez envoyé',
      paragraphs: [
        '« Certaines informations envoyées sont manquantes ou invalides. » Un champ est vide ou n’a pas la forme attendue : vérifiez ce que vous avez tapé. « C’est trop volumineux pour être envoyé. » et « Ce fichier dépasse la taille maximale autorisée. » Un fichier peut faire jusqu’à 5 Mo, une vidéo jusqu’à 50 Mo. « Ce type de fichier ne peut pas être joint. » On peut joindre des images, des PDF, du texte, de l’audio et de la vidéo.',
        '« Introuvable. » L’élément a été supprimé, peut-être sur un autre appareil, ou le lien est faux. « Vous n’êtes pas autorisé à faire ceci. » Il appartient à quelqu’un d’autre, ou demande des droits que vous n’avez pas.',
      ],
    },
  ],
  tips: [
    'Cherchez les mots d’un message dans le centre d’aide : l’article de la fonction concernée cite ses propres messages.',
  ],
  limits: [
    'Toujours bloqué ? Écrivez-nous depuis la page Contact, avec le message et ce que vous faisiez.',
  ],
};

export default article;
