import id from "./id";
import en from "./en";

export type Language = "id" | "en";
export type TranslationKey = keyof typeof id;

export const translations: Record<Language, Record<string, string>> = { id, en };