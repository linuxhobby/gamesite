#!/usr/bin/env node
// 交互式新增游戏条目到 data/（活动分片 game.yaml，满 300 条自动封存）
// 用法：npm run new
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { CHUNK_SIZE, nextId, append } from './lib/game-data.mjs';

const root = path.resolve(import.meta.dirname, '..');
const dataDir = path.join(root, 'data');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const ask = async (q, def = '') => {
  const a = (await rl.question(`${q}${def ? ` [${def}]` : ''}: `)).trim();
  return a || def;
};

console.log('新增游戏条目（Ctrl+C 取消）\n');

const computedId = nextId(dataDir);
const activeCount = (() => {
  try {
    return (fs.readFileSync(path.join(dataDir, 'game.yaml'), 'utf8').match(/^- id:/gm) || []).length;
  } catch {
    return 0;
  }
})();

const id = await ask('ID（不改，详情页 URL 用）', computedId);
const title = await ask('游戏名', '');
if (!title) {
  console.error('游戏名不能为空');
  rl.close();
  process.exit(1);
}
const tagsRaw = await ask('标签（逗号分隔：平台 + 类型，如 PC,动作,独立）', 'PC');
const description = await ask('游戏介绍（一段话）', '');
const date = await ask('发行年份', '');
const quarkUrl = await ask('夸克分享链接', '');
const size = await ask('文件大小（如 1.2 GB）', '');
const image = await ask('海报文件名（放 static/images/game/ 下，如 g-0006.jpg）', `${id}.jpg`);

const tags = [...new Set(tagsRaw.split(/[,，、\s]+/).map((t) => t.trim()).filter(Boolean))];
const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const added = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

const entry = {
  id,
  title,
  category: '游戏',
  tags,
  description,
  ...(date ? { date: Number(date) || date } : {}),
  added,
  image,
  ...(quarkUrl ? { quark_url: quarkUrl } : {}),
  ...(size ? { files: { count: 1, size, format: 'ZIP', packed: true } } : {}),
};

const file = append(dataDir, entry);
console.log(`\n已写入 ${id} ${title} 到 data/${file}`);
console.log(`当前分片：${(activeCount + 1)} / ${CHUNK_SIZE} 条（满 ${CHUNK_SIZE} 条自动封存）`);
console.log('下一步：把海报放到 static/images/game/ 下，然后 npm run build');
rl.close();
