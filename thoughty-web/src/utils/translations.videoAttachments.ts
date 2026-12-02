import type { Language } from './translations';

/** Video attachments, the kind of file each attachment card names, and file sizes in each language's units. */
export type VideoAttachmentsTranslationKey =
  | 'attachmentKindImage'
  | 'attachmentKindAudio'
  | 'attachmentKindVideo'
  | 'attachmentKindPdf'
  | 'attachmentKindText'
  | 'attachmentKindFile'
  | 'fileSizeBytes'
  | 'fileSizeKilobytes'
  | 'fileSizeMegabytes'
  | 'attachmentVideoTooLarge'
  | 'videoPlay'
  | 'videoLoading'
  | 'videoLoadFailed'
  | 'videoRetry'
  | 'videoUnsupported';

export const videoAttachmentsTranslations: Record<Language, Record<VideoAttachmentsTranslationKey, string>> = {
  en: {
    attachmentKindImage: 'Image',
    attachmentKindAudio: 'Audio',
    attachmentKindVideo: 'Video',
    attachmentKindPdf: 'PDF',
    attachmentKindText: 'Text',
    attachmentKindFile: 'File',
    fileSizeBytes: '{size} B',
    fileSizeKilobytes: '{size} KB',
    fileSizeMegabytes: '{size} MB',
    attachmentVideoTooLarge: 'Video is too large. Maximum size is {uploadVideoMb} MB.',
    videoPlay: 'Play the video {name}',
    videoLoading: 'Loading the video {name}…',
    videoLoadFailed: 'The video {name} could not be loaded.',
    videoRetry: 'Try again',
    videoUnsupported: 'This browser cannot play this video. Download it to watch it.',
  },
  fr: {
    attachmentKindImage: 'Image',
    attachmentKindAudio: 'Audio',
    attachmentKindVideo: 'Vidéo',
    attachmentKindPdf: 'PDF',
    attachmentKindText: 'Texte',
    attachmentKindFile: 'Fichier',
    fileSizeBytes: '{size} o',
    fileSizeKilobytes: '{size} Ko',
    fileSizeMegabytes: '{size} Mo',
    attachmentVideoTooLarge: 'La vidéo est trop volumineuse. Taille maximale : {uploadVideoMb} Mo.',
    videoPlay: 'Lire la vidéo {name}',
    videoLoading: 'Chargement de la vidéo {name}…',
    videoLoadFailed: 'La vidéo {name} n’a pas pu être chargée.',
    videoRetry: 'Réessayer',
    videoUnsupported: 'Ce navigateur ne peut pas lire cette vidéo. Téléchargez-la pour la regarder.',
  },
  es: {
    attachmentKindImage: 'Imagen',
    attachmentKindAudio: 'Audio',
    attachmentKindVideo: 'Video',
    attachmentKindPdf: 'PDF',
    attachmentKindText: 'Texto',
    attachmentKindFile: 'Archivo',
    fileSizeBytes: '{size} B',
    fileSizeKilobytes: '{size} KB',
    fileSizeMegabytes: '{size} MB',
    attachmentVideoTooLarge: 'El video es demasiado grande. El tamaño máximo es {uploadVideoMb} MB.',
    videoPlay: 'Reproducir el video {name}',
    videoLoading: 'Cargando el video {name}…',
    videoLoadFailed: 'No se pudo cargar el video {name}.',
    videoRetry: 'Volver a intentarlo',
    videoUnsupported: 'Este navegador no puede reproducir este video. Descárgalo para verlo.',
  },
};
