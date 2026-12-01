import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'meaning-search',
  category: 'search-and-filters',
  title: 'Chercher par sens',
  summary: 'Retrouvez des entrées sur une idée, même quand elles n’emploient pas vos mots, avec l’IA.',
  route: '/journal',
  related: ['search-entries', 'filters', 'saved-searches', 'ai-overview'],
  sections: [
    {
      heading: 'Chercher une idée',
      steps: [
        'Dans **Écriture** › **Journal**, appuyez sur **Sens** à côté de la barre de recherche.',
        'Décrivez ce que vous cherchez dans **Rechercher par sens ou par idée...**, par exemple `les jours où j’étais fier de mon travail`.',
        'Appuyez sur `Entrée` ou sur **Rechercher par sens**. Les entrées les plus proches s’affichent, avec le nombre d’entrées lues.',
      ],
      paragraphs: [
        '**Mots-clés** vous ramène à la recherche habituelle par mots.',
      ],
    },
  ],
  tips: [
    'Les filtres s’appliquent toujours : vous pouvez chercher une idée dans un tag, une humeur ou une période de vie.',
    'Une recherche enregistrée peut garder une recherche par sens. Elle est relancée à chaque affichage.',
  ],
  limits: [
    'La recherche par sens utilise l’IA. **Sens** n’apparaît que si l’IA est activée sur le serveur et pour le journal où vous êtes.',
    'Avec **Tous les journaux**, les journaux dont l’IA est désactivée sont laissés de côté, et le résultat le dit.',
    'Seules vos 100 entrées les plus récentes sont lues. Le résultat le dit quand des entrées ont été laissées de côté.',
    'Dans un journal partagé avec vous, les entrées des autres membres sont aussi cherchées, mais seulement avec la clé d’IA de Thoughty : avec votre propre clé OpenRouter, seules les vôtres le sont.',
  ],
};

export default article;
