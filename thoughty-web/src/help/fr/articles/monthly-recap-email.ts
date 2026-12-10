import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'monthly-recap-email',
  category: 'notifications-and-emails',
  title: 'Recevoir un bilan mensuel par e-mail',
  summary: 'Le 1er de chaque mois, un e-mail sur le mois écoulé, avec un souvenir d’une année passée.',
  route: '/profile',
  related: ['email-choices', 'year-in-review', 'on-this-day', 'unsubscribe'],
  sections: [
    {
      heading: 'L’activer',
      steps: [
        'Ouvrez **Profil** et trouvez **Bilan mensuel par e-mail**.',
        'Activez **M’envoyer un bilan mensuel par e-mail**.',
        'Choisissez l’**Heure d’envoi** et le **Journal**, ou **Tous les journaux**. L’heure est celle de votre fuseau horaire, réglé dans **Profil** › **Heure et calendrier**.',
      ],
    },
    {
      heading: 'Ce qu’il contient',
      paragraphs: [
        'Le nombre d’entrées, de mots et de jours d’écriture du mois, vos trois tags les plus utilisés, la moyenne des humeurs que vous avez notées, un souvenir du même mois d’une année passée (son titre et au plus ses 200 premiers caractères, avec un lien), et un lien vers votre bilan de l’année.',
        'Avec le Suivi de vie activé, une partie sur vos carnets suit : les éléments du mois de chaque carnet, ses trois premiers titres et combien d’autres.',
      ],
    },
  ],
  tips: [
    'En mode calme, le bilan raconte votre mois en mots plutôt qu’en chiffres.',
    'Le **Bilan de l’année par e-mail**, juste en dessous dans votre profil, fait de même pour toute l’année, le 1er janvier.',
  ],
  limits: [
    'Un mois sans entrée, sans souvenir et sans élément de carnet n’envoie rien.',
    'Le souvenir peut être une entrée privée, puisque l’e-mail ne part qu’à votre adresse vérifiée. Les entrées de la corbeille sont exclues, et aucune IA ne lit vos entrées.',
  ],
};

export default article;
