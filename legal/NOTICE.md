# VocaSail 词帆 · 第三方说明

此目录随程序分发。以下材料分别适用各自的许可。项目作者对自编部分保留权利。可免费下载本版用于个人学习，未另行授予商用、重新打包发布或使用项目标志的权利。上游许可和 GitHub 服务条款另有规定的，依其规定。

## 词条、课程与界面

- [ECDICT](https://github.com/skywind3000/ECDICT/tree/39cfb9672c0906b63569e0453c2e6abfb9ab182a)，MIT。提取部分词条、释义和分级标签，整理为词库和词形索引。词库名称仅标明备考方向，非官方考试词表。
- [IPA Dictionary](https://github.com/open-dict-data/ipa-dict)，MIT。使用英美音标并作局部修订。
- [WordNet 3.0](https://wordnet.princeton.edu/license-and-commercial-use)，Princeton University。节选词义、例句及词义关系。
- [Unicode CLDR](https://cldr.unicode.org/)，Unicode License v3。选取部分语言的本地化词语。
- [Lucide](https://lucide.dev/)，界面图标有适配，许可与原作者说明见 [lucide.txt](licenses/lucide.txt)。
- 六节课程为教学场景插画与对白。英语配音用 [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) 在本地合成，使用 af_heart 和 bm_fable，已调整语速和音高并在画面中注明。未附带音色包。学习内容与宣传图有 AI 辅助制作，请核对用词、读音与翻译。

## 模型与运行时（按实际安装包适用）

- [OpenAI Whisper](https://github.com/openai/whisper)，MIT。Windows 使用 [faster-whisper](https://github.com/SYSTRAN/faster-whisper) 和多语种模型，更多说明见压缩包内 speech.md。
- 安卓识别使用 [SenseVoice](https://github.com/FunAudioLLM/SenseVoice) 的 sherpa-onnx 转换模型，多语种翻译还会使用 ML Kit。下载的语音包单独适用各自的许可。
- [OPUS-MT](https://opus.nlpl.eu/Opus-MT/) 英译中。Jörg Tiedemann 与 Santhosh Thottingal，2020 年。来自 [Argos 翻译包 1.9](https://www.argosopentech.com/argospm/index/)，原模型为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。转换为 ONNX 量化模型并整理分词表。署名见 [OPUS-MT.md](licenses/OPUS-MT.md)。
- [3D-Speaker](https://github.com/modelscope/3D-Speaker) 的 CAM++，Apache 2.0。用于片段内临时分组，来源和转换说明见 [NOTICE](licenses/CAM-Plus-NOTICE.txt)。
- [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 1.12.20，Apache 2.0。 [ONNX Runtime](https://github.com/microsoft/onnxruntime) 1.21.0，MIT。 [Kotlin](https://github.com/JetBrains/kotlin) 2.1.21，Apache 2.0。

部分组件的许可文本随附在 [licenses](licenses/) 中。上游项目未对本软件作背书。如有权属问题，请通过项目 Issues 提供材料名称、所在位置和原始出处，请勿上传私人文件。
