import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'quick-capture',
  category: 'writing',
  title: 'Noter une idée depuis n’importe quelle page',
  summary: 'Avec la capture rapide, attrapez une pensée dans une petite fenêtre au-dessus de la page où vous êtes, enregistrée comme entrée privée du jour.',
  route: '/journal',
  related: ['the-menu', 'composer', 'first-entry', 'auto-tag', 'install-thoughty'],
  sections: [
    {
      heading: 'Écrire une note rapide',
      steps: [
        'Appuyez sur **Capture rapide** (l’éclair dans le menu), ou sur `Ctrl+Maj+Espace` depuis n’importe quelle page, même en pleine saisie (`Cmd+Maj+Espace` sur Mac).',
        'Écrivez. `Entrée` passe à la ligne, et la zone s’agrandit avec votre texte.',
        'Appuyez sur **Enregistrer**, ou sur `Ctrl+Entrée` (`Cmd+Entrée` sur Mac).',
      ],
      paragraphs: [
        'La note est enregistrée comme entrée privée datée d’aujourd’hui dans votre journal par défaut, et vous restez où vous étiez. Un message indique **Enregistrée comme entrée privée du jour.**, avec **Voir l’entrée** pour l’ouvrir.',
      ],
      screenshot: {
        id: 'quick-capture',
        alt: 'La fenêtre Capture rapide au-dessus du journal, avec une note de deux lignes, la phrase qui dit que la note est enregistrée comme entrée privée du jour dans le journal par défaut, l’aide Entrée ajoute une ligne · Ctrl+Entrée enregistre, et les boutons Annuler, Ouvrir dans l’éditeur et Enregistrer.',
        caption: 'Une idée notée au passage, par-dessus n’importe quelle page.',
      },
    },
    {
      heading: 'Noter une valeur ou un élément de carnet',
      steps: [
        'Avec le Suivi de vie activé, ouvrez la capture rapide et choisissez **Valeur** ou **Élément de carnet** sous **Que noter**.',
        'Pour une valeur, choisissez l’**Indicateur** : la valeur vaut pour sa période en cours, ce mois-ci pour un indicateur mensuel. Saisissez la **Valeur** comme dans sa grille : une note, `7:30`, oui ou non, `s.o.`, ou `4 | grippe` avec un repère.',
        'Pour un élément de carnet, choisissez le **Carnet** et donnez un **Titre** à l’élément : il est enregistré comme fait aujourd’hui, et vous ajoutez ses autres champs sur la page du domaine.',
        'Appuyez sur **Enregistrer**. Le message qui suit ouvre le domaine.',
      ],
      paragraphs: [
        'Les indicateurs proposés sont ceux que le point demande, chacun pour sa période en cours. À chaque ouverture, la capture rapide commence sur la note.',
      ],
    },
    {
      heading: 'Besoin de plus de place ?',
      paragraphs: [
        '**Ouvrir dans l’éditeur** emmène votre note dans l’éditeur du journal, après ce qui s’y trouve déjà, pour y ajouter un titre, des tags, une humeur ou des fichiers avant d’enregistrer.',
      ],
    },
  ],
  tips: [
    'Fermer la fenêtre avec **Annuler**, `Échap` ou un clic à côté garde ce que vous avez tapé pour la prochaine fois que vous l’ouvrez.',
    'Avec le tag automatique activé (**Profil** › **Configuration IA** › **Limite de tags automatiques**), la note reçoit ses tags de l’IA ; sinon, elle est enregistrée sans tag.',
  ],
  limits: [
    'Une note rapide est du texte brut, sans titre, heure ni humeur. Si elle ne peut pas être enregistrée, la fenêtre reste ouverte avec votre texte et la raison.',
    'La capture rapide ne s’ouvre pas par-dessus le mode concentration ou une autre fenêtre.',
  ],
};

export default article;
