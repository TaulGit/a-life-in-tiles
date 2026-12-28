# 神游接入和验收

本作使用 GameSDK v2 的 IIFE 入口。接入时查询 [官方版本清单](https://gz-vchar-pub.nosdn.127.net/star-letter/game-sdk-docs/latest.json) 得到 2.9.7，文档修订号 74。运行时调用 GameSDK.init()，身份和游戏编号由宿主注入。此仓库没有登录密钥、预览链接或开发者凭据。

## 存档设计评审

参见 [storage.md](https://gz-vchar-pub.nosdn.127.net/star-letter/game-sdk-docs/v2.9.7/storage.md)、[src/save.js](../src/save.js)、[src/life.js](../src/life.js) 和 [故障用例](../tests/platform.test.js)。

| 检查 | 结论 | 依据 |
|---|---|---|
| S1 单值体积 | pass | 只存种子、手牌和落点等选择。64 个带前一局的相册条目、两份进度和全图鉴的样例共 17,790 字节，低于单值 16 MB。 |
| S2 键数量 | pass | 每人一个固定的 save:island，无全服键。 |
| S3 频率 | pass | 只在选择、落子、设置和退出等动作后写。串行合并，平时两次发送相隔至少 1.15 秒。转入后台只刷新待写的一笔。没有帧循环写、周期性写或分片。 |
| S4 隔离 | pass | get 和 set 明确指定 user。context.update 后如果身份变化，就停止写入并提示重新进入。 |
| S5 语义 | pass | 玩家档直接写，不传 ifVersion，不自动循环重试。附 label、progress、gameVersion、playedTime。离线版的本机适配器在平台构建中剔除，并由构建脚本检查。 |
| S6 失败处理 | pass | 区分空档、读取失败、本地镜像和未知版本。读取超过 7.5 秒后仅允许临时游玩，迟到的响应也不能把它改为已连接或覆盖云端。识别 pending 和 superseded。容量、冲突、过频、登录和锁定异常给出提示，失败可以继续游戏。 |
| S7 结构 | pass | saveVersion=1 是首版。按默认值合并可选字段并校验动作日志，拒绝未知版本。回放重算地图、分数和增益。历史分支只保留直接来源。长期图鉴及最高分跨最近 64 次相册淘汰保留。 |

## 排行榜设计评审

参见 [leaderboard.md](https://gz-vchar-pub.nosdn.127.net/star-letter/game-sdk-docs/v2.9.7/leaderboard.md)、[leaderboard.json](../leaderboard.json) 与 [star-letter.json](../star-letter.json)。

| 检查 | 结论 | 依据 |
|---|---|---|
| 声明和资源 | pass | 游戏 1021868 的 daily_island 草稿榜为 PLAYER_VALUE、MAX、DESC、daily。输入和展示范围均为 0 到 99999，CLI 已确认资源可用。 |
| 成绩边界 | pass | 只用于展示。仅完成当日同岛的玩家可在结局主动提交，不授予权益。普通人生、回望和改写结果不能提交。 |
| 幂等 | pass | 同局只生成一次标识和数值，限结算界面手动操作。请求进行中，即便重开结算页也不会重复提交。仅在授权拒绝或暂时不可用后允许限次重试，最长三分钟，跨日即停止。保留回执时限，NO_CHANGE 仍视为已处理。未知或终态失败不自动补投。 |
| 窗口与投影 | pass | 牌序按 UTC+8 日期。榜单窗口由平台解析。分别处理个人待计算、无名次、未提交和已过期，以及榜单更新、空榜及可见榜单。投影延迟时不重提。 |
| 分类与存储 | pass | 不使用分组统计、不提交自由文本，不通过云存档模拟榜单。 |

## 验收边界

本机独立版的点按、拖放、无 WebGL 降级、重载、相册时间轴和分支已通过浏览器回归。测试使用独立临时浏览器上下文。故障测试用替身模拟 SDK，不会产生真实榜单数据。

平台验收时请在预览中选中此游戏。先用模拟档体验，再切换真实云存档，走几步后重开查看年龄和年表。每日同岛需自行点提交，授权可拒绝。验证实际授权、榜单名次、跨设备存档和移动端性能仍需真实玩家会话。预览分区独立于正式环境。

活动为 [人生不设限 主题瓜分池](https://sy.163.com/cms/1345304/yurezhousai3.html)，编号 1009211。草稿勾选不等同于正式投稿。保持勾选，在北京时间 2027 年 1 月 3 日 23:59 前首次公开发布才符合本次时间要求。

## 2026 年 12 月 28 日的草稿回读

- `star-letter publish --draft` 返回游戏 1021868、状态 draft。未产生线上版本，活动 1009211 已写入草稿，尚未锁定。
- 核对标题、标签、分类、简介、关于游戏、操作说明、竖屏、免费设置和能力声明。9 个运行文件、封面、横版 MP4 和 7 张 JPG 均与 CDN 的内容逐字节相同。平台处理后的入口图标为 480×480 PNG。
- `star-letter check` 无警告。CLI 0.1.60 的 `doctor` 在保存后有 14 项通过、2 项跳过、1 项失败。唯一失败项将活动数值状态 1 解释为非进行中。同期 `star-letter activity detail 1009211` 返回 `activityStatus=ongoing` 和 `status=1`，`star-letter activity list` 也包含本周活动。已保留勾选。活动状态是时间相关信息，正式提交前以当时页面为准。
