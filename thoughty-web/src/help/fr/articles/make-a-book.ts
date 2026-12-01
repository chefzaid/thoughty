import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'make-a-book',
  category: 'books-and-memoir',
  title: 'Faire un livre de vos entrées',
  summary: 'Faites un livre PDF, EPUB, HTML ou Markdown à partir d’un journal, avec chapitres, couverture, pages à vous et prose d’IA facultative.',
  route: '/import-export?section=book',
  related: ['book-preview', 'book-versions', 'book-sources', 'life-eras', 'feature-turned-off', 'shared-diaries'],
  sections: [
    {
      heading: 'Commencer un livre',
      steps: [
        'Dans le journal, choisissez le journal dans les onglets, ou **Tous les journaux**.',
        'Ouvrez **Données** › **Import/Export** et appuyez sur **Livre**.',
        'Sous **Entrées issues de**, gardez le journal, ou choisissez une recherche enregistrée ou des entrées choisies.',
        'Donnez-lui un **Titre** et un **Auteur**, ou laissez-les pour le nom du journal et votre nom d’utilisateur.',
      ],
      screenshot: {
        id: 'book-converter',
        alt: 'Le haut de la section Livre : sa description, Entrées issues de réglé sur Ce journal (Jardin), le Titre Une année au jardin et un champ Auteur vide.',
        caption: 'Un livre à partir du journal Jardin, avec son titre.',
      },
    },
    {
      heading: 'Choisir les chapitres et les options',
      steps: [
        'Choisissez le **Format du livre** : PDF, EPUB, HTML ou Markdown.',
        'Choisissez le **Type de chapitre** : **Par tag**, **Par année**, **Par mois**, **Périodes de vie** ou **Un seul chapitre**, et l’**Ordre des chapitres**.',
        'Pour des chapitres par tag, choisissez où vont les **Entrées avec plusieurs tags**, et s’il faut **Ajouter un chapitre pour les entrées sans tag**.',
        'Cochez les options voulues : dates des entrées, lieux, table des matières, images jointes.',
      ],
      screenshot: {
        id: 'book-options',
        alt: 'Les choix du livre : format PDF, chapitres par tag, ordre alphabétique, entrées avec plusieurs tags, mode de tissage IA strictement fidèle aux entrées, les cases d’options, et les boutons Aperçu des chapitres, Aperçu du livre, Télécharger le livre et Enregistrer la première version.',
        caption: 'Format, chapitres et options, puis les boutons qui prévisualisent, téléchargent et enregistrent le livre.',
      },
    },
    {
      heading: 'Laisser l’IA écrire les chapitres, ou non',
      paragraphs: [
        'Avec **Tisser les pensées en prose fluide avec l\'IA**, les entrées de chaque chapitre deviennent une prose fluide à la première personne. Dans le **Mode de tissage IA**, **Strictement fidèle aux entrées** n’ajoute rien qui ne soit dans vos entrées ; **Transitions créatives** peut ajouter de légères transitions, mais n’invente jamais d’événement. **Ajouter des introductions et résumés de chapitre par IA** ajoute une courte ouverture et une conclusion à chaque chapitre.',
        'Sans IA, chaque chapitre liste ses entrées dans l’ordre des dates, telles que vous les avez écrites.',
      ],
    },
    {
      heading: 'Couverture, pages et allure',
      steps: [
        'Sous **Couverture**, choisissez un **Thème coloré de la couverture** et, si vous voulez, une image de couverture (PNG ou JPEG, jusqu’à 2 Mo).',
        'Sous **Intérieur**, choisissez **Standard**, **Élégant** ou **Gros caractères** pour les caractères, les marges et les photos.',
        'Sous **Pages du livre**, ajoutez si vous voulez une **Dédicace** et une **Épigraphe**, et cochez **Terminer par une page « À propos de ce livre »** pour une dernière page avec les dates, le nombre d’entrées et le jour où le livre a été fait.',
        'Appuyez sur **Télécharger le livre**, ou sur **Téléverser le livre** pour l’envoyer vers un service cloud connecté.',
      ],
    },
  ],
  tips: [
    'Le livre d’un journal partagé dont vous êtes propriétaire contient les entrées de tous ses membres que vous pouvez lire, chacune nommant son auteur, sans prose ni introductions IA ; le livre d’un coauteur contient ses propres entrées.',
    'Les mots du livre lui-même (titres de chapitre, dates, table des matières) sont écrits dans votre langue.',
    'Les images placées dans le texte d’une entrée restent à leur place, avec leur description en légende.',
  ],
  limits: [
    'Les capsules temporelles scellées et la corbeille ne sont jamais dans un livre. Un livre du journal laisse de côté les entrées archivées.',
    'Les images sont intégrées jusqu’à 5 Mo chacune et 25 Mo par livre. Une vidéo est montrée par une image fixe, jamais lue.',
    'La prose d’IA n’est pas proposée pour les entrées d’un journal dont l’**IA** la tient à l’écart, ni quand l’IA est désactivée sur votre serveur.',
    'Le serveur peut désactiver le convertisseur de livres. La section Livre le dit alors, et vos versions enregistrées sont conservées.',
  ],
};

export default article;
