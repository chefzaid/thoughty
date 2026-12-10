import type { HelpArticle } from '../../types.ts';

const article: HelpArticle = {
  id: 'life-tracking',
  category: 'stats-and-moods',
  title: 'Suivre les domaines de votre vie',
  summary: 'Suivez les domaines de votre vie, comme Santé, Travail ou Amis, avec vos propres notes, nombres, durées, oui ou non, choix, tendances et textes, chaque jour, semaine, mois, trimestre ou année, voyez leurs moyennes et leurs graphiques, et tenez des carnets de voyages, de livres ou de tout autre chose, remplissez tout ce qui est dû en un seul point, écrivez des notes sur vos valeurs et les éléments de vos carnets dans votre journal, comptez les entrées d’une étiquette ou d’une personne, calculez des indicateurs à partir d’autres avec des formules, et reprenez votre historique depuis un tableur.',
  route: '/life',
  related: ['life-eras', 'life-goals', 'life-dashboards', 'life-timeline', 'stats-overview', 'quiet-mode', 'download-your-data'],
  sections: [
    {
      heading: 'L’activer',
      steps: [
        'Ouvrez **Profil** et allez à **Apparence**.',
        'Activez **Suivi de vie**, puis appuyez sur **Enregistrer**.',
        'Ouvrez **Analyses** › **Suivi de vie**.',
      ],
      paragraphs: [
        'Le désactiver le masque de nouveau et garde tout ce que vous avez saisi.',
        'Sous **Devise des montants**, choisissez ou tapez la devise de vos montants, comme € ou CHF : les nouveaux champs de montant et les montants des modèles la reprennent. Vide, les montants utilisent $ en anglais et € en français et en espagnol.',
      ],
    },
    {
      heading: 'Partir d’un modèle',
      steps: [
        'La première fois que vous ouvrez **Suivi de vie**, choisissez un modèle, comme Vie : l’essentiel, Travail : l’essentiel ou L’exemple complet, ou choisissez **Choisir les domaines moi-même** et cochez les domaines voulus.',
        'Appuyez sur **Suivant : choisir les indicateurs**.',
      ],
      screenshot: {
        id: 'life-tracking-start',
        alt: 'La première étape de la configuration du suivi de vie : huit modèles, de Vie : l’essentiel à L’exemple complet, chacun avec sa description, ses domaines et son nombre d’indicateurs, puis Choisir les domaines moi-même.',
        caption: 'Partez d’un modèle, ou des domaines que vous choisissez.',
      },
      paragraphs: [
        'L’exemple complet est la configuration entière d’une personne, avec onze domaines : Vie, Santé, Travail, Passions, Vie sociale, Entraînement, Finances, Patrimoine, Voyages, Activités et Biens, et les carnets qui vont avec, comme Séjours, Livres et Achats. Prenez-le en entier et allégez-le, ou ne prenez que ce qui correspond à votre vie.',
        'Voyages et lectures vous donne un carnet de Séjours avec ceux dont vous rêvez, et des carnets de festivals et de livres.',
      ],
    },
    {
      heading: 'Choisir les indicateurs et commencer',
      steps: [
        'Décochez les indicateurs que vous ne voulez pas. Chacun dit ce qu’il est : son type, à quelle fréquence il est suivi et dans quel sens c’est mieux.',
        'Pour suivre quelque chose à vous, tapez son nom sous **Votre propre indicateur**, choisissez une note de 1 à 5 ou un nombre, mensuel ou annuel, et appuyez sur **Ajouter**.',
        'Appuyez sur **Commencer le suivi**.',
      ],
      screenshot: {
        id: 'life-tracking-pick-metrics',
        alt: 'Le domaine Vie dans la configuration : Bonheur et Général cochés, les autres notes de Perspectives laissées de côté, et Gratitude, un indicateur à soi, coché, avec un champ pour en ajouter un autre.',
        caption: 'Les indicateurs d’un modèle, avec un des vôtres.',
      },
      paragraphs: [
        'Un message dit ce qui a été ajouté. Appuyez sur **Annuler** pour le retirer : tout ce que le modèle a ajouté s’en va, sauf les indicateurs où vous avez saisi des valeurs depuis.',
        'Plus tard, appuyez sur **Ajouter depuis un modèle** en haut du suivi de vie pour en ajouter d’autres. Un modèle ne change jamais ce que vous avez : un domaine ou un indicateur du même nom reste tel quel, et seul ce qui manque est ajouté.',
      ],
    },
    {
      heading: 'Ajouter vos domaines',
      steps: [
        'Appuyez sur **Ajouter un domaine**, tapez un **Nom** et, si vous le souhaitez, un **Emoji**, une **Couleur d’accent** et une **Description**.',
        'Appuyez sur **Ajouter le domaine**.',
        'Déplacez un domaine en le faisant glisser, ou avec les flèches haut et bas sur sa poignée.',
      ],
      screenshot: {
        id: 'life-tracking-areas',
        alt: 'La page Suivi de vie avec trois domaines, Santé, Travail et Amis, chacun avec son emoji, sa description, son nombre d’indicateurs et ses boutons modifier, archiver et supprimer.',
        caption: 'Vos domaines, dans votre ordre.',
      },
      paragraphs: [
        'Archivez un domaine pour le ranger avec ses indicateurs et ses valeurs, ou supprimez-le pour les effacer définitivement. Les **Sous-domaines** regroupent les indicateurs d’un domaine, comme Rencontres, Amis et Famille.',
      ],
    },
    {
      heading: 'Choisir ce que vous suivez',
      steps: [
        'Ouvrez un domaine et appuyez sur **Ajouter un indicateur**.',
        'Choisissez son **Type** : une **Note**, sur une échelle de 1 à 5 sauf si vous en choisissez une autre, avec un libellé par note si vous le souhaitez ; un **Nombre**, avec une **Unité** et des valeurs minimale et maximale facultatives ; une **Durée**, **Compté en** minutes, heures, jours, semaines, mois ou années ; **Oui ou non** ; un **Choix** parmi des **Options** que vous écrivez ; une **Fréquence**, de Jamais à Beaucoup ; une **Tendance**, de `--` (bien moins bien qu’avant) à `++` (bien mieux) ; ou un **Texte**, quelques mots pour chaque période.',
        'Choisissez s’il est **Quotidien**, **Hebdomadaire**, **Mensuel**, **Trimestriel** ou **Annuel**, dans quel sens c’est mieux, et écrivez une **Aide (facultative)** qui dit ce que veut dire chaque valeur.',
        'Appuyez sur **Ajouter l’indicateur**.',
      ],
      screenshot: {
        id: 'life-tracking-choice',
        alt: 'Le formulaire d’un indicateur Choix hebdomadaire nommé Compagnie, avec ses quatre options, Seul, En couple, Amis et Famille, chacune avec un bouton pour la retirer, et Ajouter une option en dessous.',
        caption: 'Un choix, avec vos propres options.',
      },
      paragraphs: [
        'Renommer une option garde les valeurs saisies avec elle. Une option utilisée ne peut pas être retirée tant que ses valeurs ne sont pas changées.',
        'Dès qu’un indicateur a des valeurs, son type, sa fréquence et l’unité d’une durée ne changent plus : redéfinissez-le pour les changer. Archivez un indicateur que vous ne suivez plus : ses valeurs sont conservées.',
      ],
    },
    {
      heading: 'Partager une échelle entre plusieurs notes',
      steps: [
        'Sur la page Suivi de vie, sous **Échelles**, appuyez sur **Ajouter une échelle**.',
        'Saisissez un **Nom**, choisissez la **Note la plus basse** et la **Note la plus haute**, écrivez un mot pour chaque note si vous le souhaitez, puis appuyez sur **Ajouter l’échelle**.',
        'Dans le formulaire d’une note, choisissez l’échelle sous **Échelle**.',
      ],
      screenshot: {
        id: 'life-tracking-scales',
        alt: 'La section Échelles avec deux échelles, Qualité et Stress, chacune de 1 à 5 avec un mot pour chaque note et suivie par un indicateur, avec les boutons modifier et supprimer.',
        caption: 'Les échelles que vos notes partagent.',
      },
      paragraphs: [
        'Une note qui suit une échelle en prend les notes et les mots. Modifiez l’échelle et chaque note qui la suit change avec elle ; un changement qui laisserait de côté une note déjà saisie est refusé. Supprimez une échelle et ses notes gardent ses notes et ses mots comme les leurs.',
        'Les modèles ajoutent à vos échelles celles qu’utilisent leurs notes, comme Qualité ou Stress.',
      ],
    },
    {
      heading: 'Remplir la grille',
      paragraphs: [
        'Chaque indicateur a une grille qui suit sa fréquence. Les indicateurs quotidiens partagent une grille d’un mois, une ligne par jour, avec des boutons pour aller au mois précédent ou suivant. Un indicateur hebdomadaire a une ligne par année et une colonne par semaine (les semaines commencent votre premier jour de la semaine, le lundi sauf si vous ou votre appareil en décidez autrement, dans **Profil** › **Heure et calendrier**) ; un mensuel une colonne par mois ; un trimestriel une colonne par trimestre. Les indicateurs annuels partagent une ligne d’années. Tapez une valeur puis passez à la suivante pour l’enregistrer.',
        'Tapez un nombre pour une note, un nombre ou une durée : une durée en heures prend aussi des heures et des minutes, comme `7:30` ou `7h30`. Pour les autres types, tapez le mot, son début ou son numéro dans la liste sous la grille : `oui` ou `non`, `souvent`, `2` pour la deuxième option d’un choix, ou le signe d’une tendance, `--`, `-`, `=`, `+` ou `++`. Un texte prend jusqu’à 500 caractères.',
        'Laissez une case vide quand il n’y a pas de donnée : ce n’est pas zéro. Tapez `s.o.` (ou `n/a`) quand la période ne s’applique pas, comme un indicateur de travail un mois sans emploi.',
        'Passez d’une case à l’autre avec les flèches. Entrée enregistre et descend, Échap remet ce qui était enregistré. Une valeur qui ne convient pas reste dans sa case, signalée, avec la raison sous la grille.',
        'Une valeur sur une échelle prend une couleur : de l’orange pour moins bien au bleu pour mieux, selon le sens dans lequel c’est mieux pour son indicateur, si bien que mieux a toujours la même couleur ; un indicateur où aucun sens n’est meilleur va du violet clair (plus bas) au violet foncé (plus haut). Une barre sous chaque valeur grandit à mesure qu’elle est meilleure (ou plus haute) : on peut toujours la lire sans les couleurs. La légende est au-dessus des grilles, et le floutage de confidentialité masque aussi les couleurs.',
      ],
      screenshot: {
        id: 'life-tracking-grid',
        alt: 'La grille de l’indicateur Bonheur, avec une ligne par année de 2024 à 2026 et une colonne par mois : des cases avec des notes de 1 à 5 colorées de l’orange au bleu, chacune avec une barre en dessous, une avec s.o., et les libellés de l’échelle sous la grille.',
        caption: 'Une note mensuelle : les cases vides n’ont pas de donnée.',
      },
    },
    {
      heading: 'Copier, coller et recopier plusieurs cases',
      steps: [
        'Cliquez sur une case, ou atteignez-la avec les flèches, puis maintenez Maj et appuyez sur les flèches (ou Maj+clic sur une autre case) pour sélectionner un bloc de cases.',
        'Appuyez sur `Ctrl+C` (`Cmd+C` sur un Mac) pour le copier : un tableur le reçoit en lignes et en colonnes.',
        'Copiez des cases dans un tableur, cliquez sur la première case où elles vont et appuyez sur `Ctrl+V`. Une seule valeur collée dans un bloc en remplit toutes les cases.',
        'Pour répéter une valeur, sélectionnez-la avec les cases en dessous ou à sa droite et appuyez sur **Recopier vers le bas** (`Ctrl+D`) ou **Recopier à droite** (`Ctrl+R`) ; avec une seule ligne ou colonne sélectionnée, les cases au-dessus ou à gauche y sont recopiées.',
      ],
      screenshot: {
        id: 'life-tracking-paste',
        alt: 'Une grille Humeur de 2024 à 2026 après le collage de deux lignes d’un tableur : quatre cases de 2025 sélectionnées et encadrées, puis Recopier vers le bas, Recopier à droite et Annuler le collage, 11 valeurs collées et 1 refusée, Humeur, mai 2025, avec la raison.',
        caption: 'Ce qu’un collage a fait, et ce qu’il a refusé, sous la grille.',
      },
      paragraphs: [
        'Chaque case lit son texte comme si vous l’aviez tapé, pour son propre indicateur. Une valeur qu’il ne prend pas est refusée et listée sous la grille avec la raison ; les autres sont enregistrées. Une case vide collée sur une valeur n’y laisse aucune donnée.',
        'Les cases qui ne se tapent pas, comme celles d’une formule, les comptes d’un compteur ou d’un carnet, une synthèse ou une période hors des dates d’un indicateur, sont passées et comptées, et les valeurs qui tombent hors de la grille sont laissées de côté.',
        'Appuyez sur **Annuler le collage** ou **Annuler la recopie**, ou sur `Ctrl+Z` dans une case, pour remettre ce que le dernier collage ou la dernière recopie a changé. Un lecteur d’écran dit combien de cases sont sélectionnées, et ce qu’un collage a fait.',
      ],
    },
    {
      heading: 'Importer votre historique depuis un tableur',
      steps: [
        'Dans **Suivi de vie**, appuyez sur **Importer un tableur** et choisissez un fichier CSV ou Excel (.xlsx).',
        'Vérifiez sa disposition : **Grilles année × mois** (une ligne par année et une colonne par mois, une grille par indicateur sous son nom), **Une ligne par date** (les dates dans une colonne, un indicateur dans chacune des autres) ou **Une valeur par ligne** (une date, le nom d’un indicateur et sa valeur), et les colonnes des dates, des noms et des valeurs.',
        'Sous **Dans vos indicateurs**, choisissez l’indicateur où va chaque grille, colonne ou nom, ou **Laisser de côté**. Ce qui porte le nom d’un de vos indicateurs, seul ou après le nom de son domaine, est choisi pour vous.',
        'Lisez ce que l’import ferait, cochez **Remplacer les valeurs déjà enregistrées** si votre tableur doit l’emporter, et appuyez sur le bouton d’import.',
      ],
      screenshot: {
        id: 'life-tracking-import',
        alt: 'L’import d’un tableur : la grille Humeur en A2 va dans Humeur et la grille Poids en A6 dans Poids, avec 24 et 12 valeurs ; Remplacer les valeurs déjà enregistrées est coché ; 35 nouvelles valeurs et 1 refusée, G4, Humeur, juin 2024, avec la raison ; puis Importer 35 valeurs.',
        caption: 'Chaque grille va dans un de vos indicateurs, vérifiée avant tout enregistrement.',
      },
      paragraphs: [
        'Le fichier est lu dans votre navigateur : seules les valeurs importées sont envoyées. Les dates peuvent s’écrire `2025-03-14`, `2025-03`, `2025`, `2025-T1`, `mars 2025` ou `14/03/2025`, et les dates d’Excel sont lues aussi. Une date doit dire de quelle période il s’agit : un mois suffit pour un indicateur mensuel, pas pour un quotidien.',
        'Chaque valeur est vérifiée comme la grille la vérifie, avec les dates de l’indicateur ; une valeur donnée deux fois garde la dernière. Les cases vides sont passées : un import n’efface jamais ce que vous avez enregistré. Les périodes qu’un compteur ou un carnet calcule restent telles quelles.',
        'Appuyez sur **Annuler l’import** pour tout remettre comme avant.',
      ],
    },
    {
      heading: 'Suivre quelque chose chaque jour',
      paragraphs: [
        'Les indicateurs quotidiens, comme les heures de sommeil ou une marche dehors, se remplissent un mois à la fois : les valeurs d’un jour en ligne, celles d’un indicateur en colonne. La ligne d’aujourd’hui attend la fin de la journée.',
      ],
      screenshot: {
        id: 'life-tracking-daily',
        alt: 'La grille quotidienne de mai 2026 avec deux indicateurs, Nuits en heures et Marche dehors : les treize premiers jours ont des heures comme 7:30 et Oui ou Non, et le 14 est encore vide.',
        caption: 'Les indicateurs quotidiens, un mois à la fois.',
      },
    },
    {
      heading: 'Suivre entre deux dates',
      steps: [
        'Dans le formulaire d’un domaine ou d’un indicateur, sous **Quand il est suivi**, choisissez **Entre deux dates** et remplissez **Du**, **Au** ou les deux, ou choisissez **Pendant une période de vie** et la **Période de vie**.',
        'Appuyez sur **Enregistrer**.',
      ],
      screenshot: {
        id: 'life-tracking-dates',
        alt: 'La partie Quand il est suivi du formulaire d’un indicateur : Pendant une période de vie est choisi, avec la période Les années Lisbonne.',
        caption: 'Un indicateur suivi pendant une période de vie.',
      },
      paragraphs: [
        'Les périodes hors des dates ne sont pas manquantes : les grilles les montrent hachurées, sans champ, et seulement les années que les dates touchent. Un indicateur n’est suivi que tant que son domaine l’est.',
        'Les dates prises d’une période de vie la suivent : modifiez la période dans votre profil et elles bougent avec elle. Si vous supprimez la période, elles gardent ses dernières dates.',
        'Une valeur déjà saisie hors des dates est conservée, montrée hachurée, et reste modifiable.',
      ],
    },
    {
      heading: 'Redéfinir un indicateur',
      steps: [
        'Pour donner à un indicateur qui a des valeurs une nouvelle échelle, un nouveau type ou une nouvelle fréquence, appuyez sur son bouton **Redéfinir**.',
        'Changez ce qu’il faut, et choisissez le jour sous **Nouvelle définition à partir du**.',
        'Appuyez sur **Redéfinir**.',
      ],
      screenshot: {
        id: 'life-tracking-redefined',
        alt: 'La grille de Bonheur, noté sur 5 depuis mars 2026 : les mois de 2025, de janvier et de février 2026 montrent en grisé des notes sur 10 de l’ancien Bonheur, et la légende le dit.',
        caption: 'Les notes d’avant, en grisé, sur leur propre échelle.',
      },
      paragraphs: [
        'L’ancien indicateur est archivé avec ses valeurs, qui gardent leur échelle et leurs mots, et s’arrête la veille. Le nouveau prend sa place et peut garder son nom.',
        'Quand les deux sont suivis à la même fréquence, la nouvelle grille montre en grisé les valeurs d’avant, avant le jour où elle commence. Elles ne sont jamais converties à la nouvelle échelle.',
      ],
    },
    {
      heading: 'Voir vos scores',
      paragraphs: [
        'Sous les grilles d’un domaine, **Scores et graphiques** résume chaque indicateur à partir des valeurs enregistrées : sa moyenne depuis le début, cette année et l’an dernier, et ses valeurs la plus basse et la plus haute, avec le moment où elles ont été atteintes. Un choix montre l’option choisie le plus souvent ; les textes n’ont pas de scores.',
        'Les moyennes laissent de côté les périodes sans donnée et celles qui ne s’appliquent pas. Les périodes en dehors des dates d’un indicateur ne comptent jamais comme manquantes.',
        'Choisissez un indicateur sous **Scores de** pour en voir plus : sa **Meilleure série** et sa **Pire série** (des périodes d’affilée meilleures ou moins bonnes que sa moyenne, ou avec la meilleure ou la moins bonne réponse pour un oui ou non), et combien de périodes ont une valeur, sont sans objet ou manquent. Viennent ensuite ses scores année par année, et la part des périodes pour chaque valeur, comme 40 % des mois notés 4.',
      ],
      screenshot: {
        id: 'life-tracking-scores',
        alt: 'Scores et graphiques du domaine Santé : un tableau des moyennes de Bonheur, Poids, Nuits et Marche dehors, depuis le début, en 2026 et en 2025, avec le plus bas et le plus haut de chacun, puis les scores de Bonheur : sa moyenne, son plus bas et son plus haut, ses meilleure et pire séries, et ses valeurs, périodes sans objet et manquantes.',
        caption: 'Les moyennes de chaque indicateur, et un indicateur en détail.',
      },
    },
    {
      heading: 'Suivre un indicateur dans le temps',
      paragraphs: [
        'Chaque indicateur a un graphique de ses valeurs avec sa moyenne annuelle ; les indicateurs quotidiens et hebdomadaires sont montrés mois par mois. Appuyez sur **Afficher en tableau** pour lire les mêmes valeurs dans un tableau, que les lecteurs d’écran suivent aussi.',
        'Sous **Indicateurs sur la même échelle**, les indicateurs d’un domaine qui partagent une échelle, comme toutes les notes de 1 à 5, sont tracés ensemble année par année, une ligne chacun, avec sa couleur, ses tirets et son repère. Un indicateur redéfini prolonge celui qu’il remplace quand les deux sont sur la même échelle et suivis à la même fréquence ; sinon, l’ancien garde ses propres scores, montrés à part.',
        'Les scores sont calculés sur votre appareil à partir des valeurs des grilles : ils changent dès que vous tapez. Le mode calme retire le nombre de valeurs, et le floutage de confidentialité floute les scores et les graphiques.',
      ],
      screenshot: {
        id: 'life-tracking-chart',
        alt: 'Le graphique de Bonheur au fil du temps, de janvier 2024 à avril 2026 : une ligne des notes mensuelles entre 1 et 5, interrompue pour les mois sans donnée, et une ligne en tirets de la moyenne annuelle, avec le bouton Afficher en tableau.',
        caption: 'Les valeurs d’un indicateur et sa moyenne annuelle.',
      },
    },
    {
      heading: 'Tenir un carnet',
      steps: [
        'Sous les scores d’un domaine, dans **Carnets**, appuyez sur **Nouveau carnet**, donnez-lui un nom, comme Voyages ou Livres, et un émoji si vous voulez, puis appuyez sur **Ajouter le carnet**.',
        'Appuyez sur **Réglages**, puis sur **Ajouter un champ** pour chaque chose que ses éléments contiennent : un texte, un nombre, un montant, une note, un oui ou non, un choix, une date ou un lien.',
        'Appuyez sur **Ajouter un élément** pour en ajouter un : son titre, son statut, le jour où il a eu lieu (et son dernier jour, s’il a duré) et ses champs.',
      ],
      screenshot: {
        id: 'life-tracking-logs',
        alt: 'Un carnet Séjours en tableau : Lisbon, Marrakesh, Florence, Montreal, Naxos et Porto, chacun avec ses dates, son statut, son pays, sa région, sa compagnie, ses dépenses et sa note, puis le lac de Côme prévu et une envie de Japon, sous les boutons Tableau, Fiches et Par mois et les menus Afficher et Regrouper par.',
        caption: 'Un carnet de voyages, avec un projet et une envie.',
      },
      paragraphs: [
        'Un élément passe d’**Envie** à **Prévu**, **En cours** et **Fait**, ou est **Abandonné**. N’affichez que vos envies sous **Afficher**, et regroupez-les par un choix, comme une région, sous **Regrouper par**, pour une liste de rêves par région. Quand une envie se réalise, passez son statut à Fait et donnez-lui sa date.',
        'Affichez les éléments en **Tableau** ou en **Fiches**. Les liens s’ouvrent dans un nouvel onglet.',
        'Une fois qu’un champ est rempli par des éléments, son type ne change plus ; son nom et ses options peuvent encore changer, et renommer une option garde les éléments qui l’ont choisie.',
        'Plutôt que de partir de rien, après **Nouveau carnet**, choisissez-en un sous **Ou partez d’un carnet tout prêt** (séjours, livres, films, séances de sport, événements, rendez-vous…) et appuyez sur **Ajouter ce carnet** : il arrive avec ses champs, dans votre langue, à modifier comme vous voulez.',
        'Affichez-les sur un **Calendrier**, un mois à la fois, chaque élément sur chacun de ses jours ; appuyez sur l’un d’eux pour le modifier.',
        'Ou sur une **Frise** : une bande par année, chaque élément une barre de son premier à son dernier jour.',
        'Sous **Trier par**, rangez-les des plus récents ou des plus anciens, par titre, par statut ou par n’importe quel champ : nombres et notes du plus haut, mots de A à Z, dates du plus tôt.',
        'Tapez dans **Rechercher** pour garder les éléments dont le titre, les mots ou les choix contiennent chaque mot tapé, sans tenir compte des majuscules ni des accents.',
        'Chaque carnet s’ouvre comme vous l’avez laissé sur cet appareil : même vue, même tri, même statut et même regroupement.',
        'Sous **Seulement**, gardez les éléments qui ont une valeur d’un champ de choix ou oui ou non, comme Europe dans un champ Région.',
        'Donnez des **Tags** à un élément, les mêmes que ceux de votre journal : ils s’affichent sous son titre et **Rechercher** les trouve.',
        'Choisissez **Records** pour voir le meilleur et le dernier d’un nombre, d’un montant ou d’une note, avec leurs jours et l’écart depuis le premier : sous **Le meilleur de**, choisissez le champ, comme la charge d’un carnet de séries de musculation ou son volume (séries × répétitions × charge), et sous **Pour chaque**, un champ de mots ou de choix, comme l’exercice, ou **Tout le carnet**.',
        'Pour un élément qui revient, comme un abonnement ou une séance chaque semaine, choisissez **Chaque semaine**, **Chaque mois** ou **Chaque année** sous **Se répète**, et un dernier jour sous **Jusqu’au (facultatif)** s’il prend fin. Une copie avec les mêmes champs est ajoutée chaque jour où il tombe, jusqu’à aujourd’hui ; une copie supprimée n’est pas ajoutée de nouveau.',
      ],
    },
    {
      heading: 'Compter un carnet par mois',
      paragraphs: [
        'Appuyez sur **Par mois** pour voir combien d’éléments ont eu lieu chaque mois de chaque année, avec le total de chaque année, celui de chaque mois et sa moyenne par an. Sous **Compter**, choisissez plutôt un nombre ou un montant, comme Dépenses, pour voir leurs totaux, comme les dépenses de voyage par an.',
        'Seuls les éléments faits ou en cours comptent, au mois où ils ont commencé. Les envies, les projets et les abandons n’y sont pas.',
      ],
      screenshot: {
        id: 'life-tracking-log-matrix',
        alt: 'Le carnet Séjours par mois et par année : une ligne pour 2026, 2025 et 2024 avec le nombre de voyages de chaque mois et un total, puis les totaux de chaque mois et la moyenne par an.',
        caption: 'Les voyages comptés par mois et par année.',
      },
    },
    {
      heading: 'Faire le point',
      steps: [
        'Dans **Suivi de vie**, appuyez sur **Point**.',
        'Saisissez chaque valeur et appuyez sur `Entrée` pour passer à la suivante. Chaque valeur s’enregistre dès que vous la quittez.',
      ],
      screenshot: {
        id: 'life-tracking-check-in',
        alt: 'Le point du jeudi 14 mai : le sommeil d’hier encore vide, puis le sommeil et la sortie à pied d’aujourd’hui, l’énergie de la semaine et le bonheur du mois, chacun avec les mots qu’il accepte et un bouton pour ajouter une note. Chaque période propose Copier les valeurs de la période précédente.',
        caption: 'Tout ce qui est à remplir dans vos domaines, au même endroit.',
      },
      paragraphs: [
        'Le point réunit tous les indicateurs à remplir dans vos domaines : ceux du jour, de la semaine, du mois, du trimestre et de l’année. Sous **Encore vide depuis la dernière fois** viennent les périodes juste avant, restées sans valeur, comme hier ou le mois dernier.',
        'Les champs acceptent ce que les grilles acceptent : un nombre, un mot, ou `s.o.` quand la période ne s’applique pas. Laissez un champ vide s’il n’y a pas de donnée. Une période hors des dates d’un indicateur, ou de son domaine, n’est jamais demandée.',
        'Pour retirer un indicateur du point, modifiez-le et décochez **Le demander lors du point**.',
      ],
    },
    {
      heading: 'Recevoir un rappel du point',
      paragraphs: [
        'À la fin du point, sous **Rappel**, cochez **Par e-mail**, **Sur mes appareils où les rappels sont activés**, ou les deux, puis choisissez l’heure. Il arrive à cette heure dans votre fuseau horaire, réglé dans **Profil** › **Heure et calendrier**.',
        'Le rappel n’arrive qu’un jour où une période suivie se termine sans sa valeur : chaque jour pour un indicateur quotidien, le dernier jour de votre semaine pour un hebdomadaire, le dernier jour du mois pour un mensuel. En mode discret, il omet le nombre de valeurs en attente. Un appareil le reçoit une fois les rappels activés pour lui dans **Profil**.',
      ],
    },
    {
      heading: 'Écrire une note sur une valeur',
      steps: [
        'Dans le point, appuyez sur **Ajouter une note** sous une valeur ; ou, sur la page d’un domaine, sous **Notes**, appuyez sur **Écrire une note** et choisissez l’indicateur et la période.',
        'Écrivez ce qui se cache derrière la valeur, puis appuyez sur **Enregistrer la note**.',
      ],
      screenshot: {
        id: 'life-tracking-notes',
        alt: 'Les Notes du domaine Santé, deux entrées sur le bonheur de mai et l’énergie d’une semaine, et ses Entrées : les dernières entrées du journal Personnel et de l’étiquette balades, chacune avec son jour et le début de son texte.',
        caption: 'Des notes sur des valeurs, et les entrées qu’affiche un domaine.',
      },
      paragraphs: [
        'Une note est enregistrée comme entrée privée d’aujourd’hui, dans le journal du domaine s’il en a un, et reste dans votre journal. Dans le journal, l’entrée renvoie à sa valeur ; sur la page du domaine, chaque note ouvre son entrée. **Délier** retire le lien et garde l’entrée.',
      ],
    },
    {
      heading: 'Écrire une note depuis la grille',
      steps: [
        'Dans une grille, cliquez sur une valeur ou atteignez-la avec les flèches.',
        'Appuyez sur `Tab` : sous la grille s’affichent ses notes, avec **Écrire une note**.',
        'Écrivez ce qu’il y avait derrière la valeur, puis appuyez sur **Enregistrer la note**.',
      ],
      paragraphs: [
        'Une valeur qui a des notes porte une marque dans son coin, et un lecteur d’écran annonce qu’elle a des notes après son nom.',
      ],
    },
    {
      heading: 'Compter des entrées avec un compteur',
      steps: [
        'Sur la page d’un domaine, appuyez sur **Ajouter un indicateur** et choisissez le type **Compteur d’entrées**.',
        'Sous **Ce qu’il compte**, saisissez des étiquettes séparées par des virgules, des groupes de personnes, ou cochez des personnes que vous mentionnez, puis enregistrez.',
      ],
      screenshot: {
        id: 'life-tracking-counter',
        alt: 'Un domaine Plein air : le bonheur de janvier, marqué d’une note, avec sa note Balade au bord de la rivière sous la grille et Écrire une note ; puis Jours dehors, qui compte les entrées étiquetées balades ou jardin, de 2 en janvier à 9 en avril, saisis, et 2 en mai, comptés depuis le journal.',
        caption: 'Un compteur compte vos entrées ; une note s’écrit depuis n’importe quelle case.',
      },
      paragraphs: [
        'Chaque période où vous avez écrit compte vos entrées portant l’une des étiquettes, mentionnant l’une des personnes ou quelqu’un de l’un des groupes, zéro quand aucune ne le fait. Ces comptes s’affichent grisés dans la grille et ne se saisissent pas ; ils comptent dans les scores et les graphiques comme toute valeur.',
        'Une période sans aucune entrée, comme une année d’avant votre journal, prend un compte que vous saisissez. Les entrées verrouillées comptent une fois déverrouillées, et les capsules temporelles scellées jamais. Le point ne demande jamais un compteur, et fusionner deux personnes garde leurs compteurs.',
      ],
    },
    {
      heading: 'Écrire sur un élément d’un carnet',
      steps: [
        'Dans un carnet, appuyez sur le bouton de note d’un élément : il indique combien d’entrées en parlent.',
        'Appuyez sur **Écrire à son sujet**, écrivez, puis appuyez sur **Enregistrer la note**.',
      ],
      paragraphs: [
        'L’entrée est une entrée privée d’aujourd’hui, dans le journal du domaine s’il en a un. Dans le journal, elle renvoie à l’élément ; **Délier** retire le lien et garde l’entrée.',
      ],
    },
    {
      heading: 'Rattraper le retard et écrire une réflexion',
      steps: [
        'Dans le point, ouvrez les périodes antérieures encore vides et remplissez ce dont vous vous souvenez.',
        'Pour repartir de la dernière fois, appuyez sur **Copier les valeurs de la période précédente** à côté d’une période : chaque champ vide prend la valeur de la période d’avant, à modifier si besoin.',
        'À la fin, appuyez sur **Écrire une réflexion**, modifiez le texte du modèle **Bilan de vie**, puis appuyez sur **Enregistrer la réflexion**.',
      ],
      screenshot: {
        id: 'life-tracking-reflection',
        alt: 'Le point : deux mois de bonheur antérieurs encore vides, mars et février, chacun avec un champ et Ajouter une note ; puis la Réflexion, avec le texte du modèle Bilan de vie prêt à remplir et Enregistrer la réflexion.',
        caption: 'Rattrapez les mois manqués, puis terminez par une réflexion.',
      },
      paragraphs: [
        'Les périodes antérieures remontent jusqu’à janvier de l’an dernier, 12 au plus par indicateur, la plus récente d’abord. La réflexion est une entrée privée d’aujourd’hui, dans votre journal par défaut, avec les étiquettes du modèle ; elle reste listée dans le point du jour, et **Délier** garde l’entrée.',
      ],
    },
    {
      heading: 'Calculer un indicateur à partir d’autres',
      steps: [
        'Sur la page d’un domaine, appuyez sur **Ajouter un indicateur**, nommez-le et choisissez le type **Calculé (formule)**.',
        'Dans **Formule**, tapez un crochet ouvrant, [, pour lister les indicateurs du domaine et prenez-en un avec les flèches et Entrée (ou Tab), ou tapez le début d’une fonction. Combinez-les avec + - * / et des parenthèses : `ratio([Épargne], [Revenus]) * 100`.',
        'Vérifiez les dernières valeurs sous **Avec vos valeurs jusqu’ici**, puis enregistrez.',
      ],
      screenshot: {
        id: 'life-tracking-formula',
        alt: 'Le formulaire d’un nouvel indicateur, Taux d’épargne, calculé en % : sa formule ratio([Épargne], [Revenus]) * 100 en cours de saisie, avec la liste des indicateurs du domaine ouverte, et dessous les derniers mois calculés, de 18,33 % en mai à 14,29 % en février.',
        caption: 'Tapez [ pour choisir un indicateur ; le résultat s’affiche pendant la saisie.',
      },
      paragraphs: [
        'Les fonctions sont sum, average, min, max, count et last, qui lisent aussi un indicateur suivi plus souvent comme toutes ses valeurs de la période (le dernier solde d’une année : `last([Comptes bancaires])`), ratio, change (depuis la période précédente), previous, running (un total cumulé), round et abs. **Fonctions**, sous le champ, dit ce que fait chacune.',
        'En cas de problème, le champ dit lequel et à quel caractère, pendant la saisie : un indicateur que le domaine n’a pas, une parenthèse manquante, un choix ou un texte (ils n’ont pas de nombre), ou un indicateur suivi plus souvent lu hors de l’une de ces fonctions.',
      ],
    },
    {
      heading: 'Lire les valeurs calculées',
      paragraphs: [
        'Un indicateur calculé trouve ses valeurs à partir des indicateurs qu’il lit, sur chaque période où l’un d’eux a une valeur : vous ne les saisissez jamais, et elles changent dès qu’une valeur lue change. Elles s’affichent grisées dans la grille, comptent dans les scores et les graphiques comme tout nombre, et le point ne les demande jamais.',
        'Une période sans valeur, ou sans objet, ne donne pas de valeur, sauf dans sum, average, min, max, count et last, qui la laissent de côté ; une division par zéro n’en donne pas non plus.',
        'Une formule lit les indicateurs de tous vos domaines (voir plus bas). Un indicateur lu par une formule garde son type, sa fréquence et sa synthèse, et ne peut pas être supprimé, tant que la formule le lit ; et une formule ne se lit jamais elle-même, même à travers une autre. L’exemple complet et Finances : l’essentiel ont des formules : masse maigre, variation de poids, taux d’épargne, épargne de l’année et patrimoine net.',
      ],
      screenshot: {
        id: 'life-tracking-calculated',
        alt: 'Les grilles d’un domaine Finances : Revenus et Épargne saisis chaque mois de janvier à mai, puis Taux d’épargne (%), grisé et coloré, calculé à partir d’eux : 15,79, 14,29, 17,5, 17,5 et 18,33.',
        caption: 'Les valeurs d’une formule suivent celles qu’elle lit.',
      },
    },
    {
      heading: 'Synthétiser les valeurs de chaque jour et de chaque semaine',
      steps: [
        'Modifiez un indicateur suivi chaque jour ou chaque semaine qui tient des nombres (ou ajoutez-en un), et choisissez comment ses valeurs se cumulent sous **Synthèse par mois et par année** : **Moyenne**, **Somme**, **La plus basse**, **La plus haute**, **La dernière** ou **Nombre de valeurs**.',
        'Enregistrez : la page du domaine montre la synthèse par mois dans une grille à elle, et par année parmi les indicateurs annuels, en lecture seule, grisée et notée comme tout indicateur.',
      ],
      screenshot: {
        id: 'life-tracking-rollup',
        alt: 'La grille Pas : somme par mois d’un domaine Santé pour 2026, grisée : 242025 en janvier, 228210 en février, 268190 en mars, 266475 en avril et 120130 en mai jusqu’ici, les mois suivants vides.',
        caption: 'Chaque mois additionne les jours qu’il contient.',
      },
      paragraphs: [
        'Une semaine compte dans le mois et l’année de son quatrième jour, comme les grilles la comptent. Un mois sans valeur n’en a pas, sauf un nombre de valeurs, qui vaut zéro.',
        'Une formule suivie moins souvent lit seul un indicateur qui a une synthèse, comme sa synthèse de la période : `[Pas] / 1000` dans une formule mensuelle donne les pas du mois en milliers. Tant qu’une formule le lit ainsi, l’indicateur garde sa synthèse.',
      ],
    },
    {
      heading: 'Alimenter un indicateur par un carnet',
      steps: [
        'Ajoutez un indicateur à n’importe quel domaine et choisissez le type **Alimenté par un carnet**, avec la fréquence de son décompte.',
        'Sous **Carnet**, choisissez l’un de vos carnets, de ce domaine ou d’un autre (celui d’un autre domaine est nommé après lui, comme Voyages › Séjours). Sous **Pour chaque période**, gardez **Compter les éléments** ou additionnez l’un de ses champs nombre ou montant.',
        'Enregistrez : chaque période montre combien d’éléments du carnet y ont commencé, ou la somme de leur champ, parmi les éléments faits ou en cours.',
      ],
      screenshot: {
        id: 'life-tracking-log-metric',
        alt: 'La grille annuelle d’un domaine Finances : Voyages (€) vaut 1150 en 2024, saisi à la main, puis 2020 en 2025 et 420 en 2026, grisés, additionnés depuis les Dépenses du carnet Séjours de Voyages, comme le dit la légende en dessous.',
        caption: 'Une année avec des séjours additionne leurs dépenses.',
      },
      paragraphs: [
        'Les envies, les projets, les éléments abandonnés et ceux sans jour sont laissés de côté. Une période sans élément dans le carnet prend une valeur que vous saisissez, comme une année d’avant le carnet ; le point ne demande jamais un indicateur alimenté par un carnet.',
        'Un carnet, ou un champ, qui alimente un indicateur reste tant que l’indicateur le lit. Dans l’exemple complet, les Voyages et l’Équipement annuels de Finances sont alimentés par les carnets Séjours et Achats, quand vous les ajoutez avec Voyages et Biens.',
      ],
    },
    {
      heading: 'Lire les indicateurs d’un autre domaine dans une formule',
      paragraphs: [
        'Une formule lit les indicateurs de n’importe lequel de vos domaines : nommez celui d’un autre domaine après son domaine, comme `[Finances › Épargne] / [Pas]`, ou tapez [ pour les lister, ceux du domaine d’abord.',
        'Ses valeurs sont calculées sur la page du domaine à partir de ce qu’elle lit, où que ce soit. Un domaine dont une formule d’un autre domaine lit les indicateurs, ou dont les carnets alimentent l’indicateur d’un autre domaine, ne peut pas être supprimé tant qu’ils le lisent ; et aucune formule ne se lit elle-même, même à travers d’autres domaines.',
      ],
    },
    {
      heading: 'Afficher les entrées d’un domaine',
      paragraphs: [
        'Sur la page d’un domaine, sous **Entrées**, appuyez sur **Choisir le journal et les étiquettes**, puis choisissez un journal, des étiquettes séparées par des virgules, ou les deux. Le domaine affiche alors vos dernières entrées de ce journal ou portant l’une de ces étiquettes, à côté de ses indicateurs, chacune s’ouvrant dans le journal.',
        'Les entrées verrouillées et les capsules temporelles scellées sont omises, et les entrées suivent le floutage de confidentialité.',
      ],
    },
  ],
  tips: [
    'Sur **Ajouter depuis un modèle**, **Fichiers modèles** enregistre un domaine ou toute votre configuration dans un fichier sans aucune valeur, à partager, et **Ajouter depuis un fichier modèle** ajoute un fichier reçu, par nom, avec **Annuler** ensuite.',
    'En bas du **Suivi de vie**, **Exporter** télécharge tout ou un domaine : **Valeurs (CSV)** dans une forme que l’import de tableur relit, **Éléments des carnets (CSV)**, ou **Tout (JSON)** avec vos domaines, indicateurs et carnets. Les valeurs calculées et comptées sont laissées de côté, car elles découlent des autres.',
    'Les modèles sont écrits dans la langue de l’application au moment où vous les ajoutez. Leurs indicateurs d’argent sont en € en français et en espagnol, et en $ en anglais : changez l’unité de l’indicateur si vous utilisez une autre devise.',
    'Vos valeurs suivent le floutage de confidentialité, et elles font partie du téléchargement de vos données.',
  ],
  limits: [
    'Vous pouvez avoir jusqu’à 50 domaines, 20 sous-domaines et 100 indicateurs par domaine, et 50 échelles.',
    'Chaque domaine contient jusqu’à 20 carnets, chacun avec jusqu’à 30 champs et 5 000 éléments.',
    'Une valeur ou un élément d’un carnet a jusqu’à 20 notes, une entrée est une note sur 20 valeurs et éléments au plus, et un domaine affiche les entrées d’un journal et de 10 étiquettes au plus.',
    'Un compteur compte les entrées de 10 étiquettes, 20 personnes et 5 groupes au plus, et le point d’un jour garde 20 réflexions au plus.',
    'Une formule compte jusqu’à 1 000 caractères, les noms des indicateurs comptés comme leurs numéros.',
    'Un tableur à importer fait jusqu’à 5 Mo, et un import enregistre jusqu’à 10 000 valeurs ; un collage, une recopie ou un import s’annule tant que vous restez sur la page.',
  ],
};

export default article;
