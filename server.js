/**
 * 六级有约 Online — 纯 Node.js 服务端（零依赖）
 * 提供：静态托管、账号、好友、PK房间、聊天、进度同步
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUB = path.join(ROOT, 'public');
const DB_PATH = path.join(ROOT, 'db.json');

/* ---------- 持久化 ---------- */
let db = { users: {}, rooms: {}, invites: [], friendReqs: [], msgs: [] };
try {
  if (fs.existsSync(DB_PATH)) {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    if (raw.trim()) db = Object.assign(db, JSON.parse(raw));
  }
} catch (e) { console.error('load db fail', e); }

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.writeFileSync(DB_PATH + '.tmp', JSON.stringify(db));
      fs.renameSync(DB_PATH + '.tmp', DB_PATH);
    } catch (e) { console.error('save db fail', e); }
  }, 120);
}
['SIGINT','SIGTERM'].forEach(s => process.on(s, () => {
  try { fs.writeFileSync(DB_PATH, JSON.stringify(db)); } catch(e){}
  process.exit(0);
}));

/* ---------- 工具 ---------- */
function uid() { return crypto.randomBytes(8).toString('hex'); }
function cleanName(s) { return String(s||'').trim().slice(0, 16); }
/* 按名字找人：先精确匹配（兼容历史存档的 key），再忽略大小写兜底。
   网名全局唯一（忽略大小写），所以小写相等即同一人。 */
function findUser(name) {
  const n = cleanName(name);
  if (!n) return null;
  if (db.users[n]) return db.users[n];
  const low = n.toLowerCase();
  for (const k in db.users) if (k.toLowerCase() === low) return db.users[k];
  return null;
}
function validAvatar(a) {
  return typeof a === 'string' &&
    (/^[a-z0-9_-]{1,32}$/i.test(a) || /^(scene|keyart):[a-z0-9._-]{1,96}$/i.test(a) ||
     /^up:[a-z0-9_-]{1,40}$/i.test(a));   /* 本地上传的照片 */
}
/* 过滤开发测试账号：排行榜与好友搜索只保留真实玩家 */
function isRealUser(u) {
  if (!u) return false;
  const n = String(u.name || '');
  if (/^测试/.test(n)) return false;
  if (/^(pk[AB]|dbg|[gp][AB])\d*$/i.test(n)) return false;
  return true;
}
function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id, name: u.name, avatar: validAvatar(u.avatar)?u.avatar:'jett',
    level: u.level, xp: u.xp, rank: u.rank,
    learned: (u.learned||[]).length,
    bonds: u.bonds||{}, heroes: u.heroes||[],
    favs: (u.favs||[]).length,
    coins: Math.max(0,(u.coinEarned||0)-(u.coinSpent||0)),
    pkWin: u.pkWin||0, pkLose: u.pkLose||0,
    online: u.online||false, lastSeen: u.lastSeen||0
  };
}
function rankOf(xp) {
  const r = [[9000,'超凡'],[6000,'钻石'],[3800,'铂金'],[2200,'黄金'],[1000,'白银']];
  for (const [n,t] of r) if (xp >= n) return t;
  return '青铜';
}
function newUser(name) {
  return {
    id: uid(), name, token: uid()+uid(), created: Date.now(),
    avatar: 'jett', level: 1, xp: 0, rank: '青铜',
    learned: [], favs: [], heroes: ['jett'], bonds: { jett: 0 },
    active: 'jett',
    pkWin: 0, pkLose: 0, pkScore: 0,
    coinEarned: 0, coinSpent: 0,
    friends: [], online: false, lastSeen: Date.now(),
    daily: { day: '', count: 0 },
    stats: { learnedTotal: 0, battleWin: 0 }
  };
}

/* ---------- HTTP 工具 ---------- */
const MIME = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.m4a':'audio/mp4','.mp4':'video/mp4','.mp3':'audio/mpeg','.wav':'audio/wav'};
function send(res, code, data, type) {
  res.writeHead(code, {'Content-Type': type||'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'});
  if (Buffer.isBuffer(data)) return res.end(data);
  res.end(typeof data === 'string' ? data : JSON.stringify(data));
}
function ok(res, obj) { send(res, 200, Object.assign({ok:true}, obj||{})); }
function err(res, msg, code) { send(res, code||400, {ok:false, error:msg}); }
function body(req) {
  return new Promise((resolve,reject)=>{
    let b=''; req.on('data',c=>{ b+=c; if(b.length>2e6) req.destroy(); });
    req.on('end',()=>{ try{ resolve(b?JSON.parse(b):{}); }catch(e){ reject(e); } });
    req.on('error',reject);
  });
}
function auth(name, token) {
  const u = findUser(name);
  return (u && u.token === token) ? u : null;
}
function authedBody(req, needUser) {
  return body(req).then(b => {
    const u = auth(b.name, b.token);
    if (!u) { const e = new Error('登录状态失效，请重新登录'); e.code=401; throw e; }
    return {b, u};
  });
}

/* ---------- 静态文件 ---------- */
function staticFile(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' ) rel = '/index.html';
  const file = path.join(PUB, path.normalize(rel).replace(/^([.][.][/\\])+/, ''));
  if (!file.startsWith(PUB)) return err(res, 'forbidden', 403);
  fs.readFile(file, (e, buf) => {
    if (e) { send(res, 404, 'Not Found', 'text/plain; charset=utf-8'); return; }
    send(res, 200, buf, MIME[path.extname(file)]||'application/octet-stream');
  });
}

/* ---------- 在线词典：服务端代理，支持英文/中文互查，带缓存 ---------- */
const dictCache = new Map();
async function lookupDict(raw){
  const q = String(raw||'').trim();
  if(!/^[\u4e00-\u9fa5a-zA-Z][\u4e00-\u9fa5a-zA-Z' -]{0,60}$/.test(q)) return null;
  const key = q.toLowerCase();
  const hit = dictCache.get(key);
  if(hit && Date.now()-hit.t < 86400000) return hit.v;
  const ctl = new AbortController();
  const timer = setTimeout(()=>ctl.abort(), 9000);
  try{
    const u = 'https://dict.youdao.com/jsonapi?q='+encodeURIComponent(q)+
      '&dicts='+encodeURIComponent(JSON.stringify({count:5}));
    const r = await fetch(u,{signal:ctl.signal,headers:{'User-Agent':'Mozilla/5.0'}});
    if(!r.ok) throw new Error('dict http '+r.status);
    const d = await r.json();
    const defs = [];
    const w = (d.ec&&d.ec.word&&d.ec.word[0])||{};
    (w.trs||[]).forEach(tr=>{
      const arr=(tr.tr||[]).map(x=>{
        const i=x.l&&x.l.i;
        return Array.isArray(i)?i.join(' '):String(i||'');
      }).filter(Boolean);
      if(arr.length) defs.push(arr.join('；').trim());
    });
    const phonetic = w.usphone || w.ukphone ||
      (d.simple&&d.simple.word&&d.simple.word[0]&&(d.simple.word[0].usphone||d.simple.word[0].phone)) || '';
    const exam = (d.ec&&d.ec.exam_type)||[];
    /* 中文查词：ce 里给出对应英文词 */
    if(!defs.length && d.ce&&d.ce.word&&d.ce.word[0]){
      (d.ce.word[0].trs||[]).forEach(tr=>(tr.tr||[]).forEach(t=>{
        const l=t.l||{};
        const eng=l['#text'] || (Array.isArray(l.i)?l.i.map(x=>typeof x==='string'?x:(x['#text']||'')).join(''):'');
        const zh=l['#tran']||'';
        if(eng) defs.push(((l.pos||'')+' '+eng+(zh?' — '+zh:'')).trim());
      }));
    }
    /* 最后的网络释义兜底 */
    if(!defs.length && d.web_trans&&d.web_trans['web-translation']){
      d.web_trans['web-translation'].slice(0,4).forEach(x=>
        (x.trans||[]).slice(0,2).forEach(t=>{ if(t.value) defs.push(String(t.value)); }));
    }
    const phrases=[];
    ((d.phrs&&d.phrs.phrs)||[]).slice(0,5).forEach(p=>{
      const hw=p.phr&&p.phr.headword&&p.phr.headword.l&&p.phr.headword.l.i;
      const tr=p.phr&&p.phr.trs&&p.phr.trs[0]&&p.phr.trs[0].tr&&p.phr.trs[0].tr.l&&p.phr.trs[0].tr.l.i;
      if(hw) phrases.push(String(hw)+(tr?' '+String(tr):''));
    });
    if(!defs.length && !phrases.length) return null;
    const v={word:q,phonetic,defs:defs.slice(0,6),exam,phrases};
    dictCache.set(key,{t:Date.now(),v});
    return v;
  }catch(e){ console.error('dict lookup fail:',q,e.message); return null; }
  finally{ clearTimeout(timer); }
}

/* ---------- 路由 ---------- */
const routes = {
  'GET /api/dict': async (req,res,url) => {
    const v = await lookupDict(url.searchParams.get('q')||'');
    if(!v) return err(res,'词典暂时不可用，请稍后重试',502);
    return ok(res,v);
  },
  /* 本地照片头像：前端压缩为 JPEG base64 后上传，落盘为静态文件 */
  'POST /api/avatar/upload': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const data = String(b.data||'');
      const m = data.match(/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!m) return err(res,'图片格式不支持，请选择 JPG / PNG / WEBP 照片');
      const buf = Buffer.from(m[1],'base64');
      if (!buf.length || buf.length > 1.2e6) return err(res,'图片过大，请换一张小一点的照片');
      const dir = path.join(PUB,'avatars');
      try { fs.mkdirSync(dir,{recursive:true}); } catch(e){}
      const id = 'u_'+u.id+'_'+Date.now().toString(36);
      fs.writeFileSync(path.join(dir,id+'.jpg'), buf);
      u.avatar = 'up:'+id; save();
      ok(res, {avatar:u.avatar});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  /* 账号 */
  'POST /api/register': async (req,res) => {
    const b = await body(req);
    const name = cleanName(b.name);
    if (name.length < 1) return err(res,'网名不能为空');
    /* 网名全局唯一且不区分大小写：Tom / tom / TOM 只允许一个人注册 */
    if (findUser(name)) return err(res,'这个网名已经有人使用啦，换一个吧');
    const u = newUser(name);
    if (validAvatar(b.avatar)) u.avatar = b.avatar;
    db.users[name] = u; save();
    ok(res, {token:u.token, user:publicUser(u)});
  },
  'POST /api/login': async (req,res) => {
    const b = await body(req);
    const name = cleanName(b.name);
    const u = findUser(name);
    if (!u) return err(res,'没有这个玩家，先注册一个吧',404);
    if (b.token && b.token !== u.token) return err(res,'登录口令不对',401);
    u.online = true; u.lastSeen = Date.now(); save();
    ok(res, {token:u.token, user:publicUser(u), full:u});
  },
  'POST /api/logout': async (req,res) => {
    try { const {u}=await authedBody(req); u.online=false; save(); ok(res); } catch(e){ err(res,e.message,e.code||400); }
  },
  'GET /api/me': async (req,res,url) => {
    const name = cleanName(url.searchParams.get('name'));
    const token = url.searchParams.get('token');
    const u = auth(name, token);
    if (!u) return err(res,'未登录',401);
    u.online = true; u.lastSeen = Date.now(); save();
    ok(res, {user:u});
  },
  'POST /api/sync': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const f = b.full || {};
      // 只同步合法的进度字段（服务端为权威）
      if (Array.isArray(f.learned)) u.learned = Array.from(new Set(f.learned)).slice(0,10000);
      if (Array.isArray(f.favs)) u.favs = Array.from(new Set(f.favs)).slice(0,5000);
      if (Array.isArray(f.heroes)) u.heroes = Array.from(new Set(f.heroes)).slice(0,40);
      if (f.bonds && typeof f.bonds==='object') {
        u.bonds = u.bonds||{};
        for (const k in f.bonds) u.bonds[k] = Math.max(u.bonds[k]||0, Number(f.bonds[k])||0);
      }
      if (Number.isFinite(f.xp)) u.xp = Math.max(u.xp, Number(f.xp));
      // 单词币：本地与服务端各自累计「获得/花费」两个绝对值，合并时取较大者，避免花币后被覆盖
      if (Number.isFinite(f.coinEarned)) u.coinEarned = Math.max(u.coinEarned||0, Number(f.coinEarned));
      if (Number.isFinite(f.coinSpent)) u.coinSpent = Math.max(u.coinSpent||0, Number(f.coinSpent));
      if (Number.isFinite(f.coins)) u.coinEarned = Math.max(u.coinEarned||0, Number(f.coins));
      u.coins = Math.max(0, (u.coinEarned||0)-(u.coinSpent||0));
      if (f.active && db.users[u.name]) u.active = String(f.active).slice(0,20);
      if (validAvatar(f.avatar)) u.avatar = f.avatar;
      u.level = Math.floor(u.xp/600)+1; u.rank = rankOf(u.xp);
      u.lastSeen = Date.now(); save();
      ok(res, {user:publicUser(u)});
    } catch(e){ err(res,e.message,e.code||400); }
  },

  /* 好友搜索 */
  'GET /api/search': async (req,res,url) => {
    const q = cleanName(url.searchParams.get('q')).toLowerCase();
    if (!q) return ok(res,{users:[]});
    const users = Object.values(db.users)
      .filter(isRealUser)
      .filter(u=>u.name.toLowerCase().includes(q))
      .slice(0,20).map(publicUser);
    ok(res,{users});
  },

  /* 好友：先申请，对方同意后双方互为好友 */
  'POST /api/friend/add': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const target = cleanName(b.target);
      if (target.toLowerCase() === u.name.toLowerCase()) return err(res,'不能加自己哦');
      const other = findUser(target);
      if (!isRealUser(other)) return err(res,'找不到这个玩家');
      const otherName = other.name;   // 用规范名，避免大小写不一致产生重复好友
      if (u.friends.some(f=>f.toLowerCase()===otherName.toLowerCase()) ||
          other.friends.some(f=>f.toLowerCase()===u.name.toLowerCase())) return err(res,'TA 已经是你的好友啦');
      db.friendReqs = (db.friendReqs||[]).filter(r=>Date.now()-r.ts<7*86400000);
      // 对方已经先申请过我 → 直接互相成为好友
      const reverse = db.friendReqs.find(r=>r.from.toLowerCase()===otherName.toLowerCase() && r.to.toLowerCase()===u.name.toLowerCase() && r.status==='pending');
      if (reverse) {
        reverse.status='accepted';
        if(!u.friends.some(f=>f.toLowerCase()===otherName.toLowerCase())) u.friends.push(otherName);
        if(!other.friends.some(f=>f.toLowerCase()===u.name.toLowerCase())) other.friends.push(u.name);
        save(); return ok(res,{user:publicUser(other), accepted:true});
      }
      if (db.friendReqs.some(r=>r.from.toLowerCase()===u.name.toLowerCase()&&r.to.toLowerCase()===otherName.toLowerCase()&&r.status==='pending'))
        return err(res,'已经发过申请啦，等 TA 同意吧');
      db.friendReqs.push({id:uid(), from:u.name, to:otherName, ts:Date.now(), status:'pending'});
      save();
      ok(res,{user:publicUser(other), sent:true});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'GET /api/friend/requests': async (req,res,url) => {
    const name = cleanName(url.searchParams.get('name'));
    db.friendReqs = (db.friendReqs||[]).filter(r=>Date.now()-r.ts<7*86400000);
    const list = db.friendReqs.filter(r=>r.to===name && r.status==='pending')
      .map(r=>({id:r.id, from:r.from, ts:r.ts, user:publicUser(findUser(r.from))})).filter(r=>r.user);
    ok(res,{requests:list});
  },
  'POST /api/friend/accept': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const r = (db.friendReqs||[]).find(x=>x.id===String(b.id||'') && x.to===u.name && x.status==='pending');
      if(!r) return err(res,'申请不存在或已处理',404);
      r.status='accepted';
      const other=findUser(r.from), otherName=other?other.name:r.from;
      if(!u.friends.some(f=>f.toLowerCase()===otherName.toLowerCase())) u.friends.push(otherName);
      if(other && !other.friends.some(f=>f.toLowerCase()===u.name.toLowerCase())) other.friends.push(u.name);
      save(); ok(res,{user:other?publicUser(other):null});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'POST /api/friend/reject': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const r = (db.friendReqs||[]).find(x=>x.id===String(b.id||'') && x.to===u.name && x.status==='pending');
      if(r) r.status='rejected';
      save(); ok(res);
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'POST /api/friend/remove': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const target = cleanName(b.target);
      u.friends = u.friends.filter(f=>f.toLowerCase()!==target.toLowerCase());
      const other=findUser(target);
      if(other) other.friends = (other.friends||[]).filter(f=>f.toLowerCase()!==u.name.toLowerCase());
      save();
      ok(res);
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'GET /api/friends': async (req,res,url) => {
    const name = cleanName(url.searchParams.get('name'));
    const u = findUser(name);
    if (!u) return ok(res,{friends:[]});
    const friends = (u.friends||[]).map(f=>findUser(f)).filter(Boolean).map(publicUser);
    ok(res,{friends});
  },

  /* PK 房间 */
  'POST /api/pk/create': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const id = uid().slice(0,6).toUpperCase();
      const room = {
        id, host:u.name, guest:null,
        hostHero:b.hero||u.active, guestHero:null,
        rounds: Math.min(50,Math.max(5,Number(b.rounds)||20)), questions:[],
        levelMode: b.levelMode||'mixed',
        state:'waiting', cur:0, created:Date.now(), curStart:0,
        // 每位玩家独立的题目进度：谁答完谁立刻进下一题，互不等待
        progress:{}, finished:{},
        blind:{target:null,until:0,round:-1},
        answers:{}, scores:{}, spectator:[], skillUsed:{}
      };
      db.rooms[id]=room; save();
      ok(res,{room:pubRoom(room)});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'POST /api/pk/join': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const room = db.rooms[String(b.id||'').toUpperCase()];
      if (!room) return err(res,'房间不存在',404);
      if (room.state!=='waiting') return err(res,'对局已经开始啦');
      if (room.guest && room.guest!==u.name) return err(res,'房间已经满员');
      if (room.host===u.name) return err(res,'不能加入自己创建的房间');
      room.guest = u.name; room.guestHero = b.hero||u.active; save();
      ok(res,{room:pubRoom(room)});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'GET /api/pk/room': async (req,res,url) => {
    const id = String(url.searchParams.get('id')||'').toUpperCase();
    const room = db.rooms[id];
    if (!room) return err(res,'房间不存在',404);
    const name = cleanName(url.searchParams.get('name')||'');
    ok(res,{room:pubRoom(room, name)});
  },
  'POST /api/pk/start': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const room = db.rooms[String(b.id||'').toUpperCase()];
      if (!room) return err(res,'房间不存在',404);
      if (room.host!==u.name) return err(res,'只有房主可以开始');
      if (!room.guest) return err(res,'等待好友加入');
      if (room.state!=='waiting') return ok(res,{room:pubRoom(room)});
      room.questions = genQuestions(room.rounds);
      room.state='playing'; room.cur=0; room.started=Date.now();
      room.curStart=Date.now();
      room.answers={}; room.scores={[room.host]:0};
      room.progress={[room.host]:0}; room.finished={};
      if (room.guest) { room.scores[room.guest]=0; room.progress[room.guest]=0; }
      save();
      ok(res,{room:pubRoom(room, u.name)});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'POST /api/pk/answer': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const room = db.rooms[String(b.id||'').toUpperCase()];
      if (!room || room.state!=='playing') return err(res,'对局未进行中');
      if (u.name!==room.host && u.name!==room.guest) return err(res,'你不在对局中');
      // 用玩家自己的进度，而不是共享的 room.cur：各自答各自的，互不阻塞
      room.progress = room.progress || {};
      if (room.progress[u.name]===undefined) room.progress[u.name]=0;
      const qi = room.progress[u.name];
      const q = room.questions[qi];
      if (!q) return ok(res,{room:pubRoom(room)});
      const key = u.name+'#'+qi;
      if (room.answers[key]!==undefined) return ok(res,{room:pubRoom(room, u.name)});
      const correct = Number(b.answer)===Number(q.answer);
      // 答错的词自动进生词本（服务端权威，跨设备同步）
      if (!correct && q.wid) {
        u.favs = u.favs||[];
        if (!u.favs.includes(q.wid)) { u.favs.push(q.wid); save(); }
      }
      const myHero = u.name===room.host ? room.hostHero : room.guestHero;
      const bond = u.bonds[myHero]||0;
      const tier = bondTier(bond);           // 0-5 级，等级越高得分越多
      let pts = correct ? 100 + tier*10 : 0; // 羁绊加分：Lv5 答对 +150
      // 贤者守护：本回合答错按等级回血、答对额外加分
      if (room.guard && room.guard[u.name]===qi) {
        pts = correct ? pts + 20 + tier*10 : 50 + tier*15;
      }
      // 疾风洞察：答对额外加分，随等级提升
      if (room.insight && room.insight[u.name]===qi && correct) pts += 20 + tier*15;
      room.answers[key] = {answer:Number(b.answer),correct,pts,ts:Date.now()};
      room.scores[u.name] = (room.scores[u.name]||0)+pts;
      // 自己答完立刻前进到下一题；两人各自完成后才结算
      room.progress[u.name] = qi+1;
      checkFinish(room);
      save();
      ok(res,{room:pubRoom(room, u.name), correct, pts});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'POST /api/pk/skill': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const room = db.rooms[String(b.id||'').toUpperCase()];
      if (!room || room.state!=='playing') return err(res,'对局未进行中');
      if (u.name!==room.host && u.name!==room.guest) return err(res,'你不在对局中');
      const type = String(b.type||'');
      /* 一局只能用一次技能：整局共享标记，与回合无关 */
      room.skillUsed = room.skillUsed || {};
      if (room.skillUsed[u.name]) return err(res,'本局技能已经用过了，下一局再战');
      const myHero = u.name===room.host ? room.hostHero : room.guestHero;
      const bond = u.bonds[myHero]||0;
      const foe = u.name===room.host ? room.guest : room.host;
      room.progress = room.progress || {};
      if (room.progress[u.name]===undefined) room.progress[u.name]=0;
      const myQi = room.progress[u.name];       // 自己的当前回合
      const foeQi = foe ? (room.progress[foe]||0) : 0; // 对手的当前回合
      const tier = bondTier(bond);              // 0-5 级
      if (type==='blind') {
        // 向对手扔迷雾：羁绊等级越高，对手选项模糊越久
        if (bond < 1) return err(res,'先背 1 个单词提升羁绊才能用技能哦');
        const dur = 3500 + tier*1600;           // Lv1≈5.1s … Lv5≈11.5s
        room.blind = { target:foe, until:Date.now()+dur, round:foeQi, from:u.name };
        room.skillUsed[u.name] = type;
      } else if (type==='guard') {
        // 守护：本回合答错按等级回血，答对额外加分（计分在 answer 里按 tier 处理）
        if (bond < 1) return err(res,'先背 1 个单词提升羁绊才能用技能哦');
        room.guard = room.guard||{};
        room.guard[u.name] = myQi;
        room.skillUsed[u.name] = type;
      } else if (type==='insight') {
        // 洞察：排除错误选项。Lv4 及以上一次排除 2 个，答对加分随等级提升
        if (bond < 1) return err(res,'先背 1 个单词提升羁绊才能用技能哦');
        const q = room.questions[myQi];
        let exclude=-1, exclude2=-1;
        if (q) {
          const wrongs = q.options.map((o,i)=>i).filter(i=>i!==q.answer);
          exclude = wrongs[Math.floor(Math.random()*wrongs.length)];
          if (tier>=4) {
            const rest = wrongs.filter(i=>i!==exclude);
            exclude2 = rest[Math.floor(Math.random()*rest.length)];
          }
        }
        room.insight = room.insight||{};
        room.insight[u.name] = myQi;
        room.skillUsed[u.name] = type;
        save();
        return ok(res,{room:pubRoom(room, u.name), exclude, exclude2, tier, myName:u.name});
      }
      save();
      ok(res,{room:pubRoom(room, u.name), tier});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'POST /api/pk/skip': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const room = db.rooms[String(b.id||'').toUpperCase()];
      if (!room || room.state!=='playing') return err(res,'对局未进行中');
      if (u.name!==room.host && u.name!==room.guest) return err(res,'你不在对局中');
      room.progress = room.progress || {};
      if (room.progress[u.name]===undefined) room.progress[u.name]=0;
      const qi=room.progress[u.name], key=u.name+'#'+qi;
      if (room.answers[key]===undefined && room.questions[qi]) {
        room.answers[key]={answer:-1,correct:false,pts:0,ts:Date.now()};
        room.progress[u.name]=qi+1;
        checkFinish(room);
        save();
      }
      ok(res,{room:pubRoom(room, u.name)});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'POST /api/pk/leave': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const room = db.rooms[String(b.id||'').toUpperCase()];
      if (!room) return ok(res);
      if (room.state==='finished') {
        // 结算
        const w=room.winner;
        if (w===u.name){ u.pkWin++; u.xp+=120; }
        else if (w!=='draw'){ u.pkLose++; u.xp+=40; }
        else u.xp+=60;
        u.level=Math.floor(u.xp/600)+1; u.rank=rankOf(u.xp);
        // 羁绊增长
        const hero = u.name===room.host?room.hostHero:room.guestHero;
        if (hero) u.bonds[hero]=(u.bonds[hero]||0)+8;
        save();
      }
      ok(res,{user:publicUser(u)});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'GET /api/pk/list': async (req,res) => {
    const list = Object.values(db.rooms).filter(r=>r.state==='waiting' && Date.now()-r.created<3600000)
      .slice(0,20).map(r=>({id:r.id, host:r.host, hostHero:r.hostHero, rounds:r.rounds, created:r.created}));
    ok(res,{rooms:list});
  },

  /* 邀请 */
  'POST /api/invite': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const to = cleanName(b.to);
      const target = findUser(to);
      if (!target) return err(res,'找不到这个玩家',404);
      db.invites = db.invites.filter(i=>Date.now()-i.ts<3600000);
      const inv = {id:uid(), from:u.name, to:target.name, room:b.room||'', hero:b.hero||u.active, ts:Date.now(), status:'pending'};
      db.invites.push(inv); save();
      ok(res,{invite:inv});
    } catch(e){ err(res,e.message,e.code||400); }
  },
  'GET /api/invites': async (req,res,url) => {
    const name = cleanName(url.searchParams.get('name'));
    db.invites = db.invites.filter(i=>Date.now()-i.ts<3600000);
    const list = db.invites.filter(i=>i.to.toLowerCase()===name.toLowerCase() && i.status==='pending');
    ok(res,{invites:list});
  },

  /* 留言 */
  'GET /api/chat': async (req,res,url) => {
    const withWho = cleanName(url.searchParams.get('with'));
    const me = cleanName(url.searchParams.get('me'));
    const eq=(a,b)=>String(a||'').toLowerCase()===String(b||'').toLowerCase();
    const msgs = db.msgs.filter(m=>(eq(m.from,me)&&eq(m.to,withWho))||(eq(m.from,withWho)&&eq(m.to,me))).slice(-80);
    ok(res,{msgs});
  },
  'POST /api/chat': async (req,res) => {
    try {
      const {b,u} = await authedBody(req);
      const to = cleanName(b.to);
      const target = findUser(to);
      if (!target) return err(res,'找不到这个玩家',404);
      const m = {id:uid(), from:u.name, to:target.name, text:String(b.text||'').slice(0,200), ts:Date.now()};
      db.msgs.push(m); if(db.msgs.length>2000) db.msgs=db.msgs.slice(-1000); save();
      ok(res,{msg:m});
    } catch(e){ err(res,e.message,e.code||400); }
  },

  /* 排行 */
  'GET /api/rank': async (req,res,url) => {
    let users = Object.values(db.users).filter(isRealUser);
    if (url.searchParams.get('scope') === 'friends') {
      const me = auth(cleanName(url.searchParams.get('name')), url.searchParams.get('token'));
      users = me && isRealUser(me)
        ? [me].concat((me.friends||[]).map(n=>findUser(n)).filter(isRealUser)) : [];
    }
    const list = users.sort((a,b)=>b.xp-a.xp).slice(0,20)
      .map((u,i)=>Object.assign({rankNo:i+1},publicUser(u)));
    ok(res,{list});
  }
};

// 两人都答完各自全部题目才算结束，按比分判胜负
function checkFinish(room) {
  const total = room.questions.length;
  const hDone = (room.progress[room.host]||0) >= total;
  const gDone = (!room.guest) || (room.progress[room.guest]||0) >= total;
  if (!hDone || !gDone) return;
  room.state = 'finished';
  const h=room.scores[room.host]||0, g=room.scores[room.guest]||0;
  room.winner = h===g ? 'draw' : (h>g ? room.host : room.guest);
}

// 羁绊等级：0-5 级，由背诵单词数累积的羁绊值决定，等级越高技能越强
function bondTier(bond){ bond=Number(bond)||0; return bond>=120?5:bond>=80?4:bond>=50?3:bond>=25?2:bond>=8?1:0; }

// 房间广播：精简传输（流畅度关键）。只回基础状态 + 当前玩家「自己这一题」，不再每次回全部题目。
function pubRoom(room, forName) {
  const base = {
    id:room.id, host:room.host, guest:room.guest,
    hostHero:room.hostHero, guestHero:room.guestHero,
    rounds:room.rounds, state:room.state,
    progress:room.progress||{},
    levelMode:room.levelMode||'mixed',
    scores:room.scores, winner:room.winner,
    total:room.questions.length,
    blind:room.blind||null
  };
  // 只把「我自己」的技能状态发给我，避免无用数据
  if (forName) {
    const qi = (room.progress && room.progress[forName]) || 0;
    base.myQi = qi;
    base.guardOn = !!(room.guard && room.guard[forName]===qi);
    base.insightOn = !!(room.insight && room.insight[forName]===qi);
    /* 一局一次技能：把自己整局是否已用过下发前端，用于禁用按钮 */
    base.skillUsed = !!((room.skillUsed||{})[forName]);
    base.answered = !!(room.answers && room.answers[forName+'#'+qi]!==undefined);
    if (room.state==='playing') {
      const q = room.questions[qi];
      // 只发当前这一题，且永不含 answer（防作弊）
      if (q) base.question = { type:q.type, q:q.q, options:q.options, pos:q.pos, level:q.level, wid:q.wid, word:q.word, meaning:q.meaning };
    }
  }
  return base;
}

const WORDS = (()=>{ try{ return require(path.join(PUB,'assets.js')) && null; }catch(e){ return null; } })();
// assets.js 是 window.GAME=...，Node 直接读文件解析
const GAME = (()=>{
  try {
    const s = fs.readFileSync(path.join(PUB,'assets.js'),'utf-8').replace(/^window\.GAME=/,'').replace(/;$/,'');
    return JSON.parse(s);
  } catch(e){ return {words:[]}; }
})();

function genQuestions(n) {
  const all = GAME.words||[];
  const cet4 = all.filter(w=>w.level==='cet4');
  const cet6 = all.filter(w=>w.level==='cet6');
  const pool = all.length ? all : [];
  const picked = [];
  const used = new Set();
  while (picked.length < n && used.size < pool.length) {
    // 四级 / 六级交替出题，确保两个水平的玩家都能打到自己的词
    const want = picked.length % 2 === 0 ? cet4 : cet6;
    const from = want.length ? want : pool;
    let i = Math.floor(Math.random()*from.length);
    let guard = 0;
    while (used.has(from[i].id) && guard++ < 200) i = Math.floor(Math.random()*from.length);
    if (used.has(from[i].id)) continue;
    used.add(from[i].id);
    const w = from[i];
    const type = Math.random()<0.5 ? 'c2e' : 'e2c';
    // 生成3个干扰项
    const distract = [];
    while (distract.length<3) {
      const j = Math.floor(Math.random()*pool.length);
      const dw = pool[j];
      const val = type==='c2e' ? dw.w : dw.m;
      const right = type==='c2e' ? w.w : w.m;
      if (val!==right && !distract.includes(val)) distract.push(val);
    }
    const answerVal = type==='c2e' ? w.w : w.m;
    const options = distract.concat([answerVal]).sort(()=>Math.random()-0.5);
    picked.push({
      type, q: type==='c2e' ? w.m : w.w,
      answer: options.indexOf(answerVal), level:w.level||'cet6',
      options, wid:w.id, word:w.w, meaning:w.m, pos:w.pos
    });
  }
  return picked;
}

/* ---------- 服务器 ---------- */
const server = http.createServer(async (req,res) => {
  const url = new URL(req.url, 'http://localhost');
  const key = req.method+' '+url.pathname;
  if (routes[key]) {
    try { return await routes[key](req,res,url); }
    catch(e){ console.error(key,e); return err(res, e.message||'服务器错误', e.code||500); }
  }
  if (url.pathname.startsWith('/api/')) return err(res,'接口不存在',404);
  staticFile(req,res,url.pathname);
});

// 清理离线会话（缓慢）
setInterval(()=>{
  const now=Date.now();
  for (const k in db.users) {
    const u=db.users[k];
    if (u.online && now-u.lastSeen>120000) { u.online=false; }
  }
  save();
}, 60000);

server.listen(PORT, '0.0.0.0', ()=>{
  console.log('六级有约 Online running on port '+PORT);
  console.log('db:', DB_PATH, 'users:', Object.keys(db.users).length);
});
