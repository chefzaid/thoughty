import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'local-model-problems',
  category: 'troubleshooting',
  title: 'Votre propre modèle ne se connecte pas',
  summary: 'Ce que veut dire chaque message de Tester la connexion, et comment corriger l’adresse, les réglages du serveur ou le modèle.',
  route: '/profile',
  related: ['own-model', 'diary-ai-choice', 'ai-not-available'],
  sections: [
    {
      heading: 'Testez d’abord',
      paragraphs: [
        'Dans **Profil** › **Configuration IA**, sous **Votre propre modèle**, appuyez sur **Tester la connexion**. Il dit « Connecté : » et le nom du modèle quand tout va bien, et sinon ce qui ne va pas.',
      ],
    },
    {
      heading: 'Le serveur est injoignable',
      paragraphs: [
        '« Impossible de joindre votre serveur de modèle. » Vérifiez que le serveur tourne à l’**Adresse du serveur** indiquée, qu’un serveur `https` a un certificat auquel ce navigateur fait confiance, et, si votre navigateur demande si ce site peut accéder aux applications de cet appareil ou de votre réseau, autorisez-le.',
        '« Le http simple ne fonctionne que pour un serveur sur cet appareil (localhost ou 127.0.0.1). » Un serveur ailleurs demande une adresse `https`, ou un port redirigé vers cet appareil (un tunnel SSH).',
        '« Aucune API compatible OpenAI n\'a répondu à cette adresse. » L’adresse se termine en général par `/v1`, comme `http://localhost:11434/v1` pour Ollama.',
      ],
    },
    {
      heading: 'Le serveur répond, mais refuse',
      paragraphs: [
        '« Votre serveur de modèle a répondu mais n\'autorise pas ce site. » Autorisez l’adresse qu’indique le panneau : pour Ollama, mettez-la dans `OLLAMA_ORIGINS` puis redémarrez Ollama ; dans LM Studio, activez CORS dans les réglages du serveur.',
        '« Votre serveur de modèle a refusé la clé d\'API. » Vérifiez la **Clé d\'API (facultative)**, ou laissez-la vide si votre serveur n’en demande pas.',
        '« Votre serveur de modèle n\'a pas ce modèle. » Vérifiez le nom du **Modèle**, ou téléchargez-le d’abord (pour Ollama, `ollama pull` suivi de son nom). Le panneau liste les modèles de votre serveur.',
      ],
    },
    {
      heading: 'Il se connecte, mais répond mal',
      paragraphs: [
        '« Votre modèle a mis trop de temps à répondre. » Réessayez, ou utilisez un modèle plus petit. « Votre modèle a répondu, mais pas sous la forme demandée. » Réessayez, ou utilisez un modèle plus grand.',
      ],
    },
  ],
  limits: [
    'L’adresse, le modèle et la clé ne sont gardés que dans ce navigateur : configurez chaque appareil séparément. Un journal réglé sur **Mon propre modèle uniquement** dit « Ce journal n\'utilise que votre propre modèle. Configurez d\'abord son adresse dans Profil › Configuration IA. » sur un appareil qui ne les a pas.',
    'Si ce navigateur ne peut pas enregistrer de données pour le site, l’enregistrement dit « Ce navigateur n\'a pas pu garder ces réglages. »',
  ],
};

export default article;
