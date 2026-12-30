# 长安有余 · 鱼跃龙门

[下载 18 秒互动版](../../../dist/changan-ascension.zip) · [看动图](../../../docs/assets/wechat-red-packet-cover/changan-ascension.gif) · [原版 8 秒动画](../README.md)

解压后，用浏览器打开 `changan.html`，点金扣上的“开”字。画面和声音已内嵌，可离线播放。点画面暂停或继续，右上角可以静音，结束后可以重播。键盘可用空格或回车操作。

这个版本沿用西安钟楼和锦鲤灯封面。金扣转成星盘，镜头穿过拱门来到瀑布。锦鲤冲过龙门，化成金龙追逐火珠。金龙穿过云海，回到钟楼上空，灯市燃起烟花，落款为“鱼跃龙门，所愿皆成”。

短片有雷光、快速运镜和烟花。互动由独立网页实现，不连接微信账号，不涉及资金收发。未在微信客户端验证原生播放，上传要求以[微信红包封面开放平台](https://cover.weixin.qq.com/)为准。

## 本地渲染

需要 Node.js 20 或更新版本、npm、Python 3、NumPy，以及支持 libx264 和 AAC 的 FFmpeg。请保留仓库目录结构，在本目录执行以下命令。依赖和播放器模板与上级目录的 8 秒版共用。

```sh
npm ci --prefix ..
python3 -m pip install numpy
python3 -B score.py score.wav
node render.cjs build score.wav
```

| 输出文件 | 用途 |
| --- | --- |
| `build/opening.mp4` | 含拆封的 18 秒完整版，960 × 1280，30 帧/秒，48 kHz 双声道 |
| `build/inside.mp4` | 从星盘隧道出口开始的 15.9 秒内景，960 × 1280 |
| `build/changan.html` | 离线点击版，含海报和 720 × 960 视频 |
| `build/poster.jpg`、`build/mobile.mp4` | 网页内嵌的海报与视频 |

单独查看关键帧可运行 `node render.cjs build --frames 1.4 4.65 5.92 7.6 9.2 14.1 17.8`。如需重新封装网页，保留 `build/poster.jpg` 和 `build/opening.mp4`，运行 `node render.cjs build --encode`。

## 素材与时间轴

| 时间 | 实现 |
| --- | --- |
| 0 至 2.1 秒 | `gate.cjs` 从[原封面](../../../skills/wechat-red-packet-cover/assets/covers/xian-changan.jpg)和[模拟预览](../../../docs/assets/wechat-red-packet-cover/xian-changan-preview.png)起镜，绘制翻转的金扣与分层旋转的星盘 |
| 2.1 至 6.24 秒 | `lagoon.cjs` 调用上级目录的锦鲤骨架，在瀑布前绘制水花、波纹、鱼群与尾迹 |
| 6.24 至 11.86 秒 | `dragon.cjs` 沿样条曲线按景深重采样龙身，逐片绘制鳞甲、龙爪和尾羽。`magic.cjs` 负责雷光、冲击波与转场 |
| 11.86 至 18 秒 | `grand.cjs` 叠加烟花与屋顶喷泉，`title.cjs` 按笔画显出金字，最后落下封面上的“安”字章 |

本版新增的 `assets/falls.png`、`sky.png` 和透明底 `dragon.png` 是为动画生成的龙门、云海和龙首插画。城景复用上级目录的 `assets/night.png`。`assets/words.png` 由[马善政毛笔楷书](https://github.com/google/fonts/tree/main/ofl/mashanzheng)排印，渲染时无需安装字体。`score.py` 使用 NumPy 合成原创配乐与金扣、流水、龙吟、雷声、烟花和落印音效。
