# AGENTS.md — gamesite 仓库工作约定

给在这台仓库/站点上工作的 agent 与维护者看。人在场时可灵活，机器执行时严格按本文件。

站点：游戏资源索引站（gamesite）· 静态站 · Node.js 构建 · VPS + Nginx 主站 / GitHub Pages 镜像

---

## 1. 常用命令

```bash
npm run build              # 构建到 public/
npm run serve              # 本地预览 http://localhost:4321
npm run dev                # 构建 + 预览
npm run new                # 交互式新增游戏条目
npm run check:images       # 配图盘点（缺图 / 孤儿文件）
npm run audit:css          # 样式体检
npm run lint               # ESLint（提交前 0 错误）
npm run check:secrets      # 公开仓库信息暴露门禁
```

## 2. 目录结构

| 路径 | 说明 |
|---|---|
| `data/game.yaml` | 活动分片（≤300 条），满了封存为 `game-XXXX-YYYY.yaml`；构建读全部 `.yaml` |
| `config/site.yaml` | 站点配置：站名、分类、平台/类型词表、页面条数 |
| `config/tags.yaml` | 标签 URL 别名（`tagSlugs`）、同义归一（`tagAliases`）、建页阈值 |
| `scripts/build.js` | 构建入口：读数据 → 出页面 / sitemap / 搜索索引 / RSS |
| `scripts/lib/data.js` | 数据解析与规范化（YAML 字段语义看这里） |
| `scripts/lib/render.js` | 全部页面模板与 SEO 输出（meta / JSON-LD / sitemap） |
| `scripts/lib/assets.js` | 配图/WebP/二维码生成 |
| `theme/assets/` | 全站 CSS 与前端脚本 |
| `static/images/game/` | 海报源文件 `<id>.jpg` |
| `tools/new-game.mjs` | 交互式新增条目 |
| `deploy/` | VPS 部署脚本与 Nginx 模板 |
| `.github/workflows/` | Pages 镜像部署 + CI |

## 3. URL 契约（长期不变，改动必须配 301）

| 对象 | 结构 |
|---|---|
| 详情页 | `/game/<id>/`（`config/site.yaml` 的 `slugs.游戏 = game`） |
| 分类页 | `/game/` |
| 平台/类型筛选页 | `/tag/<slug>/`，slug 来自 `config/tags.yaml` 的 `tagSlugs` |
| 源配图 | `static/images/game/<id>.jpg`，产物 `/img/<id>-*.webp` |

- **id 与 tagSlugs 只增不改**：改 id = 详情页 URL 迁移；改 tagSlug = 筛选页 URL 迁移。两者都会丢排名，必须同步配 301。
- 分类 slug `game` 不要动；`RESERVED_TOP_DIRS` 检查会拦住撞名。

## 4. 数据规范与红线

- `id` 全局唯一、长期不变；重复会被自动追加 `-1/-2`，导致 URL 漂移。
- `added` 是真实入库时间，**永不改写**。`updated` 只在内容真复核/补充时写当天。伪造日期 = sitemap lastmod 失信 = 全站降权。
- `dead: true` 只由人工核验链接失效后写；构建会自动 noindex 并移出 sitemap / 相关推荐。
- `quark_url` 填分享链接；提取码（如有）填 `quark_code`。
- 平台与类型都写进 `tags`，用 `config/site.yaml` 的词表写法；同义写法由 `tagAliases` 归一，但**数据源头应写规范写法**。
- 配图下载后先验文件类型（必须是图片），再放 `static/images/game/<id>.jpg`；不要把 HTML 当图片存进去。
- `data/*.yaml` 在 `.gitattributes` 锁为 LF，不要跑全库行尾转换。

## 5. 提交与发布

- 分支 `main`，直接提交推送。
- 提交前：`npm run build` 通过、`npm run lint` 0 错误、`npm run check:secrets` 通过。
- 推送前先 `git fetch` / `git pull --rebase` 确认基于远程 HEAD（可能有并行会话）。
- 主站发布：push 后手动跑 `gamesite-autoupdate`（脚本位于 `deploy/`，见 README）。默认不装 cron。
- 镜像站：push 到 main 自动触发 Pages workflow（`NOINDEX=1`）。

## 6. 部署纪律

- **改线上 nginx 一律走「拉取 → 本地补丁 → diff 只含目标行 → nginx -t → reload」**，禁止拿仓库文件直接覆盖线上配置。
- VPS 的 SSH 别名与真实地址只放本机 `~/.ssh/config`，不进仓库。
- 凭据（IndexNow key、飞书 token 等）不进仓库、不进 Pages。
- 发布先构建到 `public.new` 再原子替换，构建失败保留线上旧版本。
