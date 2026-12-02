import type { Language } from './translations';

/** Words shared across the app: the shell, footer, pagination, dialogs and generic actions. */
export type CommonTranslationKey =
  | "journal"
  | "loadMoreEntries"
  | "stats"
  | "whatsOnYourMind"
  | "save"
  | "public"
  | "private"
  | "publicTooltip"
  | "privateTooltip"
  | "copyright"
  | "madeWithLove"
  | "about"
  | "privacy"
  | "terms"
  | "contact"
  | "skipToContent"
  | "goToFirst"
  | "go"
  | "previous"
  | "next"
  | "ofTotal"
  | "close"
  | "closeDialog"
  | "backToTop"
  | "enabled"
  | "disabled"
  | "sending"
  | "verifying"
  | "disabling"
  | "cancel"
  | "entries"
  | "tags"
  | "delete"
  | "edit"
  | "loading"
  | "retry"
  | "tryAgain"
  | "loadingEntries"
  | "selectAll"
  | "apply";

export const commonTranslations: Record<Language, Record<CommonTranslationKey, string>> = {
  en: {
    journal: "Journal",
    loadMoreEntries: "Load more entries",
    stats: "Stats",
    whatsOnYourMind: "What's on your mind?",
    save: "Save",
    public: "Public",
    private: "Private",
    publicTooltip: "Public - visible to everyone",
    privateTooltip: "Private - only you can see",
    copyright: "© {year} Thoughty. All rights reserved.",
    madeWithLove: "Made with ❤️ in Paris",
    about: "About",
    privacy: "Privacy Policy",
    terms: "Terms of Service",
    contact: "Contact Us",
    skipToContent: "Skip to content",
    goToFirst: "Go to first entry",
    go: "Go",
    previous: "Previous",
    next: "Next",
    ofTotal: "of {total}",
    close: "Close",
    closeDialog: "Close dialog",
    backToTop: "Back to top",
    enabled: "Enabled",
    disabled: "Disabled",
    sending: "Sending...",
    verifying: "Verifying...",
    disabling: "Disabling...",
    cancel: "Cancel",
    entries: "Entries",
    tags: "Tags",
    delete: "Delete",
    edit: "Edit",
    loading: "Loading",
    retry: "Retry",
    tryAgain: "Try again",
    loadingEntries: "Loading entries...",
    selectAll: "Select all",
    apply: "Apply",
  },
  fr: {
    journal: "Journal",
    loadMoreEntries: "Charger plus d'entrées",
    stats: "Statistiques",
    whatsOnYourMind: "Qu'avez-vous à l'esprit ?",
    save: "Enregistrer",
    public: "Public",
    private: "Privé",
    publicTooltip: "Public - visible par tous",
    privateTooltip: "Privé - visible uniquement par vous",
    copyright: "© {year} Thoughty. Tous droits réservés.",
    madeWithLove: "Fait avec ❤️ à Paris",
    about: "À propos",
    privacy: "Politique de confidentialité",
    terms: "Conditions d'utilisation",
    contact: "Nous contacter",
    skipToContent: "Aller au contenu",
    goToFirst: "Aller à la première entrée",
    go: "Aller",
    previous: "Précédent",
    next: "Suivant",
    ofTotal: "sur {total}",
    close: "Fermer",
    closeDialog: "Fermer la fenêtre",
    backToTop: "Retour en haut",
    enabled: "Activée",
    disabled: "Désactivée",
    sending: "Envoi...",
    verifying: "Vérification...",
    disabling: "Désactivation...",
    cancel: "Annuler",
    entries: "Entrées",
    tags: "Tags",
    delete: "Supprimer",
    edit: "Modifier",
    loading: "Chargement",
    retry: "Réessayer",
    tryAgain: "Réessayer",
    loadingEntries: "Chargement des entrées...",
    selectAll: "Tout sélectionner",
    apply: "Appliquer",
  },
  es: {
    journal: "Diario",
    loadMoreEntries: "Cargar más entradas",
    stats: "Estadísticas",
    whatsOnYourMind: "¿Qué tienes en mente?",
    save: "Guardar",
    public: "Público",
    private: "Privado",
    publicTooltip: "Público: visible para todos",
    privateTooltip: "Privado: solo tú puedes verlo",
    copyright: "© {year} Thoughty. Todos los derechos reservados.",
    madeWithLove: "Hecho con ❤️ en París",
    about: "Acerca de",
    privacy: "Política de privacidad",
    terms: "Condiciones del servicio",
    contact: "Contacto",
    skipToContent: "Ir al contenido",
    goToFirst: "Ir a la primera entrada",
    go: "Ir",
    previous: "Anterior",
    next: "Siguiente",
    ofTotal: "de {total}",
    close: "Cerrar",
    closeDialog: "Cerrar ventana",
    backToTop: "Volver arriba",
    enabled: "Activada",
    disabled: "Desactivada",
    sending: "Enviando...",
    verifying: "Verificando...",
    disabling: "Desactivando...",
    cancel: "Cancelar",
    entries: "Entradas",
    tags: "Etiquetas",
    delete: "Eliminar",
    edit: "Editar",
    loading: "Cargando",
    retry: "Reintentar",
    tryAgain: "Volver a intentarlo",
    loadingEntries: "Cargando entradas...",
    selectAll: "Seleccionar todo",
    apply: "Aplicar",
  },
};
