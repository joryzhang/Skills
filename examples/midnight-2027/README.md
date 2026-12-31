# 零点来信 · 2027

五封能点开的新年红包，五支 18 秒有声短片和一支 24 秒的竖屏合辑。前四封陪你跨年，第五封《纸鹤衔春》适合元旦问早。

[下载便携成品包](../../dist/midnight-2027.zip) · [分镜和声音](SHOTS.md) · [13 秒宽银幕与侧放版](WIDESCREEN.md)

解压便携成品包，打开 `index.html`，选择一张封面，点金色“开”字播放。手机上可以左右轻扫换一封，电脑上可以按左右方向键切换。点画面或按空格暂停，再点一次继续。左下角回到封面，右下角重播。封面页和播放页分别提供保存图片和视频的入口。

想和朋友一起倒数，可以提前载入前四支影片中的一支或竖屏合辑，等到当地时间 **23:59:50** 手动按播放。第 7、8、9 秒分别出现 3、2、1，第 10 秒进入迎新画面。片中的时间为预先编排的倒数，实际同步会受播放器启动延迟影响。《纸鹤衔春》全程没有倒数。

| 影片 | 封面 | 动画与声音 |
| --- | --- | --- |
| 小兔等零点 | [钟楼前的栗棕兔](art/rabbit.jpg) | 转耳、轻嗅、抬头和慢眨眼，钟声响起时烟花映入眼睛。钢琴、钟琴和远处的烟花声 |
| 醒狮开门红 | [朱红醒狮](art/lion.jpg) | 从鼓后探头，蓄力起跳，垂下胡须拜年。鼓、锣和笛声跟随动作 |
| 鲸跃星海 | [极光下的鲸](art/whale.jpg) | 背鳍先破水，鲸跃过月光，落水后星星连成鲸的轮廓。弦乐、鲸声和海浪 |
| 开往春天 | [雪谷蒸汽列车](art/train.jpg) | 镜头跟随火车驶过石拱桥，能看到转动的连杆、暖黄车窗里的旅客和顺风散开的蒸汽。汽笛、轮轨声和六拍伴奏 |
| 纸鹤衔春 | [金边纸雕山水](art/spring.jpg) | 两只折纸鹤飞过红日，白鹤衔梅而归。梅花依次开放，笛子和拨弦之间能听到鸟鸣与纸翼声 |
| 零点来信 | 竖屏合辑 | 金扣打开后四景接力，零点看鲸跃，片尾四景同框。另写了一首连续的 24 秒配乐 |

## 13 秒宽银幕

[《从零点到天明》](../../dist/midnight-overture.mp4)从钟楼夜色拍到纸鹤飞过第一轮红日。五支单片与五景合辑均可导出 2304 × 1152 的横屏、1152 × 2304 的高清侧放和 576 × 1152 的小尺寸侧放。这个版本在第 7 秒迎新，手动对时请在 23:59:53 播放。[画幅、方向与重建步骤](WIDESCREEN.md)

## 文件怎么选

成品包包含 `index.html`、`covers/`、`cards/`、`films/` 和竖屏 `quartet.mp4`。解压后请保留目录结构。便携版单片为 720 × 960、30 fps，合辑为 720 × 1280、30 fps。可以只发送一个 MP4，不需要同时发送网页和素材。

只想发一张新年祝福时，打开 `cards/`。五张单独的贺图分别题有「岁岁有你」「好事连连」「山海皆可越」「下一站，春天」「花开见喜」。另有一张 `quartet.jpg` 是跨年四景合一的「喜乐常在」。

五张无字 JPEG 均为 957 × 1278 像素，每张小于 500,000 字节。独立网页模拟点开红包的效果，不涉及收付款，也未在微信原生红包中验证。上传前请参照[微信红包封面开放平台](https://cover.weixin.qq.com/)当时的规则。

手机文件预览器可能不会执行本地网页里的脚本，可直接播放 MP4。实时画布的帧率取决于设备，三维列车对图形性能的要求最高。需要稳定播放时请用预渲染影片。

本地完整构建还会生成下列文件。

| 输出 | 内容 |
| --- | --- |
| `midnight-2027.html` | 内嵌五张图和五部便携影片的离线网页 |
| `letters/*.html` | 每封单独打包的离线网页 |
| `films/*.mp4` | 1080 × 1440 高清单片，前四支为 60 fps，纸鹤为 30 fps。采用 H.264 和 48 kHz 双声道 AAC |
| `vertical/{rabbit,lion,whale,train}.mp4` | 四支自动开封的 9∶16 竖屏贺卡，每支 18 秒，金扣在片内翻开 |
| `vertical/spring.mp4` | 《纸鹤衔春》的完整 9∶16 画面，直接进入山水长卷 |
| `vertical/quartet.mp4` | 合辑高清版，1080 × 1920、30 fps |
| `vertical-2027.zip` | 以上六支竖屏成片 |
| `greetings-2027.zip` | 6 张 1080 × 1920 的竖屏贺图 |
| `canvas/*.html` | 独立无声画布，拖动进度条检查姿态。前四封需要 WebGL 2，纸鹤使用 Canvas 2D，可切换题字 |
| `materials-2027.zip` | 5 张 JPEG、5 张高清主图、5 张空景和 6 条含音效的立体声 WAV |
| `midnight-2027-hd.zip` | 用高清影片组成的本地播放包 |
| `midnight-source.zip` | 代码、许可、原始图层和字体子集 |

## 动画制作

跨年四景的静态主图与空景为本系列单独生成，放在 `art/` 中。纸鹤短片的所有图形均由代码绘制，`art/spring.jpg` 是其中的无字定帧。每个时间点的动作、照明和特效都由代码计算，可以直接跳到一帧单独绘制。

- `src/volume.mjs` 将参考图的纹理投射到有深度的曲面。小兔、醒狮和鲸的关节、遮挡和镜头围绕选定视角设计，适合片中的运动范围。
- `src/rabbit.mjs` 和 `src/sparks.mjs` 把发射、开花、衰减和散落的强度传给毛发与眼睛。兔子保留栗棕色和白蕾丝帽。
- `src/lion.mjs` 分开控制上下颌、眼皮、耳朵与胡须。彩衣上的绣片沿弯曲的披风铺排，动作和声音从同一组鼓点取时。
- `src/whale.mjs` 沿脊柱积分骨骼方向，保持尾柄长度。海面网格、极光和水滴分别在 `src/ocean.mjs` 和 `src/surf.mjs` 中处理。水滴从胸鳍与尾鳍在较早时刻的位置出发。
- `src/train.mjs` 使用独立搭建的三维列车和高架桥。模型在 `src/rail-kit.mjs`，轨道和弧长在 `src/viaduct.mjs`。车轮、连杆和蒸汽跟随里程，镜头沿弯道移动。
- `src/origami.mjs` 将三维折面投影到画布，翼尖晚于翼根转向。`src/scroll.mjs` 绘制六层山景和水面倒影。`src/plum.mjs` 给枝头的花蕾分配开放时间。`morning.mjs` 以 9∶16 构图渲染，第五封的 3∶4 影片从中间取景。
- `score.py`、`first_light.py` 和 `instruments.py` 在本地合成原创乐器、环境音、动作音和混响，不依赖网络音频。合辑在 `reel.mjs` 中直接读取跨年四景的渲染帧，组合竖屏画面。
- `letter.html` 为离线红包模板。`delivery.py` 生成便携影片、独立网页、素材包和源码包。

## 本地重建

这份说明也随 `midnight-source.zip` 分发。源码包可以独立构建，文中指向 `dist/` 和 `docs/` 的成品及预览链接需要在仓库中打开。

在本目录用 Bash 运行。需要 Node.js 20 或更新版本、npm、Python 3.11 或更新版本、支持 H.264 与 AAC 的 FFmpeg 和 ffprobe。请安装 Chromium 或使用 Playwright 的 Chromium。渲染单片需要浏览器支持 WebGL 2，无独立显卡时也可使用 SwiftShader。完整构建需要数 GB 的临时空间。

```sh
npm ci
python3 -m pip install -r requirements.txt
npm run build
python3 -B score.py rabbit lion whale train quartet
python3 -B render.py rabbit lion whale train
node --expose-gc reel.mjs
for scene in rabbit lion whale train
do
  node --expose-gc reel.mjs --scene "$scene"
done
python3 -B dawn.py
python3 -B delivery.py all
python3 -B verify.py
```

如果系统没有 Chromium，可以在安装 Python 依赖后运行 `python3 -m playwright install chromium`。默认输出为 `build/delivery/`，帧缓存为 `build/frames/`。浏览器和字体版本会影响像素级结果，原片的西文数字使用系统字体 P052。渲染中断后重新运行原命令即可沿用完整的缓存帧。修改了动画的实现后，构建合辑时请用只包含该版本帧的缓存目录。

只生成六张贺图，运行 `npm ci` 后执行 `python3 -B delivery.py cards` 即可，无需渲染影片。只重建纸鹤，可在安装依赖后单独运行 `python3 -B dawn.py`。

仅检查动作时，可以先运行下列命令。抽帧会单独写入样片目录，不会覆盖高清帧。

```sh
python3 -B render.py rabbit lion whale train --test --width 360 --cache build/samples --samples 0 3.23 7.2 9.4 10.1 12.8 17.6
```

`verify.py` 检查视频时间戳、帧数、画面变化、声音峰值、压缩包内容和浏览器操作。对外发送前也可以先单独检查一支成片。

```sh
python3 -B verify.py --scenes rabbit
```

## 许可与来源

- 动作取样代码 `src/motion.mjs` 来自 [astra-animation](https://github.com/systoai-design/astra-animation/tree/a98742e1ba8f0e2a7da9d93cea3e846b8619a0f3)，见 `ASTRA-LICENSE`。该项目的示范影片、音乐和媒体均未使用。
- 三维渲染使用 Three.js，见 `THREE-LICENSE`。竖屏合成使用 MIT 许可的 [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas)。
- 题字的轮廓、`art/letter.woff` 和 `art/spring.woff` 来自[马善政毛笔字体](https://github.com/googlefonts/mashanzheng)的字形子集，见 `BRUSH-LICENSE`。
