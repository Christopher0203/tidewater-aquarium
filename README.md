# 潮汐水族箱 · TIDEWATER

**当前版本：v4.0.0「赛博图鉴篇」 · 2026-12-21**  
[版本记录 CHANGELOG](CHANGELOG.md) · [素材来源与授权 CREDITS](CREDITS.md) · [在线体验](https://christopher0203.github.io/tidewater-aquarium/) · [GitHub 仓库](https://github.com/Christopher0203/tidewater-aquarium)

一座可以互动的**山溪溪流缸**，加上一本 **36 种溪流生物的赛博图鉴**。主缸延续 v3 的 WebGL 摄影渲染、俯冲捕食与长按引鱼；图鉴则为每一种鱼/虾准备了自己的透明贴图、游姿和捕食动素。

**图鉴直达：** <https://christopher0203.github.io/tidewater-aquarium/atlas.html>

![赛博图鉴 v4.0.0](screenshots/atlas.png)

## v4.0.0「赛博图鉴篇」更新

- **新增 [赛博图鉴页](atlas.html)**：36 个条目（34 种鱼 + 2 种虾），可按「入门首选 / 中阶经典 / 进阶挑战 / 国家一级 / 国家二级 / CITES」筛选，支持搜索，并可一键开启「自动演示」。
- **36 张透明贴图**：照片来自 Wikimedia Commons 与 iNaturalist 的公开授权素材；全部去背、校正朝向、裁切并统一为 640×320 RGBA。部分物种没有开放照片，使用同属近似种、科学插画或博物馆标本，卡片与 [CREDITS.md](CREDITS.md) 会注明。
- **36 套游泳动作**：每种的摆尾频率、波幅、波长、重心、倾斜和体高权重独立配置。例如虾虎会停栖弹跳、吸鳅贴石滑行、鳗鲡全身长波摆渡、鲟类只靠尾柄推进、龙鱼慢摆长鳍。
- **36 套捕食动作**：分为中层截食、水面点咬、伏击突刺、贴石刮食、底层吸食、抱食清理、洞穴探食、水面吞咽八种捕食类型；每条鱼还有自己的口型、张口幅度、突进距离、倾斜角与食物种类（水蚤、摇蚊、丝藻、小虾、小鱼……）。
- **主缸入口**：右上角新增「图鉴」按钮；[v3 的 WebGL 摄影渲染](https://christopher0203.github.io/tidewater-aquarium/) 与 5 种 16 条主缸鱼保持原样。
- **版本标识升级为 `v4.0.0`**；Service Worker 缓存名改为 `tidewater-v4.0.0`，并把图鉴页面、样式、数据和 36 张贴图全部加入离线缓存。

![图鉴中的捕食动素](screenshots/atlas-action.png)

## 赛博图鉴里有什么

| 分组 | 条目 | 数量 |
| --- | --- | ---: |
| 入门首选 | 白云金丝、斑马鱼、高体鳑鲏、黑尾大勾、黑壳虾（蓝型） | 5 |
| 中阶经典 | 宽鳍鱲、光唇鱼（溪石斑）、溪吻虾虎、红鼻剪刀、宝莲灯、小精灵鱼、黑线飞狐、大和藻虾 | 8 |
| 进阶挑战 | 马口鱼、网纹吸鳅、缨口鳅类、枝牙虾虎 | 4 |
| 国家一级 · 镇缸巨兽 | 中华鲟、长江鲟、川陕哲罗鲑、扁吻鱼（新疆大头鱼）、白鲟 | 5 |
| 国家二级 · 溪流精灵 | 胭脂鱼、秦岭细鳞鲑、花鳗鲡、多鳞白甲鱼、岩原鲤、稀有鮈鲫、长薄鳅、金线鲃、细鳞裂腹鱼、鲈鲤（另唐鱼即白云金丝列在入门） | 10 |
| CITES 巨物 | 亚洲龙鱼、巨骨舌鱼、湄公河巨鲶、欧洲鳇 | 4 |

保护等级只作为图鉴徽章，不是准入条件。白鲟是 2022 年已宣布灭绝的赛博彩蛋。金线鲃采用无眼洞穴种 *Sinocyclocheilus anophthalmus* 的形态参考。

### 每条鱼的动作怎么设计

- 卡片上直接标出「游姿」与「捕食」名称及食物类型；点「捕食」会播放一次该物种的专属动素，结束后回到游姿。点「游姿」可随时切回。
- 「自动演示」会让当前可见的卡片轮流做捕食动作（默认关闭）。
- 动素参数在 `js/atlas.js` 中：
  - `SWIM`：14 种游姿原型（`school`、`dart`、`cruise`、`perch`、`hill`、`loach`、`shrimp`、`sturgeon`、`arowana`、`ambush`、`catfish`、`armored`、`cave`、`long`）；参数包括 `freq`、`amp`、`k`、`envPow`、`tailOnly`、`lane`、`hop`。
  - `FEED`：8 种捕食原型（`mid-snap`、`surface-snap`、`ambush`、`graze`、`bottom-suck`、`scavenge`、`cave-taste`、`surface-gulp`）；参数包括口型、张口幅度、突进距离、倾斜角、猎物偏移和食物类型。
  - 每个条目还在 `js/atlas-data.js` 中记录自己的 `swimLabel`、`swimNote`、`feedLabel`、`prey`、`preyKind`、`mouthY` 与强调色。
- 贴图渲染使用 30 条切片做行进波；以「脑内波形 env → 尾柄幅度 → 口型覆盖 → 突进 → 猎物与颗粒」的顺序合成。捕食时会先静止/预备、再位移与张口，接着触发气泡、环纹和食物消失。

### 参考与版权

- 每张图的作者、授权、原始页面与「同属参考」备注都写在各卡片页脚与 [CREDITS.md](CREDITS.md) 中。
- 视频只用于核对游姿与捕食节奏（6 段 Wikimedia Commons 开放视频，列在图鉴页尾）；没有可用的对应视频时，依照照片的鳍位、口型与同科/同属近缘类群的动作规律设计。
- 图鉴里的图片多为 CC BY / CC BY-SA / CC0 / 公有领域；少数为 CC BY-NC。原始作者保留权利，贴图以相同许可用于这个非商业项目。

## 主缸：v3 的 WebGL 摄影渲染与触摸互动（保留）

![主缸 · 光影篇](screenshots/hero-day.png)

- **场景**：山溪溪流缸——卵石与砾石溪床、落叶枯枝、沉木、水兰、椒草、水榕和莫斯。
- **鱼**：宽鳍鱲 2、马口鱼 1、高体鳑鲏 3、白云金丝 8、溪吻虾虎 2，共 **5 种 16 条**。鱼体由 18–28 条切片实时弯成行进波。
- **WebGL 摄影渲染**（默认开启）：浅景深、高光泛光、水下微折射、镜头畸变、边缘色散、ACES 曲线、青绿/琥珀调色、暗角与实时颗粒。设置 → 互动 →「WebGL 摄影」可随时切回手绘；不支持 WebGL2 时自动回退。

| 操作 | 效果 |
| --- | --- |
| 轻触一次 | 只生成 **1 粒**鱼食；周围鱼靠近，第一尾嘴巴碰到鱼食的鱼触发捕食并显示名字 |
| 长按约 0.38 秒 | 进入连续投喂，约每 0.44 秒落一粒 |
| 长按后滑动 | 鱼食光点跟随手指，鱼群追随并围成鱼环；松手结束 |
| 右上角「投喂」 / 空格 | 投下一粒鱼食 |
| 右上角「图鉴」 | 打开 36 种溪流生物赛博图鉴 |
| 设置按钮 / `S` · `Esc` | 打开设置 · 关闭设置 |

其他：时钟、日期、农历、自动昼夜、环境音（默认关闭，程序化合成）、屏幕常亮、PWA 离线安装、安全区与响应式布局。

## 立即在线体验

- **主缸**：<https://christopher0203.github.io/tidewater-aquarium/>
- **赛博图鉴**：<https://christopher0203.github.io/tidewater-aquarium/atlas.html>
- **源码**：<https://github.com/Christopher0203/tidewater-aquarium>
- **最新 Release**：<https://github.com/Christopher0203/tidewater-aquarium/releases/tag/v4.0.0>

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
├── index.html                 # 主缸
├── atlas.html                 # v4 赛博图鉴
├── atlas.css                  # 图鉴样式
├── styles.css                 # 主缸 UI、响应式、安全区、WebGL 图层
├── manifest.webmanifest       # PWA 元数据（v4.0.0）
├── sw.js                      # 离线缓存 tidewater-v4.0.0（含 36 张贴图）
├── VERSION                    # 4.0.0
├── CHANGELOG.md               # 版本记录
├── CREDITS.md                 # 贴图与视频来源/授权
├── README.md
├── js/
│   ├── species.js             # 主缸 5 种鱼的绘制与切片波动
│   ├── photo.js               # v3 WebGL2 摄影后处理
│   ├── aquarium.js            # 主缸场景/鱼群 AI/触摸状态机
│   ├── audio.js               # 程序化溪流环境音
│   ├── main.js                # 主缸时钟、设置、输入
│   ├── atlas-data.js          # 36 条图鉴数据 + 信用元数据
│   └── atlas.js               # 36 条游姿/捕食动素与图鉴 UI
├── assets/atlas/              # 01.png … 36.png（640×320 RGBA）+ catalog.json
├── icons/
└── screenshots/
```

## 版本规则与验证

- 版本号：`4.0.0`（图鉴）→ `3.0.0`（WebGL 摄影）→ `2.0.0`（山溪溪流缸）→ `1.0.0`（海水初版）。每次更新同步 `VERSION`、manifest、SW 缓存名、界面版本号、README、CHANGELOG，推送 `main`，打标签并创建 GitHub Release。
- **已验证（无头 Chromium）**：
  - 图鉴 36 张图加载、36 张卡片、36 条 credit；
  - 筛选（国家一级 5）、搜索（「金线」1 条）、自动演示与单卡「捕食」→ 结束回游都通过；
  - 画布 640×320，非空 alpha 像素约 47k；主缸 844×390 的图鉴按钮不与时钟重叠，8 个横竖屏尺寸无横向溢出，设置面板开合正常；
  - v4 离线缓存包含图鉴与 36 张 PNG；主缸 WebGL、5 种 16 鱼、触摸互动保留。
- **尚未验证**：真实 iPhone / Safari 屏幕常亮、音频解锁与长屏布局；图鉴当前在 1440 宽为 4 列、390 宽为 1 列。

## 已知边界

- v4 是「照片贴图 + Canvas 2D 切片动素」，不是全 3D 或逐帧手绘动画；贴图来自真实照片，动素为参数化程序合成。
- 3 个条目使用了同属/同类参考（`Vanmanenia sp.`、白甲鱼属近似种、`Schizothorax richardsonii`）；19/20 为科学插画、22 为博物馆标本、35 为野外个体照。其余 30+ 为真实生态/水族照片。
- 视频只找到 6 段可直接使用的 Commons 开放许可片段，用于游姿与捕食节奏；并非所有 36 种都有对应视频。
- 图鉴与主缸分开：主缸仍是 5 种 16 条鱼；图鉴是 36 个条目的演员表，不是把它们全部塞进一个 844×390 的画面。
- 少数素材为 CC BY-NC；本非商业项目按许可使用，详见 [CREDITS.md](CREDITS.md)。

---

TIDEWATER · 山溪之间，让时间慢下来。
