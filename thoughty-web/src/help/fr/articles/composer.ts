import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'composer',
  category: 'writing',
  title: 'L’éditeur, champ par champ',
  summary: 'Tout ce que peut contenir la zone d’écriture en haut du journal, et ce que fait chaque bouton.',
  route: '/journal',
  related: ['first-entry', 'markdown', 'attachments', 'focus-mode', 'moods', 'time-capsules', 'get-inspired', 'offline', 'templates', 'quick-capture', 'places', 'link-entries'],
  sections: [
    {
      heading: 'Les champs',
      paragraphs: [
        'Seuls le texte et un tag sont nécessaires. Tout le reste est facultatif.',
      ],
      steps: [
        '**Choisir un modèle** remplit l’éditeur avec les questions d’un modèle. **Enregistrer le modèle** garde ce que vous avez écrit comme modèle personnel.',
        '**Titre (facultatif)** : une ligne, jusqu’à 200 caractères.',
        '**Qu\'avez-vous à l\'esprit ?** : votre texte. La zone s’agrandit à mesure que vous écrivez.',
        '**Humeur (facultative)** : de **Très basse** à **Très bonne**, et **Ressentis (facultatifs)** : jusqu’à dix mots, choisis dans la liste ou tapés.',
        'La date, celle du jour sauf si vous la changez, et une heure. **Maintenant** met l’heure actuelle.',
        '**tags...** : tapez un tag et appuyez sur `Entrée`. Les tags déjà utilisés vous sont proposés pendant la saisie.',
      ],
      screenshot: {
        id: 'composer-overview',
        alt: 'L’éditeur avec le menu des modèles, un titre, le texte de l’entrée, les boutons d’humeur de Très basse à Très bonne, les champs de date, d’heure et de tags, et la rangée de boutons qui se termine par Enregistrer.',
        caption: 'L’éditeur, avec un titre, une humeur et un tag.',
      },
    },
    {
      heading: 'Les boutons',
      steps: [
        '**MD** passe du texte brut au Markdown et inversement.',
        '**Écrire en mode concentration** ouvre un éditeur en plein écran.',
        '**Dicter** écrit ce que vous dites, dans les navigateurs qui le permettent.',
        '**Joindre des fichiers** ajoute des images, des enregistrements, des vidéos, des PDF et des fichiers texte.',
        '**Aussi dans…** affiche aussi la nouvelle entrée dans d’autres journaux, en plus de celui où vous écrivez.',
        'Le bouton cadenas choisit qui peut lire l’entrée : **Privé**, ou **Public** quand le partage public est activé.',
        'Le bouton aux deux personnes, **Partager avec des personnes choisies**, ne la fait lire qu’aux abonnés approuvés que vous choisissez.',
        '**Tirer une carte** donne une question écrite à la main sur laquelle écrire. Sans IA.',
        '**Enregistrer** ajoute l’entrée à votre journal.',
      ],
    },
    {
      heading: 'Votre brouillon est gardé',
      paragraphs: [
        'Pendant que vous tapez, l’éditeur enregistre votre brouillon. Une petite mention à côté de **Enregistrer** indique **Brouillon enregistré**.',
        'Ouvrez Thoughty sur un autre appareil : un éditeur vide propose de reprendre votre brouillon, avec **Reprendre** ou **Supprimer**.',
      ],
    },
  ],
  tips: [
    'Écrivez `[[2026-05-12]]` pour renvoyer aux entrées d’un autre jour, `[[2026-05-12#1@maya]]` pour l’entrée d’un coauteur dans un journal partagé, et `@nom` pour mentionner quelqu’un.',
    '**Sceller comme capsule temporelle** cache l’entrée jusqu’au jour choisi, puis vous l’envoie par e-mail.',
    'Avec **Lieux des entrées** activé dans **Profil** › **Apparence**, un champ **Lieu** s’ajoute à l’éditeur.',
  ],
  limits: [
    '**Auto Tag**, **Reformuler** et **S\'inspirer** utilisent l’IA. Ils n’apparaissent que si l’IA est activée sur le serveur et pour le journal où vous écrivez.',
    'Le brouillon garde le texte, le titre, les tags, le format, l’humeur et les ressentis. La date, l’heure, la visibilité et les fichiers restent sur l’appareil utilisé.',
  ],
};

export default article;
