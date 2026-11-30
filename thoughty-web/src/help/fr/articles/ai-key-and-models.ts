import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'ai-key-and-models',
  category: 'ai',
  title: 'Utiliser votre propre clé et choisir les modèles',
  summary: 'Utilisez la clé d’IA du serveur ou votre propre clé OpenRouter, suivez ce qu’elle coûte, et choisissez un modèle par tâche.',
  route: '/profile',
  related: ['ai-overview', 'own-model', 'auto-tag', 'diary-ai-choice'],
  sections: [
    {
      heading: 'La clé du serveur ou la vôtre',
      paragraphs: [
        'Sous **Clé API OpenRouter**, une ligne dit quelle clé utilisent vos requêtes d’IA : **Clé du serveur utilisée** quand votre serveur en fournit une, **Clé personnelle active** quand vous avez ajouté la vôtre, ou **Aucune clé API disponible**.',
      ],
      steps: [
        'Créez une clé sur le site d’OpenRouter (le lien **Clés OpenRouter** l’ouvre).',
        'Collez-la dans le champ de la clé et appuyez sur **Enregistrer la clé**.',
        'Désormais, toutes vos requêtes d’IA utilisent votre clé et sont facturées sur votre compte OpenRouter. **Supprimer la clé** revient à la clé du serveur.',
      ],
      screenshot: {
        id: 'ai-configuration',
        alt: 'La section Configuration IA : le champ de la clé API OpenRouter avec Clé du serveur utilisée, le Modèle openai/gpt-4o-mini, la limite de tags automatiques à 0, et les modèles par tâche, chacun sur Utiliser le modèle par défaut.',
        caption: 'Configuration IA, avec la clé du serveur.',
      },
    },
    {
      heading: 'Suivre votre utilisation',
      paragraphs: [
        'Avec votre propre clé, le **Tableau d\'utilisation** montre les jetons, les requêtes et le coût de votre activité dans Thoughty sur les 30 derniers jours, au total et **Par tâche** (comme **Tags**, **Discussion** ou **Résumés**), et ce que votre clé a dépensé chez OpenRouter.',
        'Les appels faits avant que Thoughty n’enregistre la tâche de chaque appel apparaissent comme **Non enregistrée**.',
      ],
    },
    {
      heading: 'Choisir les modèles',
      steps: [
        'Choisissez le **Modèle** par défaut dans la liste, ou tapez son nom.',
        'Sous **Modèles par tâche**, choisissez si vous voulez un autre modèle pour une tâche : les tags, les corrections d’écriture, la discussion sur une entrée, l’analyse du ton, les résumés, S’inspirer ou le tissage des livres. **Utiliser le modèle par défaut** garde le modèle par défaut.',
        'Appuyez sur **Enregistrer** en bas de la page.',
      ],
    },
  ],
  tips: [
    'Un petit modèle est moins cher et plus rapide pour les tags et les corrections ; gardez-en un plus fort pour les discussions et les livres.',
  ],
  limits: [
    'Votre clé est vérifiée auprès d’OpenRouter avant d’être gardée, stockée chiffrée et montrée seulement par ses derniers caractères. Elle n’est pas dans le téléchargement de vos données.',
    'Le tableau d’utilisation demande votre propre clé.',
  ],
};

export default article;
