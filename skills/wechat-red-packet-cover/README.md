# 微信红包封面制作

用一句话或一张参考图制作一张专属封面。可以先看原图，调整构图后再查看红包模拟效果，最后拿到上传用的 JPEG。

> 使用 $wechat-red-packet-cover，给我家的橘猫做一张 10 号风格的红包封面。它招着手，怀里抱着金元宝。画面不要文字，先让我确认原图。

## 内置成品 · 西安《长安有余》

[下载无字封面 JPEG](assets/covers/xian-changan.jpg) · 957 × 1278 像素 · 446,369 字节

锦鲤鱼灯游过西安钟楼，鱼尾绣着牡丹，城墙下是上元灯市。技能包内的 `assets/covers/xian-changan.jpg` 可直接保存，无需生图或再次压缩。

> 使用 $wechat-red-packet-cover，给我《长安有余》成品和一张模拟图。用“安”字印章作头像，祝福语写“一岁一长安”。

## 安装

将完整的 `wechat-red-packet-cover` 文件夹放入所用工具的技能目录。如果拿到的是 `.skill` 文件，可按 ZIP 解压，保留顶层目录。避免覆盖已有的同名技能。重新打开对话后，使用 `$wechat-red-packet-cover` 或直接要求助手读取本目录的 [SKILL.md](SKILL.md)。

从仓库根目录安装到 Codex 个人技能目录时可以运行以下命令。若目标已存在，命令会跳过复制。

```bash
mkdir -p ~/.agents/skills
test -e ~/.agents/skills/wechat-red-packet-cover || cp -R skills/wechat-red-packet-cover ~/.agents/skills/
```

生成或修改画面需要助手具备图像生成或编辑能力。已有图片可离线导出和预览，只需 Python 3、Pillow 以及支持中文的字体。请在所选 Python 环境中运行 `python3 -m pip install "Pillow>=10"`。

## 从本地图片开始

从本技能目录运行，将文件路径替换成你的图片路径。

```bash
python3 scripts/cover_tool.py export '原图.png' '输出/封面.jpg'
python3 scripts/cover_tool.py preview '输出/封面.jpg' '输出/预览.png' --name '橘子' --greeting '大吉大利，好运常来'
```

- **封面 JPG** 按 EXIF 方向转正，居中裁剪至目标比例，缩放至 957 × 1278 像素。透明区域铺白底，文件上限为 500,000 字节。请检查裁切后的主体。
- **模拟预览 PNG** 叠加示例头像、昵称、祝福语和按钮。可选 `--avatar '头像.png'` 使用自己的头像，或 `--seal '安'` 使用单字朱红印章。若未找到中文字体，加 `--font '字体路径.ttc'`。文字放不下时会报错，保留原文供调整。
- 两条命令均会自动创建输出目录，默认拒绝覆盖。确认替换旧输出时可加 `--force`。输入和头像始终受保护。
- 脚本会识别自身写入的预览标记并阻止二次导出。其他软件重新保存 PNG 可能丢失标记。请只使用无界面的 JPEG 作为上传素材，以[微信红包封面开放平台](https://cover.weixin.qq.com/)实时规范和展示效果为准。工具不会自动上传或发布。

## 风格参考

[36 款风格目录](references/styles.md)按下面四组排列。九宫格仅供选风格，不要从中裁出单张上传。

| 01–09 传统艺术 | 10–18 趣味角色 |
| --- | --- |
| ![传统艺术](assets/style-gallery/01-09-传统艺术.png) | ![趣味角色](assets/style-gallery/10-18-趣味角色.png) |
| **19–27 现代设计** | **28–36 自然艺术** |
| ![现代设计](assets/style-gallery/19-27-现代设计.png) | ![自然艺术](assets/style-gallery/28-36-自然艺术.png) |

## 来源与许可

本技能改编自 [VaneAi888/vane-gpt-image-skills 的微信红包封面技能](https://github.com/VaneAi888/vane-gpt-image-skills/tree/82cce89548afd91367e8a5286a2e37495ee27824/skills/wechat-red-packet-cover)，沿用其风格目录与四张参考图，保留原 [MIT 许可证](LICENSE)。本版本增加自定义头像、预览标记与文件保护，调整模拟界面，并修复高细节图像的 JPEG 编码问题。
