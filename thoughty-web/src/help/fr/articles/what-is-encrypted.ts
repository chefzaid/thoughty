import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'what-is-encrypted',
  category: 'privacy-and-account',
  title: 'Ce qui est chiffré, et ce qui ne l’est pas',
  summary: 'Un point honnête sur la protection de votre journal : en chemin, sur le serveur, et ce que fait le verrou par code.',
  related: ['pin-lock', 'download-your-data', 'ai-overview', 'delete-account'],
  sections: [
    {
      heading: 'En chemin',
      paragraphs: [
        'Thoughty n’est servi qu’en HTTPS : ce que vous écrivez est chiffré entre votre navigateur et le serveur.',
      ],
    },
    {
      heading: 'Sur le serveur',
      policyLinks: [{ label: 'Où vos données sont hébergées', section: 'privacy-hosting' }],
      paragraphs: [
        'Vos entrées, titres, brouillons et fichiers sont enregistrés tels que vous les avez écrits : Thoughty ne les chiffre pas lui-même, et ils ne sont pas chiffrés de bout en bout. Les personnes qui gèrent la base de données de votre serveur pourraient techniquement les lire. Dans Thoughty, vous seul pouvez les lire, sauf si vous les partagez.',
        'Votre clé d’IA personnelle et vos connexions au stockage cloud sont chiffrées. Votre mot de passe et votre code de verrouillage ne sont jamais enregistrés, seulement une empreinte à sens unique de chacun, et vos sessions et jetons d’accès ne sont gardés que sous forme d’empreintes eux aussi.',
      ],
    },
    {
      heading: 'Le verrou par code',
      paragraphs: [
        'Un verrou par code cache des journaux et des entrées derrière votre code dans Thoughty, et les tient à l’écart de la recherche, des e-mails, des fonctions d’IA et des exports tant qu’ils sont verrouillés. Ce n’est pas un chiffrement : le texte reste sur le serveur tel qu’il était.',
      ],
    },
    {
      heading: 'Ce qui sort de Thoughty',
      policyLinks: [
        { label: 'Chaque service qui reçoit vos données, et ce qu’il reçoit', section: 'privacy-processors' },
        { label: 'Combien de temps Thoughty garde chaque type de données', section: 'privacy-retention' },
        { label: 'Demandes des autorités', section: 'privacy-authorities' },
      ],
      paragraphs: [
        'Seulement ce que vous demandez. Le texte dont une fonction d’IA a besoin part au fournisseur d’IA quand vous l’utilisez. Les e-mails « Ce jour-là » et le bilan mensuel peuvent montrer le titre et les 200 premiers caractères d’une entrée, et un e-mail n’est pas chiffré de bout en bout. La synchronisation cloud et les exports vont là où vous les envoyez.',
      ],
    },
  ],
  tips: [
    'Tenez un journal à l’écart de l’IA avec son choix **IA** dans **Gérer les journaux**.',
  ],
  limits: [
    'Thoughty ne garde aucune adresse IP dans l’activité du compte, et ses journaux techniques (logs) ne contiennent aucun texte d’entrée.',
  ],
};

export default article;
