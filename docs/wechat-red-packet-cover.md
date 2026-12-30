# 微信红包封面

[下载技能包](../dist/wechat-red-packet-cover.skill) · [安装与本地命令](../skills/wechat-red-packet-cover/README.md) · [36 款风格目录](../skills/wechat-red-packet-cover/references/styles.md)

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
