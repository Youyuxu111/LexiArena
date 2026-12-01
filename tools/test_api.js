/* 本地接口冒烟测试：注册两人 → 建房 → 开战 → 检查四级/六级混合题 */
const base = 'http://localhost:3000';
async function post(path, data) {
  const r = await fetch(base + path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)});
  return r.json();
}
(async () => {
  const t = Date.now().toString().slice(-6);
  const A = await post('/api/register', {name:'测试甲'+t, avatar:'jett'});
  const B = await post('/api/register', {name:'测试乙'+t, avatar:'sage'});
  if (!A.ok || !B.ok) throw new Error('注册失败 ' + JSON.stringify({A,B}));
  const room = await post('/api/pk/create', {name:A.user.name, token:A.token, hero:'jett', rounds:10, levelMode:'mixed'});
  if (!room.ok) throw new Error('建房失败 ' + JSON.stringify(room));
  const id = room.room.id;
  const joined = await post('/api/pk/join', {name:B.user.name, token:B.token, id, hero:'sage'});
  if (!joined.ok) throw new Error('加入失败 ' + JSON.stringify(joined));
  const started = await post('/api/pk/start', {name:A.user.name, token:A.token, id});
  if (!started.ok) throw new Error('开战失败 ' + JSON.stringify(started));
  const qs = started.room.questions;
  const counts = qs.reduce((a,q) => (a[q.level] = (a[q.level]||0)+1, a), {});
  console.log('房间', id, '题数', qs.length, '等级分布', counts);
  console.log('样例题', JSON.stringify(qs[0]));
  // pubRoom 按设计不会下发 answer，这里只校验题面结构
  const bad = qs.filter(q => !q.options || q.options.length !== 4 || !q.q || !q.level);
  console.log('异常题数', bad.length, '（answer 按防作弊设计不下发）');
})().catch(e => { console.error(e); process.exitCode = 1; });
