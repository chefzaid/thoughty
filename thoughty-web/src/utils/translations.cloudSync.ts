import type { Language } from './translations';

/** Cloud storage providers, file upload and download, and scheduled sync. */
export type CloudSyncTranslationKey =
  | "cloudSync"
  | "cloudSyncDescription"
  | "cloudConnect"
  | "cloudConnecting"
  | "cloudConnected"
  | "cloudConnectError"
  | "cloudDisconnect"
  | "cloudDisconnected"
  | "cloudDisconnectError"
  | "cloudStatusConnected"
  | "cloudStatusDisconnected"
  | "cloudUpload"
  | "cloudUploading"
  | "cloudUploadSuccess"
  | "cloudUploadError"
  | "cloudDownloadSuccess"
  | "cloudDownloadError"
  | "cloudNoFiles"
  | "cloudListFilesError"
  | "cloudSchedule"
  | "cloudScheduleDescription"
  | "cloudScheduleFrequency"
  | "cloudScheduleEvery6h"
  | "cloudScheduleEvery12h"
  | "cloudScheduleDaily"
  | "cloudScheduleWeekly"
  | "cloudScheduleEnable"
  | "cloudScheduleDisable"
  | "cloudScheduleEnabled"
  | "cloudScheduleSaved"
  | "cloudScheduleSaveError"
  | "cloudScheduleRemoved"
  | "cloudScheduleRemoveError"
  | "cloudSyncNow"
  | "cloudSyncing"
  | "cloudSyncNoChanges"
  | "cloudSyncSuccess"
  | "cloudSyncError"
  | "cloudLastSync"
  | "cloudNextSync"
  | "cloudProviders"
  | "cloudProvidersDescription"
  | "cloudImportFromCloud"
  | "cloudSelectFileToImport";

export const cloudSyncTranslations: Record<Language, Record<CloudSyncTranslationKey, string>> = {
  en: {
    cloudSync: "Cloud Sync",
    cloudSyncDescription:
      "Connect to Google Drive or OneDrive to sync your exported journal files to the cloud.",
    cloudConnect: "Connect",
    cloudConnecting: "Connecting...",
    cloudConnected: "Connected to {provider}",
    cloudConnectError: "Failed to connect cloud provider",
    cloudDisconnect: "Disconnect",
    cloudDisconnected: "Disconnected from {provider}",
    cloudDisconnectError: "Failed to disconnect",
    cloudStatusConnected: "Connected since {date}",
    cloudStatusDisconnected: "Not connected",
    cloudUpload: "Upload Export",
    cloudUploading: "Uploading...",
    cloudUploadSuccess: "Uploaded {name} successfully",
    cloudUploadError: "Failed to upload to cloud",
    cloudDownloadSuccess: "Downloaded {name}",
    cloudDownloadError: "Failed to download from cloud",
    cloudNoFiles: "No files found in your cloud folder",
    cloudListFilesError: "Failed to list your cloud files",
    cloudSchedule: "Scheduled Sync",
    cloudScheduleDescription:
      "Automatically sync your journal to the cloud on a fixed schedule. Only changes since the last sync are detected — no redundant uploads.",
    cloudScheduleFrequency: "Frequency",
    cloudScheduleEvery6h: "Every 6 hours",
    cloudScheduleEvery12h: "Every 12 hours",
    cloudScheduleDaily: "Daily",
    cloudScheduleWeekly: "Weekly",
    cloudScheduleEnable: "Enable Schedule",
    cloudScheduleDisable: "Disable Schedule",
    cloudScheduleEnabled: "Scheduled sync is active",
    cloudScheduleSaved: "Sync schedule saved",
    cloudScheduleSaveError: "Failed to save sync schedule",
    cloudScheduleRemoved: "Sync schedule removed",
    cloudScheduleRemoveError: "Failed to remove sync schedule",
    cloudSyncNow: "Sync Now",
    cloudSyncing: "Syncing...",
    cloudSyncNoChanges: "No changes detected since last sync",
    cloudSyncSuccess: "Synced {name} successfully",
    cloudSyncError: "Failed to sync",
    cloudLastSync: "Last sync: {date}",
    cloudNextSync: "Next sync: {date}",
    cloudProviders: "Cloud Providers",
    cloudProvidersDescription:
      "Connect your cloud storage accounts to enable syncing and importing files.",
    cloudImportFromCloud: "Import from Cloud",
    cloudSelectFileToImport: "Select a file from your cloud storage to import",
  },
  fr: {
    cloudSync: "Synchronisation Cloud",
    cloudSyncDescription:
      "Connectez-vous à Google Drive ou OneDrive pour synchroniser vos fichiers journal exportés vers le cloud.",
    cloudConnect: "Connecter",
    cloudConnecting: "Connexion...",
    cloudConnected: "Connecté à {provider}",
    cloudConnectError: "Échec de la connexion au fournisseur cloud",
    cloudDisconnect: "Déconnecter",
    cloudDisconnected: "Déconnecté de {provider}",
    cloudDisconnectError: "Échec de la déconnexion",
    cloudStatusConnected: "Connecté depuis le {date}",
    cloudStatusDisconnected: "Non connecté",
    cloudUpload: "Exporter vers le cloud",
    cloudUploading: "Envoi en cours...",
    cloudUploadSuccess: "{name} envoyé avec succès",
    cloudUploadError: "Échec de l'envoi vers le cloud",
    cloudDownloadSuccess: "{name} téléchargé",
    cloudDownloadError: "Échec du téléchargement depuis le cloud",
    cloudNoFiles: "Aucun fichier trouvé dans votre dossier cloud",
    cloudListFilesError: "Échec de l'affichage de vos fichiers cloud",
    cloudSchedule: "Synchronisation programmée",
    cloudScheduleDescription:
      "Synchronisez automatiquement votre journal vers le cloud selon un calendrier fixe. Seuls les changements depuis la dernière synchronisation sont détectés.",
    cloudScheduleFrequency: "Fréquence",
    cloudScheduleEvery6h: "Toutes les 6 heures",
    cloudScheduleEvery12h: "Toutes les 12 heures",
    cloudScheduleDaily: "Quotidien",
    cloudScheduleWeekly: "Hebdomadaire",
    cloudScheduleEnable: "Activer la programmation",
    cloudScheduleDisable: "Désactiver la programmation",
    cloudScheduleEnabled: "La synchronisation programmée est active",
    cloudScheduleSaved: "Programmation de synchronisation enregistrée",
    cloudScheduleSaveError: "Échec de l'enregistrement de la programmation",
    cloudScheduleRemoved: "Programmation de synchronisation supprimée",
    cloudScheduleRemoveError: "Échec de la suppression de la programmation",
    cloudSyncNow: "Synchroniser maintenant",
    cloudSyncing: "Synchronisation...",
    cloudSyncNoChanges:
      "Aucun changement détecté depuis la dernière synchronisation",
    cloudSyncSuccess: "{name} synchronisé avec succès",
    cloudSyncError: "Échec de la synchronisation",
    cloudLastSync: "Dernière synchronisation : {date}",
    cloudNextSync: "Prochaine synchronisation : {date}",
    cloudProviders: "Fournisseurs Cloud",
    cloudProvidersDescription:
      "Connectez vos comptes de stockage cloud pour activer la synchronisation et l'importation de fichiers.",
    cloudImportFromCloud: "Importer depuis le Cloud",
    cloudSelectFileToImport:
      "Sélectionnez un fichier de votre stockage cloud à importer",
  },
  es: {
    cloudSync: "Sincronización en la nube",
    cloudSyncDescription:
      "Conéctate a Google Drive o OneDrive para sincronizar en la nube los archivos exportados de tu diario.",
    cloudConnect: "Conectar",
    cloudConnecting: "Conectando...",
    cloudConnected: "Conectado a {provider}",
    cloudConnectError: "No se pudo conectar el proveedor en la nube",
    cloudDisconnect: "Desconectar",
    cloudDisconnected: "Desconectado de {provider}",
    cloudDisconnectError: "No se pudo desconectar",
    cloudStatusConnected: "Conectado desde el {date}",
    cloudStatusDisconnected: "No conectado",
    cloudUpload: "Subir la exportación",
    cloudUploading: "Subiendo...",
    cloudUploadSuccess: "Se subió {name}",
    cloudUploadError: "No se pudo subir a la nube",
    cloudDownloadSuccess: "Se descargó {name}",
    cloudDownloadError: "No se pudo descargar de la nube",
    cloudNoFiles: "No hay archivos en tu carpeta de la nube",
    cloudListFilesError: "No se pudieron listar tus archivos de la nube",
    cloudSchedule: "Sincronización programada",
    cloudScheduleDescription:
      "Sincroniza automáticamente tu diario con la nube según un horario fijo. Solo se detectan los cambios desde la última sincronización, sin subidas repetidas.",
    cloudScheduleFrequency: "Frecuencia",
    cloudScheduleEvery6h: "Cada 6 horas",
    cloudScheduleEvery12h: "Cada 12 horas",
    cloudScheduleDaily: "Cada día",
    cloudScheduleWeekly: "Cada semana",
    cloudScheduleEnable: "Activar la programación",
    cloudScheduleDisable: "Desactivar la programación",
    cloudScheduleEnabled: "La sincronización programada está activa",
    cloudScheduleSaved: "Programación de la sincronización guardada",
    cloudScheduleSaveError: "No se pudo guardar la programación de la sincronización",
    cloudScheduleRemoved: "Programación de la sincronización quitada",
    cloudScheduleRemoveError: "No se pudo quitar la programación de la sincronización",
    cloudSyncNow: "Sincronizar ahora",
    cloudSyncing: "Sincronizando...",
    cloudSyncNoChanges: "No hay cambios desde la última sincronización",
    cloudSyncSuccess: "Se sincronizó {name}",
    cloudSyncError: "No se pudo sincronizar",
    cloudLastSync: "Última sincronización: {date}",
    cloudNextSync: "Próxima sincronización: {date}",
    cloudProviders: "Proveedores en la nube",
    cloudProvidersDescription: "Conecta tus cuentas de almacenamiento en la nube para sincronizar e importar archivos.",
    cloudImportFromCloud: "Importar desde la nube",
    cloudSelectFileToImport: "Selecciona un archivo de tu almacenamiento en la nube para importarlo",
  },
};
