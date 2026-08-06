// Message types for communication between popup, background, and content scripts

export interface TranslateSelectionMessage {
  type: 'TRANSLATE_SELECTION';
  text: string;
}

export interface TranslatePageMessage {
  type: 'TRANSLATE_PAGE';
}

export interface TranslatingMessage {
  type: 'TRANSLATING';
}

export interface TranslateResultMessage {
  type: 'TRANSLATE_RESULT';
  original: string;
  translated: string;
  sourceLang: string;
  targetLang: string;
}

export interface PageTranslateResultMessage {
  type: 'PAGE_TRANSLATE_RESULT';
  results: { original: string; translated: string }[];
}

export interface ErrorMessage {
  type: 'ERROR';
  message: string;
}

export type RequestMessage = TranslateSelectionMessage | TranslatePageMessage;
export type ResponseMessage =
  | TranslatingMessage
  | TranslateResultMessage
  | PageTranslateResultMessage
  | ErrorMessage;
