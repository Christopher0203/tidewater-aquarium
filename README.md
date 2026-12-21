# 潮汐水族箱 · TIDEWATER

**当前版本：v5.0.0「写实溪流篇」 · 2026-12-21**  
[版本记录 CHANGELOG](CHANGELOG.md) · [素材来源与授权 CREDITS](CREDITS.md) · [在线体验](https://christopher0203.github.io/tidewater-aquarium/) · [GitHub 仓库](https://github.com/Christopher0203/tidewater-aquarium)

一座可以互动的**写实山溪溪流缸**，加上一本 **36 种溪流生物的赛博图鉴**。主缸现在用真实水草造景缸摄影作为背景，5 种主缸鱼全部换成照片贴图；36 种鱼/虾的赛博图鉴保留，捕食动素重新做了逐鱼口部定位。

![主缸 · v5 写实溪流篇](screenshots/hero-day.png)

**赛博图鉴直达：** <https://christopher0203.github.io/tidewater-aquarium/atlas.html>

## v5.0.0「写实溪流篇」更新

- **主缸背景换成真实水草造景摄影**：[2021 IAPLC Time.jpg](https://commons.wikimedia.org/wiki/File:2021_IAPLC_Time.jpg)（Wikimedia Commons，作者 **조재선 / Cho Jaesun**，**CC BY-SA 3.0**）。裁切成 2560×1183、缩放并在运行时叠加暗角与 WebGL 摄影光影；原有手绘硬景、水草、光斑不再参与主缸画面，只在背景图片加载失败时作为 fallback。
- **主缸 5 种 16 条鱼全部改用照片贴图**：白云金丝（图鉴 01）、高体鳑鲏（03）、宽鳍鱲（06）、溪吻虾虎（08）、马口鱼（14）。沿用 v2 的鱼群 AI、触摸状态机、捕食逻辑与 v3 的 WebGL 后处理；切片波改为 28 条，照片贴图由 `js/photo-fish.js` 绘制。照片贴图未就绪时仍可退回旧 `FishArt` 绘制。
- **捕食动作重做**：
  - 不再用悬空的黑色椭圆。改成对每种鱼逐条计算**真实嘴点**（从贴图前缘定位，另对中华鲟、长江鲟、白鲟、欧洲鳇、扁吻鱼等长吻/下位口鱼种手工校正），以及口部角度 `mouthAngle`。
  - 嘴部开口改为**唇形张合**：深红色口腔渐变、上下唇线、唇边湿光与下颌褶线；体积更小、颜色更暖，不再读成“黑色圆洞”。
  - 食物出现位置现在跟着真实嘴点，而不是包围盒估算点；张口幅度随物种捕食类型变化（`snap`、`gape`、`suck`、`graze` 等）。
- **版本升级为 `v5.0.0`**：Service Worker 缓存改为 `tidewater-v5.0.0`，并把主缸背景图与 `photo-fish.js` 加入离线缓存。主缸启动画面底部新增背景摄影的署名/许可链接。

![捕食动素 · 亚洲龙鱼](screenshots/atlas-action.png)

## 赛博图鉴（36 个条目）

- 34 种鱼 + 2 种虾：入门 5、中阶 8、进阶 4、国家一级 5、国家二级 10（另有唐鱼/白云金丝列在入门）、CITES 4。
- 每个条目一张 640×320 RGBA 透明贴图、一套游姿与一套捕食动素；筛选、搜索、单卡「游姿 / 捕食」切换和「自动演示」都在。
- `js/atlas.js` 中的 `SWIM` 有 14 种游姿原型，`FEED` 有 8 种捕食原型；`js/atlas-data.js` 逐条记录 `swimLabel`、`feedLabel`、`prey`、`preyKind`、**`mouth`（嘴点）** 与 `mouthAngle`。
- 36 个嘴点不再共用 `mouthY` 比例；`catalog.json` 里每条都有 `mouth: [x, y]`（基于 640×320 贴图）以及口部角度。
- 素材来源：Wikimedia Commons / iNaturalist 的 CC0、CC BY、CC BY-SA、CC BY-NC 等；[CREDITS.md](CREDITS.md) 列出每条的作者、许可与原始页面。科学插画（长江鲟、川陕哲罗鲑）、博物馆标本（白鲟）与同属近似种（缨口鳅类、多鳞白甲鱼、细鳞裂腹鱼）也都逐条注明。
- 视频参考：6 段 Wikimedia Commons 开放许可片段用于核对游姿和捕食节奏（列在图鉴页尾）。其余条目没有同时满足物种对应与开放许可的视频，按照片与近缘类群的动作规律设计。

![赛博图鉴](screenshots/atlas.png)

## 主缸操作

| 操作 | 效果 |
| --- | --- |
| 轻触一次 | 只生成 **1 粒**鱼食；周围鱼靠近，第一尾嘴巴碰到鱼食的鱼触发捕食并显示名字 |
| 长按约 0.38 秒 | 进入连续投喂，约每 0.44 秒落一粒 |
| 长按后滑动 | 鱼食光点跟随手指，鱼群追随并围成鱼环；松手结束 |
| 右上角「投喂」 / 空格 | 投下一粒鱼食 |
| 右上角「图鉴」 | 打开 36 种溪流生物赛博图鉴 |
| 设置按钮 / `S` · `Esc` | 打开设置 · 关闭设置 |
| 设置 → 互动 → WebGL 摄影 | 在 WebGL 摄影与手绘渲染之间切换；不支持 WebGL2 时自动回退 |

其他：时钟、日期、农历、自动昼夜、程序化环境音（默认关闭）、屏幕常亮、PWA 离线安装、安全区与响应式布局。主缸鱼的移动 AI、鱼群、投喂与引鱼逻辑未改。

## 立即在线体验

- **主缸**：<https://christopher0203.github.io/tidewater-aquarium/>
- **赛博图鉴**：<https://christopher0203.github.io/tidewater-aquarium/atlas.html>
- **源码**：<https://github.com/Christopher0203/tidewater-aquarium>
- **最新 Release**：<https://github.com/Christopher0203/tidewater-aquarium/releases/tag/v5.0.0>

本地预览：

```bash
cd tidewater
python3 -m http.server 8765
```

打开 <http://localhost:8765> 或 <http://localhost:8765/atlas.html>。主屏幕安装、离线缓存与屏幕常亮需要 `http://localhost` 或 HTTPS。

## 装到 iPhone，放在 MagSafe 充电支架上

1. 用 iPhone **Safari** 打开主缸地址并添加到主屏幕；横放手机。
2. 设置里打开「屏幕常亮」（需要 HTTPS 与 Safari 16.4+）。
3. 右上角「图鉴」会以同一个 PWA 页面打开图鉴；「← 回到鱼缸」返回。
4. 可选：充电器连接时用快捷指令打开 App；环境音需要一次点击解锁。

**iOS StandBy 不支持第三方网页作为可触摸背景**，所以这是全屏 PWA 鱼缸 + 时钟，而不是替换 StandBy 小组件。

## 文件结构

```text
tidewater/
├── index.html                 # 主缸（v5）
├── atlas.html                 # 赛博图鉴
├── atlas.css / styles.css      # 图鉴与主缸样式
├── manifest.webmanifest       # PWA 元数据（v5.0.0）
├── sw.js                      # 离线缓存 tidewater-v5.0.0
├── VERSION                    # 5.0.0
├── CHANGELOG.md
├── CREDITS.md                 # 贴图、视频与主缸背景的来源/授权
├── README.md
├── js/
│   ├── species.js             # 旧主缸手绘美术（现为 fallback）
│   ├── atlas-data.js          # 36 条图鉴数据（含 mouth / mouthAngle / 信用元数据）
│   ├── photo-fish.js          # v5 主缸照片贴图鱼的绘制
│   ├── photo.js               # WebGL2 摄影后处理
│   ├── aquarium.js            # 主缸场景/鱼群 AI/触摸状态机
│   ├── audio.js               # 程序化溪流环境音
│   ├── main.js                # 主缸时钟、设置、输入
│   └── atlas.js               # 36 条游姿/捕食动素与图鉴 UI
├── assets/
│   ├── background/stream-tank.jpg  # 2021 IAPLC Time（CC BY-SA 3.0）裁切版
│   └── atlas/                 # 01.png … 36.png（640×320 RGBA）+ catalog.json
├── icons/
└── screenshots/
```

## 版本规则与验证

- 版本号：`5.0.0`（写实溪流）→ `4.0.0`（赛博图鉴）→ `3.0.0`（WebGL 摄影）→ `2.0.0`（山溪溪流缸）→ `1.0.0`（海水初版）。每次更新同步 `VERSION`、manifest、SW 缓存名、界面版本号、README、CHANGELOG，推送 `main`，打标签并创建 GitHub Release。
- **已验证（无头 Chromium，844×390 @2x）**：
  - 主缸背景加载（`photoBackdropReady`）、5 张主缸鱼照片贴图加载（`PhotoFish.ready()`）且 16 条鱼仍在；
  - 轻触生成 1 粒鱼食并触发捕食；长按 650ms 进入 lure、滑动后松手正常结束；
  - 图鉴 36 张图、筛选/搜索、自动演示与单卡捕食→回游通过；
  - 主缸 WebGL 摄影默认开启，背景 + 照片鱼 + 16 鱼同时运行约 64.5fps（本机无头 Chromium 硬件加速路径）；
  - v5 离线缓存包含背景图、`photo-fish.js`、图鉴页与 36 张 PNG；断网后主缸与图鉴都能加载；
  - 主缸按钮与时钟不重叠（8 个横竖屏尺寸），设置面板开合正常。
- **尚未验证**：真实 iPhone / Safari 的屏幕常亮、音频解锁、软着色器、长屏布局；图鉴在 1440 宽为 4 列、390 宽为 1 列。

## 已知边界

- v5 仍是「照片贴图 + Canvas 2D 切片动素 + WebGL 摄影后处理」，不是全 3D 或逐帧动画。
- 主缸背景来自一张真实的 IAPLC 水草造景缸照片，照片自身包含少量静态小鱼、岩石与水草；这些属于照片内容，不会游动。主缸自己的 16 条鱼是照片贴图并会游动。
- 背景派生图按 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 使用；原作者与出处见 [CREDITS.md](CREDITS.md)。
- 3 个图鉴条目使用了同属/同类参考；19/20 为科学插画、22 为博物馆标本、35 为野外个体照。少数素材为 CC BY-NC。
- 视频只找到 6 段可直接使用的 Commons 开放许可片段；并非所有 36 种都有对应视频。
- 图鉴与主缸分开：主缸是 5 种 16 条；图鉴是 36 个条目的演员表。
- 背景图片加载失败或未就绪时会自动回退到 v4 的完整程序化溪流场景。

---

TIDEWATER · 山溪之间，让时间慢下来。
