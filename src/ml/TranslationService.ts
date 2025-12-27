import TranslateText, { TranslateLanguage } from '@react-native-ml-kit/translate-text';
import IdentifyLanguages from '@react-native-ml-kit/identify-languages';

// Map of language codes we specifically want to support/handle
export const SUPPORTED_INDIAN_LANGUAGES = [
    TranslateLanguage.HINDI,
    TranslateLanguage.MARATHI,
    TranslateLanguage.TELUGU,
    TranslateLanguage.BENGALI,
    TranslateLanguage.GUJARATI,
    TranslateLanguage.KANNADA,
    TranslateLanguage.TAMIL,
    TranslateLanguage.URDU,
];

export async function detectLanguage(text: string): Promise<string> {
    try {
        const language = await IdentifyLanguages.identify(text);
        return language || 'und';
    } catch (error) {
        console.warn('Language detection failed:', error);
        return 'und';
    }
}

export async function translateToEnglish(text: string, sourceLanguage?: string): Promise<string> {
    try {
        let source = sourceLanguage;
        if (!source) {
            source = await detectLanguage(text);
        }

        if (source === 'en' || source === 'und') {
            return text;
        }

        // Use sourceLanguage and targetLanguage properties as per API
        const result = await TranslateText.translate({
            text: text,
            sourceLanguage: source as TranslateLanguage,
            targetLanguage: TranslateLanguage.ENGLISH,
            downloadModelIfNeeded: true,
        });

        // Handle return value (might be string or object depending on implementation)
        if (typeof result === 'string') return result;
        // @ts-ignore
        if (result && typeof result.text === 'string') return result.text;

        return String(result);
    } catch (error) {
        console.warn(`Translation failed for curr lang ${sourceLanguage}:`, error);
        return text;
    }
}

export async function preloadIndianLanguages(): Promise<void> {
    // Preload Hindi, Marathi, Telugu by triggering a dummy translation
    const langsToLoad = [TranslateLanguage.HINDI, TranslateLanguage.MARATHI, TranslateLanguage.TELUGU];
    // console.log('Preloading language models for offline use...');

    for (const lang of langsToLoad) {
        try {
            await TranslateText.translate({
                text: 'hello',
                sourceLanguage: lang,
                targetLanguage: TranslateLanguage.ENGLISH,
                downloadModelIfNeeded: true
            });
            // console.log(`Model for ${lang} check/download initiated.`);
        } catch (e) {
            console.warn(`Failed to preload ${lang}:`, e);
        }
    }
}

export async function translateText(text: string, targetLanguage: TranslateLanguage): Promise<string> {
    try {
        const result = await TranslateText.translate({
            text: text,
            sourceLanguage: TranslateLanguage.ENGLISH,
            targetLanguage: targetLanguage,
            downloadModelIfNeeded: true,
        });

        if (typeof result === 'string') return result;
        // @ts-ignore
        if (result && typeof result.text === 'string') return result.text;
        return String(result);
    } catch (e) {
        console.warn('UI Translation failed:', e);
        return text;
    }
}
