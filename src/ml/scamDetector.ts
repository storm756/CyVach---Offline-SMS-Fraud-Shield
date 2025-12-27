import RNFS from 'react-native-fs';
import { Platform } from 'react-native';
import { InferenceSession, Tensor } from 'onnxruntime-react-native';

const CONFIG = {
  maxLength: 128,
  unkToken: '[UNK]',
  padToken: '[PAD]',
  clsToken: '[CLS]',
  sepToken: '[SEP]',
};

let session: InferenceSession | null = null;
let inputNames: string[] = [];
let outputNames: string[] = [];
let tokenToId = new Map<string, number>();
let idPad = 0;
let idUnk = 100;
let idCls = 101;
let idSep = 102;

async function ensureFileCopied(fileName: string): Promise<string> {
  const dest = RNFS.CachesDirectoryPath + '/' + fileName;
  try {
    const exists = await RNFS.exists(dest);
    if (exists) {
      // console.log('Model file already cached:', dest);
      return dest;
    }

    // console.log('Copying large model file from assets to cache...');
    // console.log('Note: This may take 30-60 seconds for a 267MB file.');

    if (Platform.OS === 'android') {
      // Try to use copyFileAssets if available (handles large files better)
      // Otherwise fall back to read/write
      try {
        // Check if copyFileAssets exists (it might not be in all versions)
        if ((RNFS as any).copyFileAssets) {
          await (RNFS as any).copyFileAssets(fileName, dest);
          // console.log('Model file copied using copyFileAssets');
          return dest;
        }
      } catch (copyError) {
        // console.log('copyFileAssets not available, using read/write method');
      }

      // Fallback: Read entire file (with increased memory, this should work)
      // The gradle.properties has -Xmx4096m which should be enough
      const data = await RNFS.readFileAssets(fileName, 'base64');
      await RNFS.writeFile(dest, data, 'base64');
      // console.log('Model file copied successfully to:', dest);
      return dest;
    } else {
      // iOS: copy from main bundle
      const sourcePath = RNFS.MainBundlePath + '/' + fileName;
      await RNFS.copyFile(sourcePath, dest);
      // console.log('Model file copied successfully to:', dest);
      return dest;
    }
  } catch (e: any) {
    console.error('Error copying model file:', e);
    // If the file exists but copy failed, try using it anyway
    if (await RNFS.exists(dest)) {
      // console.log('Using existing cached file despite error');
      return dest;
    }
    throw new Error(`Failed to copy model file: ${e.message}`);
  }
}

async function ensureTokenizerFileCopied(fileName: string): Promise<string> {
  const dest = RNFS.CachesDirectoryPath + '/' + fileName;
  try {
    const exists = await RNFS.exists(dest);
    if (exists) return dest;

    if (Platform.OS === 'android') {
      const data = await RNFS.readFileAssets(fileName, 'base64');
      await RNFS.writeFile(dest, data, 'base64');
    } else {
      const sourcePath = RNFS.MainBundlePath + '/' + fileName;
      await RNFS.copyFile(sourcePath, dest);
    }
    return dest;
  } catch (e: any) {
    throw new Error(`Failed to copy tokenizer file ${fileName}: ${e.message}`);
  }
}

async function loadTokenizer(): Promise<void> {
  if (tokenToId.size > 0) return;

  // console.log('Loading tokenizer vocab and BPE merges...');

  // Load vocab.txt
  const vocabPath = await ensureTokenizerFileCopied('vocab.txt');
  const vocabContent = await RNFS.readFile(vocabPath, 'utf8');
  const vocabLines = vocabContent.split(/\r?\n/);
  vocabLines.forEach((tok, idx) => {
    if (!tok) return;
    tokenToId.set(tok.trim(), idx);
  });

  idPad = tokenToId.get(CONFIG.padToken) ?? 0;
  idUnk = tokenToId.get(CONFIG.unkToken) ?? idUnk;
  idCls = tokenToId.get(CONFIG.clsToken) ?? idCls;
  idSep = tokenToId.get(CONFIG.sepToken) ?? idSep;

  // console.log('Tokenizer loaded, vocab size:', tokenToId.size);
  // console.log('Special tokens - PAD:', idPad, 'UNK:', idUnk, 'CLS:', idCls, 'SEP:', idSep);
}

function wordpieceTokenize(text: string): number[] {
  // Proper WordPiece tokenization for DistilBERT
  // Normalize: lowercase and basic cleanup
  let normalized = text.toLowerCase().trim();

  // Basic text normalization - preserve important punctuation
  normalized = normalized.replace(/\s+/g, ' ');

  // Split on whitespace and punctuation, but keep punctuation as separate tokens
  const tokens: string[] = [];
  let currentWord = '';

  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    if (/[a-z0-9]/.test(char)) {
      currentWord += char;
    } else {
      if (currentWord) {
        tokens.push(currentWord);
        currentWord = '';
      }
      if (char.trim()) {
        tokens.push(char);
      }
    }
  }
  if (currentWord) {
    tokens.push(currentWord);
  }

  const tokenIds: number[] = [];

  for (const token of tokens) {
    if (!token || token.trim() === '') continue;

    // Check if token exists as-is
    if (tokenToId.has(token)) {
      tokenIds.push(tokenToId.get(token)!);
      continue;
    }

    // WordPiece algorithm: greedy longest-match
    let start = 0;
    const word = token;
    const subwordIds: number[] = [];

    while (start < word.length) {
      let end = word.length;
      let found = false;

      // Try longest match first
      while (start < end) {
        const subword = word.slice(start, end);
        const isFirstSubword = start === 0;
        const subwordKey = isFirstSubword ? subword : '##' + subword;

        if (tokenToId.has(subwordKey)) {
          subwordIds.push(tokenToId.get(subwordKey)!);
          start = end;
          found = true;
          break;
        }
        end--;
      }

      if (!found) {
        // If we can't tokenize, use UNK
        subwordIds.push(idUnk);
        break;
      }
    }

    tokenIds.push(...subwordIds);
  }

  return tokenIds;
}

function toBigInt64Array(arr: number[]): BigInt64Array {
  return BigInt64Array.from(arr.map(x => BigInt(x)));
}

function buildInputs(text: string) {
  // Use WordPiece tokenization (DistilBERT uses WordPiece, not BPE)
  const tokenIds = wordpieceTokenize(text);

  // Debug: log first few tokens for a sample message
  if (text.length < 50) {
    // console.log(`Tokenizing: "${text}" -> ${tokenIds.length} tokens, first 10:`, tokenIds.slice(0, 10));
  }

  // Truncate to max length - 2 (for CLS and SEP)
  const maxLen = CONFIG.maxLength - 2;
  const truncated = tokenIds.slice(0, maxLen);

  // Add CLS at start, SEP at end
  const inputIds = [idCls, ...truncated, idSep];
  const attentionMask = new Array(inputIds.length).fill(1);

  // Pad to max length
  while (inputIds.length < CONFIG.maxLength) {
    inputIds.push(idPad);
    attentionMask.push(0);
  }

  const inputs: Record<string, Tensor> = {};
  const idTensor = new Tensor('int64', toBigInt64Array(inputIds), [1, CONFIG.maxLength]);
  const attTensor = new Tensor('int64', toBigInt64Array(attentionMask), [1, CONFIG.maxLength]);

  const findName = (candidates: string[]): string | undefined =>
    inputNames.find(n => candidates.some(c => n.toLowerCase().includes(c)));

  const nameIds = findName(['input_ids', 'inputids', 'ids']);
  const nameMask = findName(['attention_mask', 'mask']);

  inputs[nameIds || 'input_ids'] = idTensor;
  inputs[nameMask || 'attention_mask'] = attTensor;

  return inputs;
}

export type ClassificationResult = {
  label: 'ham' | 'spam' | 'promo' | 'caution';
  confidence: number;
};

// Label mapping: 0=ham, 1=spam, 2=promo, 3=caution
const LABEL_MAP: Array<'ham' | 'spam' | 'promo' | 'caution'> = ['ham', 'spam', 'promo', 'caution'];

export async function initScamDetector(): Promise<void> {
  if (session) return;
  await loadTokenizer();

  let modelPath: string;
  try {
    // Try to use cached file first (if it exists from previous run)
    const cachedPath = RNFS.CachesDirectoryPath + '/sms_spam_tiny.onnx';
    const cachedExists = await RNFS.exists(cachedPath);

    if (cachedExists) {
      // console.log('Using cached model file');
      modelPath = cachedPath;
    } else {
      // For large files, try to copy using native method
      // This will be handled by ensureFileCopied
      // console.log('Copying model from assets (this may take 30-60 seconds)...');
      modelPath = await ensureFileCopied('sms_spam_tiny.onnx');
    }

    // console.log('Loading ONNX model from:', modelPath);
    session = await InferenceSession.create(modelPath);

    try {
      // @ts-ignore - properties available at runtime
      inputNames = (session as any).inputNames || [];
      // @ts-ignore
      outputNames = (session as any).outputNames || [];
    } catch {
      inputNames = [];
      outputNames = [];
    }
    // console.log('Loaded 4-class model:', !!session, 'Input names:', inputNames, 'Output names:', outputNames);
  } catch (error: any) {
    console.error('Failed to load model:', error);
    throw new Error(`Model loading failed: ${error.message}. Make sure the model file exists in assets.`);
  }
}

import { detectLanguage, translateToEnglish } from './TranslationService';

export async function classifyText(text: string): Promise<ClassificationResult> {
  if (!session) await initScamDetector();
  try {
    // Language Detection and Translation Pipeline
    let textToClassify = text;
    const detectedLang = await detectLanguage(text);

    if (detectedLang !== 'en' && detectedLang !== 'und') {
      // console.log(`Detected language: ${detectedLang}. Attempting translation...`);
      const translated = await translateToEnglish(text, detectedLang);

      if (translated && translated !== text) {
        // console.log(`Translation: "${text}" -> "${translated}"`);
        textToClassify = translated;
      }
    }

    const inputs = buildInputs(textToClassify);
    if (!session) throw new Error('ONNX session not initialized');
    const output = await session.run(inputs);

    const firstKey = outputNames && outputNames.length > 0 ? outputNames[0] : Object.keys(output)[0];
    const first = output[firstKey];
    const data = first.data as Float32Array | number[];

    // Expect 4 logits: [ham, spam, promo, caution]
    if (data.length !== 4) {
      console.warn(`Expected 4 logits, got ${data.length}. Falling back to default.`);
      return { label: 'ham', confidence: 0.5 };
    }

    // Apply softmax to convert logits to probabilities
    const logits = Array.from(data).map(x => Number(x));
    const maxLogit = Math.max(...logits);
    const expLogits = logits.map(l => Math.exp(l - maxLogit)); // Subtract max for numerical stability
    const sumExp = expLogits.reduce((a, b) => a + b, 0);
    const probabilities = expLogits.map(e => e / sumExp);

    // Find the class with highest probability
    let maxIdx = 0;
    let maxProb = probabilities[0];
    for (let i = 1; i < probabilities.length; i++) {
      if (probabilities[i] > maxProb) {
        maxProb = probabilities[i];
        maxIdx = i;
      }
    }

    const label = LABEL_MAP[maxIdx] || 'ham';
    const confidence = maxProb;

    // Log all probabilities for debugging
    const probs = probabilities.map((p, i) => `${LABEL_MAP[i]}:${(p * 100).toFixed(1)}%`).join(', ');
    console.log(`"${textToClassify.substring(0, 50)}..." → ${label} (${(confidence * 100).toFixed(1)}%) [${probs}]`);

    return { label, confidence };
  } catch (e) {
    console.error('ONNX inference error:', e);
    return { label: 'ham', confidence: 0.5 };
  }
}


