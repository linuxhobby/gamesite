# gamesite · 玩游吧

纯静态站：YAML 写游戏数据，构建期生成详情页（介绍 / 海报 / 夸克分享二维码）、平台与类型筛选页、搜索索引、SEO 全套。无数据库、无后端、无登录。

- 主站域名：`https://wanyouba.com`（模拟配置，部署在 VPS + Nginx）
- 镜像站：https://linuxhobby.github.io/gamesite/ （`noindex`，仅供备用访问）

## 技术栈

Node.js ≥ 18 · js-yaml · qrcode（可选 sharp 出 WebP）· 自研静态构建（`scripts/build.js`）

## 站点结构

```
/                     首页（最新游戏 + 平台快捷筛选）
/game/<id>/           游戏详情页（介绍 / 海报 / 夸克链接 / 二维码）
/tag/<slug>/          平台或类型筛选页（如 /tag/pc/ /tag/rpg/）
/tags/                全部标签
/all/                 全量索引（分页）
/search               前端搜索（拼音 + 首字母，构建期索引）
/about/ /privacy/ /contact/ /rss/ /feed.xml
```

## 快速开始

```bash
npm install
npm run build          # 构建到 public/
npm run serve          # 本地预览 http://localhost:4321
```

## 数据规范

数据在 `data/` 下，一个游戏一个条目。`game.yaml` 是活动分片（最多 300 条），满了自动封存为 `game-0001-0300.yaml` 这类区间文件，再开新分片。构建脚本读所有 YAML，对分片无感。

单条格式：

```yaml
- id: g-0001                       # 长期不变，详情页 URL = /game/g-0001/
  title: 空洞骑士
  category: 游戏                  # 固定填「游戏」
  tags: [PC, Switch, 动作, 独立]  # 平台 + 类型，决定筛选页
  description: 一段游戏介绍（≥150 字为宜）
  date: 2017                      # 发行年份
  added: "2026-11-29 10:00"       # 入库时间（事实，不改写）
  image: g-0001.jpg               # 海报，放 static/images/game/
  quark_url: https://pan.quark.cn/s/xxxx
  files:                          # 可选：文件清单
    count: 1
    size: 1.2 GB
    format: ZIP
    packed: true
```

新增条目：`npm run new`（交互式，自动算 id、自动分片），或直接编辑 YAML。批量导入后超过 300 条想拆分：`npm run split:data`。

### 标签口径（重要）

- 平台词表：`config/site.yaml` 的 `platformTags`（PC / PS / Switch / 手机）
- 类型词表：`config/site.yaml` 的 `genreTags`
- **URL 别名在 `config/tags.yaml` 的 `tagSlugs`，只增不改**——改别名等于换 URL，会丢搜索排名
- 同义写法（Windows→PC、PS5→PS 等）在 `config/tags.yaml` 的 `tagAliases` 归一
- 只有资源数 ≥ `tagMin`（默认 3）的标签才建筛选页；少于 3 条的标签在详情页显示但不可点

### 配图

海报放 `static/images/game/<id>.jpg`（建议 480×720），构建期自动出卡片图与缩略图（sharp 可用时转 WebP）。缺图时用占位海报。

## 部署

### VPS（主站）

```bash
# 在 VPS 上（Debian/Ubuntu，root）
curl -fsSL -o /tmp/gamesite-setup.sh \
  https://raw.githubusercontent.com/linuxhobby/gamesite/main/deploy/setup-vps.sh
sudo bash /tmp/gamesite-setup.sh --domain your-domain.com --email you@example.com
```

脚本会 clone 仓库到 `/opt/gamesite`、配 Nginx、签 HTTPS。**默认不装定时更新**（本站低频更新，手动发布即可）。

手动发布（改完数据 push 到 main 后）：

```bash
ssh site 'flock -w 120 /tmp/gamesite-autoupdate.lock gamesite-autoupdate'
ssh site 'tail -3 /var/log/gamesite-autoupdate.log'   # 看到「发布完成：<hash>」即成功
```

### GitHub Pages（镜像）

`.github/workflows/pages.yml` 在每次 push 到 main 时自动构建部署。镜像站构建时设 `NOINDEX=1`，不参与搜索引擎收录，避免与主站重复内容竞争。

## 文档

- `AGENTS.md` — 仓库协作约定、URL 契约、数据红线（给 AI agent 和后续维护者）
- `deploy/` — VPS 部署脚本与 Nginx 配置模板
