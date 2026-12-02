import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'places',
  category: 'writing',
  title: 'Ajouter un lieu à une entrée',
  summary: 'Ajoutez un lieu à une entrée, tapé ou pris de la position de votre appareil quand vous le demandez, et gardez-le privé.',
  route: '/profile',
  related: ['composer', 'export-entries', 'make-a-book', 'import-day-one', 'privacy-blur'],
  sections: [
    {
      heading: 'Activer les lieux',
      steps: [
        'Ouvrez **Profil** › **Apparence**.',
        'Activez **Lieux des entrées**.',
        'Appuyez sur **Enregistrer**. L’éditeur et la modification d’une entrée ont désormais un champ **Lieu**.',
      ],
    },
    {
      heading: 'Ajouter un lieu',
      steps: [
        'Dans l’éditeur, tapez le lieu dans **Lieu**, comme une ville, un café ou un sentier, jusqu’à 200 caractères.',
        'Ou appuyez sur **Utiliser ma position** : votre navigateur demande une fois si Thoughty peut savoir où vous êtes, puis ajoute les coordonnées à côté du nom. **Retirer les coordonnées** les enlève.',
        'Enregistrez l’entrée. Sa carte dans le journal affiche le lieu.',
      ],
      screenshot: {
        id: 'entry-place',
        alt: 'L’éditeur avec le champ Lieu rempli par Le vieux phare, sous l’humeur, à côté du bouton Utiliser ma position.',
        caption: 'Un lieu, tapé dans l’éditeur.',
      },
      paragraphs: [
        'La position de votre appareil n’est lue que lorsque vous appuyez sur **Utiliser ma position**, jamais autrement. Si l’accès est refusé ou la position introuvable, le champ le dit et vous pouvez toujours taper le lieu.',
      ],
    },
  ],
  tips: [
    'Les entrées importées de Day One et Journey gardent leurs lieux. La modification d’une entrée qui en a un affiche le champ, même avec le réglage désactivé, pour le changer ou l’effacer.',
    'Une capsule temporelle scellée cache son lieu avec le reste, et le montre une fois ouverte.',
  ],
  limits: [
    'Un lieu est privé. Il n’apparaît jamais dans le fil public ni par un lien de partage privé, et la synchronisation cloud et les exports le laissent de côté, sauf un export JSON fait avec **Inclure les lieux**. Un livre ne l’imprime qu’avec **Afficher les lieux des entrées** coché.',
    'Le lieu de l’éditeur reste sur cet appareil, comme sa date et son heure : il ne fait pas partie du brouillon que vos autres appareils proposent.',
    'Il n’y a ni carte ni météo.',
  ],
};

export default article;
