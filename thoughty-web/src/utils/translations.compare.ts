import type { Language } from './translations';

/** Factual comparison pages against Day One, Storyworth and Rosebud (EN/FR/ES), plus their footer links. */
export type CompareTranslationKey =
  | 'footerCompareDayOneLink'
  | 'footerCompareStoryworthLink'
  | 'footerCompareRosebudLink'
  | 'compareEyebrow'
  | 'compareTableCaption'
  | 'compareColFeature'
  | 'compareColThoughty'
  | 'compareRowFocus'
  | 'compareRowPrivacy'
  | 'compareRowAi'
  | 'compareRowExport'
  | 'compareRowBook'
  | 'compareRowPrice'
  | 'compareThoughtyFocus'
  | 'compareThoughtyPrivacy'
  | 'compareThoughtyAi'
  | 'compareThoughtyExport'
  | 'compareThoughtyBook'
  | 'compareThoughtyPrice'
  | 'compareWhenCompetitor'
  | 'compareWhenThoughty'
  | 'compareReviewedNote'
  | 'compareAlsoCompare'
  | 'compareDayOneMetaTitle'
  | 'compareDayOneMetaDescription'
  | 'compareDayOneTitle'
  | 'compareDayOneSubtitle'
  | 'compareDayOneFocus'
  | 'compareDayOnePrivacy'
  | 'compareDayOneAi'
  | 'compareDayOneExport'
  | 'compareDayOneBook'
  | 'compareDayOnePrice'
  | 'compareDayOneWhenTheirs'
  | 'compareDayOneWhenOurs'
  | 'compareDayOneCtaTitle'
  | 'compareDayOneCtaBody'
  | 'compareDayOneActionVisitor'
  | 'compareDayOneActionSignedIn'
  | 'compareDayOneCrossLink'
  | 'compareStoryworthMetaTitle'
  | 'compareStoryworthMetaDescription'
  | 'compareStoryworthTitle'
  | 'compareStoryworthSubtitle'
  | 'compareStoryworthFocus'
  | 'compareStoryworthPrivacy'
  | 'compareStoryworthAi'
  | 'compareStoryworthExport'
  | 'compareStoryworthBook'
  | 'compareStoryworthPrice'
  | 'compareStoryworthWhenTheirs'
  | 'compareStoryworthWhenOurs'
  | 'compareStoryworthCtaTitle'
  | 'compareStoryworthCtaBody'
  | 'compareStoryworthActionVisitor'
  | 'compareStoryworthActionSignedIn'
  | 'compareStoryworthCrossLink'
  | 'compareRosebudMetaTitle'
  | 'compareRosebudMetaDescription'
  | 'compareRosebudTitle'
  | 'compareRosebudSubtitle'
  | 'compareRosebudFocus'
  | 'compareRosebudPrivacy'
  | 'compareRosebudAi'
  | 'compareRosebudExport'
  | 'compareRosebudBook'
  | 'compareRosebudPrice'
  | 'compareRosebudWhenTheirs'
  | 'compareRosebudWhenOurs'
  | 'compareRosebudCtaTitle'
  | 'compareRosebudCtaBody'
  | 'compareRosebudActionVisitor'
  | 'compareRosebudActionSignedIn'
  | 'compareRosebudCrossLink';

export const compareTranslations: Record<Language, Record<CompareTranslationKey, string>> = {
  en: {
    footerCompareDayOneLink: 'vs Day One',
    footerCompareStoryworthLink: 'vs Storyworth',
    footerCompareRosebudLink: 'vs Rosebud',
    compareEyebrow: 'Comparison',
    compareTableCaption: 'Side-by-side comparison of Thoughty and {competitor}',
    compareColFeature: 'Area',
    compareColThoughty: 'Thoughty',
    compareRowFocus: 'Main focus',
    compareRowPrivacy: 'Privacy and ownership',
    compareRowAi: 'AI handling',
    compareRowExport: 'Export and import',
    compareRowBook: 'Printed book and memoir',
    compareRowPrice: 'Pricing',
    compareThoughtyFocus: 'Private lifelong journal, year-long guided memoir, book builder, and optional Life tracking in one record.',
    compareThoughtyPrivacy: 'Private by default, per-diary password locks, sealed time capsules, full GDPR data download, and optional self-hosting.',
    compareThoughtyAi: 'Completely optional (off per diary if you choose), bring your own key or run a local model in your browser, never trains on entries.',
    compareThoughtyExport: 'Markdown/ZIP, JSON, CSV, PDF, EPUB, HTML and plain text exports; built-in Day One, Journey, Markdown and Google Keep importers.',
    compareThoughtyBook: 'Built-in 52-week guided memoir plus a print-ready PDF & EPUB book builder organized by year, life era, or tag.',
    compareThoughtyPrice: 'Open-source and self-hostable at no license cost, or hosted with transparent plans and no per-book lock-in.',
    compareWhenCompetitor: 'When {competitor} may fit better',
    compareWhenThoughty: 'When Thoughty may fit better',
    compareReviewedNote: 'Factual overview last reviewed December 2026. Check each provider’s website for current pricing and plan details.',
    compareAlsoCompare: 'Other comparisons',
    compareDayOneMetaTitle: 'Thoughty vs Day One — Private journal and Day One importer',
    compareDayOneMetaDescription: 'A factual comparison of Thoughty and Day One across privacy, AI handling, export formats, printed books, pricing, and importing your Day One archive.',
    compareDayOneTitle: 'Thoughty vs Day One',
    compareDayOneSubtitle: 'Day One is a polished everyday journal, especially on Apple devices. Thoughty brings your journal, guided memoir, book builder, and Life tracking together with open exports and a built-in Day One importer.',
    compareDayOneFocus: 'Everyday multimedia journaling with strong native Apple apps, audio, templates, and multiple journals.',
    compareDayOnePrivacy: 'Private cloud sync with optional end-to-end encryption on supported plans; proprietary hosted service.',
    compareDayOneAi: 'Offers optional cloud AI features; does not support bringing your own provider key or local in-browser models.',
    compareDayOneExport: 'Exports JSON, PDF, and plain text. Thoughty imports Day One JSON ZIP archives directly, keeping dates, tags, photos, and places.',
    compareDayOneBook: 'Offers paid print-on-demand hardcover and softcover books from your entries; no built-in guided memoir program.',
    compareDayOnePrice: 'Free basic tier on one device; paid Premium subscription for multi-device sync, unlimited photos, and extra features.',
    compareDayOneWhenTheirs: 'Choose Day One if you want native iOS/macOS apps with Apple-specific integrations (Health, Shortcuts, Watch) and order printed books directly through their print service.',
    compareDayOneWhenOurs: 'Choose Thoughty if you want cross-platform web/PWA access, optional self-hosting, local or BYOK AI that stays off when you want, a guided memoir and EPUB/PDF book builder, or structured Life tracking.',
    compareDayOneCtaTitle: 'Bring your Day One journal over in minutes',
    compareDayOneCtaBody: 'Export your Day One JSON ZIP archive and preview every entry, tag, photo and place before importing into Thoughty.',
    compareDayOneActionVisitor: 'Create an account to import from Day One',
    compareDayOneActionSignedIn: 'Open the Day One importer',
    compareDayOneCrossLink: 'See how Thoughty imports Day One archives step by step',
    compareStoryworthMetaTitle: 'Thoughty vs Storyworth — Guided memoir and lifelong journal',
    compareStoryworthMetaDescription: 'A factual comparison of Thoughty and Storyworth across weekly memoir questions, privacy, AI handling, exports, printed books, and pricing.',
    compareStoryworthTitle: 'Thoughty vs Storyworth',
    compareStoryworthSubtitle: 'Storyworth is a well-known one-year email question gift that ends in a hardcover book. Thoughty gives you the weekly memoir questions, a calm reading-and-dictation view, and a lifelong private journal before and after the book.',
    compareStoryworthFocus: 'One-year weekly email prompt service designed as a gift to collect a parent’s or grandparent’s stories into a hardcover.',
    compareStoryworthPrivacy: 'Private family account on a hosted service; stories are primarily gathered by email replies and web forms.',
    compareStoryworthAi: 'Focused on human writing without AI coaching; no local AI option.',
    compareStoryworthExport: 'Produces a printed hardcover book and PDF download; not built as a portable multi-format daily journal.',
    compareStoryworthBook: 'Includes one black-and-white hardcover book at the end of the year (extra copies and color printing cost extra).',
    compareStoryworthPrice: 'Annual subscription around $99/year including one hardcover book; renewing keeps the weekly prompts going.',
    compareStoryworthWhenTheirs: 'Choose Storyworth if you want a turnkey gift voucher where a relative only ever replies to emails and a physical hardcover ships automatically at the end of the year.',
    compareStoryworthWhenOurs: 'Choose Thoughty if you want a guided memoir with large-print voice-friendly answering, family follow-ups, print-ready PDF and EPUB books you can re-export anytime, and a lifelong private journal before and after.',
    compareStoryworthCtaTitle: 'Start a guided memoir you own forever',
    compareStoryworthCtaBody: 'Browse the year of weekly questions, pick your chapters, answer by typing or speaking, and build your book whenever you are ready.',
    compareStoryworthActionVisitor: 'Start your guided memoir',
    compareStoryworthActionSignedIn: 'Open your memoir',
    compareStoryworthCrossLink: 'Browse all 52 memoir questions first',
    compareRosebudMetaTitle: 'Thoughty vs Rosebud — Private journaling with optional, local AI',
    compareRosebudMetaDescription: 'A factual comparison of Thoughty and Rosebud across privacy, cloud vs local AI handling, data portability, book exports, and pricing.',
    compareRosebudTitle: 'Thoughty vs Rosebud',
    compareRosebudSubtitle: 'Rosebud is built around conversational cloud AI coaching. Thoughty puts your private record first—with AI off by default per diary, optional local in-browser models, full exports, and a book at the end.',
    compareRosebudFocus: 'AI-first journaling app centered on interactive prompts, reflections, and coaching powered by cloud language models.',
    compareRosebudPrivacy: 'Entries are processed by cloud AI services to provide interactive feedback and memory; hosted-only platform.',
    compareRosebudAi: 'Cloud AI coaching is the core experience and requires sending entries to remote models.',
    compareRosebudExport: 'Supports text/JSON data exports; not focused on multi-format archives or book publishing.',
    compareRosebudBook: 'No guided memoir program or print-ready PDF/EPUB book builder.',
    compareRosebudPrice: 'Free limited tier plus paid monthly/annual subscription for full AI coaching and unlimited insights.',
    compareRosebudWhenTheirs: 'Choose Rosebud if your primary goal is an interactive AI coach that asks follow-up questions in real time on every journal entry.',
    compareRosebudWhenOurs: 'Choose Thoughty if you want AI to stay strictly optional—turned off per diary, run locally on your device, or connected to your own key—alongside a durable archive, guided memoir, and book export.',
    compareRosebudCtaTitle: 'Keep a journal where AI is always your choice',
    compareRosebudCtaBody: 'Import your existing notes or start fresh with built-in templates, local AI or no AI at all, and portable exports anytime.',
    compareRosebudActionVisitor: 'Start your private journal',
    compareRosebudActionSignedIn: 'Import your journal entries',
    compareRosebudCrossLink: 'Explore the free built-in journal templates',
  },
  fr: {
    footerCompareDayOneLink: 'vs Day One',
    footerCompareStoryworthLink: 'vs Storyworth',
    footerCompareRosebudLink: 'vs Rosebud',
    compareEyebrow: 'Comparatif',
    compareTableCaption: 'Comparaison factuelle entre Thoughty et {competitor}',
    compareColFeature: 'Critère',
    compareColThoughty: 'Thoughty',
    compareRowFocus: 'Usage principal',
    compareRowPrivacy: 'Confidentialité et maîtrise',
    compareRowAi: 'Gestion de l’IA',
    compareRowExport: 'Export et import',
    compareRowBook: 'Livre imprimable et mémoires',
    compareRowPrice: 'Tarification',
    compareThoughtyFocus: 'Journal privé pour la vie, mémoires guidés sur un an, création de livre et suivi de vie facultatif au même endroit.',
    compareThoughtyPrivacy: 'Privé par défaut, verrouillage par mot de passe par journal, capsules temporelles, téléchargement RGPD complet et auto-hébergement possible.',
    compareThoughtyAi: 'Entièrement facultative (désactivable par journal), clé personnelle ou modèle local dans le navigateur, aucun entraînement sur vos entrées.',
    compareThoughtyExport: 'Exports Markdown/ZIP, JSON, CSV, PDF, EPUB, HTML et texte brut ; imports intégrés Day One, Journey, Markdown et Google Keep.',
    compareThoughtyBook: 'Mémoires guidés sur 52 semaines et créateur de livre PDF/EPUB prêt à imprimer, par année, période de vie ou tag.',
    compareThoughtyPrice: 'Open source et auto-hébergeable sans coût de licence, ou hébergé avec des offres transparentes sans verrouillage par livre.',
    compareWhenCompetitor: 'Quand {competitor} peut mieux convenir',
    compareWhenThoughty: 'Quand Thoughty peut mieux convenir',
    compareReviewedNote: 'Comparatif factuel vérifié en décembre 2026. Consultez le site de chaque service pour les tarifs et offres à jour.',
    compareAlsoCompare: 'Autres comparatifs',
    compareDayOneMetaTitle: 'Thoughty vs Day One — Journal privé et import Day One',
    compareDayOneMetaDescription: 'Comparaison factuelle entre Thoughty et Day One : confidentialité, IA, exports, livres imprimés, tarifs et import d’archive Day One.',
    compareDayOneTitle: 'Thoughty vs Day One',
    compareDayOneSubtitle: 'Day One est un journal quotidien très soigné, notamment sur Apple. Thoughty réunit journal, mémoires guidés, création de livre et suivi de vie avec des exports ouverts et un import Day One intégré.',
    compareDayOneFocus: 'Journal quotidien multimédia avec applications natives Apple, audio, modèles et journaux multiples.',
    compareDayOnePrivacy: 'Synchronisation cloud privée avec chiffrement de bout en bout optionnel ; service propriétaire hébergé uniquement.',
    compareDayOneAi: 'Propose des fonctions d’IA cloud en option ; pas de clé personnelle ni de modèle local dans le navigateur.',
    compareDayOneExport: 'Exporte en JSON, PDF et texte brut. Thoughty importe directement les archives ZIP JSON de Day One avec dates, tags, photos et lieux.',
    compareDayOneBook: 'Impression de livres à la demande payante depuis vos entrées ; pas de programme de mémoires guidés.',
    compareDayOnePrice: 'Offre gratuite sur un appareil ; abonnement Premium payant pour la synchronisation multi-appareils et les fonctions avancées.',
    compareDayOneWhenTheirs: 'Choisissez Day One si vous cherchez des applications natives iOS/macOS intégrées à l’écosystème Apple (Santé, Raccourcis, Watch) avec impression intégrée.',
    compareDayOneWhenOurs: 'Choisissez Thoughty si vous voulez un accès web/PWA multiplateforme, l’auto-hébergement optionnel, une IA locale ou BYOK désactivable, des mémoires guidés et un livre EPUB/PDF.',
    compareDayOneCtaTitle: 'Importez votre journal Day One en quelques minutes',
    compareDayOneCtaBody: 'Exportez votre archive ZIP JSON depuis Day One et prévisualisez chaque entrée, tag, photo et lieu avant de l’importer dans Thoughty.',
    compareDayOneActionVisitor: 'Créer un compte pour importer depuis Day One',
    compareDayOneActionSignedIn: 'Ouvrir l’import Day One',
    compareDayOneCrossLink: 'Voir le guide pas à pas pour importer depuis Day One',
    compareStoryworthMetaTitle: 'Thoughty vs Storyworth — Mémoires guidés et journal pour la vie',
    compareStoryworthMetaDescription: 'Comparaison factuelle entre Thoughty et Storyworth : questions hebdomadaires, confidentialité, IA, exports, livre imprimé et tarifs.',
    compareStoryworthTitle: 'Thoughty vs Storyworth',
    compareStoryworthSubtitle: 'Storyworth est un cadeau connu d’un an de questions par e-mail aboutissant à un livre relié. Thoughty réunit questions hebdomadaires, mode simple avec dictée et journal privé avant comme après le livre.',
    compareStoryworthFocus: 'Service cadeau d’un an de questions hebdomadaires par e-mail pour recueillir les souvenirs d’un proche dans un livre relié.',
    compareStoryworthPrivacy: 'Compte familial privé sur un service hébergé ; récits collectés surtout par réponse e-mail et formulaire web.',
    compareStoryworthAi: 'Axé sur l’écriture humaine sans coaching IA ; pas d’IA locale.',
    compareStoryworthExport: 'Produit un livre relié imprimé et un PDF ; n’est pas conçu comme un journal quotidien portable multi-formats.',
    compareStoryworthBook: 'Inclut un livre relié noir et blanc en fin d’année (exemplaires supplémentaires et couleur en supplément).',
    compareStoryworthPrice: 'Abonnement annuel autour de 99 $/an incluant un livre relié ; renouvellement nécessaire pour poursuivre les questions.',
    compareStoryworthWhenTheirs: 'Choisissez Storyworth si vous voulez un coffret cadeau clé en main où le proche répond uniquement par e-mail et reçoit automatiquement un livre relié.',
    compareStoryworthWhenOurs: 'Choisissez Thoughty si vous souhaitez des mémoires guidés en grands caractères avec dictée vocale, des livres PDF/EPUB réexportables à volonté et un journal privé durable.',
    compareStoryworthCtaTitle: 'Commencez des mémoires qui vous appartiennent vraiment',
    compareStoryworthCtaBody: 'Parcourez l’année de questions hebdomadaires, choisissez vos chapitres, écrivez ou dictez vos réponses et créez votre livre quand vous êtes prêt.',
    compareStoryworthActionVisitor: 'Commencer vos mémoires guidés',
    compareStoryworthActionSignedIn: 'Ouvrir vos mémoires',
    compareStoryworthCrossLink: 'Découvrir d’abord les 52 questions de mémoires',
    compareRosebudMetaTitle: 'Thoughty vs Rosebud — Journal privé avec IA facultative et locale',
    compareRosebudMetaDescription: 'Comparaison factuelle entre Thoughty et Rosebud : confidentialité, IA cloud vs locale, portabilité des données, livres et tarifs.',
    compareRosebudTitle: 'Thoughty vs Rosebud',
    compareRosebudSubtitle: 'Rosebud place le coaching conversationnel par IA cloud au cœur du journal. Thoughty place vos écrits privés en premier : IA désactivée par défaut par journal, modèles locaux possibles, exports complets et livre.',
    compareRosebudFocus: 'Journal centré sur l’IA interactive : questions de suivi, bilans et coaching via des modèles cloud.',
    compareRosebudPrivacy: 'Les entrées sont traitées par des services d’IA cloud pour l’analyse interactive ; plateforme hébergée uniquement.',
    compareRosebudAi: 'Le coaching IA cloud est au cœur du produit et implique d’envoyer les entrées vers des modèles distants.',
    compareRosebudExport: 'Propose l’export texte/JSON ; pas axé sur l’archivage multi-formats ni l’édition de livre.',
    compareRosebudBook: 'Pas de programme de mémoires guidés ni de créateur de livre PDF/EPUB.',
    compareRosebudPrice: 'Offre gratuite limitée puis abonnement mensuel ou annuel pour l’IA complète et les analyses illimitées.',
    compareRosebudWhenTheirs: 'Choisissez Rosebud si votre priorité est un coach IA conversationnel qui rebondit en temps réel sur chaque entrée.',
    compareRosebudWhenOurs: 'Choisissez Thoughty si l’IA doit rester strictement optionnelle — coupée par journal, locale sur votre appareil ou avec votre propre clé — avec archivage durable, mémoires et livre.',
    compareRosebudCtaTitle: 'Tenez un journal où l’IA reste toujours votre choix',
    compareRosebudCtaBody: 'Importez vos notes existantes ou démarrez avec des modèles intégrés, une IA locale ou aucune IA, et des exports portables à tout moment.',
    compareRosebudActionVisitor: 'Commencer votre journal privé',
    compareRosebudActionSignedIn: 'Importer vos entrées de journal',
    compareRosebudCrossLink: 'Explorer les modèles de journal gratuits',
  },
  es: {
    footerCompareDayOneLink: 'vs Day One',
    footerCompareStoryworthLink: 'vs Storyworth',
    footerCompareRosebudLink: 'vs Rosebud',
    compareEyebrow: 'Comparativa',
    compareTableCaption: 'Comparación objetiva entre Thoughty y {competitor}',
    compareColFeature: 'Aspecto',
    compareColThoughty: 'Thoughty',
    compareRowFocus: 'Enfoque principal',
    compareRowPrivacy: 'Privacidad y control',
    compareRowAi: 'Uso de la IA',
    compareRowExport: 'Exportación e importación',
    compareRowBook: 'Libro impreso y memorias',
    compareRowPrice: 'Precio',
    compareThoughtyFocus: 'Diario privado para toda la vida, memorias guiadas de un año, creador de libros y seguimiento vital opcional en un solo lugar.',
    compareThoughtyPrivacy: 'Privado por defecto, bloqueo con contraseña por diario, cápsulas del tiempo, descarga RGPD completa y autoalojamiento opcional.',
    compareThoughtyAi: 'Totalmente opcional (apagable por diario), tu propia clave o un modelo local en el navegador, nunca entrena con tus entradas.',
    compareThoughtyExport: 'Exportación en Markdown/ZIP, JSON, CSV, PDF, EPUB, HTML y texto plano; importadores de Day One, Journey, Markdown y Google Keep.',
    compareThoughtyBook: 'Memorias guiadas de 52 semanas y creador de libros PDF/EPUB listos para imprimir, por año, etapa de la vida o etiqueta.',
    compareThoughtyPrice: 'Código abierto autoalojable sin coste de licencia, o planes alojados transparentes sin ataduras por libro.',
    compareWhenCompetitor: 'Cuándo {competitor} puede encajar mejor',
    compareWhenThoughty: 'Cuándo Thoughty puede encajar mejor',
    compareReviewedNote: 'Comparativa objetiva revisada en diciembre de 2026. Consulta el sitio web de cada servicio para precios y planes vigentes.',
    compareAlsoCompare: 'Otras comparativas',
    compareDayOneMetaTitle: 'Thoughty vs Day One — Diario privado e importador de Day One',
    compareDayOneMetaDescription: 'Comparación objetiva entre Thoughty y Day One en privacidad, IA, exportación, libros impresos, precio e importación de archivos Day One.',
    compareDayOneTitle: 'Thoughty vs Day One',
    compareDayOneSubtitle: 'Day One es un diario cotidiano muy cuidado, especialmente en Apple. Thoughty une diario, memorias guiadas, creador de libros y seguimiento vital con exportaciones abiertas e importador de Day One.',
    compareDayOneFocus: 'Diario multimedia cotidiano con aplicaciones nativas para Apple, audio, plantillas y múltiples diarios.',
    compareDayOnePrivacy: 'Sincronización en la nube privada con cifrado de extremo a extremo opcional; servicio propietario alojado.',
    compareDayOneAi: 'Ofrece funciones opcionales de IA en la nube; no permite traer tu propia clave ni modelos locales en el navegador.',
    compareDayOneExport: 'Exporta en JSON, PDF y texto plano. Thoughty importa directamente archivos ZIP JSON de Day One conservando fechas, etiquetas, fotos y lugares.',
    compareDayOneBook: 'Impresión de libros bajo demanda de pago a partir de tus entradas; sin programa guiado de memorias.',
    compareDayOnePrice: 'Nivel gratuito en un dispositivo; suscripción Premium de pago para sincronización multidispositivo y funciones extra.',
    compareDayOneWhenTheirs: 'Elige Day One si quieres aplicaciones nativas de iOS/macOS integradas con Apple (Salud, Atajos, Watch) y pedir libros impresos desde su servicio.',
    compareDayOneWhenOurs: 'Elige Thoughty si prefieres acceso web/PWA multiplataforma, autoalojamiento opcional, IA local o BYOK desactivable, memorias guiadas y libro PDF/EPUB.',
    compareDayOneCtaTitle: 'Trae tu diario de Day One en minutos',
    compareDayOneCtaBody: 'Exporta tu archivo ZIP JSON de Day One y revisa cada entrada, etiqueta, foto y lugar antes de importarlo en Thoughty.',
    compareDayOneActionVisitor: 'Crear cuenta para importar desde Day One',
    compareDayOneActionSignedIn: 'Abrir el importador de Day One',
    compareDayOneCrossLink: 'Ver paso a paso cómo importar archivos de Day One',
    compareStoryworthMetaTitle: 'Thoughty vs Storyworth — Memorias guiadas y diario para toda la vida',
    compareStoryworthMetaDescription: 'Comparación objetiva entre Thoughty y Storyworth en preguntas semanales, privacidad, IA, exportación, libro impreso y precio.',
    compareStoryworthTitle: 'Thoughty vs Storyworth',
    compareStoryworthSubtitle: 'Storyworth es un regalo conocido de preguntas semanales por correo durante un año que acaba en un libro. Thoughty suma preguntas semanales, modo sencillo con dictado y un diario privado para antes y después.',
    compareStoryworthFocus: 'Servicio regalo de un año con preguntas semanales por correo para reunir los recuerdos de un familiar en un libro encuadernado.',
    compareStoryworthPrivacy: 'Cuenta familiar privada alojada; las historias se recogen principalmente respondiendo correos y formularios web.',
    compareStoryworthAi: 'Centrado en la escritura humana sin coaching de IA; sin opción de IA local.',
    compareStoryworthExport: 'Genera un libro encuadernado y descarga en PDF; no está pensado como diario portátil multiformato.',
    compareStoryworthBook: 'Incluye un libro de tapa dura en blanco y negro al final del año (copias extra y color tienen coste adicional).',
    compareStoryworthPrice: 'Suscripción anual alrededor de 99 $/año con un libro incluido; renovar mantiene las preguntas semanales.',
    compareStoryworthWhenTheirs: 'Elige Storyworth si buscas un regalo llave en mano donde tu familiar solo responda correos electrónicos y reciba un libro impreso al acabar el año.',
    compareStoryworthWhenOurs: 'Elige Thoughty si quieres memorias guiadas en letra grande con dictado por voz, libros PDF/EPUB reexportables cuando quieras y un diario privado duradero.',
    compareStoryworthCtaTitle: 'Empieza unas memorias que siempre serán tuyas',
    compareStoryworthCtaBody: 'Explora el año de preguntas semanales, elige tus capítulos, responde escribiendo o hablando y maqueta tu libro cuando estés listo.',
    compareStoryworthActionVisitor: 'Empezar tus memorias guiadas',
    compareStoryworthActionSignedIn: 'Abrir tus memorias',
    compareStoryworthCrossLink: 'Ver primero las 52 preguntas para las memorias',
    compareRosebudMetaTitle: 'Thoughty vs Rosebud — Diario privado con IA opcional y local',
    compareRosebudMetaDescription: 'Comparación objetiva entre Thoughty y Rosebud en privacidad, IA en la nube frente a local, portabilidad de datos, libros y precio.',
    compareRosebudTitle: 'Thoughty vs Rosebud',
    compareRosebudSubtitle: 'Rosebud gira en torno al coaching conversacional con IA en la nube. Thoughty prioriza tu archivo privado: IA apagada por defecto por diario, modelos locales opcionales, exportación completa y libros.',
    compareRosebudFocus: 'Diario centrado en IA interactiva con preguntas de seguimiento, reflexiones y coaching mediante modelos en la nube.',
    compareRosebudPrivacy: 'Las entradas se procesan en servicios de IA en la nube para ofrecer seguimiento interactivo; plataforma solo alojada.',
    compareRosebudAi: 'El coaching con IA en la nube es la experiencia principal y requiere enviar entradas a modelos remotos.',
    compareRosebudExport: 'Permite exportar en texto/JSON; no está enfocado en archivos multiformato ni en edición de libros.',
    compareRosebudBook: 'Sin programa de memorias guiadas ni creador de libros PDF/EPUB.',
    compareRosebudPrice: 'Plan gratuito limitado más suscripción mensual o anual para coaching con IA completo.',
    compareRosebudWhenTheirs: 'Elige Rosebud si tu objetivo principal es un coach de IA conversacional que te haga preguntas en tiempo real en cada entrada.',
    compareRosebudWhenOurs: 'Elige Thoughty si quieres que la IA sea siempre opcional —desactivada por diario, local en tu dispositivo o con tu propia clave— junto a un archivo duradero, memorias y libros.',
    compareRosebudCtaTitle: 'Lleva un diario donde la IA siempre sea tu elección',
    compareRosebudCtaBody: 'Importa tus notas actuales o empieza con plantillas integradas, IA local o sin IA, y exportaciones portátiles en cualquier momento.',
    compareRosebudActionVisitor: 'Empezar tu diario privado',
    compareRosebudActionSignedIn: 'Importar tus entradas de diario',
    compareRosebudCrossLink: 'Explorar las plantillas de diario gratuitas',
  },
};
