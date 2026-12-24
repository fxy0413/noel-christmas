# Noël · 星夜圣诞

在雪山和湖泊之间点亮一棵星光圣诞树，写下祝福，挂上照片，保存一张自己的圣诞贺卡。

## 互动

- 在手机、平板或电脑上拖动旋转，双指或滚轮缩放。
- 切换四种星光配色，让粒子在圣诞树、爱心和星云之间变化。
- 开启手势控制后，张开手掌展开星云，握拳聚成圣诞树，捏合查看照片。

## 数据与权限

祝福与照片保存在当前浏览器中。分享网页链接不会传送这些内容，分享定制效果可使用「保存贺卡」生成图片。

手势识别在设备上进行，仅在主动开启时请求摄像头权限。页面没有上传照片或视频的服务端接口。

## 本地运行

在项目目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 [本地预览](http://127.0.0.1:8000/)。

## 第三方组件

手势识别使用 MediaPipe Tasks Vision 和 Hand Landmarker，相关说明见 [NOTICE.txt](NOTICE.txt) 和 [Apache License 2.0](LICENSE-2.0.txt)。字体授权见 [Cormorant Garamond](cormorant-garamond-LICENSE.txt) 和 [Great Vibes](great-vibes-LICENSE.txt)。
