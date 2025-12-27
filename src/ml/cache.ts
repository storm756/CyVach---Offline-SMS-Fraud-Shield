import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ClassificationResult } from './scamDetector';

const KEY_PREFIX = 'smsClassification:';
const TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

type Entry = ClassificationResult & { ts: number };

export async function getCachedClassification(messageId: string): Promise<ClassificationResult | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY_PREFIX + messageId);
    if (!raw) return null;
    const parsed: Entry = JSON.parse(raw);
    if (Date.now() - parsed.ts > TTL_MS) {
      await AsyncStorage.removeItem(KEY_PREFIX + messageId);
      return null;
    }
    return { label: parsed.label, confidence: parsed.confidence };
  } catch {
    return null;
  }
}

export async function setCachedClassification(messageId: string, result: ClassificationResult): Promise<void> {
  try {
    const payload: Entry = { ...result, ts: Date.now() };
    await AsyncStorage.setItem(KEY_PREFIX + messageId, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

// Legacy functions for backward compatibility (if needed)
export async function getCachedScore(messageId: string): Promise<number | null> {
  const cached = await getCachedClassification(messageId);
  if (!cached) return null;
  // Return confidence as score for backward compatibility
  return cached.confidence;
}

export async function setCachedScore(messageId: string, score: number): Promise<void> {
  // Legacy: treat score >= 0.5 as spam, else ham
  const label: 'ham' | 'spam' = score >= 0.5 ? 'spam' : 'ham';
  await setCachedClassification(messageId, { label, confidence: score });
}


