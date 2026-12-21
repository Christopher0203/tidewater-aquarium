# 游速数据 · v7.0.0

图鉴和主缸的游速用 **BL/s（体长/秒，body lengths per second）** 表示：数字越大，同样体长下移动越快。

- **巡游（cruise）**：非进食时的日常匀速游动，按各物种的参考游速设定；主缸与图鉴共用。动画在统一时间尺度下展示，方便看清细节。
- **捕食（burst）**：捕食时的冲刺参考，取自文献实测的 Ucrit（临界游泳速度）/ burst speed，或同科、同体型、同生态位的实测范围。图鉴中的突进距离与主缸中的瞬时加速都按这个值分级。
- 36 个条目的巡游和捕食数值都互不相同；`cruise` 是界面游动速度，`burst` 是冲刺能力量级，两者不是一次实验里的同一种测量。

**数据性质：** 有直接实测锚点的物种在“依据”列注明 Ucrit / burst；没有该物种直接测量数据的，采用同科/同体型/同生态位参考区间，属于**参考估算**，不是新实验。不同温度、体长和测量方法会改变 Ucrit，因此这里用于相对排序和动画节奏，不应当作该物种的唯一测量值。

| # | 物种 | 学名 | 巡游 BL/s | 捕食 BL/s | 依据 |
| ---: | --- | --- | ---: | ---: | --- |
| 01 | 白云金丝 | Tanichthys albonubes | 1.12 | 12.00 | 实测 Ucrit 10.5–13.9 |
| 02 | 斑马鱼 | Danio rerio | 1.48 | 18.00 | 实测 Ucrit 18.0 |
| 03 | 高体鳑鲏 | Rhodeus ocellatus | 0.72 | 8.00 | 同科/同体型参考 |
| 04 | 黑尾大勾 | Hyphessobrycon megalopterus | 0.64 | 7.30 | 同科/同体型参考 |
| 05 | 黑壳虾 · 蓝型 | Neocaridina davidi | 0.10 | 4.00 | 虾类尾扇弹逃参考 |
| 06 | 宽鳍鱲 | Zacco platypus | 1.04 | 27.00 | 实测 burst 27 |
| 07 | 光唇鱼 · 溪石斑 | Acrossocheilus paradoxus | 0.76 | 8.70 | 同科/同体型参考 |
| 08 | 溪吻虾虎 | Rhinogobius duospilus | 0.34 | 5.60 | 虾虎科参考 |
| 09 | 红鼻剪刀 | Petitella bleheri | 0.86 | 8.40 | 同科/同体型参考 |
| 10 | 宝莲灯 | Paracheirodon axelrodi | 0.61 | 6.60 | 同科/同体型参考 |
| 11 | 小精灵鱼 | Otocinclus vittatus | 0.24 | 4.20 | 甲鲶科参考 |
| 12 | 黑线飞狐 | Crossocheilus oblongus | 0.81 | 7.80 | 同科/同体型参考 |
| 13 | 大和藻虾 | Caridina multidentata | 0.08 | 3.20 | 虾类尾扇弹逃参考 |
| 14 | 马口鱼 | Opsariichthys bidens | 1.18 | 9.60 | 实测 Ucrit 6.57–12.65 |
| 15 | 网纹吸鳅 | Sewellia lineolata | 0.18 | 3.80 | 平鳍鳅参考 |
| 16 | 缨口鳅类 | Vanmanenia pingchowensis | 0.21 | 3.50 | 平鳍鳅参考 |
| 17 | 枝牙虾虎 | Stiphodon atropurpureus | 0.31 | 5.00 | 虾虎科参考 |
| 18 | 中华鲟 | Acipenser sinensis | 0.45 | 4.32 | 实测幼鲟 Ucrit 4.32 |
| 19 | 长江鲟 | Acipenser dabryanus | 0.39 | 3.90 | 鲟科参考 |
| 20 | 川陕哲罗鲑 | Hucho bleekeri | 0.92 | 15.00 | 鲑科参考 |
| 21 | 扁吻鱼 · 新疆大头鱼 | Aspiorhynchus laticeps | 0.56 | 6.50 | 同科/同体型参考 |
| 22 | 白鲟 | Psephurus gladius | 0.29 | 2.80 | 匙吻鲟科参考 |
| 23 | 胭脂鱼 | Myxocyprinus asiaticus | 0.42 | 4.80 | 亚口鱼科参考 |
| 24 | 秦岭细鳞鲑 | Brachymystax lenok tsinlingensis | 0.82 | 11.00 | 鲑科参考 |
| 25 | 花鳗鲡 | Anguilla marmorata | 0.28 | 4.10 | 鳗鲡科参考 |
| 26 | 多鳞白甲鱼 | Onychostoma macrolepis | 0.66 | 7.00 | 同科/同体型参考 |
| 27 | 岩原鲤 | Procypris rabaudi | 0.51 | 5.20 | 同科/同体型参考 |
| 28 | 稀有鮈鲫 | Gobiocypris rarus | 0.96 | 13.50 | 实测 Ucrit≈0.6 m/s |
| 29 | 长薄鳅 | Leptobotia elongata | 0.58 | 5.80 | 实测 Ucrit 121.65 cm/s |
| 30 | 金线鲃 | Sinocyclocheilus anophthalmus | 0.16 | 2.20 | 洞穴鱼参考 |
| 31 | 细鳞裂腹鱼 | Schizothorax lissolabiatus | 0.54 | 6.00 | 裂腹鱼参考 |
| 32 | 鲈鲤 | Percocypris pingi | 0.79 | 8.80 | 同科/同体型参考 |
| 33 | 亚洲龙鱼 | Scleropages formosus | 0.52 | 7.20 | 骨舌鱼参考 |
| 34 | 巨骨舌鱼 | Arapaima gigas | 0.48 | 10.20 | 巨骨舌鱼参考 |
| 35 | 湄公河巨鲶 | Pangasianodon gigas | 0.38 | 4.50 | 鲶科参考 |
| 36 | 欧洲鳇 | Huso huso | 0.43 | 3.60 | 鲟科参考 |

## 主要实测锚点

- **斑马鱼**：Ucrit 18.0 BL/s，Uopt 13.0 BL/s（Palstra et al. 2010, *PLOS ONE* 5:e14483） — <https://doi.org/10.1371/journal.pone.0014483>
- **白云金丝（唐鱼）**：体长 24±1 mm 时 Ucrit 绝对值 251.98–333.78 mm/s，约 10.5–13.9 BL/s（2014, 《动物学杂志》49(6)） — <https://doi.org/10.13859/j.cjz.201406018>
- **马口鱼**：Ucrit 6.57–12.65 BL/s（金志军等 2017, 《生态学杂志》36(9):2678） — <https://www.cje.net.cn/cn/y2017/v36/i9/2678>
- **宽鳍鱲**：野外 stamina tunnel 测得平均 burst speed 约 27 BL/s — <https://www.jstage.jst.go.jp/article/prohe1990/51/0/51_0_1285/_article/-char/en>
- **中华鲟幼鱼**：对照组 Ucrit 4.32±0.30 BL/s（2017, *North American Journal of Fisheries Management*） — <https://doi.org/10.1080/00028487.2017.1362469>
- **稀有鮈鲫**：Ucrit 约 0.6 m/s（成鱼体长约 4–4.5 cm；本文取约 13.5 BL/s）— <https://search.library.wisc.edu/article/cdi_proquest_miscellaneous_3118837401/staff>
- **长薄鳅**：幼鱼 Ucrit 121.65±3.19 cm/s（2023, 《中国水产科学》“禁食对8种幼鱼游泳运动能力的影响”） — <https://coaa.istic.ac.cn/openjournal/periodicalArticle/0120240307594360>
- **秦岭细鳞鲑（细鳞鲑）**：温度和流速对幼鱼游泳能力的影响（2015, 《海洋与湖沼》） — <http://qdhys.cnjournals.com/html/hyyhz/2015/4/20150408.htm>
- **背景方法**：FishBase 的 Swimming/Speed 表把速度按 sustained / burst / other 记录；体型与分类是 Ucrit 的重要预测因子（Cano-Barbacil et al. 2020, *Scientific Reports*） — <https://doi.org/10.1038/s41598-020-75974-x>

## 实现

- `assets/atlas/catalog.json` 与 `js/atlas-data.js` 的每条 `speed: { cruise, burst, basis }` 是唯一数据源。
- 图鉴：日常左右缓游的速度/幅度由 `cruise` 分级；点「捕食」后，突进窗口从 feed 时间的 19–49% 收紧到 20–38%，距离按 `sqrt(burst)` 放大（0.65–1.55×），然后回位。
- 主缸：`spec.cruiseBLs` 控制日常巡游；`spec.burstBLs` 控制捕食时的冲刺倍率。主缸与图鉴共用上表同一组 5 种主缸鱼数据。
