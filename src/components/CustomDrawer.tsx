import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Modal,
    Image,
    Linking,
    Dimensions,
    Switch,
    TouchableWithoutFeedback
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { translateText } from '../ml/TranslationService';
import { TranslateLanguage } from '@react-native-ml-kit/translate-text';

const { width, height } = Dimensions.get('window');
const DRAWER_WIDTH = width * 0.85;

interface CustomDrawerProps {
    visible: boolean;
    onClose: () => void;
    onExport: () => void;
    onRefresh: () => void;
}

const DEFINITIONS = {
    en: {
        SCAM: "High-risk communication. Likely an attempt at financial theft, data harvesting, or device compromise. Handle with extreme caution.",
        CAUTION: "Security-sensitive alerts, such as OTPs or login attempts. Verify the source before acting.",
        PROMO: "Legitimate marketing communications from verified business headers.",
        HAM: "Standard, non-malicious communications."
    },
    hi: {
        SCAM: "उच्च जोखिम वाला संचार। वित्तीय चोरी, डेटा चोरी, या डिवाइस हैक करने का प्रयास हो सकता है। अत्यधिक सावधानी बरतें।",
        CAUTION: "सुरक्षा-संवेदनशील अलर्ट, जैसे ओटीपी या लॉगिन प्रयास। कार्रवाई करने से पहले स्रोत की पुष्टि करें।",
        PROMO: "सत्यापित व्यावसायिक शीर्षकों से वैध विपणन संचार।",
        HAM: "मानक, गैर-दुर्भावनापूर्ण संचार।"
    },
    mr: {
        SCAM: "उच्च-जोखिम संप्रेषण. आर्थिक चोरी, माहिती चोरी किंवा डिव्हाइस हॅक करण्याचा प्रयत्न असू शकतो. अत्यंत सावधगिरी बाळगा.",
        CAUTION: "सुरक्षा-संवेदनशील सूचना, जसे की ओटीपी किंवा लॉगिन प्रयत्न. कृती करण्यापूर्वी स्त्रोताची पडताळणी करा.",
        PROMO: "सत्यापित व्यवसाय शीर्षकांकडून कायदेशीर विपणन संप्रेषण.",
        HAM: "प्रमाणित, गैर-अपायकारक संप्रेषण."
    },
    gu: {
        SCAM: "ઉચ્ચ જોખમ વાળા સંદેશા. નાણાકીય ચોરી, ડેટા હાર્વેસ્ટિંગ અથવા ઉપકરણ ચેડા કરવાનો પ્રયાસ હોઈ શકે છે. અત્યંત સાવધાની રાખવી.",
        CAUTION: "સુરક્ષા-સંવેદનશીલ ચેતવણીઓ, જેમ કે OTP અથવા લોગિન પ્રયાસો. પગલાં લેતા પહેલા સ્ત્રોતની ચકાસણી કરો.",
        PROMO: "ચકાસાયેલ વ્યવસાય હેડરો તરફથી કાયદેસર માર્કેટિંગ સંદેશાવ્યવહાર.",
        HAM: "માનક, બિન-દૂષિત સંદેશાવ્યવહાર."
    }
};

const CustomDrawer: React.FC<CustomDrawerProps> = ({ visible, onClose, onExport, onRefresh }) => {
    const { theme, colors, toggleTheme } = useTheme();

    // Modal States
    const [activeModal, setActiveModal] = useState<string | null>(null);

    // Translation State - default to English
    const [definitionLang, setDefinitionLang] = useState<'en' | 'hi' | 'mr' | 'gu'>('en');

    const openLink = (url: string) => Linking.openURL(url).catch(() => { });

    const renderModalContent = () => {
        switch (activeModal) {
            case 'guide':
                // Access hardcoded definitions based on current lang
                const currentDefs = DEFINITIONS[definitionLang];
                return (
                    <ScrollView contentContainerStyle={styles.modalScroll}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Classification Guide</Text>
                        <View style={styles.langTabs}>
                            {(['en', 'hi', 'mr', 'gu'] as const).map((l) => (
                                <TouchableOpacity
                                    key={l}
                                    style={[
                                        styles.langTab,
                                        definitionLang === l
                                            ? { backgroundColor: colors.primary }
                                            : { backgroundColor: theme === 'dark' ? '#333' : '#E5E5E5' }
                                    ]}
                                    onPress={() => setDefinitionLang(l)}
                                >
                                    <Text style={[styles.langText, { color: definitionLang === l ? '#FFF' : colors.text }]}>
                                        {l === 'en' ? 'English' : l === 'hi' ? 'Hindi' : l === 'mr' ? 'Marathi' : 'Gujarati'}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <DefinitionItem label="SCAM" color={colors.scam} text={currentDefs.SCAM} />
                        <DefinitionItem label="CAUTION" color={colors.caution} text={currentDefs.CAUTION} />
                        <DefinitionItem label="PROMO" color={colors.promo} text={currentDefs.PROMO} />
                        <DefinitionItem label="HAM" color={colors.ham} text={currentDefs.HAM} />
                    </ScrollView>
                );
            case 'privacy':
                return (
                    <ScrollView contentContainerStyle={styles.modalScroll}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>In-House Intelligence</Text>
                        <View style={styles.bulletItem}>
                            <Text style={[styles.bulletTitle, { color: colors.text }]}>• Local Inference</Text>
                            <Text style={[styles.bulletText, { color: colors.subText }]}>This AI model runs 100% offline on your device. No SMS content is ever uploaded to the cloud for analysis.</Text>
                        </View>
                        <View style={styles.bulletItem}>
                            <Text style={[styles.bulletTitle, { color: colors.text }]}>• PII Redaction</Text>
                            <Text style={[styles.bulletText, { color: colors.subText }]}>All training data underwent a rigorous redaction process. Names, account numbers, and phone numbers are replaced with synthetic placeholders to respect user privacy.</Text>
                        </View>
                    </ScrollView>
                );
            case 'report':
                return (
                    <View style={styles.modalScroll}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Report Fraud</Text>
                        <Text style={[styles.bodyText, { color: colors.subText, marginBottom: 20 }]}>
                            If you have been a victim of cybercrime, immediate action is crucial.
                        </Text>

                        <View style={[styles.contactCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
                            <Text style={{ color: colors.subText, fontSize: 12 }}>National Cybercrime Helpline</Text>
                            <Text style={{ color: colors.primary, fontSize: 24, fontWeight: 'bold' }}>1930</Text>
                        </View>

                        <TouchableOpacity
                            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                            onPress={() => openLink('https://cybercrime.gov.in')}
                        >
                            <Text style={styles.btnText}>Visit Cybercrime.gov.in</Text>
                        </TouchableOpacity>
                    </View>
                );
            case 'mentors':
                return (
                    <ScrollView contentContainerStyle={styles.modalScroll}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>Leadership & Mentorship</Text>

                        <View style={styles.mentorRow}>
                            <View style={[styles.mentorIcon, { backgroundColor: colors.primary + '20' }]}>
                                <Text style={{ fontSize: 18 }}>🎓</Text>
                            </View>
                            <View>
                                <Text style={[styles.mentorName, { color: colors.text }]}>Dr. Nilakshi Jain</Text>
                                <Text style={[styles.mentorRole, { color: colors.subText }]}>HOD, Cybersecurity</Text>
                            </View>
                        </View>

                        <View style={styles.mentorRow}>
                            <View style={[styles.mentorIcon, { backgroundColor: colors.scam + '20' }]}>
                                <Text style={{ fontSize: 18 }}>🛡️</Text>
                            </View>
                            <View>
                                <Text style={[styles.mentorName, { color: colors.text }]}>Maj. Vineet Kumar</Text>
                                <Text style={[styles.mentorRole, { color: colors.subText }]}>Founder, CyberPeace</Text>
                            </View>
                        </View>

                        <View style={styles.mentorRow}>
                            <View style={[styles.mentorIcon, { backgroundColor: colors.caution + '20' }]}>
                                <Text style={{ fontSize: 18 }}>🏫</Text>
                            </View>
                            <View>
                                <Text style={[styles.mentorName, { color: colors.text }]}>Ms. Vishakha Shinde</Text>
                                <Text style={[styles.mentorRole, { color: colors.subText }]}>Mentor</Text>
                            </View>
                        </View>

                        {/* Footer Logo in Mentors Page */}
                        <View style={{ marginTop: 40, alignItems: 'center' }}>
                            <Image
                                source={require('./images/sakec_cyberpeace_logo.png')}
                                style={{ width: 240, height: 120, resizeMode: 'contain' }}
                            />
                        </View>
                    </ScrollView>
                );
            default: return null;
        }
    };

    if (!visible) return null;

    return (
        <View style={styles.overlay}>
            <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
            <View style={[styles.drawer, { backgroundColor: colors.card, borderRightColor: colors.border }]}>

                {/* Header */}
                <View style={[styles.header, { borderBottomColor: colors.border }]}>
                    <Text style={[styles.navHeader, { color: colors.text }]}>Menu</Text>
                    <TouchableOpacity onPress={onClose} style={{ padding: 8 }}>
                        {/* Simple Text "X" or Icon for Close */}
                        <Text style={{ fontSize: 24, color: colors.text, fontWeight: 'bold' }}>✕</Text>
                    </TouchableOpacity>
                </View>

                {/* Theme Toggle located near top for easy access */}
                <View style={[styles.themeRow, { paddingHorizontal: 20, marginBottom: 10 }]}>
                    <Text style={{ color: colors.subText, marginRight: 8, fontSize: 12 }}>Appearance</Text>
                    <Switch
                        value={theme === 'dark'}
                        onValueChange={toggleTheme}
                        trackColor={{ false: "#767577", true: colors.primary }}
                        thumbColor={"#f4f3f4"}
                    />
                </View>

                <ScrollView contentContainerStyle={styles.menuContainer}>
                    <MenuItem label="Classification Guide" icon="📚" onPress={() => setActiveModal('guide')} colors={colors} />
                    <MenuItem label="Intelligence & Privacy" icon="🔒" onPress={() => setActiveModal('privacy')} colors={colors} />
                    <MenuItem label="Report Fraud" icon="🚨" onPress={() => setActiveModal('report')} colors={colors} />
                    <MenuItem label="Mentors & Leadership" icon="👥" onPress={() => setActiveModal('mentors')} colors={colors} />

                    <View style={[styles.divider, { backgroundColor: colors.border }]} />

                    <MenuItem label="Export to CSV" icon="⬇️" onPress={onExport} colors={colors} />
                    <MenuItem label="Refresh Inbox" icon="🔄" onPress={onRefresh} colors={colors} />

                    {/* Logo in Menu after actions */}
                    <View style={{ marginTop: 40, alignItems: 'center' }}>
                        <Image
                            source={require('./images/sakec_cyberpeace_logo.png')}
                            style={{ width: 200, height: 100, resizeMode: 'contain' }}
                        />
                    </View>
                </ScrollView>

                {/* Footer Text Only */}
                <View style={[styles.footer, { borderTopColor: colors.border }]}>
                    <Text style={[styles.footerText, { color: colors.subText }]}>SAKEC CyberPeace Centre of Excellence (CoE)</Text>
                </View>
            </View>

            {/* Sub-page Modal */}
            <Modal visible={activeModal !== null} animationType="slide" transparent>
                <View style={[styles.modalOverlay, { backgroundColor: theme === 'dark' ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.95)' }]}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                            <Text style={[styles.closeText, { color: colors.text }]}>✕ Close</Text>
                        </TouchableOpacity>
                    </View>
                    {renderModalContent()}
                </View>
            </Modal>

        </View>
    );
};

const MenuItem = ({ label, icon, onPress, colors }: any) => (
    <TouchableOpacity style={[styles.menuItem, { borderBottomColor: colors.border }]} onPress={onPress}>
        <Text style={{ fontSize: 18, marginRight: 16 }}>{icon}</Text>
        <Text style={[styles.menuText, { color: colors.text }]}>{label}</Text>
        <Text style={{ color: colors.subText, marginLeft: 'auto' }}>›</Text>
    </TouchableOpacity>
);

const DefinitionItem = ({ label, color, text }: { label: string, color: string, text: string }) => (
    <View style={{ marginBottom: 24 }}>
        <Text style={{ color: color, fontWeight: 'bold', fontSize: 18, marginBottom: 6 }}>{label}</Text>
        <Text style={{ color: '#888', fontSize: 15, lineHeight: 22 }}>{text}</Text>
    </View>
);

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 1000,
        flexDirection: 'row',
    },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
    drawer: {
        width: DRAWER_WIDTH,
        height: '100%',
        borderRightWidth: 1,
    },
    header: {
        padding: 20,
        paddingTop: 50,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
    },
    navHeader: { fontSize: 24, fontWeight: 'bold' },
    themeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    menuContainer: { padding: 20 },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: 1,
    },
    menuText: { fontSize: 16, fontWeight: '500' },
    bodyText: { fontSize: 14, lineHeight: 22 },
    divider: { height: 1, marginVertical: 20 },
    footer: { padding: 20, alignItems: 'center', borderTopWidth: 1 },
    footerLogo: { width: 140, height: 50, marginBottom: 8 },
    footerText: { fontSize: 10, textAlign: 'center' },

    // Modal Styles
    modalOverlay: { flex: 1, paddingTop: 40 },
    modalHeader: { padding: 20, alignItems: 'flex-end' },
    closeBtn: { padding: 8 },
    closeText: { fontSize: 16, fontWeight: 'bold' },
    modalScroll: { padding: 24, paddingBottom: 60 },
    modalTitle: { fontSize: 28, fontWeight: 'bold', marginBottom: 32 },

    langTabs: { flexDirection: 'row', marginBottom: 24, gap: 12, flexWrap: 'wrap' },
    langTab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 8 },
    langText: { fontWeight: '600' },

    bulletItem: { marginBottom: 24 },
    bulletTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
    bulletText: { fontSize: 15, lineHeight: 24 },

    contactCard: { padding: 24, borderRadius: 12, borderWidth: 1, alignItems: 'center', marginBottom: 24 },
    primaryBtn: { padding: 16, borderRadius: 12, alignItems: 'center' },
    btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },

    mentorRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
    mentorIcon: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
    mentorName: { fontSize: 16, fontWeight: 'bold' },
    mentorRole: { fontSize: 14 }
});

export default CustomDrawer;
