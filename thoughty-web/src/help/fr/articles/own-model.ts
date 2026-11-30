import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'own-model',
  category: 'ai',
  title: 'Utiliser votre propre modèle, et transcrire sur votre appareil',
  summary: 'Envoyez l’IA d’un journal à un modèle que vous faites tourner, comme Ollama, et transcrivez ses enregistrements sans qu’ils quittent votre appareil.',
  route: '/profile',
  related: ['diary-ai-choice', 'ai-key-and-models', 'attachments', 'dictation', 'local-model-problems'],
  sections: [
    {
      heading: 'Connecter votre serveur de modèle',
      steps: [
        'Faites tourner un serveur compatible OpenAI, comme Ollama, LM Studio ou llama.cpp, et téléchargez-y un modèle.',
        'Autorisez l’adresse de Thoughty sur ce serveur : pour Ollama, mettez-la dans `OLLAMA_ORIGINS` ; dans LM Studio, activez CORS.',
        'Dans **Profil** › **Configuration IA**, sous **Votre propre modèle**, remplissez l’**Adresse du serveur** (par exemple `http://localhost:11434/v1` pour Ollama) et le nom du **Modèle**. N’ajoutez une **Clé d\'API (facultative)** que si votre serveur en demande une.',
        'Appuyez sur **Tester la connexion**, puis sur **Enregistrer le serveur**.',
      ],
      screenshot: {
        id: 'local-model-panel',
        alt: 'Le panneau Votre propre modèle avec l’adresse http://localhost:11434/v1, le modèle llama3.2:latest, un champ de clé vide, les boutons Enregistrer le serveur et Tester la connexion, et le message disant que llama3.2:latest est prêt sur le serveur.',
        caption: 'Un serveur de modèle sur cet ordinateur, testé et prêt.',
      },
      paragraphs: [
        'Quand quelque chose ne va pas, **Tester la connexion** dit quoi : le serveur est injoignable, n’autorise pas ce site (il montre l’adresse à autoriser), a refusé la clé, ou n’a pas le modèle.',
      ],
    },
    {
      heading: 'L’utiliser pour un journal',
      paragraphs: [
        'Dans **Gérer les journaux**, réglez l’**IA** du journal sur **Mon propre modèle uniquement**. Son **Reformuler**, son **Auto Tag** et les tags à l’enregistrement, **Résumer l\'entrée**, **Discuter avec l\'IA**, **S\'inspirer**, la reformulation groupée et, pour des mémoires dans ce journal, les questions de relance partent alors de votre navigateur directement vers votre serveur, jamais par Thoughty. Aucune confirmation n’est demandée, puisque le serveur est le vôtre.',
        'La discussion sur une entrée n’est gardée que dans ce navigateur, et effacée quand vous vous déconnectez.',
      ],
    },
    {
      heading: 'Les enregistrements sont transcrits sur cet appareil',
      paragraphs: [
        'Les enregistrements d’un tel journal ne sont pas envoyés à votre serveur de modèle : son adresse ne sert qu’au modèle de discussion. Quand vous enregistrez une entrée avec un enregistrement, votre navigateur le transcrit tout seul, avec un modèle de reconnaissance vocale. Thoughty ne garde que le texte, comme transcription de l’enregistrement.',
        'La première fois, le modèle est téléchargé dans votre navigateur (quelques dizaines de mégaoctets) et la carte de l’enregistrement montre la progression ; ensuite il est gardé. En cas d’échec, la carte dit pourquoi, avec **Réessayer**.',
      ],
    },
  ],
  tips: [
    'Pour un serveur ailleurs sur votre réseau, utilisez une adresse `https` avec un certificat que votre navigateur reconnaît.',
    'Dans vos autres journaux, **Transcrire l\'audio** sur un enregistrement l’envoie plutôt au fournisseur d’IA de Thoughty.',
  ],
  limits: [
    'L’adresse, le modèle et la clé ne restent que dans ce navigateur : réglez chaque appareil à part. La clé est oubliée quand vous vous déconnectez.',
    'Le `http` simple ne marche que pour un serveur sur cet appareil (`localhost` ou `127.0.0.1`).',
    'Les tags à l’enregistrement ne sont ajoutés que tant que Thoughty est ouvert. Les fonctions qui lisent tout votre journal et la prose d’IA d’un livre laissent ce journal de côté.',
    'La transcription sur l’appareil demande un navigateur récent avec WebAssembly, les Web Workers et Web Audio, et assez de mémoire.',
  ],
};

export default article;
