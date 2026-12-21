# 潮汐水族箱 · TIDEWATER

**当前版本：v6.0.0「清溪游速篇」 · 2026-12-21**  
[版本记录 CHANGELOG](CHANGELOG.md) · [素材来源与授权 CREDITS](CREDITS.md) · [游速数据 SPEEDS](SPEEDS.md) · [在线体验](https://christopher0203.github.io/tidewater-aquarium/) · [GitHub 仓库](https://github.com/Christopher0203/tidewater-aquarium)

一座可以互动的**写实山溪溪流缸**，加上一本 **36 种溪流生物的赛博图鉴**。主缸用干净的 Iwagumi 石景摄影做背景，鱼是照片贴图；36 个图鉴条目现在都有自己的 **巡游 BL/s** 与 **捕食冲刺 BL/s**。

![主缸 · v6 清溪游速篇](screenshots/hero-day.png)

**赛博图鉴直达：** <https://christopher0203.github.io/tidewater-aquarium/atlas.html>

## v6.0.0「清溪游速篇」更新

### 1. 更干净的写实背景

- 背景换成 Wikimedia Commons 的 [Iwagumi Scape.jpg](https://commons.wikimedia.org/wiki/File:Iwagumi_Scape.jpg)，作者 **Moritz Holzinger**，**CC BY-SA 3.0**（同时以 GFDL 等多重许可发布）。
- 取原图上部 1452×671 的留白水体与岩组区域，放大输出为 2560×1183。新背景硬景/植物更少，且**没有自带的小鱼群**；上一版 IAPLC 摄影里的大量水草和静态小鱼不再遮挡主缸鱼。
- 运行时继续叠加暗角与 WebGL 摄影光影；启动画面的署名链接、[CREDITS.md](CREDITS.md) 的「主缸背景」章节同步更新。
- 背景图片加载失败时回退到 v4 的完整手绘溪流场景。

### 2. 逐鱼游速：缓慢巡游 → 捕食冲刺

- 36 个条目都新增了 `speed: { cruise, burst, basis }`，单位 **BL/s（体长/秒）**。
- **36 个巡游值互不相同，36 个捕食值也互不相同**；图鉴卡片直接显示「游速 巡游 … · 捕食 … BL/s」，tooltip 里附数据依据，页脚链接到 [SPEEDS.md](SPEEDS.md)。
- **图鉴**：非进食时的左右缓游由 `cruise` 分级，摆动频率与幅度都随速度变化；点「捕食」后，突进窗口从 feed 时间的 20–49% 收紧到 **20–38%**，突进距离按 `sqrt(burst)` 放大（0.65–1.55×），碰到舞台右缘自动限幅，然后滑回游位。
- **主缸**：5 种鱼新增 `spec.cruiseBLs` / `spec.burstBLs` 并读取上表同一组数据。平时巡游速度 = `cruiseBLs × 体长`；捕食时目标速度提高到 `burst factor`（1.55–3.3× 基础巡游），冲完自然减速回巡游。无测速数据的旧 `spec.speed` 保留为 fallback。
- 实测锚点包括：斑马鱼 Ucrit 18.0 BL/s、白云金丝 10.5–13.9、马口鱼 Ucrit 6.57–12.65、宽鳍鱲 burst 27、中华鲟幼鱼 Ucrit 4.32、稀有鮈鲫约 0.6 m/s、长薄鳅 Ucrit 121.65 cm/s。**没有该物种直接测量数据的，采用同科/同体型/同生态位参考，SPEEDS.md 中明确标为「参考估算」**，不是新实验数据。
- **版本升级为 `v6.0.0`**：Service Worker 缓存改为 `tidewater-v6.0.0`，`SPEEDS.md` 加入离线缓存。

![图鉴中的捕食口型与速度读数](screenshots/atlas-action.png)

## 保留的 v5 特性

- 主缸的 5 种 16 条鱼（白云金丝、高体鳑鲏、宽鳍鱲、溪吻虾虎、马口鱼）使用图鉴的照片贴图（01 / 03 / 06 / 08 / 14），保留鱼群 AI、轻触投喂、长按引鱼、28 条切片行进波与 WebGL 后处理。
- 36 个图鉴条目、每条的透明贴图、14 种游姿原型、8 种捕食原型、筛选/搜索/单卡切换与自动演示都保留。
- 口部已逐条重定位到真实嘴点（`mouth`、`mouthAngle`）；口型是唇形渐变、唇线与湿光，而不是黑色椭圆。

| 分组 | 条目 | 数量 |
| --- | --- | ---: |
| 入门首选 | 白云金丝、斑马鱼、高体鳑鲏、黑尾大勾、黑壳虾（蓝型） | 5 |
| 中阶经典 | 宽鳍鱲、光唇鱼（溪石斑）、溪吻虾虎、红鼻剪刀、宝莲灯、小精灵鱼、黑线飞狐、大和藻虾 | 8 |
| 进阶挑战 | 马口鱼、网纹吸鳅、缨口鳅类、枝牙虾虎 | 4 |
| 国家一级 · 镇缸巨兽 | 中华鲟、长江鲟、川陕哲罗鲑、扁吻鱼（新疆大头鱼）、白鲟 | 5 |
| 国家二级 · 溪流精灵 | 胭脂鱼、秦岭细鳞鲑、花鳗鲡、多鳞白甲鱼、岩原鲤、稀有鮈鲫、长薄鳅、金线鲃、细鳞裂腹鱼、鲈鲤（另唐鱼即白云金丝列在入门） | 10 |
| CITES 巨物 | 亚洲龙鱼、巨骨舌鱼、湄公河巨鲶、欧洲鳇 | 4 |

保护等级只作为图鉴徽章；白鲟是 2022 年已宣布灭绝的赛博彩蛋。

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

其他：时钟、日期、农历、自动昼夜、程序化环境音（默认关闭）、屏幕常亮、PWA 离线安装、安全区与响应式布局。

## 立即在线体验

- **主缸**：<https://christopher0203.github.io/tidewater-aquarium/>
- **赛博图鉴**：<https://christopher0203.github.io/tidewater-aquarium/atlas.html>
- **源码**：<https://github.com/Christopher0203/tidewater-aquarium>
- **最新 Release**：<https://github.com/Christopher0203/tidewater-aquarium/releases/tag/v6.0.0>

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
├── index.html                 # 主缸（v6）
├── atlas.html                 # 赛博图鉴
├── atlas.css / styles.css      # 图鉴与主缸样式
├── manifest.webmanifest       # PWA 元数据（v6.0.0）
├── sw.js                      # 离线缓存 tidewater-v6.0.0
├── VERSION                    # 6.0.0
├── CHANGELOG.md
├── CREDITS.md                 # 贴图、视频与主缸背景的来源/授权
├── SPEEDS.md                  # 36 条游速数据、实测锚点与参考估算说明
├── README.md
├── js/
│   ├── species.js             # 主缸 5 种鱼的 AI 数据（cruiseBLs / burstBLs）
│   ├── atlas-data.js          # 36 条图鉴数据（mouth / mouthAngle / speed）
│   ├── photo-fish.js          # v5 主缸照片贴图鱼的绘制
│   ├── photo.js               # WebGL2 摄影后处理
│   ├── aquarium.js            # 主缸速度、鱼群 AI、触摸状态机
│   ├── audio.js               # 程序化溪流环境音
│   ├── main.js                # 主缸时钟、设置、输入
│   └── atlas.js               # 游速动效、捕食动素与图鉴 UI
├── assets/
│   ├── background/stream-tank.jpg  # Iwagumi Scape（CC BY-SA 3.0）裁切版
│   └── atlas/                 # 01.png … 36.png（640×320 RGBA）+ catalog.json
├── icons/
└── screenshots/
```

## 验证记录

- **v6（无头 Chromium，844×390 @2x）**
  - 36 个 `cruise` 键 = 36，36 个 `burst` 键 = 36，全部不重复；36 张卡片都有速度读数。
  - 全 36 条触发捕食：0 条锚点缺失、0 个页面错误；新的 `lungeFor` 限幅后最大突进不越过 640px 舞台右缘。
  - 主缸 5 个种的 `cruiseBLs / burstBLs` 互不相同；轻触生成 1 粒鱼食并触发捕食；长按 650ms 进入引鱼，滑动后松手释放正常。
  - 捕食时实测（无头抽样）最大瞬时速度 / 基础巡游约 **3.2×**（宽鳍鱲）；捕食结束后回落到巡游。
  - 新背景 2560×1183 加载，照片贴图鱼 16 条保留；无横向溢出、设置面板开合正常。
  - 离线缓存 60 项，包含 `SPEEDS.md`；断网后主缸与图鉴都可加载。
- **v5**：照片贴图主缸、IAPLC 摄影背景、36 个嘴点重定位、捕食口型与离线/线上回归。
- **v4**：图鉴 36 张图加载、筛选/搜索、自动演示、单卡「捕食」→ 回游。
- **尚未验证**：真实 iPhone / Safari 的屏幕常亮、音频解锁、软着色器与长屏布局。

## 已知边界

- v6 的捕食速度是「巡航 → 冲刺 → 回游」的分级演示，不是对每个物种的 1:1 物理模拟；图鉴卡片的日常左右缓游是在 640px 舞台内的慢放表达，实际 BL/s 数值由 [SPEEDS.md](SPEEDS.md) 给出。
- 实测锚点只有一部分物种（斑马鱼、白云金丝、马口鱼、宽鳍鱲、中华鲟、稀有鮈鲫、长薄鳅等）；其余为同科/同体型/同生态位的**参考估算**，不应视为该物种的唯一测量值。
- v6 仍是「照片贴图 + Canvas 2D 切片动素 + WebGL 摄影后处理」，不是 3D；主缸是 5 种 16 条，图鉴是 36 个条目的演员表。
- 主缸背景是真实的 Iwagumi 造景摄影（无静态鱼），派生背景按 CC BY-SA 3.0 使用；作者与出处见 [CREDITS.md](CREDITS.md)。
- 3 个图鉴条目使用同属/同类参考；19/20 为科学插画、22 为博物馆标本、35 为野外个体照。少数素材为 CC BY-NC，本非商业项目按许可使用。
- 视频参考仍为 6 段 Wikimedia Commons 开放许可片段，并非所有 36 种都有对应视频。

---

TIDEWATER · 山溪之间，让时间慢下来。
