// 游戏数据分片读写（唯一实现，new-game.mjs / split-game-data.mjs 共用）
// 规则：data/game.yaml 是活动分片，最多 CHUNK_SIZE 条；满了封存成 game-XXXX-YYYY.yaml，
// 再新建空的活动分片。构建脚本读 data/*.yaml 全部文件，对分片无感。
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

export const CHUNK_SIZE = 300;
const ACTIVE = 'game.yaml';
const SEALED_RE = /^game-(\d{4})-(\d{4})\.yaml$/;
const HEADER = '# 游戏资源数据（id 长期不变，详情页 URL 用）';

const pad4 = (n) => String(n).padStart(4, '0');
const idNum = (id) => Number(String(id || '').match(/g-(\d+)/)?.[1] || 0);

/** 列出所有数据文件：活动文件 + 已封存分片，按 id 从小到大排 */
export function dataFiles(dataDir) {
  const all = fs
    .readdirSync(dataDir)
    .filter((f) => f === ACTIVE || SEALED_RE.test(f))
    .sort((a, b) => {
      if (a === ACTIVE) return 1;
      if (b === ACTIVE) return -1;
      return Number(a.match(SEALED_RE)[1]) - Number(b.match(SEALED_RE)[1]);
    });
  return all.map((f) => path.join(dataDir, f));
}

/** 读一个文件的条目列表；保留头部注释 */
function readFile(file) {
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, 'utf8');
  const header = text.split('\n').find((l) => l.startsWith('#')) || HEADER;
  const list = yaml.load(text) || [];
  return { list: Array.isArray(list) ? list : [], header };
}

/** 写文件：头部注释 + YAML */
function writeFile(file, list, header = HEADER) {
  fs.writeFileSync(file, `${header}\n${yaml.dump(list, { lineWidth: -1, noRefs: true })}`, 'utf8');
}

/** 读全部条目（跨所有分片） */
export function loadAll(dataDir) {
  return dataFiles(dataDir).flatMap((f) => readFile(f).list);
}

/** 返回下一个可用 id（全局查重，跨分片） */
export function nextId(dataDir) {
  const max = loadAll(dataDir).reduce((m, r) => Math.max(m, idNum(r.id)), 0);
  return `g-${pad4(max + 1)}`;
}

/** 封存当前活动分片，按实际 id 区间命名；然后建新的空活动分片 */
function seal(dataDir, activePath) {
  const { list, header } = readFile(activePath);
  if (!list.length) return;
  const start = Math.min(...list.map((r) => idNum(r.id)).filter(Boolean));
  const end = Math.max(...list.map((r) => idNum(r.id)).filter(Boolean));
  const sealed = path.join(dataDir, `game-${pad4(start)}-${pad4(end)}.yaml`);
  writeFile(sealed, list, header);
  fs.rmSync(activePath);
  writeFile(activePath, [], header);
  console.log(`  · 分片封存：game.yaml → ${path.basename(sealed)}（${list.length} 条）`);
}

/** 追加一条游戏数据，自动分片；返回写入的文件名 */
export function append(dataDir, entry) {
  fs.mkdirSync(dataDir, { recursive: true });
  const activePath = path.join(dataDir, ACTIVE);
  const { list, header } = readFile(activePath);
  if (list.length >= CHUNK_SIZE) seal(dataDir, activePath);
  const target = readFile(activePath);
  target.list.push(entry);
  writeFile(activePath, target.list, target.header || header);
  return ACTIVE;
}

/** 手动把当前活动分片按 CHUNK_SIZE 拆开（批量导入后用） */
export function splitActive(dataDir) {
  const activePath = path.join(dataDir, ACTIVE);
  const { list, header } = readFile(activePath);
  if (list.length <= CHUNK_SIZE) {
    console.log(`  当前 ${list.length} 条，未超过 ${CHUNK_SIZE}，无需拆分`);
    return;
  }
  let rest = list;
  while (rest.length > CHUNK_SIZE) {
    const chunk = rest.slice(0, CHUNK_SIZE);
    rest = rest.slice(CHUNK_SIZE);
    const start = idNum(chunk[0].id);
    const end = idNum(chunk.at(-1).id);
    const file = path.join(dataDir, `game-${pad4(start)}-${pad4(end)}.yaml`);
    writeFile(file, chunk, header);
    console.log(`  · 生成 ${path.basename(file)}（${chunk.length} 条）`);
  }
  writeFile(activePath, rest, header);
  console.log(`  · 活动分片 game.yaml 剩 ${rest.length} 条`);
}
