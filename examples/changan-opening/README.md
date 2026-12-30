# 长安有余 · 点击开红包

[下载成品包](../../dist/changan-opening.zip) 中的 `changan.html` 已内嵌画面与声音。解压后用浏览器打开，点金色“开”按钮。播放中点击画面可暂停，右上角可静音，结束后可重播。电脑也可用空格或回车操作。

这是独立网页体验。封面、拆开动作和祝福动画在浏览器里衔接，不连接微信账号，不收发资金。请勿将带按钮的预览图作为静态封面上传。微信客户端中的展示能力与审核条件请查看[微信红包封面开放平台](https://cover.weixin.qq.com/)。

## 重新渲染

保留仓库目录结构，首帧会读取已有的[静态封面](../../skills/wechat-red-packet-cover/assets/covers/xian-changan.jpg)和[带印章预览](../../docs/assets/wechat-red-packet-cover/xian-changan-preview.png)。准备 Node.js 20 或更新版本、npm、Python 3、NumPy 和提供 libx264、AAC 编码的 FFmpeg。以下命令在本目录执行。

```sh
npm ci
python3 -m pip install numpy
npm run render
```

该命令刷新本目录的 `foley.wav` 及 `build/` 内的输出。

| 文件 | 内容 |
| --- | --- |
| `build/changan.html` | 离线交互版，内嵌 720 × 960 的视频和海报 |
| `build/opening.mp4` | 8 秒完整动画，960 × 1280，30 帧/秒，双声道音效 |
| `build/inside.mp4` | 去掉第一秒拆封过程的 7 秒内景，960 × 1280 |
| `build/mobile.mp4`、`build/poster.jpg` | 网页使用的轻量视频与封面 |

只需查看其中几帧时，运行 `node render.cjs build --frames 0 0.35 2.4 4.5 6.7 7.966`。若只调整了网页模板，保留已生成的海报和完整视频，运行 `node render.cjs build --encode` 即可重新编码和内嵌。

## 动画素材

- `render.cjs` 控制金扣翻转、镜头穿门和锦鲤的飞行路线。界面坐标按《长安有余》的预览布局设计。
- `carp.cjs` 逐帧绘制游动的锦鲤，沿骨架定位鳞片，用有相位差的曲线驱动尾鳍、鱼须和流苏。
- `city.cjs` 负责灯市、孔明灯、月亮和祝福字。`assets/night.png` 是为本动画新生成的西安夜景插画。`assets/lettering.png` 是用 [马善政毛笔楷书](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 排印的“岁岁长安，年年有余”字形图，渲染时无需安装字体。
- `fireworks.cjs` 模拟烟花升空、绽放和余烬下落。`foley.py` 合成开扣、纸封、风、烟花和落印音效。
