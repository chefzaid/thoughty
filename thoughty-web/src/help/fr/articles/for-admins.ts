import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'for-admins',
  category: 'moderation',
  title: 'Pour les administrateurs : modération, IA et réglages de l’app',
  summary: 'Décidez pour les entrées signalées, levez une restriction, choisissez le modèle d’IA de chaque tâche, suivez l’utilisation de l’IA, désactivez l’IA pour un auteur, et publiez une annonce, passez Thoughty en lecture seule ou changez ses limites.',
  route: '/admin/moderation',
  related: ['report-an-entry', 'moderation-decisions', 'appeal-a-decision', 'ai-not-available', 'read-only-maintenance'],
  sections: [
    {
      heading: 'Les signalements',
      paragraphs: [
        'Les administrateurs trouvent le menu **Administration** dans la navigation. **Administration** › **Modération** liste les entrées qui ont des signalements ouverts, les plus graves d’abord, chacune avec son texte et son auteur, les **Raisons données**, le nombre de lecteurs qui l’ont signalée, le **Pré-examen par l’IA** de chaque signalement et les notes des lecteurs, jamais qui a signalé.',
      ],
      screenshot: {
        id: 'moderation-page',
        alt: 'Une entrée signalée d’ines : Gravité faible, Signalée par 2 lecteurs, Publique ; son texte ; Raisons données (Spam : 2) ; le pré-examen par l’IA de chaque signalement, l’un non examiné ; une note d’un lecteur ; et la Décision avec Donner suite aux signalements choisi, Raison communiquée à l’auteur, les Mesures et le bouton Donner suite.',
        caption: 'Une entrée signalée, prête pour une décision.',
      },
    },
    {
      heading: 'Décider',
      steps: [
        'Choisissez **Classer les signalements**, ou **Donner suite aux signalements**.',
        'Pour y donner suite, choisissez la **Raison communiquée à l’auteur** et une ou plusieurs mesures : **Demander à l’auteur de la rendre privée** avant une date, la masquer ou la retirer **Dans le fil**, **Suspendre les partages de l’auteur** jusqu’à une date, ou **Exclure l’auteur des partages définitivement**.',
        'Appuyez sur **Donner suite** ou **Classer**.',
      ],
      paragraphs: [
        'Chaque décision est consignée avec l’administrateur qui l’a prise, et l’auteur en est prévenu dans sa cloche.',
      ],
    },
    {
      heading: 'Lever une restriction',
      steps: [
        'Sous **Auteurs restreints**, trouvez l’auteur.',
        'Appuyez sur **Lever la restriction** et écrivez pourquoi, par exemple une contestation retenue. La note reste dans le journal de modération, pour les administrateurs seuls.',
      ],
      paragraphs: [
        'L’auteur peut de nouveau partager aussitôt et en est prévenu. Les entrées masquées ou retirées par la modération le restent.',
      ],
    },
    {
      heading: 'Choisir le modèle d’IA de chaque tâche',
      paragraphs: [
        '**Administration** › **Modèles d’IA** liste chaque tâche d’IA, ce à quoi elle sert, le modèle qu’elle utilise pour les auteurs qui n’en ont choisi aucun, et d’où vient ce modèle : un **Choix d’un administrateur**, le réglage du serveur, ou le **Modèle par défaut**.',
      ],
      steps: [
        'Saisissez l’identifiant OpenRouter du modèle dans le champ de la tâche, comme `openai/gpt-4o-mini`, et appuyez sur **Enregistrer**.',
        'Pour revenir au réglage du serveur, appuyez sur **Effacer le choix**.',
      ],
      screenshot: {
        id: 'admin-ai-models',
        alt: 'La tâche Discussion sur la page des modèles d’IA : Choix d’un administrateur ; sert à la discussion sur une entrée et sur plusieurs entrées ; En vigueur anthropic/claude-3.5-haiku, choisi par owner, avec openai/gpt-4o-mini du serveur sans ce choix ; une note qui dit que le modèle d’un auteur passe avant ; le champ du modèle avec Enregistrer et Effacer le choix.',
        caption: 'Une tâche dont un administrateur a choisi le modèle.',
      },
    },
    {
      heading: 'Suivre l’utilisation de l’IA',
      paragraphs: [
        '**Administration** › **Utilisation de l’IA** montre les appels à l’IA, les jetons et le coût des 7, 30 ou 90 derniers jours, par modèle, par tâche (comme **Tags**, **Discussion** ou **Pré-examen des signalements**), par clé (celle du serveur, ou celles des auteurs) et pour les auteurs qui ont utilisé le plus de jetons, désignés par leur nom d’utilisateur et leur identifiant seulement, jamais par ce qu’ils ont écrit.',
        'Le coût est celui qu’a indiqué le fournisseur d’IA. Les appels faits avant que Thoughty n’enregistre la tâche de chaque appel apparaissent comme **Non enregistrée**. Le pré-examen des signalements utilise la clé du serveur pour aucun auteur : il compte par modèle, par tâche et par clé, jamais parmi les auteurs.',
      ],
      screenshot: {
        id: 'admin-ai-usage',
        alt: 'La page d’utilisation de l’IA pour les 30 derniers jours : les totaux des appels à l’IA, des jetons de requête, des jetons de réponse et du coût, puis le tableau Par modèle avec deux modèles et le tableau Par tâche avec Tags, Discussion, Reformulation, Résumés, Ton et humeur, Pré-examen des signalements et Non enregistrée, chacun avec ses appels, ses jetons et son coût.',
        caption: 'Trente jours d’utilisation de l’IA, par modèle et par tâche.',
      },
    },
    {
      heading: 'Désactiver l’IA pour un auteur',
      steps: [
        'Ouvrez **Administration** › **Accès à l’IA**. Sous **Trouver un auteur**, saisissez son nom d’utilisateur ou son identifiant et appuyez sur **Rechercher**, ou suivez son nom depuis **Auteurs qui utilisent le plus de jetons** sur la page d’utilisation.',
        'Appuyez sur **Désactiver l’IA** et écrivez pourquoi. La note reste dans le journal d’administration, pour les administrateurs seuls.',
        'Pour la lui rendre, appuyez sur **Réactiver l’IA** à côté de son nom sous **Auteurs dont l’IA est désactivée**, de nouveau avec une note.',
      ],
      paragraphs: [
        'Ses requêtes d’IA sont refusées aussitôt, avec sa propre clé aussi, et ses entrées s’enregistrent sans tags de l’IA. Il en est prévenu dans sa cloche, jamais par qui ni pourquoi. Chaque changement est consigné avec l’administrateur qui l’a fait.',
      ],
      screenshot: {
        id: 'admin-ai-access',
        alt: 'Les auteurs dont l’IA est désactivée sur la page Accès à l’IA : maya, IA désactivée depuis une date, avec la note de l’administrateur, et le bouton Réactiver l’IA.',
        caption: 'Un auteur dont un administrateur a désactivé l’IA.',
      },
    },
    {
      heading: 'Publier une annonce',
      paragraphs: [
        '**Administration** › **Réglages de l’app** réunit ce que chaque auteur voit et peut faire. Sous **Annonce**, écrivez un court message en anglais, en français ou en espagnol, ou dans plusieurs, choisissez **Information** ou **Avertissement**, et une fin facultative. L’**Aperçu** la montre telle que la voient les auteurs de chaque langue : un auteur dont la langue est laissée vide lit l’anglais, sinon une autre langue écrite.',
      ],
      steps: [
        'Appuyez sur **Publier**. Chaque auteur connecté la voit en haut de l’app jusqu’à ce qu’il la masque, que sa fin passe ou que vous appuyiez sur **Retirer**.',
        'Publier de nouveau la remplace, et la montre de nouveau aux auteurs qui avaient masqué la précédente.',
      ],
    },
    {
      heading: 'Passer Thoughty en lecture seule',
      paragraphs: [
        'Pendant une migration de la base de données, appuyez sur **Passer Thoughty en lecture seule** sous **Maintenance en lecture seule**, avec un message facultatif comme l’heure de fin prévue. Les auteurs peuvent toujours se connecter, lire et télécharger, mais chaque enregistrement est refusé, une bannière le leur dit, et les e-mails et rappels en arrière-plan attendent. Appuyez sur **Désactiver la lecture seule** une fois terminé : vos propres réglages continuent de fonctionner entre-temps. Chaque serveur suit le changement en une demi-minute au plus.',
      ],
    },
    {
      heading: 'Changer une limite',
      paragraphs: [
        'Sous **Limites**, chaque limite indique la valeur en vigueur, sa valeur par défaut et les valeurs permises : le fichier et la vidéo les plus lourds, les appareils avec le rappel d’écriture, les auteurs d’un groupe ou d’un journal partagé, et les invitations à un journal partagé et demandes de message qu’un auteur peut envoyer en une heure.',
      ],
      steps: [
        'Saisissez la nouvelle valeur et appuyez sur **Enregistrer**, ou sur **Revenir à la valeur par défaut**.',
        'Une limite s’applique aux nouvelles actions seulement : en baisser une ne supprime ni ne cache rien de ce que les auteurs ont déjà.',
      ],
    },
  ],
  limits: [
    'Chaque changement dans **Réglages de l’app** est consigné avec l’administrateur qui l’a fait et la note facultative, que seuls les administrateurs lisent.',
    'Une suspension et une exclusion ne peuvent pas être choisies ensemble.',
    'La page de modération reste disponible pendant que le partage est en pause.',
    'Le modèle qu’un auteur a choisi pour une tâche dans sa **Configuration IA** passe avant le choix de l’administrateur.',
    'Désactiver l’IA pour un auteur laisse son compte, son journal et ses partages tels quels.',
  ],
};

export default article;
