# 把一生拼成岛

![原创封面插画](media/cover.jpg)

## 关于游戏

每三年选一张牌，把 24 段经历拼成一座岛。

18 岁回岛。把「学木工」和「学航海」拼在一起，就有了造船厂。把「学航海」换成「组乐队」，开的是制琴坊。90 岁看结局。

第一张牌决定谁给你写信。阿潮、纪夏、小满各有四封信，回信会改变后面的故事。

全局共 4 章，有 16 张经历牌、16 种组合、9 个心愿和 16 种结局。

- **如果当时**　从 18、36、54 或 72 岁重选。牌序不变，原来的岛留在相册里。
- **每日同岛**　每天大家拿到的牌一样。可在神游提交分数，当天取最高。
- **观景**　拖动转向，双指或滚轮缩放。隐藏界面后，轻点画面恢复。

[横版实机短片](media/trailer.mp4) · [竖版实机短片](media/portrait.mp4) · [开发与平台验收记录](docs/platform.md)

| 夏日选牌 · 实机截图 | 夕阳观景 · 实机截图 |
| --- | --- |
| ![挑选相邻搭档](media/01.jpg) | ![观景模式](media/05.jpg) |
| ![秋日制琴坊](media/04.jpg) | ![冬季相册回放](media/07.jpg) |

## 操作说明

1. 点「开始人生」，选一个心愿。每章 6 步，可换牌 2 次。完成心愿得 100 分，下章起有加成。
2. 点牌再点亮格，或直接拖放。数字是属性收益，金星表示能拼出新建筑。点「图鉴」查搭档。
3. 放牌 +2，符合牌面条件再 +2。相邻只算共边。每张同色邻牌 +1，搭档各 +2。同一组合每步只算一次。
4. 每章中途回一次信，奖励也计入心愿。点建筑看故事，点「年表」查回信。回信和跨章后不能撤回上一步。
5. 24 步后结算。属性每点 10 分，组合每种 40 分，另加心愿分。2940 分得五星。相册里可拖动时间轴回看小岛，点「如果当时…」重选。

电脑支持数字键 1、2、3 选牌，方向键选格，Enter 放下，Q / E 转岛，Esc 返回。小屏优先竖握，横屏时手牌在右侧。

## 本地运行

推荐 Node.js 24 和 npm。仓库已包含运行素材，普通构建不依赖绘图、音乐生成或平台授权。

```sh
npm ci
npm test
npm run build
```

双击生成的 `release/把一生拼成岛.html` 即可离线游玩。该版本把素材和代码内嵌在单个文件中，使用浏览器的本机存储。更换浏览器、文件位置或清除站点数据可能导致记录不可见。神游版本独立使用平台云存档。两者不互传数据。

```sh
npm run balance
npm run smoke
```

平衡脚本会用随机、追分、心愿优先及四种单项专精策略各模拟 256 局。触控回归在新浏览器上下文里运行离线文件，覆盖 390×844 的 WebGL 版与 320×568 的平面兼容版。录制与触控回归需要本机 Chrome 或 Chromium，找不到时设置环境变量 `CHROME_PATH` 指向可执行文件。

## 神游预览与草稿

本工程对应游戏 `1021868`，活动为 [人生不设限](https://sy.163.com/cms/1345304/yurezhousai3.html)。平台包为 `dist/`，竖屏、免费。维护原项目时使用有权限的开发者账号，新建自己的作品请替换游戏和榜单配置。

```sh
star-letter whoami
npm run dev
star-letter status
star-letter check
star-letter doctor
star-letter publish --draft
npm run verify
```

预览使用 CLI 当次输出的地址。不要把带令牌的本机地址写进仓库。相册保留最近 64 次完整记录，另存历史最高分和已发现的结局、组合。平台仅启用个人云存档和每日排行榜。模拟存档只在本地预览进程有效。

## 制作与素材

| 文件 | 内容 |
| --- | --- |
| `src/book.js`、`src/life.js` | 经历、分支、信件、计分、确定性抽牌、事件日志及回放 |
| `src/models.js` | 使用几何基元手工组合房屋、商铺、天文台、灯塔、树木、船只等，按地块合并网格 |
| `src/sea.js`、`src/lookout.js` | 正交棋盘与透视观景相机、水面着色、海岸泡沫、天空、行人和轻量平面兼容模式 |
| `src/main.js`、`src/ui.js`、`src/style.css` | 交互、年表、相册、移动布局及内联图标 |
| `src/save.js`、`src/standalone.js` | 神游 SDK、每日榜与离线版独立存储 |
| `art/` | ImageGen 为本作绘制的五张原始画稿和 Sound 制作的原创器乐曲 `tide.mp3` |
| `assets/` | 游戏内使用的 WebP 图集、循环配乐。短音效由 `src/cues.js`、`src/sound.js` 实时生成 |
| `media/` | 封面、图标、七张实机截图及横竖版视频 |
| `tools/`、`tests/` | 构建、数值模拟、录制、混音、打包、上传校验与测试 |

游戏运行时使用 [Three.js](https://threejs.org/) 和浏览器原生接口。[Three.js 许可](docs/three-LICENSE.txt) 随构建内嵌。玩法参考了 [Dorfromantik](https://store.steampowered.com/app/1455840/Dorfromantik/) 的空间规划、[Luck be a Landlord](https://store.steampowered.com/app/1404850/Luck_be_a_Landlord/) 的组合收益、[火山的女儿](https://store.steampowered.com/app/1669980/Volcano_Princess/) 的养成和多结局。

## 重新生成宣传包

```sh
npm run art
npm run build
npm run capture
npm run promo
npm run promo:portrait
npm run media:check
python tools/pack.py
```

录制脚本从种子 28 的同一局截取不同年龄段，回放合规的存档前缀，用游戏自己的按钮、镜头和渲染器录制。圆环标出点击位置。混音脚本取游戏配乐与操作时间点重建音轨。画面会因浏览器、字体和图形驱动略有差异。只截七张宣传图可用 `node tools/capture.mjs --stills`。打包脚本使用 Python 3 标准库。

神游详情页采用横版视频在前、七张截图在后的顺序。竖版单独保留供分享。`npm run media:upload` 处理首次上传或断点续传，已有远端素材会先校验数量、顺序和内容。默认不会移除或替换已上传的素材。

## 当前状态

本版交付为可玩草稿及独立离线版。公开源码仓库不代表神游已公开上线。正式投稿前仍需创作者在神游预览中验收实际平台授权、跨设备存档、成绩提交和目标手机表现。
