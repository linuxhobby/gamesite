import fs from 'node:fs';
import path from 'node:path';
import { prune } from './buildfs.js';

export function patchAppCardVersion(outDir, assetVersion) {
  const appFile = path.join(outDir, 'assets', 'app.js');
  try {
    const src = fs.readFileSync(appFile, 'utf8');
    const patched = src.replace(/from\s+(['"])\.\/card\.js(\?[^'"]*)?\1/g, `from './card.js?v=${assetVersion}'`);
    if (patched === src) {
      console.log('  ! app.js 里没找到可识别的 ./card.js import，卡片模板改版后可能不会破缓存');
    }
    fs.writeFileSync(appFile, patched);
  } catch (e) {
    console.log(`  ! 未能为 app.js 打卡片模块版本号：${e.message}`);
  }
}

function copyStaticFileIfExists(staticDir, outDir, name, { missingLog, okLog }) {
  const src = path.join(staticDir, name);
  const dest = path.join(outDir, name);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    if (okLog) console.log(okLog);
  } else if (missingLog) {
    console.log(missingLog);
  }
}

export function copyExtraStaticFiles({ staticDir, outDir }) {
  copyStaticFileIfExists(staticDir, outDir, 'indexnow-key.txt', {
    okLog: '  · 已复制 IndexNow key 文件',
    missingLog: '  ! 未找到 static/indexnow-key.txt，IndexNow 推送所需的验证文件缺失',
  });
}

export function pruneOldOgVersions(outDir, ogVersion) {
  const ogRoot = path.join(outDir, 'og');
  const { removed: staleOg } = prune(ogRoot, (name) => name === ogVersion);
  if (staleOg) console.log(`  · 已清理 ${staleOg} 个旧 OG 版本目录（保留 og/${ogVersion}/）`);
}
