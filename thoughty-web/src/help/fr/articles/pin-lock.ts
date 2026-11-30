import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'pin-lock',
  category: 'privacy-and-account',
  title: 'Verrouiller un journal ou une entrée par un code',
  summary: 'Cachez un journal entier ou une seule entrée derrière un code à 4 chiffres, et défloutez-les seulement en le tapant.',
  route: '/profile',
  related: ['privacy-blur', 'diaries', 'what-is-encrypted', 'entry-visibility'],
  sections: [
    {
      heading: 'Choisir votre code',
      steps: [
        'Ouvrez **Profil** et trouvez **Verrou par code** dans la section **Confidentialité**.',
        'Tapez 4 chiffres dans **Nouveau code** puis dans **Retapez le code**.',
        'Appuyez sur **Enregistrer le code**. Un seul code déverrouille tout ce que vous verrouillez.',
      ],
    },
    {
      heading: 'Verrouiller un journal ou une entrée',
      steps: [
        'Pour un journal : dans **Gérer les journaux**, appuyez sur le bouton de verrou à côté de lui.',
        'Pour une entrée : ouvrez **Plus d\'actions** sur elle et choisissez **Verrouiller par code**.',
        'Confirmez avec **Verrouiller**. Les entrées publiques deviennent privées, et leurs liens de partage ne s’ouvrent plus tant qu’elles sont verrouillées.',
      ],
      paragraphs: [
        'Une entrée verrouillée s’affiche comme une carte avec son titre et des barres grises à la place du texte : les mots ne sont même pas envoyés à votre navigateur.',
      ],
      screenshot: {
        id: 'locked-entry',
        alt: 'Une entrée verrouillée dans le journal : un cadenas, le titre Balade au bord de la rivière, Verrouillée par votre code, des barres grises à la place du texte et le bouton Déflouter avec le code.',
        caption: 'Une entrée verrouillée, jusqu’à ce que vous tapiez votre code.',
      },
    },
    {
      heading: 'Lire vos entrées verrouillées',
      paragraphs: [
        'Appuyez sur **Déflouter avec le code** sur une entrée verrouillée, ou affichez le texte flouté avec le bouton en forme d’œil du menu (ou `Ctrl+Maj+E`). Tapez votre code et appuyez sur **Déflouter**. Tout ce que vous avez verrouillé s’affiche jusqu’à 15 minutes sans activité, jusqu’à ce que vous floutiez à nouveau le texte, fermiez ou rechargiez l’onglet, ou vous déconnectiez.',
        'D’ici là, les entrées verrouillées restent hors de la recherche, des Moments forts, de la lecture, des tags, des statistiques, du bilan de l’année, des livres, des exports et des fonctions d’IA, et aucun e-mail ni synchronisation cloud ne les contient jamais.',
      ],
    },
  ],
  tips: [
    'Une entrée d’un journal verrouillé indique **Verrouillée avec son journal** dans son menu.',
    'Changez le code avec **Changer le code** et votre **Code actuel**. Vous l’avez oublié ? Appuyez sur **Code oublié ?** et utilisez le **Mot de passe du compte** (et le **Code reçu par e-mail** si la double authentification est activée).',
  ],
  limits: [
    'Un verrou par code cache des entrées sur votre compte ; ce n’est pas un chiffrement. Le texte reste sur le serveur tel qu’il était.',
    'Après un code faux, Thoughty indique combien d’essais il reste. Le cinquième faux d’affilée bloque les essais pendant une minute, et chaque nouvel essai faux double l’attente, jusqu’à un jour.',
    '**Supprimer le code** retire aussi tous les verrous.',
    'Le téléchargement de vos données garde aussi les entrées verrouillées, et demande d’abord le code.',
  ],
};

export default article;
