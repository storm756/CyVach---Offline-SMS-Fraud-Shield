import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Platform,
    PermissionsAndroid,
} from 'react-native';
import Voice, { SpeechResultsEvent } from '@react-native-voice/voice';
import { classifyText, ClassificationResult } from '../ml/scamDetector';
import { useTheme } from '../context/ThemeContext';

const LANGUAGES = [
    { code: 'en-IN', label: 'English' },
    { code: 'hi-IN', label: 'Hindi' },
    { code: 'mr-IN', label: 'Marathi' },
    { code: 'gu-IN', label: 'Gujarati' },
];

const VoiceScanner: React.FC = () => {
    const { colors } = useTheme();
    const [isListening, setIsListening] = useState(false);
    const [transcribedText, setTranscribedText] = useState('');
    const [classification, setClassification] = useState<ClassificationResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [selectedLanguage, setSelectedLanguage] = useState('en-IN');

    useEffect(() => {
        Voice.onSpeechResults = onSpeechResults;
        Voice.onSpeechError = (e) => {
            console.warn('Voice Error:', e);
            setIsListening(false);
        };

        return () => {
            Voice.destroy().then(Voice.removeAllListeners);
        };
    }, []);

    const onSpeechResults = (e: SpeechResultsEvent) => {
        if (e.value && e.value.length > 0) {
            setTranscribedText(e.value[0]);
        }
    };

    const startListening = async () => {
        try {
            if (Platform.OS === 'android') {
                const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
                if (granted !== PermissionsAndroid.RESULTS.GRANTED) return;
            }

            // Reset state
            setTranscribedText('');
            setClassification(null);

            await Voice.destroy();
            setIsListening(true);
            await Voice.start(selectedLanguage);
        } catch (e) {
            console.warn(e);
            setIsListening(false);
        }
    };

    const stopListening = async () => {
        try {
            await Voice.stop();
            setIsListening(false);
            // Trigger classification after a short delay to ensure we have final text
            // Or better, use useEffect on isListening state (see below)
        } catch (e) {
            console.warn(e);
        }
    };

    // Auto-classify when listening stops and we have text
    useEffect(() => {
        if (!isListening && transcribedText.length > 0) {
            classify();
        }
    }, [isListening, transcribedText]);

    const classify = async () => {
        if (!transcribedText) return;
        setLoading(true);
        try {
            const result = await classifyText(transcribedText);
            setClassification(result);
        } catch (e) {
            console.warn(e);
        } finally {
            setLoading(false);
        }
    };

    const getDisplayLabel = (label: string) => {
        if (label === 'spam') return 'SCAM';
        return label.toUpperCase();
    };

    const getLabelColor = (label: string) => {
        switch (label) {
            case 'spam': return colors.scam;
            case 'ham': return colors.ham;
            case 'promo': return colors.promo;
            case 'caution': return colors.caution;
            default: return colors.subText;
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>Voice Scanner</Text>
                <Text style={[styles.subtitle, { color: colors.subText }]}>Speak a message to check for scams</Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {transcribedText ? (
                    <Text style={[styles.transcribedText, { color: colors.text }]}>{transcribedText}</Text>
                ) : (
                    <Text style={[styles.placeholderText, { color: colors.subText }]}>
                        {isListening ? 'Listening...' : 'Tap microphone and speak...'}
                    </Text>
                )}
            </View>

            <View style={styles.langContainer}>
                {LANGUAGES.map(lang => (
                    <TouchableOpacity
                        key={lang.code}
                        style={[
                            styles.langButton,
                            { backgroundColor: selectedLanguage === lang.code ? colors.primary : colors.card, borderColor: colors.border }
                        ]}
                        onPress={() => setSelectedLanguage(lang.code)}
                    >
                        <Text style={[
                            styles.langText,
                            { color: selectedLanguage === lang.code ? '#fff' : colors.text }
                        ]}>{lang.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <View style={styles.micContainer}>
                <TouchableOpacity
                    style={[
                        styles.micButton,
                        { backgroundColor: isListening ? colors.scam : colors.primary, shadowColor: colors.primary }
                    ]}
                    onPress={isListening ? stopListening : startListening}
                >
                    <Text style={{ fontSize: 32, color: 'white' }}>
                        {isListening ? '◼' : '🎙️'}
                    </Text>
                    {/* Optional: Add status text below/inside if needed, but icon is cleaner */}
                </TouchableOpacity>
                <Text style={{ marginTop: 12, color: colors.subText, fontWeight: '600' }}>
                    {isListening ? 'Tap to Stop' : 'Tap to Speak'}
                </Text>
            </View>

            {loading && <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />}

            {classification && !loading && (
                <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.predictionLabel, { color: colors.subText }]}>PREDICTION</Text>
                    <View style={[
                        styles.badge,
                        { backgroundColor: getLabelColor(classification.label) + '20' }
                    ]}>
                        <Text style={[
                            styles.badgeText,
                            { color: getLabelColor(classification.label) }
                        ]}>
                            {getDisplayLabel(classification.label)}
                        </Text>
                    </View>
                    <Text style={[styles.confidence, { color: colors.subText }]}>
                        Confidence: {(classification.confidence * 100).toFixed(1)}%
                    </Text>
                    <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                        <View style={[
                            styles.progressFill,
                            { width: `${classification.confidence * 100}%`, backgroundColor: getLabelColor(classification.label) }
                        ]} />
                    </View>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20 },
    header: { alignItems: 'center', marginBottom: 30 },
    title: { fontSize: 24, fontWeight: 'bold', marginBottom: 8 },
    subtitle: { fontSize: 14 },

    card: {
        minHeight: 120,
        borderRadius: 16,
        padding: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        marginBottom: 20,
    },
    transcribedText: { fontSize: 18, textAlign: 'center', lineHeight: 26 },
    placeholderText: { fontSize: 16, fontStyle: 'italic' },

    langContainer: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 40 },
    langButton: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
    langText: { fontWeight: '600', fontSize: 12 },

    micContainer: { alignItems: 'center', marginBottom: 20 },
    micButton: {
        width: 80, height: 80, borderRadius: 40,
        justifyContent: 'center', alignItems: 'center',
        elevation: 10,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    micIcon: { width: 20, height: 20, borderRadius: 2 }, // Placeholder

    resultCard: {
        padding: 24, borderRadius: 16,
        alignItems: 'center', borderWidth: 1,
        elevation: 2,
    },
    predictionLabel: { letterSpacing: 1.5, fontSize: 10, fontWeight: 'bold', marginBottom: 12 },
    badge: { paddingHorizontal: 24, paddingVertical: 8, borderRadius: 30, marginBottom: 16 },
    badgeText: { fontSize: 20, fontWeight: '800', letterSpacing: 1 },
    confidence: { fontSize: 12, marginBottom: 8 },
    progressBar: { width: '100%', height: 6, borderRadius: 3, overflow: 'hidden' },
    progressFill: { height: '100%' }
});

export default VoiceScanner;
