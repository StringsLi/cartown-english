# 真车短句离线读音

50 句 `This is the ...` 、8 条亲子示范句与绘本陪读问题，对应 `src/pkg-cars/bestSellingCars.ts`。音频打包在 `pkg-speaking/static/audio/car-sentences/` 、`parent-phrases/` 与 `parent-questions/`，不依赖在线 TTS 或浏览器朗读。

英文示范由微软 Ana（`en-US-AnaNeural`）配音，保存为 24 kHz 单声道 MP3。运行 `python3 scripts/generate-english-audio.py --prefix pkg-speaking/static/audio/car-sentences/ --prefix pkg-speaking/static/audio/parent-` 重新生成。

不以自动生成读音替代真人发音教学；车型名称里的拼音保留原有写法。
