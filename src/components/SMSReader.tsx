import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Alert,
  RefreshControl,
  TouchableOpacity,
  PermissionsAndroid,
  Platform,
} from 'react-native';
// @ts-ignore
import SmsAndroid from 'react-native-get-sms-android';
// @ts-ignore
import SmsListener from 'react-native-android-sms-listener';
import { initScamDetector, classifyText, type ClassificationResult } from '../ml/scamDetector';
import { preloadIndianLanguages } from '../ml/TranslationService';
import { getCachedClassification, setCachedClassification } from '../ml/cache';
import RNFS from 'react-native-fs';
import { redactPersonalInfo, redactAddress } from '../utils/redactPersonalInfo';
import { useTheme } from '../context/ThemeContext';

type SmsItem = {
  id: string;
  address: string;
  body: string;
  timestamp: number;
  date: string;
  threadId: number | null;
  type: number; // 1 received, 2 sent
  classification?: ClassificationResult;
};

// Helper function to apply Business Rules on top of AI result
const getFinalClassification = (address: string, body: string, aiResult: ClassificationResult): ClassificationResult => {
  const text = body.toLowerCase();

  const cleanAddr = address.replace(/[\s-]/g, '');

  const isMobileNumber = /^(\+91|91|0)?[6-9]\d{9}$/.test(cleanAddr);

  const suspiciousKeywords = ['otp', 'parcel', 'verify', 'pin', 'blocked', 'account', 'kyc', 'pan', 'update', 'refund'];
  const hasSuspiciousContent = suspiciousKeywords.some(word => text.includes(word));

  if (isMobileNumber && hasSuspiciousContent) {
    // console.log(`[SafetyGuard] Blocked mobile sender ${address} with suspicious content.`);
    return { label: 'spam', confidence: 1.0 }; // Force to Scam (Red)
  }

  // 2. RULE: TRAI/Header Suffixes
  if (address.endsWith('-P') || address.endsWith(' P')) return { label: 'promo', confidence: 1.0 };
  if (address.endsWith('-G') || address.endsWith(' G')) return { label: 'ham', confidence: 1.0 };

  return aiResult;
};

export interface SMSReaderRef {
  exportToCSV: () => void;
  loadMessages: () => void;
}

const SMSReader = forwardRef<SMSReaderRef, {}>((props, ref) => {
  const { colors, theme } = useTheme(); // Expose theme here
  const [messages, setMessages] = useState<SmsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const subscriptionRef = useRef<any>(null);

  useImperativeHandle(ref, () => ({
    exportToCSV,
    loadMessages
  }));

  const requestSMSPermission = async () => {
    if (Platform.OS !== 'android') return;
    try {
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.READ_SMS,
        PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
      ]);

      const readOk = result[PermissionsAndroid.PERMISSIONS.READ_SMS] === PermissionsAndroid.RESULTS.GRANTED;
      const receiveOk = result[PermissionsAndroid.PERMISSIONS.RECEIVE_SMS] === PermissionsAndroid.RESULTS.GRANTED;

      if (readOk && receiveOk) {
        setHasPermission(true);
        loadMessages();
        startSmsListener();
      } else {
        Alert.alert('Permission required', 'Please enable SMS permissions in Settings.');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to request SMS permissions.');
    }
  };

  const ensurePermissions = async () => {
    if (Platform.OS !== 'android') return;
    try {
      const readGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS);
      const receiveGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECEIVE_SMS);
      if (readGranted && receiveGranted) {
        setHasPermission(true);
        loadMessages();
        startSmsListener();
      }
    } catch {
      // ignore
    }
  };

  const loadMessages = () => {
    setLoading(true);
    const filter = {
      box: 'inbox',
      maxCount: 500,
      indexFrom: 0,
    } as const;

    SmsAndroid.list(
      JSON.stringify(filter),
      (fail: unknown) => {
        setLoading(false);
        Alert.alert('Error', 'Failed to load SMS: ' + String(fail));
      },
      (count: number, smsList: string) => {
        const raw = JSON.parse(smsList || '[]') as any[];

        const sorted: SmsItem[] = raw
          .map((msg: any) => ({
            id: String(msg._id ?? msg.id ?? Math.random()),
            address: msg.address || '',
            body: msg.body || '',
            timestamp: Number(msg.date || 0),
            date: new Date(Number(msg.date || 0)).toISOString(),
            threadId: typeof msg.thread_id === 'number' ? msg.thread_id : null,
            type: Number(msg.type || 1),
          }))
          .sort((a, b) => b.timestamp - a.timestamp);
        setMessages(sorted);
        batchClassify(sorted);
        setLoading(false);
      }
    );
  };

  const startSmsListener = () => {
    if (subscriptionRef.current) return;
    try {
      const sub = SmsListener.addListener((message: any) => {
        const incoming: SmsItem = {
          id: String(message.timestamp || Date.now()),
          address: message.originatingAddress || message.address || '',
          body: message.body || message.message || '',
          timestamp: Number(message.timestamp || Date.now()),
          date: new Date(Number(message.timestamp || Date.now())).toISOString(),
          threadId: null,
          type: 1,
        };
        setMessages(prev => [incoming, ...prev]);
        classifyText(incoming.body).then(aiResult => {
          const finalResult = getFinalClassification(incoming.address, incoming.body, aiResult);
          setMessages(prev => prev.map(m => (m.id === incoming.id ? { ...m, classification: finalResult } : m)));
          setCachedClassification(incoming.id, finalResult);
        }).catch(() => { });
      });
      subscriptionRef.current = sub;
    } catch {
      // some OEMs block broadcast
    }
  };

  const batchClassify = async (items: SmsItem[]) => {
    await initScamDetector().catch(() => { });
    const chunkSize = 8;
    for (let i = 0; i < items.length; i += chunkSize) {
      const slice = items.slice(i, i + chunkSize);
      await Promise.all(
        slice.map(async (m) => {
          const cached = await getCachedClassification(m.id);
          if (cached !== null) {
            setMessages(prev => prev.map(x => (x.id === m.id ? { ...x, classification: cached } : x)));
            return;
          }
          try {
            const aiResult = await classifyText(m.body);
            const finalResult = getFinalClassification(m.address, m.body, aiResult);
            setMessages(prev => prev.map(x => (x.id === m.id ? { ...x, classification: finalResult } : x)));
            setCachedClassification(m.id, finalResult);
          } catch { }
        })
      );
      await new Promise(res => setTimeout(res, 10));
    }
  };

  useEffect(() => {
    ensurePermissions();
    return () => {
      if (subscriptionRef.current && subscriptionRef.current.remove) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    initScamDetector().catch(() => { });
    preloadIndianLanguages().catch(() => { });
  }, []);

  const getLabelColor = (label?: ClassificationResult['label']): string => {
    switch (label) {
      case 'spam': return colors.scam;
      case 'ham': return colors.ham;
      case 'promo': return colors.promo;
      case 'caution': return colors.caution;
      default: return colors.subText;
    }
  };

  const getLabelText = (label?: ClassificationResult['label']): string => {
    if (!label) return '';
    if (label === 'spam') return 'SCAM';
    return label.toUpperCase();
  };

  const exportToCSV = async () => {
    if (messages.length === 0) {
      Alert.alert('No Messages', 'No messages to export.');
      return;
    }

    Alert.alert(
      "Confirm Export?",
      "The CSV file containing your messages will be stored locally on your device. Please ensure you have read our Intelligence & Privacy policy regarding data handling before sharing this file manually. Do you wish to proceed?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Export Now", onPress: performExport }
      ]
    );
  };

  const performExport = async () => {
    try {
      let csvContent = 'Address,Date,Body,Type,Label,Confidence\n';
      for (const msg of messages) {
        const redactedBody = redactPersonalInfo(msg.body);
        const redactedAddr = redactAddress(msg.address);
        const date = new Date(msg.timestamp).toISOString();
        const type = msg.type === 1 ? 'Received' : 'Sent';
        const label = msg.classification?.label || 'unclassified';
        const confidence = msg.classification?.confidence ? (msg.classification.confidence * 100).toFixed(1) : '';

        const escapeCSV = (str: string) => {
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        };

        csvContent += `${escapeCSV(redactedAddr)},${escapeCSV(date)},${escapeCSV(redactedBody)},${escapeCSV(type)},${escapeCSV(label)},${confidence}\n`;
      }

      const fileName = `sms_export_${new Date().toISOString().split('T')[0]}.csv`;
      let filePath: string;

      if (Platform.OS === 'android') {
        try {
          filePath = `${RNFS.DownloadDirectoryPath}/${fileName}`;
          await RNFS.writeFile(filePath, csvContent, 'utf8');
        } catch (e) {
          filePath = `${RNFS.ExternalDirectoryPath}/${fileName}`;
          await RNFS.writeFile(filePath, csvContent, 'utf8');
        }
      } else {
        filePath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
        await RNFS.writeFile(filePath, csvContent, 'utf8');
      }

      Alert.alert(
        'Export Successful',
        `Exported ${messages.length} messages to:\n${fileName}\n\nLocation: Downloads folder`,
        [{ text: 'OK', style: 'default' }]
      );
    } catch (error: any) {
      console.error('Export error:', error);
      Alert.alert('Export Failed', `Failed to export messages: ${error.message}`);
    }
  };

  const renderItem = ({ item }: { item: SmsItem }) => {
    const label = item.classification?.label;
    const confidence = item.classification?.confidence ?? 0;
    const isScam = label === 'spam';

    return (
      <View style={[
        styles.messageCard,
        {
          backgroundColor: isScam ? (theme === 'dark' ? '#3B1E1E' : '#FEF2F2') : colors.card,
          borderColor: isScam ? colors.scam : colors.border,
          borderWidth: 1,
          elevation: isScam ? 0 : 2, // Remove elevation for scam to flatten it or keep it consistent
        }
      ]}>
        <View style={styles.cardHeader}>
          <View style={styles.senderContainer}>
            <View style={[styles.avatar, { backgroundColor: isScam ? colors.scam : colors.primary }]}>
              <Text style={styles.avatarText}>{item.address.charAt(0)}</Text>
            </View>
            <View>
              <Text style={[styles.sender, { color: isScam ? colors.scam : colors.text }]}>{item.address}</Text>
              <Text style={[styles.date, { color: colors.subText }]}>
                {new Date(item.timestamp).toLocaleDateString()} • {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </View>

          {label && (
            <View style={[styles.badge, { backgroundColor: getLabelColor(label) + '20' }]}>
              <Text style={[styles.badgeText, { color: getLabelColor(label) }]}>{getLabelText(label)}</Text>
            </View>
          )}
        </View>

        <Text style={[styles.body, { color: colors.text }]} numberOfLines={3}>{item.body}</Text>

        <View style={styles.cardFooter}>
          {label && (
            <View style={styles.confidenceContainer}>
              <Text style={[styles.confidenceLabel, { color: colors.subText }]}>Confidence: {(confidence * 100).toFixed(1)}%</Text>
              <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                <View style={[styles.progressFill, { width: `${confidence * 100}%`, backgroundColor: getLabelColor(label) }]} />
              </View>
            </View>
          )}
        </View>
      </View>
    );
  };

  if (!hasPermission) {
    return (
      <View style={styles.center}>
        <View style={[styles.permissionIcon, { backgroundColor: colors.primary + '20' }]} />
        <Text style={[styles.permissionTitle, { color: colors.text }]}>SMS Access Needed</Text>
        <Text style={[styles.info, { color: colors.subText }]}>To detect spam and scams, we need access to read your messages. Your data stays offline on your device.</Text>
        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={requestSMSPermission}>
          <Text style={styles.btnText}>Grant Permissions</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={messages}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listPad}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadMessages} colors={[colors.primary]} />}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: colors.subText }]}>No messages found</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  listPad: { padding: 16 },
  messageCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 0,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  senderContainer: { flexDirection: 'row', flex: 1, marginRight: 8 },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center', marginRight: 12
  },
  avatarText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
  sender: { fontWeight: '700', fontSize: 16, marginBottom: 2 },
  date: { fontSize: 12 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  body: { fontSize: 14, lineHeight: 22, marginBottom: 16 },
  cardFooter: { flexDirection: 'row', alignItems: 'center' },
  confidenceContainer: { flex: 1 },
  confidenceLabel: { fontSize: 10, marginBottom: 4, textTransform: 'uppercase', fontWeight: 'bold' },
  progressBar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  permissionIcon: { width: 64, height: 64, borderRadius: 32, marginBottom: 24 },
  permissionTitle: { fontSize: 24, fontWeight: 'bold', marginBottom: 12 },
  info: { textAlign: 'center', marginBottom: 32, lineHeight: 24 },
  primaryBtn: {
    paddingHorizontal: 32, paddingVertical: 16,
    borderRadius: 12, elevation: 6
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  emptyState: { alignItems: 'center', padding: 40 },
  emptyText: { fontSize: 16 }
});

export default SMSReader;
