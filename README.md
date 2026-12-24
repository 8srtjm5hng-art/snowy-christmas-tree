# 雪夜圣诞树

会下雪的 3D 圣诞树，打开网页就能玩，电脑和手机都行。

[![雪夜圣诞树](cover.jpg)](https://8srtjm5hng-art.github.io/snowy-christmas-tree/)

**打开就能玩：<https://8srtjm5hng-art.github.io/snowy-christmas-tree/>**

## 怎么玩

- 左右拖动：转动树
- 点彩球：一颗一音，连起来是《平安夜》
- 双击：散成星河，再双击聚回来
- 长按后松手：放心形烟花
- 快速来回晃：抖落积雪
- 点“写字”：把一句话写进爱心里
- 点“隔空”：用摄像头识别手势，画面只在本机处理，不会上传

## 本地运行

纯静态页面，不需要构建。隔空手势要通过网址打开，不能直接双击文件：

```bash
python3 -m http.server 8000
```

然后访问 http://localhost:8000 。

## 第三方

three.js（MIT）、MediaPipe Tasks Vision 与手部模型（Apache 2.0），许可证在 `vendor/`。
