/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useState, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  LogBox
} from 'react-native';
import SMSReader, { SMSReaderRef } from './src/components/SMSReader';
import VoiceScanner from './src/components/VoiceScanner';
import CustomDrawer from './src/components/CustomDrawer';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';

// Ignore specific warnings
LogBox.ignoreLogs([
  'new NativeEventEmitter',
  'Speech error',
]);

function MainLayout() {
  const { colors, theme } = useTheme();
  const [activeTab, setActiveTab] = useState<'inbox' | 'voice'>('inbox');
  const [drawerVisible, setDrawerVisible] = useState(false);

  const smsReaderRef = useRef<SMSReaderRef>(null);

  const handleExport = () => {
    smsReaderRef.current?.exportToCSV();
    setDrawerVisible(false);
  };

  const handleRefresh = () => {
    smsReaderRef.current?.loadMessages();
    setDrawerVisible(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={colors.card}
      />

      {/* Global Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>

        <View style={styles.headerBranding}>
          <Image
            source={require('./src/components/images/college_logo.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Fraud Detection</Text>
            <Text style={[styles.headerSubtitle, { color: colors.subText }]}>Dept. of Cybersecurity, SAKEC</Text>
          </View>
        </View>

        <TouchableOpacity onPress={() => setDrawerVisible(true)} style={styles.menuBtn}>
          <View style={{ width: 24, height: 2, backgroundColor: colors.text, marginBottom: 5 }} />
          <View style={{ width: 24, height: 2, backgroundColor: colors.text, marginBottom: 5 }} />
          <View style={{ width: 24, height: 2, backgroundColor: colors.text }} />
        </TouchableOpacity>

      </View>

      <View style={styles.contentContainer}>
        {activeTab === 'inbox' ? (
          <SMSReader ref={smsReaderRef} />
        ) : (
          <VoiceScanner />
        )}
      </View>

      {/* Custom Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setActiveTab('inbox')}
        >
          <View style={[styles.iconPlaceholder, activeTab === 'inbox' && { backgroundColor: colors.primary + '20' }]}>
            <Text style={[styles.iconText, { color: activeTab === 'inbox' ? colors.primary : colors.subText }]}>INBOX</Text>
          </View>
          <Text style={[styles.tabLabel, { color: activeTab === 'inbox' ? colors.primary : colors.subText }]}>Messages</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setActiveTab('voice')}
        >
          <View style={[styles.iconPlaceholder, activeTab === 'voice' && { backgroundColor: colors.primary + '20' }]}>
            <Text style={[styles.iconText, { color: activeTab === 'voice' ? colors.primary : colors.subText }]}>MIC</Text>
          </View>
          <Text style={[styles.tabLabel, { color: activeTab === 'voice' ? colors.primary : colors.subText }]}>Voice Scan</Text>
        </TouchableOpacity>
      </View>

      <CustomDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        onExport={handleExport}
        onRefresh={handleRefresh}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    elevation: 2,
  },
  menuBtn: {
    padding: 8,
  },
  headerBranding: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLogo: {
    width: 48,
    height: 48,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 10,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPlaceholder: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 4,
  },
  iconText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
});

export default function App() {
  return (
    <ThemeProvider>
      <MainLayout />
    </ThemeProvider>
  );
}
