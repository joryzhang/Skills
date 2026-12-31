# 从零点到天明 · 13 秒宽银幕

《从零点到天明》把五个故事剪在一起。钟楼前的小兔听到烟花，醒狮踩着鼓点探头，火车驶入雪谷。镜头转向极光下的海面，鲸跃出水，飞沫接上长安的金色烟花。最后一朵烟花化作纸鹤背后的红日，画面落在「2027 · 花开见喜」。

[高清侧放合辑](../../dist/midnight-overture-1152x2304.mp4) · [横屏合辑](../../dist/midnight-overture.mp4) · [原尺寸侧放合辑](../../dist/midnight-overture-576x1152.mp4) · [返回五封互动红包](README.md)

![金色烟花、钟楼前的小兔、舞狮、鲸跃、雪谷列车和衔梅双鹤](../../docs/assets/wechat-red-packet-cover/midnight-panorama.jpg)

## 选取方向

| 输出目录 | 像素尺寸 | 怎么看 |
| --- | --- | --- |
| `panorama/` | 2304 × 1152 | 正向宽银幕，适合电脑、平板或横屏手机 |
| `sideways/` | 1152 × 2304 | 高清侧放。锁住手机竖屏，将机顶转向左手边 |
| `reference-size/` | 576 × 1152 | 和参考视频同尺寸、同方向，供上载有尺寸限制时选择 |

三个目录各有六支 MP4。每支 13 秒、30 帧每秒、共 390 帧，使用 H.264 High、BT.709 和 48 kHz AAC 双声道。两种侧放版在像素上顺时针旋转 90°，旋转元数据为空。这个细节能避免有的播放器忽略旋转标签，有的又额外旋转一次。

五支单片是 `rabbit`、`lion`、`train`、`whale`、`spring`。`overture` 是五景合辑。每部影片都有「2027」和题字，随时可以播放。

## 拖动画面对比清晰度

打开 `clarity.html` 即可在同一场景比较两份实际 MP4。左边是 576 × 1152，右边是 1152 × 2304，观看时均已转正。左右拖动分界线，或点下方的尺寸单看某一版。点「全景」可以查看构图，点「3×」和「5×」可以放大查看蕾丝、水珠和金边。键盘也可以操作，选中分界线后按左右箭头，Home 和 End 切到单幅。

页面内嵌的是同一时间点的解码帧，以无损 WebP 保存。这里只看单帧细节。动态效果请直接播放影片。

## 镜头怎么拍

- **小兔等零点** 把钟楼移到左侧，让孔明灯缓慢穿过中央的天空。前景的栗棕兔看向烟花，保留了蕾丝帽、前爪和耳尖。近处的灯比城中的灯移动得快。
- **醒狮开门红** 在红金月门前重新摆了一面大鼓。狮子跃起后，鼓面两侧的卷轴先后落下，卷轴上的字沿纸面显现。
- **开往春天** 用偏轴投影把车头放在画面左侧。车轮、车身和镜头都沿弧线移动，喷出的蒸汽按当时的烟囱位置留在空中。
- **鲸跃星海** 为宽画面扩大了海面网格。鲸身、水线、碎浪和星光使用同一套投影坐标。独立短片的星座在鲸潜入水下后出现。
- **纸鹤衔春** 重新铺开六层山脊，移动宝塔、倒影和梅枝。白鹤与红鹤沿各自的路线转弯，折纸翅膀围绕折线扇动。

宽幅场景的四张空景在 `wide/*.png`，原图尺寸为 1774 × 887。纸鹤的背景由代码绘制。程序在 2304 × 1152 画布中合成场景，输出无损 PNG 帧，再分别编码三个尺寸。画面没有加黑边。较小的版本也直接读取渲染帧。发送时建议保留 MP4 原文件，聊天软件可能再次压缩。

## 重建和检查

先按[本地重建](README.md#本地重建)安装 Node、Chromium 和 Python 依赖。宽幅可以独立生成，无需先导出竖片。仅制作一支小兔短片时，在当前目录运行下列命令。

```sh
npm ci
python3 -B panorama.py rabbit
```

完整制作需要十余 GB 临时空间，CPU 软件渲染耗时较长。想先确定构图，可以单独渲染几个时间点。`--samples` 采用原始 18 秒动作时间轴，宽版第一帧对应原始时间 3 秒。

```sh
python3 -B panorama.py rabbit lion train whale spring --only draw --samples 3.2 7.4 9.4 10.4 13.8 15.9 --width 1152 --test
```

下面的命令会生成六支影片的三种尺寸。合辑需要先有五套无损帧。完整构建使用同一个 `--cache` 目录即可。中断后重跑渲染命令可以续用完整帧。

```sh
python3 -B wide_score.py rabbit lion train whale spring overture
python3 -B panorama.py rabbit lion train whale spring overture --only draw
python3 -B panorama.py rabbit lion train whale spring overture --only encode
python3 -B wide_delivery.py --ssim --pack
python3 -B wide_compare.py --test
```

默认帧缓存为 `build/scope/`，成品为 `build/delivery/`。配乐从原始分轨重新混音，五景合辑有独立的配乐。修改声音后先运行 `wide_score.py`，再重新编码。合辑的烟花回切用 `panorama.py` 单独渲染 51 帧，关闭单片题字，把年份留给纸鹤飞过红日的结尾。`wide/overture.mjs` 直接引用连续镜头的无损帧，只对转场部分重新合成。

`wide_delivery.py` 会检查画幅、帧数、时间戳、旋转信息、运动量、双声道音频、峰值和每秒响度。程序把侧放版还原到正向并逐帧比对构图。`--ssim` 还会为每部影片取五个时间点，在三种成片各自的分辨率下，用同一原始帧转换出的未压缩画面检查编码前后的结构相似度。结果保存在 `scope/*-check.json`。

`--pack` 生成三个影片包、一张五景总览和一个包含原帧、场景底图及 WAV 的素材包。

`wide_compare.py` 需要 FFmpeg 支持 libwebp。五套对照保存在 `build/delivery/clarity.html`。只想看一支，可以单独运行 `python3 -B wide_compare.py --scenes rabbit --test`，生成的文件名是 `rabbit-clarity.html`。

参考视频只用于核对画幅、方向、帧率和时长。所有成片都使用本系列的素材与配乐。
