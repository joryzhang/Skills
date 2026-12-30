# 绒兔送福 · 蝶落鼻尖

把压缩包解压到一个文件夹，打开 `loop.html` 就能看到封面里的小兔动起来。它先转动竖耳，歪头追着金蝶看，凑近轻嗅。金蝶绕过帽檐，落在它的鼻尖上。整段 16 秒，始终是原图里戴白蕾丝帽的棕兔。

## 选择播放方式

| 文件 | 用法 |
|---|---|
| `loop.html` 和 `loop.mp4` | 无字静音循环。请把两个文件和 `cover.jpg` 放在一起。点画面暂停或继续。系统启用减弱动态效果时，点一下开始 |
| `rabbit.html` | 单文件离线红包。点击底部的“开”，右上角可静音，点画面暂停或继续，片尾可重播。内嵌 720 × 960 有声视频 |
| `canvas.html` | 实时绘制，拖动时间条可以逐段看动作。需支持 WebGL 2 的浏览器 |
| `opening.mp4` | 16 秒有声完整版，带开封金扣和片尾题字“喜乐常在” |
| `inside.mp4` | 跳过前 1.33 秒开封动作的有声版，约 14.67 秒 |
| `cover.jpg` | 原无字封面，957 × 1278 像素 |
| `source/` | 可重建动画的源码、依赖清单、授权文本和静态素材 |

压缩包中的三段 MP4 均为 960 × 1280、每秒 30 帧。下方的渲染命令可输出 1080 × 1440、每秒 60 帧的高清版。点击开封在独立网页中实现，未接入支付或在微信原生红包内测试。提交规格以[微信红包封面开放平台](https://cover.weixin.qq.com/)为准。

## 动作怎么做

整段使用根据宠物照片制作的同一张封面原图 `original.png`。为了保持原有五官和毛色，机位始终在正面附近，前爪落在草垫上。第 5 秒左右可以看鼻翼和胡须，第 12 秒左右可以看蝴蝶如何随鼻尖起伏。循环版末尾，蝴蝶飞回左侧，兔子回到起始姿势。

- `stage.mjs` 在同一时间线上调度画面。`acting.mjs` 控制头颈、耳根、重心、呼吸与镜头。
- `anatomy.mjs` 用 Three.js 建立头部、脸颊、口鼻、耳朵与胸部的曲面，投射原图纹理。`coat.mjs` 处理毛发、蕾丝和遮挡。
- `expression.mjs` 驱动眼皮、眼睛的反光和胡须。`encounter.mjs` 控制金蝶的路径与鼻尖接触点，`butterfly.mjs` 绘制翅膀、光晕和金粉。
- `foil.mjs` 绘制开封金扣和题字，使用了马善政毛笔字体的静态字形蒙版。`score.mjs` 使用 Web Audio 合成原创配乐、闻嗅和振翅声。
- `motion.mjs` 取自 [astra-animation](https://github.com/systoai-design/astra-animation/tree/a98742e1ba8f0e2a7da9d93cea3e846b8619a0f3)，授权文本见 `ASTRA-LICENSE`。Three.js 的授权文本见 `THREE-LICENSE`。

## 本地重建

在仓库的 `examples/bunny-blessing` 或压缩包的 `source` 目录下执行。需要 Node.js 20 或更新版本、npm、Python 3.10 或更新版本、Playwright、ffprobe 及支持 libx264 和 AAC 的 FFmpeg。脚本优先使用系统路径里的 Chromium。

```sh
npm ci
npm run build
python3 -m pip install playwright
# 如果没有系统 Chromium，请安装 Playwright 自带的版本
python3 -m playwright install chromium
python3 -B verify.py
python3 -B bake.py --cache build/frames
python3 -B package.py
python3 -B verify_delivery.py
```

`npm run build` 生成 `build/canvas.html`。第一个验证脚本会断网检查乱序渲染、首尾衔接、蝴蝶落点和交互。渲染和打包脚本在 `build/film` 下输出视频、独立播放网页和压缩包。该目录的 `loop.html` 已内嵌视频，可以单独使用。最后一步会核对媒体规格、压缩包内容和网页控制。需要断点续渲时保留 `--cache build/frames`，省略它则使用临时文件夹。单独导出 48 kHz 立体声可运行 `python3 -B bake_score.py score.wav`。

要同时生成原速循环预览，可以在 `bake.py` 命令后加 `--previews`。此选项需要 FFmpeg 的 `libwebp_anim` 编码器，在成品目录额外写入 `preview.gif` 和 `preview.webp`。
