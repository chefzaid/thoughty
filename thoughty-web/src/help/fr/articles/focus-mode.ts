import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'focus-mode',
  category: 'writing',
  title: 'Écrire en mode concentration',
  summary: 'Un éditeur en plein écran sans rien autour, avec un compteur de mots et un minuteur facultatif.',
  route: '/journal',
  related: ['composer', 'dictation', 'first-entry'],
  sections: [
    {
      heading: 'Ouvrir et quitter le mode concentration',
      steps: [
        'Dans l’éditeur, appuyez sur **Écrire en mode concentration** (le carré aux quatre coins), ou sur `Ctrl+Maj+F`.',
        'Écrivez. La ligne où vous êtes reste au milieu de l’écran.',
        'Appuyez sur **Terminé**, `Échap` ou `Ctrl+Maj+F` pour revenir. Votre texte reste dans l’éditeur, prêt à être enregistré.',
      ],
      screenshot: {
        id: 'focus-mode',
        alt: 'Le mode concentration : une grande zone d’écriture avec le texte de l’entrée, et une fine barre en haut avec le nombre de mots, l’objectif de la séance et le menu du sprint chronométré.',
        caption: 'Le mode concentration, avec le nombre de mots et le minuteur en haut.',
      },
    },
    {
      heading: 'Se fixer un objectif ou un minuteur',
      steps: [
        '**Objectif de la séance en mots** : tapez un nombre pour suivre votre progression.',
        '**Sprint chronométré** : choisissez 5, 10 ou 15 minutes. Un discret compte à rebours tourne à côté du nombre de mots.',
      ],
      paragraphs: [
        'À la fin du temps, une note calme indique combien de mots vous avez écrits, avec **Continuer** et **M’arrêter ici**. Ni son ni notification.',
      ],
    },
  ],
  tips: [
    'Le mode concentration s’ouvre aussi depuis l’édition d’une entrée, pour la réécrire au calme.',
    'Le navigateur retient la durée de sprint choisie. **Désactivé** l’oublie.',
  ],
  limits: [
    'Avec le mode calme activé (**Profil** › **Apparence**), le nombre de mots et l’objectif sont masqués. Le minuteur reste.',
  ],
};

export default article;
