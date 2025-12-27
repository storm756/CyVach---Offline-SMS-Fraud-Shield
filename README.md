# SMS Fraud Detection App 🛡️
### SAKEC CyberPeace Centre of Excellence (CoE)

An advanced, privacy-first mobile application designed to detect and flag fraudulent SMS messages in real-time. Built with **React Native** and powered by offline AI, this app ensures user data never leaves the device while providing robust protection against financial scams, phishing, and malicious communication.

## 🚀 Key Features

*   **🔒 100% Offline AI Inference**: Powered by a quantized **DistilBERT** model running locally via ONNX Runtime. Your private messages are *never* uploaded to any cloud server.
*   **🌍 Multi-Language Support**: real-time detection for **English**, **Hindi**, **Marathi**, and **Gujarati**.
*   **🎙️ Voice Scanner**: received a suspicious call? Just speak the message into the specific Voice Scanner mode to get an instant safety analysis.
*   **🛡️ Institutional Grade Protection**: Developed with guidance from industry experts at the SAKEC CyberPeace CoE.
*   **⚡ "Plug-and-Play" Architecture**: Designed for easy distribution and installation as a standalone APK.

## 🛠️ Technology Stack

*   **Framework**: React Native (v0.74.3)
*   **AI Engine**: [ONNX Runtime Mobile](https://onnxruntime.ai/)
*   **Model**: DistilBERT (Fine-tuned on SMS Spam Collection, Int8 Quantized)
*   **Translation**: Google ML Kit (On-device neural translation)
*   **Speech Recognition**: `@react-native-voice/voice`
*   **State Management**: React Context API
*   **Styling**: Custom StyleSheet with Theme Engine (Dark/Light Mode)

## 📱 Screenshots

| Home Inbox | Voice Scanner | Navigation Menu |
|:---:|:---:|:---:|
| *(Add Inbox Screenshot)* | *(Add Voice Scan Screenshot)* | *(Add Menu Screenshot)* |

## 📥 Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/storm756/Fraud-Detection-App.git
    cd Fraud-Detection-App
    ```

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Android Setup**:
    *   Ensure you have the Android SDK and NDK installed.
    *   Connect your device or start an emulator.

4.  **Run the App**:
    ```bash
    npm run android
    ```

## 🏗️ Building the APK

To generate a standalone APK for distribution:

```bash
cd android
./gradlew assembleRelease
```
The APK will be generated at `android/app/build/outputs/apk/release/app-release.apk`.

## 🧠 AI Model Details

The app uses a custom-trained Transformer model exported to ONNX format.
*   **Input**: Tokenized text (WordPiece)
*   **Output**: 4 Class Probabilities (HAM, SPAM, PROMO, CAUTION)
*   **Size**: ~66MB (Quantized)

## 📄 License

This project is developed for educational and institutional purposes under the guidance of SAKEC CyberPeace CoE.

---
*Built with ❤️ by the CyberPeace Team.*
