import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'writing-reminder-email',
  category: 'notifications-and-emails',
  title: 'Recevoir un rappel pour écrire',
  summary: 'Un court e-mail ou une notification sur vos appareils à l’heure choisie, les jours où vous n’avez pas encore écrit, pour tous vos journaux ou pour un seul.',
  route: '/profile',
  related: ['email-choices', 'install-thoughty', 'quiet-mode', 'diaries', 'unsubscribe'],
  sections: [
    {
      heading: 'L’activer',
      steps: [
        'Ouvrez **Profil** et trouvez **Rappel d’écriture par e-mail**.',
        'Activez **Me rappeler d’écrire par e-mail**.',
        'Choisissez l’**Heure d’envoi** (20:00 si vous ne la changez pas), et le **Journal**, ou **Tous les journaux**. L’heure est celle de votre fuseau horaire, réglé dans **Profil** › **Heure et calendrier**.',
      ],
      paragraphs: [
        'Chaque jour sans entrée dans ce journal (ou dans aucun journal), l’e-mail arrive à cette heure. Il dit combien de jours d’affilée une entrée aujourd’hui prolongerait, et son lien ouvre l’éditeur sur ce journal.',
      ],
    },
    {
      heading: 'Sur votre téléphone ou votre ordinateur',
      steps: [
        'Sur l’appareil, ouvrez **Profil** et trouvez **Rappel d’écriture sur vos appareils**.',
        'Activez **Rappel d’écriture sur cet appareil**, et autorisez les notifications quand le navigateur le demande.',
      ],
      paragraphs: [
        'Le rappel arrive alors sur cet appareil en notification, les mêmes jours, à la même heure et pour le même journal que l’e-mail, que l’e-mail soit activé ou non. Appuyer dessus ouvre l’éditeur sur ce journal. Activez-le dans chaque navigateur où vous le voulez : ils sont listés sous **Appareils avec le rappel**, avec la date d’ajout de chacun, et **Retirer** l’arrête sur n’importe lequel.',
      ],
      screenshot: {
        id: 'writing-reminder-device',
        alt: 'La section Rappel d’écriture sur vos appareils du profil : Rappel d’écriture sur cet appareil est activé, et Appareils avec le rappel liste Safari sur iOS, ajouté le 2 mai 2026, et Chrome sur Linux, marqué Cet appareil, chacun avec un bouton Retirer.',
        caption: 'Le rappel sur cet appareil, et tous les appareils qui l’ont.',
      },
    },
    {
      heading: 'Un rappel pour un seul journal',
      steps: [
        'Dans **Gérer les journaux**, modifiez le journal.',
        'Sous **Rappel d’écriture**, choisissez une heure au lieu de **Comme dans le profil**, et enregistrez.',
      ],
      paragraphs: [
        'Ce journal a alors son propre rappel, chaque jour sans entrée dans ce journal, même si celui du profil est désactivé. Il utilise votre fuseau horaire, comme chaque rappel, et arrive aussi sur vos appareils qui ont le rappel.',
      ],
    },
  ],
  tips: [
    'En mode calme, l’e-mail et la notification ne donnent pas le nombre de jours.',
    'Sur iPhone et iPad, les notifications demandent que Thoughty soit installé sur l’écran d’accueil : activez le rappel depuis l’application installée.',
  ],
  limits: [
    'L’e-mail et la notification ne contiennent rien de votre journal : ni titre, ni texte. La notification passe par le service de notifications de votre navigateur (Google, Mozilla, Microsoft ou Apple), chiffrée pour votre appareil.',
    'Les entrées de la corbeille ne comptent pas comme écrites.',
    'Le lien de l’e-mail pour arrêter les rappels arrête tous les e-mails, celui du profil et ceux de chaque journal ; les notifications ne s’arrêtent que depuis **Rappel d’écriture sur cet appareil** ou **Retirer**.',
    'Se déconnecter laisse le rappel sur cet appareil : désactivez-le d’abord sur place, ou retirez l’appareil depuis un autre.',
  ],
};

export default article;
