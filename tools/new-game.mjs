#!/usr/bin/env node
// 交互式新增游戏条目到 data/game.yaml
// 用法：npm run new
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import yaml from 'js-yaml';

const root = path.resolve(import.meta.dirname, '..');
const dataFile = path.join(root, 'data', 'game.yaml');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const ask = async (q, def = '') => {
  const a = (await rl.question(`${q}${def ? ` [${def}]` : ''}: `)).trim();
  return a || def;
};

console.log('新增游戏条目（Ctrl+C 取消）\n');

const existing = yaml.load(fs.readFileSync(dataFile, 'utf8')) || [];
const ids = existing.map((r) => r.id).filter(Boolean);
const maxNum = ids.reduce((m, id) => {
  const n = Number(String(id).match(/g-(\d+)/)?.[1] || 0);
  return Math.max(m, n);
}, 0);
const nextId = `g-${String(maxNum + 1).padStart(4, '0')}`;

const id = await ask('ID（不改，详情页 URL 用）', nextId);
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

existing.push(entry);
const header = fs.readFileSync(dataFile, 'utf8').split('\n').find((l) => l.startsWith('#')) || '# 游戏资源数据';
fs.writeFileSync(dataFile, `${header}\n${yaml.dump(existing, { lineWidth: -1, noRefs: true })}`, 'utf8');

console.log(`\n已写入 ${id} ${title} 到 data/game.yaml`);
console.log('下一步：把海报放到 static/images/game/ 下，然后 npm run build');
rl.close();
