import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'import-problems',
  category: 'troubleshooting',
  title: 'Un import a échoué ou a trouvé des doublons',
  summary: 'Ce que veut dire le message d’un import, comment reprendre un import interrompu, et comment les doublons sont trouvés et laissés de côté.',
  route: '/import-export?section=import',
  related: ['import-files', 'import-day-one', 'import-daily-notes', 'import-google-keep'],
  sections: [
    {
      heading: 'Un fichier est refusé',
      paragraphs: [
        '« Ce fichier dépasse la taille maximale d’import. » Un fichier texte, JSON ou Markdown peut faire jusqu’à 5 Mo : divisez-le. « Ce fichier contient plus d’entrées qu’un seul import ne le permet. Divisez-le et réessayez. » Un import prend jusqu’à 10 000 entrées. « Le fichier à importer est vide. » Vérifiez que vous avez choisi le bon fichier.',
        'L’aperçu reste quand un fichier est refusé, pour que vous puissiez réessayer. Un fichier texte dont les entrées ne sont pas trouvées demande peut-être d’autres **Paramètres de format**.',
      ],
    },
    {
      heading: 'Un import depuis une autre application s’est arrêté',
      paragraphs: [
        '« L’export n’a pas pu être lu. Essayez de l’exporter à nouveau. » L’archive est abîmée ou n’est pas l’export de l’application. « L’import s’est interrompu », avec la raison : choisissez à nouveau le même export, et il reprend là où il s’est arrêté, sans importer deux fois ce qui est déjà là. « Ces entrées sont déjà en cours d’import. » Un autre onglet les importe : attendez qu’il finisse.',
        'Les fichiers qui n’ont pas pu être joints sont listés avec leur raison : au-delà de la taille maximale (50 Mo pour une vidéo, 5 Mo sinon), ou un format illisible par ce navigateur.',
      ],
    },
    {
      heading: 'Les doublons',
      paragraphs: [
        'Avant l’import d’un fichier, son **Aperçu** compte les doublons : les entrées que vous avez déjà dans ce journal à la même date avec le même texte. Laissez **Ignorer les entrées en double** coché pour les laisser de côté. Un import depuis une autre application ignore ce qu’il a déjà importé, et le compte comme **Déjà importées**.',
        'Pour des entrées qui se ressemblent sans être identiques, **Rechercher les doublons** dans les outils du journal les compare avec l’IA et vous laisse examiner chaque paire avant d’en supprimer une.',
      ],
    },
  ],
  limits: [
    'Un fichier n’apporte que du texte : les photos et fichiers viennent avec les imports depuis d’autres applications, ou un export en dossier Markdown.',
    'Une archive de notes quotidiennes ou de notes Google Keep de plus de 50 000 fichiers ou 200 Mo est trop volumineuse pour être importée en une fois : divisez-la.',
  ],
};

export default article;
