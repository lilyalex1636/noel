# 组件与素材

本仓库的 MIT 许可适用于原创代码。第三方依赖和模型保留各自的许可及声明。

- Three.js r170 使用 [MIT 许可](licenses/three.txt)。
- MediaPipe Tasks Vision 来自 [Google MediaPipe](https://github.com/google-ai-edge/mediapipe)，使用 [Apache 2.0 许可](licenses/Apache-2.0.txt)。
- 手势识别使用 Google [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) 的[原始模型文件](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)，保存在 `assets/hand.task`。SHA-256 为 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`。
- 背景音乐为《圣诞树》（O Tannenbaum）的电钢琴改编。装饰图、冬日示例图、背景图和音乐供项目展示使用，代码许可不涵盖这些素材。
- 构建使用 esbuild，浏览器测试使用 Playwright。具体版本与许可记录在 `package-lock.json`。
