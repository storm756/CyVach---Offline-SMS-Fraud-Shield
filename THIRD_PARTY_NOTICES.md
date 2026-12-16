# Third-party components and assets

The project licence covers CyVach's own source code. It does not replace the terms of anything listed here.

## Libraries

| Component | Licence |
|---|---|
| React, React Native, Hermes | MIT |
| ONNX Runtime (`onnxruntime-react-native`) | MIT |
| `@react-native-async-storage/async-storage` | MIT |
| `@react-native-voice/voice` | MIT |
| `react-native-fs` | MIT |
| `react-native-get-sms-android` | MIT |
| `react-native-android-sms-listener` | MIT |
| `@react-native-ml-kit/identify-languages`, `@react-native-ml-kit/translate-text` (wrappers) | MIT |
| Google ML Kit Translation and Language ID (`com.google.mlkit:*`, pulled in by the wrappers and compiled into the APK) | **Not open source.** Proprietary, under the [ML Kit Terms of Service](https://developers.google.com/ml-kit/terms) |

## Bundled assets

| Asset (in `android/app/src/main/assets/`) | Origin | Terms |
|---|---|---|
| `vocab.txt`, `tokenizer.json`, `tokenizer_config.json`, `special_tokens_map.json` | The standard 30,522-token `bert-base-uncased` / `distilbert-base-uncased` WordPiece tokenizer | Apache-2.0 |
| `sms_spam_tiny.onnx` | DistilBERT fine-tuned by the CyVach team for 4 classes, exported to ONNX and int8-quantised. Base model: [distilbert-base-uncased](https://huggingface.co/distilbert/distilbert-base-uncased) | Base model Apache-2.0. **Fine-tuning data is not fully documented** (see below) |

The earlier project README names the [UCI SMS Spam Collection](https://archive.ics.uci.edu/dataset/228/sms+spam+collection) (CC BY 4.0; Almeida, Gómez Hidalgo and Yamakami, 2011) as training data. That dataset has two classes and this model has four, so at least some other data or labelling was used. Its source and terms are not recorded in this repository. Anyone redistributing the model should confirm them with the authors.

## Not covered by the open-source licence

The SAKEC and SAKEC CyberPeace Centre of Excellence names and logos (`src/images/`, `src/components/images/`, and their copies under `android/app/src/main/res/`) belong to their respective owners. No trademark rights are granted. Remove or replace them in a fork or redistributed build unless you have permission.
