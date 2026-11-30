import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'reading-notes',
  category: 'import-and-export',
  title: 'Prendre des notes sur un livre que vous lisez',
  summary: 'Lisez un livre PDF ou EPUB dans Thoughty, notez les passages qui vous parlent, et gardez-les comme entrées.',
  route: '/import-export?section=import',
  related: ['import-files', 'make-a-book', 'markdown'],
  sections: [
    {
      heading: 'Lire et prendre des notes',
      steps: [
        'Dans le journal, choisissez le journal où iront les notes, puis ouvrez **Données** › **Import/Export** et appuyez sur **Importer**.',
        'Sous **Notes de lecture**, appuyez sur **Ouvrir un livre (PDF ou EPUB)**.',
        'Lisez page par page, ou chapitre par chapitre pour un EPUB, avec **Page précédente**, **Page suivante** et **Aller à**.',
        'Sélectionnez un passage et appuyez sur **Ajouter une note sur le passage choisi**. Écrivez votre note et appuyez sur **Garder la note**.',
      ],
    },
    {
      heading: 'Enregistrer les notes dans votre journal',
      paragraphs: [
        'Vos notes sont listées à côté du livre, dans son ordre. Appuyez sur le bouton d’enregistrement sous elles : chaque note devient une entrée Markdown privée, titrée d’après le livre, au jour où vous l’avez prise, avec le passage en citation, votre note, et la page ou le chapitre.',
        'Les notes pas encore enregistrées restent dans ce navigateur, sous **Notes pas encore enregistrées dans votre journal**, jusqu’à ce que vous les enregistriez ou les abandonniez. Elles reviennent quand vous rouvrez le même livre.',
      ],
    },
  ],
  tips: [
    'Vous pouvez laisser le passage vide pour une note sur toute la page.',
  ],
  limits: [
    'Le livre est lu sur votre appareil et jamais envoyé à Thoughty ; seules les notes que vous enregistrez le sont.',
    'Un livre fait jusqu’à 100 Mo. Les livres protégés contre la copie (DRM), protégés par un mot de passe ou faits d’images scannées ne peuvent pas être lus.',
    'Les notes non enregistrées sont retirées de ce navigateur quand vous vous déconnectez.',
  ],
};

export default article;
