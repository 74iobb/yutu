# 讲解片旁白（预生成 AI 语音）

- 共 101 句，约 3MB；文件名格式 `chapter-scene-beat.mp3`，例如 `0-0-0.mp3`。
- 语音：Microsoft Edge TTS · `zh-CN-YunyangNeural` · 开场 rate `+8%`，正文 rate `-4%`，pitch `-2Hz`。
- 文本：团队原创讲解稿；逐句与 `src/video/voice.ts` 的时长表对应。
- 生成日期：2026-11-29。
- 用途：`/#/video` 的内置旁白。播放时通过 `AmbientBed` 的 WebAudio 总线播放，
  导出时与配乐一起被 `MediaRecorder` 录制，因此任何浏览器导出的视频都带讲解声。
- 说明：这是 AI 合成语音，不是真人录音；若更换文案，需要重新生成对应句子并更新
  `src/video/voice.ts` 的时长。
