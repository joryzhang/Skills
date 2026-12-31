# 微信红包封面

[下载技能包](../dist/wechat-red-packet-cover.skill) · [安装与本地命令](../skills/wechat-red-packet-cover/README.md) · [36 款风格目录](../skills/wechat-red-packet-cover/references/styles.md)

## 零点来信 · 跨年四景与元旦晨光

[下载五封有声红包与竖屏合辑](../dist/midnight-2027.zip) · [四景动态预览](assets/wechat-red-packet-cover/midnight-2027.webp) · [动画、原始素材与重建方法](../examples/midnight-2027/README.md)

![六张竖屏新年贺图，栗棕兔、醒狮、鲸、蒸汽列车、衔梅纸鹤和四景合照](assets/wechat-red-packet-cover/midnight-2027.jpg)

| 无字封面 | 片中祝福 | 看点 |
| --- | --- | --- |
| [小兔等零点](../examples/midnight-2027/art/rabbit.jpg) | 岁岁有你 | 小兔转动耳朵，眼里映出钟楼旁的烟花 |
| [醒狮开门红](../examples/midnight-2027/art/lion.jpg) | 好事连连 | 醒狮随鼓点跃起，金色纸屑纷飞 |
| [鲸跃星海](../examples/midnight-2027/art/whale.jpg) | 山海皆可越 | 胸鳍带起水帘，鲸落水后在夜空化作星座 |
| [开往春天](../examples/midnight-2027/art/train.jpg) | 下一站，春天 | 车灯照过飞雪，弯桥上亮起一串车窗 |
| [纸鹤衔春](../examples/midnight-2027/art/spring.jpg) | 花开见喜 | 红日升起，白鹤衔着一枝梅飞回青山 |

解压后打开 `index.html`，选封面，点金扣。五支短片各 18 秒，另有 24 秒的 9∶16 合辑 `quartet.mp4`。影片保留「2027」与新年祝福，随时都可以看。也可以用封面下方的快捷按钮，直接看满城烟花或鲸跃出海。

在 `covers/` 里保存无字封面，或打开 `cards/` 直接发贺图。点开效果在离线网页中实现，微信原生红包内的展示尚未验证。

### 13 秒宽银幕 · 从零点到天明

[高清侧放 1152 × 2304](../dist/midnight-overture-1152x2304.mp4) · [同尺寸侧放 576 × 1152](../dist/midnight-overture-576x1152.mp4) · [横屏合辑 2304 × 1152](../dist/midnight-overture.mp4) · [三个版本的选择与重建](../examples/midnight-2027/WIDESCREEN.md)

镜头从长安的烟花来到雪谷和极光海面。笛声里鲸跃出水，水花化为烟花，最后两只纸鹤迎着红日飞过，留下「2027 · 花开见喜」。

三个版本都从无损原帧直接编码。手机上建议选高清侧放版，锁定竖屏后，把机顶转向左手边观看。如果上传时要求 576 × 1152，可以选同尺寸侧放版。电脑上直接播放横屏合辑。

![零点来信的五个宽银幕镜头](assets/wechat-red-packet-cover/midnight-panorama.jpg)

## 绒兔送福 · 蝶落鼻尖

[下载离线成品与源码](../dist/bunny-blessing.zip) · [保存无字封面](../examples/bunny-blessing/cover.jpg) · [查看动画源码和渲染方法](../examples/bunny-blessing/README.md)

封面里的棕兔听到动静，转了转竖耳。它歪头追着金蝶，凑近轻嗅。金蝶绕过白蕾丝帽，最后落在鼻尖上，跟着呼吸轻轻起伏。

![戴蕾丝帽的棕兔追着金蝶看，蝴蝶落在鼻尖，又飞回封面左侧](assets/wechat-red-packet-cover/bunny-blessing.gif)

动图是 16 秒原速循环版。解压后打开 `loop.html` 可以看无字循环，打开 `rabbit.html` 点“开”可看有声红包，打开 `canvas.html` 可拖动时间条。成品包另含略过开封动作的 `inside.mp4`。互动在独立网页实现，尚未在微信原生红包中验证。

## 西安 · 长安有余

一盏朱红锦鲤鱼灯，从钟楼上空游过满月。尾鳍上的金线牡丹和街边宫灯相呼应。画面将钟楼、城墙和上元灯市组合在一起，取“年年有余，岁岁长安”的寓意。

| [保存无字封面 JPEG](../skills/wechat-red-packet-cover/assets/covers/xian-changan.jpg) | [查看模拟效果 PNG](assets/wechat-red-packet-cover/xian-changan-preview.png) |
| --- | --- |
| ![锦鲤鱼灯与西安钟楼](../skills/wechat-red-packet-cover/assets/covers/xian-changan.jpg) | ![配安字印章和一岁一长安祝福语的模拟预览](assets/wechat-red-packet-cover/xian-changan-preview.png) |

技能包内已附左图，尺寸为 957 × 1278 像素，文件大小为 446,369 字节。直接使用这份 JPEG 即可。右图仅用于查看遮挡效果，昵称、印章和祝福语由脚本叠加。微信实际展示以平台为准。

在仓库根目录运行以下命令即可换一枚印章或一行祝福。示例使用 Noto Serif CJK Bold 字体，可通过 `--font` 指定本地字体文件。

```bash
python3 skills/wechat-red-packet-cover/scripts/cover_tool.py preview \
  skills/wechat-red-packet-cover/assets/covers/xian-changan.jpg xian-preview.png \
  --seal '安' --name '长安灯市' --greeting '一岁一长安'
```

### 鱼跃龙门 · 18 秒动画

[下载互动成品包](../dist/changan-ascension.zip) · [素材与渲染方法](../examples/changan-opening/ascension/README.md)

![金扣化为星盘，锦鲤飞跃瀑布，金龙穿过雷云，回到西安钟楼上空](assets/wechat-red-packet-cover/changan-ascension.gif)

解压后用浏览器打开 `changan.html`，点“开”播放带声音的完整版。也可以直接播放包中的 `inside.mp4`，跳过开场的 2.1 秒拆封动作。动图为加速预览，含雷光和烟花。点击开封由独立网页实现，尚未在微信原生红包中验证。

### 一岁一长安 · 8 秒动画

[下载互动成品包](../dist/changan-opening.zip) · [动画源码与渲染方法](../examples/changan-opening/README.md)

![金扣翻开，锦鲤游过钟楼，烟花绽放后出现岁岁长安](assets/wechat-red-packet-cover/changan-opening.gif)

解压后用浏览器打开 `changan.html`，点“开”播放 8 秒动画。包内另有去掉拆封动作的 `inside.mp4` 和静态封面 `xian-changan.jpg`。点击触发由独立网页实现，尚未在微信原生红包中验证。

## 10 号风格示例 · 蜡笔招财猫

> 用 $wechat-red-packet-cover 画一只招手的橘猫，抱着金元宝，四周有柑橘和梅花。用红色蜡笔质感作背景，顶部留白，不加字。先给我看原图。

| 上传用 JPEG | 红包模拟预览 |
| --- | --- |
| ![招财猫封面](assets/wechat-red-packet-cover/cover.jpg) | ![叠加昵称、祝福语和开按钮后的示意图](assets/wechat-red-packet-cover/preview.png) |

这只橘猫是为本仓库新生成的示例。左图为 957 × 1278 像素、477,206 字节的 JPEG。右图由本地脚本合成，头像、昵称和祝福语只出现在预览中。实际效果以[微信红包封面开放平台](https://cover.weixin.qq.com/)为准。

## 试一试

安装后可以上传自己的照片，指定风格编号或直接描述画风。默认一次生成一张，确认原图后查看模拟效果，再确认是否导出。想换预览文字时可以直接说“把昵称改成小橘，祝福语换成新年快乐，封面不变”。

在仓库根目录用 Python 3 和 Pillow 10 或更高版本复现示例预览，需要系统有中文字体。

```bash
python3 skills/wechat-red-packet-cover/scripts/cover_tool.py preview \
  docs/assets/wechat-red-packet-cover/cover.jpg preview.png \
  --name '橘子' --greeting '大吉大利，好运常来'
```

运行回归测试可使用 `python3 -B -m unittest discover -s tests -p test_wechat_red_packet_cover.py -v`。

本技能基于 [VaneAi888 的微信红包封面制作](https://github.com/VaneAi888/vane-gpt-image-skills/blob/main/docs/wechat-red-packet-cover.md) 改编，保留 [MIT 许可证](../skills/wechat-red-packet-cover/LICENSE)。
