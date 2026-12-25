<h1 align="center">Noël · 星夜圣诞</h1>

<p align="center">张开手，树上的星光会散成一片星云。握起拳，它们又会聚成一棵圣诞树。</p>

<p align="center">
  <a href="https://fxy0413.github.io/noel-christmas/"><strong>在线体验</strong></a>
  &nbsp; · &nbsp; <a href="#制作贺卡">制作贺卡</a>
  &nbsp; · &nbsp; <a href="#手势互动">手势互动</a>
  &nbsp; · &nbsp; <a href="#本地运行">本地运行</a>
</p>

[![雪山湖畔的粉色粒子圣诞树，树顶的星光映在水面上，左侧写着 Merry Christmas 和圣诞祝福](docs/preview.png)](https://fxy0413.github.io/noel-christmas/)

## 制作贺卡

1. **写下祝福**　点左上角的铅笔，写一句寄语，可以在末尾署名。
2. **挂上照片**　点旁边的相册，最多选择 8 张照片。轻点树上的照片就能放大查看。
3. **选好画面**　在左下角切换玫瑰粉、香槟金、冰川蓝或极光绿。右下角可以切换圣诞树、爱心和星云。
4. **保存贺卡**　打开右上角的「场景设置」，调整飘雪、旋转和亮度，点「保存贺卡」下载一张不带操作按钮的 PNG 图片。

> 分享网页链接，朋友可以自己装饰圣诞树。想把你的照片和祝福一起送给对方，请分享保存的贺卡。照片和寄语保存在当前浏览器中，不会随链接传递。

## 手势互动

点击左上角的手掌图标，选择「开启摄像头」。让整只手出现在预览框内，再试试下面的动作。

| 手势 | 画面变化 |
| --- | --- |
| 张开手掌 / 握拳 | 星光散成星云 / 聚成圣诞树 |
| 左右移动手掌 | 旋转场景 |
| 手掌靠近或远离摄像头 | 放大或缩小 |
| 对准照片，捏合拇指和食指 | 放大照片，再捏合一次放回 |
| 用手指依次比出 3、2、1 | 在夜空中燃放烟花 |

摄像头画面在设备上实时处理。再次点击手掌图标即可关闭摄像头。不开摄像头也能用触屏和鼠标制作贺卡。

<details>
<summary><strong>触屏、鼠标与键盘操作</strong></summary>

| 操作 | 功能 |
| --- | --- |
| 拖动画面 | 旋转视角 |
| 双指缩放 / 鼠标滚轮 | 调整远近 |
| 轻点空白处 | 洒落星光 |
| 双击空白处 / <kbd>R</kbd> | 重置视角 |
| <kbd>Space</kbd> | 暂停或恢复自动旋转 |
| <kbd>M</kbd> | 播放或暂停音乐 |
| <kbd>H</kbd> | 隐藏或显示界面 |
| <kbd>F</kbd> | 切换全屏，设备不支持时隐藏界面 |

如果打开网页时没有声音，轻触画面或点击右上角的音乐按钮。

</details>

## 本地运行

这是一个静态网页，使用原生 JavaScript、WebGL 和 Canvas 2D。无需安装前端依赖或执行构建命令。

```sh
git clone https://github.com/fxy0413/noel-christmas.git
cd noel-christmas
python3 -m http.server 8000 --bind 127.0.0.1
```

打开 [本地预览](http://127.0.0.1:8000/)。手势控制需要 HTTPS 或本机安全地址，并在开启摄像头后才加载 MediaPipe 模型。

## 项目结构

| 路径 | 内容 |
| --- | --- |
| [index.html](index.html) | 网页入口、操作按钮和弹窗 |
| [src/js/](src/js/) | `app.js` 管理界面与贺卡，`scene.js` 管理场景与交互，`particles.js` 绘制粒子与倒影，`hands.js` 识别手势 |
| [src/css/](src/css/) | 手机、平板和电脑的响应式样式 |
| [assets/](assets/) | 背景、标题、图标、字体与音乐 |
| [vendor/mediapipe/](vendor/mediapipe/) | 手势识别模型、WebAssembly 和运行库 |
| [docs/](docs/) | 项目预览截图 |

GitHub Pages 从 `main` 分支根目录发布。网页使用相对路径，部署时请保留目录结构和根目录的 `.nojekyll`。

## 第三方资源

- MediaPipe Tasks Vision 与 Hand Landmarker · [组件说明](vendor/mediapipe/NOTICE.txt) · [Apache License 2.0](vendor/mediapipe/LICENSE-2.0.txt)
- [Cormorant Garamond](assets/fonts/cormorant-garamond-LICENSE.txt) 与 [Great Vibes](assets/fonts/great-vibes-LICENSE.txt) · SIL Open Font License 1.1
