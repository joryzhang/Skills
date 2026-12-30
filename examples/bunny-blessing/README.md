# 绒兔送福

解压后，用浏览器打开 `rabbit.html`，点底部金扣上的“开”。点画面可以暂停或继续，右上角可以静音，播完点“再看一次”。短片中有发光粒子、明亮转场和烟花。

| 文件 | 内容 |
|---|---|
| `cover.jpg` | 无字封面，957 × 1278 像素 |
| `rabbit.html` | 离线点击版，内嵌 720 × 960 视频和声音 |
| `canvas.html` | 实时绘制版，可拖动时间条，要求浏览器支持 WebGL 2 |
| `opening.mp4` | 16 秒完整版，960 × 1280，30 帧/秒，双声道 |
| `inside.mp4` | 略过前 40 帧的拆封动作，约 14.67 秒 |
| `source/` | 可重新构建的源码和两张静态素材 |

压缩包内的视频保留原尺寸和帧率，限制了码率，方便下载。点击开封由独立网页实现。没有接入微信账号或支付功能，也未在微信原生红包中测试。封面提交要求以[微信红包封面开放平台](https://cover.weixin.qq.com/)为准。

## 画面与动作

两张静态肖像参考用户提供的兔子照片重新生成。开场保留了竖起的耳朵、白蕾丝和草垫，结尾换到微微仰头的侧面。两处肖像使用镜头推拉。奔跑段采用固定机位，保持水线稳定，前后景以不同速度移动。中间的金砂兔有独立的四肢、耳朵和身体动作，追着金蝶跳过水面，落脚时激起光圈。

- `stage.mjs` 编排镜头和特效时间，`hare.mjs` 通过 Three.js 渲染兔子、毛发粒子和关节动作。
- `butterfly.mjs` 分别计算四片翅膀的角度和光泽。`dream.mjs` 绘制流动的远山和月影。
- `foil.mjs` 绘制开封金扣和“喜乐常在”。使用了马善政毛笔字体的静态字形蒙版。
- `score.mjs` 用 Web Audio 合成原创配乐和拟音。画面和音乐均可本地重建，无需在线服务。
- `motion.mjs` 取自 [astra-animation](https://github.com/systoai-design/astra-animation/tree/a98742e1ba8f0e2a7da9d93cea3e846b8619a0f3)，授权文本见 `ASTRA-LICENSE`。Three.js 的授权文本见 `THREE-LICENSE`。

## 本地重建

在仓库的 `examples/bunny-blessing` 或压缩包的 `source` 目录下执行。需要 Node.js 20 或更新版本、npm、Python 3、Playwright 及支持 libx264、AAC 的 FFmpeg。脚本优先使用系统路径里的 Chromium。

```sh
npm ci
npm run build
python3 -m pip install playwright
# 如果没有系统 Chromium，请安装 Playwright 自带的版本
python3 -m playwright install chromium
python3 -B verify.py
python3 -B bake.py
python3 -B package.py
```

`npm run build` 直接生成 `build/canvas.html`。验证脚本会在断网状态下检查乱序渲染、触控与键盘控制。后两步在 `build/film` 下生成两个视频、两个网页和成品压缩包。单独导出 48 kHz 立体声可运行 `python3 -B bake_score.py score.wav`。
