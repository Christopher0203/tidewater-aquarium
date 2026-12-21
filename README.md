# 潮汐水族箱 · TIDEWATER

**当前版本：v3.0.0「光影篇」 · 2026-12-21**  
[版本记录 CHANGELOG](CHANGELOG.md) · [在线体验](https://christopher0203.github.io/tidewater-aquarium/) · [GitHub 源码仓库](https://github.com/Christopher0203/tidewater-aquarium)

一座可以互动的**山溪溪流缸**，为 iPhone 横屏充电时刻设计。v3 默认开启 **WebGL2 摄影渲染**：画面会经过景深、水下折射、柔光泛光、胶片调色、色散与实时颗粒的处理。所有鱼、溪石、沉木、水草、光斑与水流都是项目内程序化绘制的视觉元素。

![潮汐水族箱 v3 · 光影篇（WebGL 摄影）](screenshots/hero-day.png)

![潮汐水族箱 v3 · 光影篇（手绘模式）](screenshots/hero-paint.png)

## v3.0.0「光影篇」更新

- **新增 WebGL2 摄影渲染管线**（默认开启）：
  - 每一帧的 Canvas 2D 场景作为纹理送入 GLSL 后处理；
  - 轻微桶形镜头畸变与缓慢的水下微折射；
  - 浅景深：中心保持锐利，画面边缘与远处逐渐虚化；
  - 柔和高光泛光：鱼鳞、水面光和鱼食光点会带一圈暖色光晕；
  - 边缘色散、ACES 电影曲线、青绿/琥珀分离调色；
  - 水面冷雾、暗角与 22fps 级实时胶片颗粒。
- **设置多了「WebGL 摄影」开关**：随时在摄影渲染和原来的手绘渲染之间切换；选择会记住，下次打开保持。WebGL2 不可用时自动回退到手绘模式，并禁用该开关；WebGL 上下文意外丢失时也会自动切回手绘并提示。
- **渲染分辨率**：2D 画面保留完整 DPR；WebGL 摄影图层最高按 1.5×、约 130 万像素渲染，再用 CSS 放大到视口，既保留镜头般的柔和度，也照顾手机填充率。
- **版本标识升级为 `v3.0.0`**：启动画面、设置面板、`VERSION`、`manifest.webmanifest`、Service Worker 缓存与 GitHub Release 同步。
- **关于“3D 水体 / PBR 鱼体”**：这一版是朝那个方向的**屏幕空间实验**——有景深、镜头语言、受光后的高光与泛光，但底层场景仍是 2D 山溪缸，鱼体仍是 v2 的高分辨率精灵＋逐片波动。它不是完整的三维几何引擎，也没有采用物理渲染材质网格；真正的 3D 鱼体、体积吸收水体与光追透射会作为下一阶段而不是这一版的宣传词。

![设置面板 · WebGL 摄影开关](screenshots/settings.png)

## 鱼缸里有哪些鱼

| 鱼 | 学名 | 数量 | 在缸里的样子 |
| --- | --- | ---: | --- |
| 宽鳍鱲 | *Zacco platypus* | 2 | 银绿侧带、桃红斑纹、橙红鳍；溪流中层的“银绿光” |
| 马口鱼 | *Opsariichthys bidens* | 1 | 体型最大，银灰带暗色横斑，口裂宽，沉稳巡游 |
| 高体鳑鲏 | *Rhodeus ocellatus* | 3 | 桃粉与蓝紫珠光、深色肩斑，喜欢在沉木附近转悠 |
| 白云金丝 | *Tanichthys albonubes* | 8 | 体型小、霓虹青绿侧线与红色尾鳍，成群顶流 |
| 溪吻虾虎 | *Rhinogobius duospilus* | 2 | 伏在溪石上的底栖鱼，大脑袋、斑驳迷彩、带蓝点 |

合计：**5 种溪流鱼、16 条鱼**。鱼体在运行时由 18–28 条薄片弯曲成行进波，尾鳍与鱼身一起波动。

## 触摸操作一览

| 操作 | 效果 |
| --- | --- |
| 轻触屏幕任意水面处（位移 ≤ 约 28px） | 在落点生成 **1 粒**鱼食；周围的鱼靠近，第一尾嘴巴接触鱼食的鱼触发捕食动作（前冲、张口、摆尾、气泡与水纹），并显示名字标签 |
| 长按不放（≥ 约 380ms） | 出现圆形进度环；满环后进入“连续投喂”，每约 0.44 秒落一粒鱼食 |
| 长按后拖动 | 手指变成鱼食光点，留下碎屑尾迹，鱼群加速追随并围成松散的鱼环；松手结束 |
| 右上角「投喂」 | 在画面中上方投下 **1 粒**鱼食 |
| 右上角设置按钮 / `S` | 打开或收起设置面板 |
| `Esc` | 关闭设置面板 |
| 空格 / `F` | 投下一粒鱼食 |

![长按滑动，鱼群跟随手指](screenshots/lure.png)

## 两种渲染模式

| 模式 | 说明 |
| --- | --- |
| WebGL 摄影（默认） | 2D 场景先照常绘制，再送入 WebGL2 全屏后处理：镜头畸变、景深虚化、泛光、色散、胶片曲线、分离调色、暗角、实时颗粒 |
| 手绘 | v2 的原始 Canvas 2D 画面，保留清晰的线条、颗粒与平面感，用于对比和低性能设备 |

在设置 → 互动 → **WebGL 摄影** 切换即可。没有 WebGL2 的浏览器会自动留在手绘模式。

## 场景与功能

- **山溪溪流缸**：圆润卵石、砾石溪床、落叶枯枝、沉木、水兰、椒草、水榕与莫斯；暖色斑驳日光、缓流粒子与水面微光。
- **自然的游姿**：逆流悬停、摆尾保持位置、巡游与短促窜游；溪吻虾虎停在卵石上，再跳到下一块石头；白云金丝成群活动。
- **时钟与日期**：大号系统字体时钟、日期、星期、中文农历日期；支持 24/12 小时制、显示秒数、时钟大小 75%–125%。夜间时钟自动变成暖色。
- **自动昼夜**：傍晚渐入夜色、清晨渐亮；也可固定日光 / 夜幕。
- **环境音（默认关闭）**：Web Audio API 合成的溪流底噪、缓慢起伏与偶尔的水珠声。
- **为充电时摆放设计**：屏幕常亮（需要 HTTPS，Safari 16.4+）、安全区避让、闲置自动淡出操作按钮、横屏优先；设置与提示状态保存在本机。
- **PWA**：可安装到主屏幕、离线使用；192/512 图标、maskable 图标与 180×180 apple-touch-icon。
- **响应式与减少动态**：横屏手机、竖屏手机、平板和桌面浏览器都会重新布局；尊重 `prefers-reduced-motion`，动画会放慢。

## 立即在线体验

- **在线地址（GitHub Pages，HTTPS）**：<https://christopher0203.github.io/tidewater-aquarium/>
- **源码仓库**：<https://github.com/Christopher0203/tidewater-aquarium>
- **最新 Release**：<https://github.com/Christopher0203/tidewater-aquarium/releases/tag/v3.0.0>

本地预览：

```bash
cd tidewater
python3 -m http.server 8765
```

打开 <http://localhost:8765>。直接双击 `index.html` 也可以看到画面；主屏幕安装、离线缓存与屏幕常亮需要 `http://localhost` 或 HTTPS。

## 装到 iPhone，放在 MagSafe 充电支架上

1. 用 iPhone **Safari** 打开：<https://christopher0203.github.io/tidewater-aquarium/>。
2. 点分享按钮 → **添加到主屏幕** → 添加，从桌面上的「潮汐水族箱」图标启动。
3. 关闭竖屏方向锁定，横放手机。`manifest.webmanifest` 已声明 `orientation: landscape`。
4. 在设置中打开「屏幕常亮」（需要 HTTPS 与 Safari 16.4+）。如果你的 iPhone 不吃力，保留「WebGL 摄影」开启；想省电或喜欢手绘质感，可以在设置里关闭。
5. 可选：在「快捷指令」App 新建自动化 → **充电器** → **已连接** → 添加「打开 App」→ 选择「潮汐水族箱」。插上充电线后自动打开鱼缸（系统可能仍会要求先解锁一次）。
6. 可选：设置里打开「环境音」；声音需要本次点击后才会开始（iOS 的自动播放限制）。

### 关于 iOS「待机显示 / StandBy」

**iOS 的 StandBy 模式不接受第三方 App 或网页的互动画面作为背景。** StandBy 只显示系统小组件与 WidgetKit 小组件；WidgetKit 是低频时间线快照，不支持实时游动、触摸投喂与鱼群跟随。

所以这个项目的用法是：把手机横放在磁吸支架上，打开这个全屏 PWA，让它作为桌面水族箱 + 时钟运行。它不会也不能替换 iOS 原生的 StandBy 锁屏界面。

## 文件结构

```text
tidewater/
├── index.html                 # 页面、SVG 图标、设置面板
├── styles.css                 # UI、响应式、安全区、主题、WebGL 图层
├── manifest.webmanifest       # PWA 元数据（横屏、图标、主题色、版本）
├── sw.js                      # Service Worker 离线缓存（v3.0.0）
├── VERSION                    # 当前版本号：3.0.0
├── CHANGELOG.md               # 版本记录
├── README.md
├── js/
│   ├── species.js             # 5 种溪流鱼数据 + 1024×512 精灵绘制 + 逐片波动
│   ├── photo.js               # WebGL2 摄影后处理（景深/泛光/色散/调色/颗粒）
│   ├── aquarium.js            # 溪流缸场景、水草、鱼群 AI、触摸状态机、渲染
│   ├── audio.js               # 程序化溪流环境音
│   └── main.js                # 时钟/农历、设置、输入、渲染模式切换、常亮
├── icons/                     # 矢量源与各尺寸 PNG
└── screenshots/               # 成品预览图
```

没有外部字体、图片、音视频或第三方 JS 依赖；唯一网络请求是加载本站静态文件。

## 自定义

- **鱼种、数量、昵称、体长、速度、群游/底栖属性**：`js/species.js` 顶部的 `SPECIES`，鱼体绘制在 `paintZacco`、`paintOps` 等函数里；鱼体摆幅与转向弯曲在 `waveFor()`。
- **场景、水色、沉木、卵石、水草、光斑**：`js/aquarium.js` 的 `_computeLayout`、`_paintStatic`、`_paintGravelBed`、`_buildRibbons`、`_buildLeaves`。
- **摄影渲染**：`js/photo.js` 的 `FRAGMENT` 着色器。景深在 `coc` 与 8 个 DOF 采样；泛光在第二个 6 采样循环；调色在 `aces()` 之后；颗粒在 `hash12` 行。底部的 `PhotoRenderer.resize()` 控制摄影分辨率倍数。
- **触摸逻辑**：`aquarium.js` 顶部 `HOLD_MS = 380`（长按门槛）；`touchDown/touchMove/touchUp`、`_startLure`、`_updateLure`、`_dropPellet`、`_startStrike`。连续投喂间隔是 `_updateLure` 的 `0.44`；周围鱼感知半径是 `awareness`。
- **离线缓存**：改动任何静态文件后，递增 `sw.js` 的 `CACHE_VERSION`、`manifest.webmanifest.version`、`VERSION` 与 README 顶部版本号，更新 `CHANGELOG.md`，再提交、打 `vX.Y.Z` 标签并创建 GitHub Release。

## 版本规则

- 语义化版本 `MAJOR.MINOR.PATCH`：`3.0.0` 是 WebGL 摄影渲染的“光影篇”；`2.0.0` 是山溪溪流缸的“山溪篇”；`1.0.0` 是初版海水礁石缸。三个版本都保留在 Git 历史、标签与 Release 中。
- 每次更新同时改：`VERSION`、`manifest.webmanifest.version`、`sw.js` 缓存名、应用内启动页/设置面板版本号、README 顶部、`CHANGELOG.md`；推送 `main`，打 `vX.Y.Z` 标签并创建同名 Release。
- 线上地址不随版本变化：<https://christopher0203.github.io/tidewater-aquarium/>。

## 已验证的范围

- **v3 新增**（无头 Chromium，WebGL2）：
  - 默认 WebGL 摄影模式开启（`body.use-gpu`），WebGL 画布 1266×585、2D 画布 1688×780；
  - 设置开关关闭 → `use-gpu` 消失、GPU 画布隐藏、`postProcessor` 置空；再次开启恢复；刷新后保持选择；
  - 禁用 `getContext('webgl2')` 时自动回退到手绘模式、开关禁用，页面仍渲染 16 条鱼；
  - 摄影模式下轻触单粒投食、长按连续投喂、长按滑动带鱼群依然通过。
  - 性能：无头 Chromium 硬件加速路径下，844×390 @2x 的 WebGL 摄影模式约 60fps（使用软件光栅器的 headless 环境会明显更慢，这是测试环境差异）。
- 辅助回归仍通过：时钟/日期/农历、24/12 小时、秒数、时钟大小、设置持久化、开关点外关闭不误投食、环境音、键盘快捷键。
- 服务 Worker 缓存 `tidewater-v3.0.0` 包含新增的 `photo.js`、VERSION 与文档；断网重载后仍渲染。
- **没有在真实 iPhone 的主屏幕模式和 iOS Safari 里做设备实测**。iOS Safari 的字体回退、WebGL2 驱动、屏幕常亮授权、音频首次解锁与 `Add to Home Screen` 方向锁定，建议你部署后用真机确认一次。

## 已知边界

- **不是完整 3D 引擎**：v3 的“摄影感”来自 WebGL2 全屏后处理；鱼体仍是 2.5D 高分辨率精灵与切片波动，没有 PBR 网格材质、真实折射/吸收的 3D 水体和光追焦散。它展示的是朝那个方向的第一步，而不是物理级渲染。
- WebGL 摄影依赖 WebGL2；不支持的设备自动使用手绘模式。省电模式或某些浏览器可能限制 GPU 性能。
- 屏幕常亮需要 HTTPS 与 Safari 16.4+；低电量模式、系统设置或切到后台时，系统可能暂停常亮/音频。
- 农历日期依赖 `Intl.DateTimeFormat('zh-CN-u-ca-chinese')`；若设备不支持会自动隐藏农历。
- 刷新页面后鱼的位置重新随机，但时钟与设置保留；没有账号、云同步或内购。
- `screenshots/` 中是在无头 Chromium 以 844×390 视口、2× 像素密度渲染的效果图，不是真实 iPhone 截屏。

## 隐私与版权

不收集数据、不加载分析脚本、不做网络请求（除加载本站静态文件外）。所有偏好只存在当前浏览器的 `localStorage` 中。

鱼的中文俗名与拉丁学名属于物种常识；其余界面文案、鱼体绘制、溪石沉木、水草、图标、动画与代码为本项目原创。

---

TIDEWATER · 山溪之间，让时间慢下来。
