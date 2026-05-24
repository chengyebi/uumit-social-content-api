import assert from 'node:assert/strict';
import { generateContentPlan } from '../api/query.js';

const result = generateContentPlan({
  input: {
    product: 'AI 简历优化服务',
    audience: '准备跳槽的互联网从业者',
    positioning: '求职效率工具账号',
    selling_points: ['提升简历匹配度', '减少无效投递', '突出项目成果'],
    style: 'tutorial',
    goal: '获得简历诊断咨询',
    constraints: ['不承诺一定拿到 offer']
  }
});

assert.equal(result.items.length, 10);
assert.match(result.summary, /AI 简历优化服务/);
assert.match(result.items[0].voiceover, /提升简历匹配度/);
assert.equal(result.normalized_input.constraints[0], '不承诺一定拿到 offer');

console.log('smoke test passed');
