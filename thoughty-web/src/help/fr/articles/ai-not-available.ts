import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-not-available',
  category: 'troubleshooting',
  title: 'Les fonctions d’IA manquent ou ne répondent pas',
  summary: 'Pourquoi un bouton d’IA n’est pas là ou une requête d’IA est refusée : l’interrupteur du serveur, le choix d’un administrateur pour votre compte, le choix du journal, la clé ou le fournisseur.',
  route: '/profile',
  related: ['ai-overview', 'diary-ai-choice', 'ai-key-and-models', 'local-model-problems', 'feature-turned-off'],
  sections: [
    {
      heading: 'Les boutons d’IA ont disparu partout',
      paragraphs: [
        'Votre serveur a désactivé l’IA pour tout le monde. **Profil** › **Configuration IA** dit alors « Les fonctions d’IA sont désactivées pour le moment. Tout le reste fonctionne normalement, et vos réglages d’IA sont conservés. » Rien n’est perdu : les boutons reviennent quand l’IA est réactivée.',
      ],
    },
    {
      heading: 'L’IA est désactivée pour votre compte seul',
      paragraphs: [
        '« Un administrateur a désactivé les fonctions d’IA pour votre compte. Tout le reste fonctionne comme d’habitude. » Un administrateur de votre serveur a désactivé l’IA pour vous, par exemple après un usage inhabituel : chaque requête d’IA est refusée, avec votre propre clé aussi, et les entrées s’enregistrent avec les tags que vous leur avez donnés. **Configuration IA** indique alors **IA désactivée pour votre compte**, et vos notifications vous ont prévenu au moment du changement.',
        'Votre journal, vos partages et vos réglages d’IA sont conservés. Pour savoir pourquoi, écrivez par la page Contact. Quand l’IA est réactivée, vos notifications le disent et les boutons d’IA marchent de nouveau.',
      ],
    },
    {
      heading: 'L’IA marche dans un journal mais pas dans un autre',
      paragraphs: [
        'Chaque journal a son propre choix **IA** dans **Gérer les journaux**.',
      ],
      steps: [
        '**Désactivée** : aucune fonction d’IA ne lit le journal. Une requête dit « L\'IA est désactivée dans ce journal. Activez-la dans Gérer les journaux pour l\'utiliser ici. »',
        '**Demander à chaque fois** : une fenêtre montre ce qui serait envoyé avant chaque requête. « Ce journal demande avant chaque requête d\'IA. Réessayez pour voir ce qui serait envoyé et le confirmer. »',
        '**Mon propre modèle uniquement** : l’IA du journal part vers votre propre serveur de modèle. « Ce journal n\'utilise que votre propre modèle d\'IA : Thoughty n\'envoie donc pas son texte à son fournisseur d\'IA. Rechargez la page pour utiliser votre modèle. »',
      ],
    },
    {
      heading: 'Une requête d’IA échoue',
      paragraphs: [
        '« Aucune clé API OpenRouter n’est configurée. Ajoutez-en une dans votre profil pour utiliser l’IA. » Votre serveur n’a pas de clé d’IA et vous non plus : ajoutez la vôtre dans **Configuration IA**, qui indique alors **Clé personnelle active**.',
        '« OpenRouter a refusé cette clé API. » Votre clé est fausse ou a été révoquée chez OpenRouter : collez-en une nouvelle, ou appuyez sur **Supprimer la clé** pour revenir à la clé du serveur.',
        '« Le service d’IA n’a pas répondu correctement. Réessayez plus tard. » Le fournisseur ou le modèle a eu un problème : réessayez dans un instant, ou choisissez un autre modèle.',
      ],
    },
  ],
  limits: [
    'L’IA a besoin de quelque chose à lire : « Écrivez d’abord quelque chose dans l’entrée. » ou « Taguez d’abord quelques entrées pour vous en inspirer. »',
    'Les capsules temporelles scellées et les entrées verrouillées ne sont jamais envoyées à l’IA.',
    'La dictée en direct et les cartes de questions (**Tirer une carte**) n’ont pas besoin de l’IA et continuent de marcher.',
  ],
};

export default article;
