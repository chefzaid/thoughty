import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'writing-reminder-email',
  category: 'notifications-and-emails',
  title: 'Recevoir un rappel pour écrire',
  summary: 'Un court e-mail à l’heure choisie les jours où vous n’avez pas encore écrit, pour tous vos journaux ou pour un seul.',
  route: '/profile',
  related: ['email-choices', 'quiet-mode', 'diaries', 'unsubscribe'],
  sections: [
    {
      heading: 'L’activer',
      steps: [
        'Ouvrez **Profil** et trouvez **Rappel d’écriture par e-mail**.',
        'Activez **Me rappeler d’écrire par e-mail**.',
        'Choisissez l’**Heure d’envoi** (20:00 si vous ne la changez pas), le **Fuseau horaire** et le **Journal**, ou **Tous les journaux**.',
      ],
      paragraphs: [
        'Chaque jour sans entrée dans ce journal (ou dans aucun journal), l’e-mail arrive à cette heure. Il dit combien de jours d’affilée une entrée aujourd’hui prolongerait, et son lien ouvre l’éditeur sur ce journal.',
      ],
    },
    {
      heading: 'Un rappel pour un seul journal',
      steps: [
        'Dans **Gérer les journaux**, modifiez le journal.',
        'Sous **Rappel d’écriture**, choisissez une heure au lieu de **Comme dans le profil**, et enregistrez.',
      ],
      paragraphs: [
        'Ce journal a alors son propre rappel, chaque jour sans entrée dans ce journal, même si celui du profil est désactivé. Il utilise le fuseau horaire du rappel de votre profil.',
      ],
    },
  ],
  tips: [
    'En mode calme, l’e-mail ne donne pas le nombre de jours.',
  ],
  limits: [
    'L’e-mail ne contient rien de votre journal : ni titre, ni texte.',
    'Les entrées de la corbeille ne comptent pas comme écrites.',
    'Son lien pour arrêter les rappels les arrête tous, celui du profil et ceux de chaque journal.',
  ],
};

export default article;
