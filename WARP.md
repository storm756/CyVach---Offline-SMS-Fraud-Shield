# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

SMSReaderApp is a React Native application that reads and displays SMS messages on Android devices. The app uses native Android SMS permissions to access the device's SMS database and provides real-time listening for incoming messages.

### Key Dependencies
- `react-native-get-sms-android`: Retrieves existing SMS messages from Android inbox
- `react-native-android-sms-listener`: Listens for incoming SMS messages in real-time
- React Native 0.74.3 with TypeScript support

## Essential Commands

### Development Setup
```bash
# Install dependencies
npm install

# Start Metro bundler (required before running on device)
npm start

# Run on Android device/emulator
npm run android

# Run on iOS simulator (iOS support not implemented for SMS features)
npm run ios
```

### Code Quality
```bash
# Lint TypeScript/JavaScript code
npm run lint

# Run tests
npm test

# Run a single test file
npx jest __tests__/App.test.tsx

# Format code (using Prettier configuration)
npx prettier --write .
```

### Platform-Specific Builds
```bash
# Build Android APK for testing
cd android && ./gradlew assembleDebug

# Build release APK (requires keystore setup)
cd android && ./gradlew assembleRelease

# Clean Android build cache
cd android && ./gradlew clean
```

## Architecture

### Component Structure
- **App.tsx**: Root component that wraps SMSReader in SafeAreaView
- **src/components/SMSReader.tsx**: Main component handling SMS operations, permissions, and UI rendering

### Data Flow Architecture
1. **Permission Management**: App requests READ_SMS and RECEIVE_SMS permissions on Android
2. **SMS Retrieval**: Uses `react-native-get-sms-android` to fetch existing messages from inbox
3. **Real-time Listening**: `react-native-android-sms-listener` provides live updates for new messages
4. **State Management**: React hooks manage messages array, loading states, and permissions

### Key Types
```typescript
type SmsItem = {
  id: string;
  address: string;      // Phone number or contact
  body: string;        // Message content
  timestamp: number;   // Unix timestamp
  date: string;       // ISO date string
  threadId: number | null;
  type: number;       // 1 = received, 2 = sent
};
```

### Permission Handling Pattern
The app implements a multi-step permission flow:
1. Check existing permissions on component mount
2. Request permissions if not granted
3. Show permission request UI if denied
4. Gracefully handle permission failures

### Message Processing Pipeline
1. Raw SMS data from native modules (varying formats)
2. Normalization into consistent `SmsItem` type
3. Sorting by timestamp (newest first)
4. Real-time insertion of new messages at array start

## Platform-Specific Considerations

### Android Only Features
- SMS reading functionality only works on Android
- Requires manifest permissions: `READ_SMS`, `RECEIVE_SMS`
- Uses Android-specific native modules with type suppression (`@ts-ignore`)

### Type Safety with Native Modules
The project uses `@ts-ignore` for native modules without TypeScript definitions. When working with SMS-related code:
- Expect varying data formats from native modules
- Always implement defensive programming for message properties
- Use type guards when processing raw SMS data

### Error Handling Patterns
- Native module failures are caught and displayed via `Alert.alert()`
- Permission denials show user-friendly messages
- SMS listener failures are silently ignored (some OEMs block broadcasts)

## Development Guidelines

### Working with SMS Data
- Always validate message properties before using (address, body, timestamp may be undefined)
- Use defensive string conversion: `String(msg._id ?? msg.id ?? Math.random())`
- Handle both `_id` and `id` properties from different Android versions

### Permission Testing
- Test permission flows on different Android versions
- Test app behavior when permissions are revoked while app is running
- Some manufacturers may have additional SMS access restrictions

### Performance Considerations
- SMS list is limited to 100 messages by default (configurable in `loadMessages()`)
- Real-time listener adds messages to beginning of array for performance
- FlatList handles large message lists efficiently with built-in virtualization

## Common Development Tasks

### Adding New SMS Filters
Modify the filter object in `loadMessages()`:
```typescript
const filter = {
  box: 'inbox',        // 'inbox', 'sent', 'draft', etc.
  maxCount: 100,       // Limit number of messages
  indexFrom: 0,        // Starting index
  // Add additional filters like date ranges, specific addresses
};
```

### Extending Message Display
The `renderItem` function in SMSReader.tsx handles message rendering. Key styling considerations:
- Messages use card-based layout with elevation/shadow
- Timestamp formatting uses `toLocaleString()` for user's locale
- Message type (sent/received) is displayed in metadata

### Testing SMS Features
- Use Android emulator with Extended Controls > Phone to simulate SMS
- Test with various message content (emojis, long texts, special characters)
- Verify real-time listening by sending SMS while app is open
