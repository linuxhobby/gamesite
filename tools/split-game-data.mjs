#!/usr/bin/env node
// 批量导入后手动拆分 data/game.yaml（每 300 条一个分片）
// 用法：npm run split:data
import path from 'node:path';
import { splitActive } from './lib/game-data.mjs';

const root = path.resolve(import.meta.dirname, '..');
console.log('按每片 300 条拆分 data/game.yaml\n');
splitActive(path.join(root, 'data'));
