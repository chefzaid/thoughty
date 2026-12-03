import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'read-only-maintenance',
  category: 'troubleshooting',
  title: 'Thoughty est en lecture seule',
  summary: 'Pendant une maintenance, vous pouvez vous connecter et tout lire, mais rien ne peut être enregistré pendant un moment. Ce que vous écrivez reste où il est.',
  related: ['offline', 'error-messages', 'feature-turned-off', 'composer'],
  sections: [
    {
      heading: 'Ce que vous voyez',
      paragraphs: [
        'Pendant que l’équipe qui gère votre serveur y travaille, par exemple pour mettre à jour sa base de données, Thoughty passe un moment en lecture seule. Une bannière en haut de l’app indique « Thoughty est en lecture seule pour maintenance. », parfois avec quelques mots de l’équipe, comme l’heure de fin prévue.',
        'Un enregistrement tenté entre-temps indique « Thoughty est en lecture seule pour maintenance, donc rien n’a été enregistré. Ce que vous avez écrit est toujours là : réessayez une fois la maintenance terminée. »',
      ],
    },
    {
      heading: 'Ce qui fonctionne toujours',
      paragraphs: [
        'Vous pouvez vous connecter et vous déconnecter, lire votre journal, y chercher, déverrouiller vos journaux verrouillés avec votre code et télécharger vos livres et exports. Les pages ouvertes continuent de se mettre à jour.',
      ],
    },
    {
      heading: 'Que faire',
      steps: [
        'Laissez ce que vous écriviez où il est : l’éditeur garde votre texte, votre titre et vos tags après un enregistrement refusé.',
        'Une fois la bannière disparue, appuyez de nouveau sur **Enregistrer**.',
      ],
      paragraphs: [
        'Les e-mails et rappels prévus pendant la maintenance partent une fois celle-ci terminée.',
      ],
    },
    {
      heading: 'Annonces',
      paragraphs: [
        'L’équipe peut aussi publier une courte annonce en haut de l’app, par exemple pour prévenir d’une maintenance. Elle s’affiche dans votre langue, ou en anglais quand elle n’a pas été écrite dans la vôtre, sinon dans une autre langue écrite. Appuyez sur **Masquer cette annonce** pour la cacher : elle reste cachée sur tous vos appareils jusqu’à la publication d’une nouvelle annonce.',
      ],
    },
  ],
  limits: [
    'Seule l’équipe qui gère votre serveur peut mettre fin à la maintenance.',
    'Aucun compte ne peut être créé pendant que Thoughty est en lecture seule.',
  ],
};

export default article;
