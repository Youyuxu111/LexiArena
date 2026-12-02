/* 六级有约 Online — 免登录背词 + 竞技场解锁制 */
const G = window.GAME;
const ALL_WORDS = G.words, HEROES = G.heroes, IMGS = G.imgs, DATA = G.data;
const WORDS = ALL_WORDS;
const LEVEL_NAME = {cet4:'四级 CET-4', cet6:'六级 CET-6'};
/* 词库排序：真实使用频率从高到低，背词顺序即高频→低频。
   词库自带的 freq 是粗分档（每档约 77 词且档内按字母序），直接用会出现
   “absence/absolute/absorb…”这种 ABC 顺序。因此用一份常用词优先级表细分：
   表内越靠前越常用，表外词再按 freq → rank → 收录序排。 */
const RANK_W = {S:3,A:2,B:1};
const CORE_ORDER = ('make,take,get,know,think,see,come,want,look,use,find,give,tell,work,call,try,ask,need,feel,become,leave,put,mean,keep,let,begin,seem,help,talk,turn,start,show,hear,play,run,move,like,live,believe,hold,bring,happen,write,provide,sit,stand,lose,pay,meet,include,continue,set,learn,change,lead,understand,watch,follow,stop,create,speak,read,allow,add,spend,grow,open,walk,win,offer,remember,consider,appear,buy,wait,serve,send,expect,build,stay,fall,cut,reach,remain,good,new,first,last,long,great,little,own,other,old,right,big,high,different,small,large,next,early,young,important,few,public,bad,same,able,local,late,hard,major,better,strong,possible,full,special,easy,clear,recent,certain,personal,short,single,medical,current,wrong,dead,fine,ready,dark,cold,heavy,hot,poor,happy,quick,time,year,people,way,day,man,thing,woman,life,child,world,school,state,family,student,group,country,problem,hand,part,place,case,week,company,system,program,question,government,number,night,point,home,water,room,mother,area,money,story,fact,month,study,book,eye,job,word,business,issue,side,kind,head,house,service,friend,father,power,hour,game,line,end,member,law,city,name,team,minute,idea,body,information,back,parent,face,level,office,door,health,person,art,war,history,party,result,morning,reason,research,food,moment,air,teacher')
  .split(',');
const CORE_RANK = {}; CORE_ORDER.forEach((w,i)=>{ CORE_RANK[w]=i; });
const WORD_ORDER = {}; ALL_WORDS.forEach((w,i)=>{ WORD_ORDER[w.id]=i; });
/* 排序主依据：真题词频 freq 从高到低（用户反馈：要按真题高频→低频，
   不再把 make/take 这类日常基础词排在最前）。同频档内用 CORE_RANK 让
   真正常用的先出现，避免档内按字母序；再按 rank(S>A>B)、收录序兜底。 */
const freqScore = w=>-((w.freq||0)*1000 + (RANK_W[w.rank]||0)*100);
const byFreq = (a,b)=>
  ((b.freq||0)-(a.freq||0)) ||
  ((RANK_W[b.rank]||0)-(RANK_W[a.rank]||0)) ||
  ((CORE_RANK[a.w]??10000)-(CORE_RANK[b.w]??10000)) ||
  ((WORD_ORDER[a.id]??0)-(WORD_ORDER[b.id]??0));
const _poolCache = {};
const wordPool = (lv)=>{
  const L = lv||S.level||'cet6';
  if(!_poolCache[L]) _poolCache[L] = ALL_WORDS.filter(w=> !w.level || w.level===L).sort(byFreq);
  return _poolCache[L];
};
const HERO = {}; HEROES.forEach(h=>HERO[h.id]=h);
/* 伙伴插画：首页轮播 + 相册 + 氛围背景 */
const SCENES = [
  {f:'birthday-crew.jpg',   t:'生日这天，大家都在', d:'背单词这条路，有人陪你一起走。'},
  {f:'street-kiss.jpg',     t:'街角的黄昏',       d:'累了就歇一会儿，回来继续上分。'},
  {f:'shopping-selfie.jpg', t:'胜利者的自拍',     d:'每一个记住的单词，都是你的战利品。'},
  {f:'night-market.jpg',    t:'夜市充电站',       d:'吃串串的时候，也别忘了复习两个词。'},
  {f:'pride-parade.jpg',    t:'为每一次进步欢呼', d:'今天也比昨天更接近目标。'},
  {f:'cartoon-party.jpg',   t:'一周年快乐',       d:'和朋友们一起，把坚持过成节日。'},
  {f:'park-picnic.jpg',     t:'草坪上的自习室',   d:'换个地方背词，效率也会变好。'},
  {f:'forest-fox.jpg',      t:'森林里的灵感',     d:'安静一点，专注眼前这个词。'},
  {f:'dinner-table.jpg',    t:'聚会也要背单词',   d:'朋友和单词，一个都不想落下。'},
  {f:'im-ok.jpg',           t:'我很好，每天都在进步', d:'保持节奏，慢慢来比较快。'},
  {f:'clove-graffiti.jpg',  t:'涂鸦墙上的宣言',   d:'今天的状态，由你自己定义。'},
  {f:'valorant-crew.jpg',   t:'全员出击',         d:'加上你，就是最完整的一队。'}
];
const sceneSrc = s => '/images/'+s.f;
/* 整站背景：20 张 3840×2160 高清 Key Art，按顺序来回轮换 */
/* 高清壁纸池：wallpaper-4k-01 ~ 20，首屏使用第 1 张 */
const BG_POOL = Array.from({length:20},(_,i)=>`keyart/wallpaper-4k-${String(i+1).padStart(2,'0')}.jpg`);
const AVATAR_SCENES = ['birthday-crew.jpg','street-kiss.jpg','shopping-selfie.jpg','night-market.jpg','pride-parade.jpg','cartoon-party.jpg','park-picnic.jpg','forest-fox.jpg','dinner-table.jpg','im-ok.jpg','clove-graffiti.jpg','valorant-crew.jpg'];
function avatarSrc(a){
  const v=String(a||'jett');
  if(v.startsWith('scene:')) return '/images/'+v.slice(6).replace(/[^a-z0-9._-]/gi,'');
  if(v.startsWith('keyart:')) return '/images/keyart/'+v.slice(7).replace(/[^a-z0-9._-]/gi,'');
  if(v.startsWith('up:')) return '/avatars/'+v.slice(3).replace(/[^a-z0-9_-]/gi,'')+'.jpg';
  if(v.startsWith('local:')) return localStorage.getItem('six_avatar_local')||IMGS.jett;
  return IMGS[v]||IMGS.jett;
}
const $ = (s,r)=> (r||document).querySelector(s);
window.addEventListener('error',e=>{ document.title='JSERROR: '+e.message+' @'+(e.filename||'')+':'+(e.lineno||0)+':'+(e.colno||0); });
const $$ = (s,r)=> Array.from((r||document).querySelectorAll(s));
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const UNLOCK_AT = 80;
const HERO_COST = 40;   // 解锁一位英雄所需单词币

const S = {
  me:null, token:null, view:'words', arenaTab:'friends', level:null,
  friends:[], friendReqs:[], invites:[], room:null, poll:null, lobbyPoll:null, chatPoll:null, chatWith:null,
  learned:new Set(), favs:new Set(), bonds:{}, heroes:['jett'], active:'jett', localXp:0,
  coinEarned:0, coinSpent:0, coinDay:'', coinWordIds:[],
  daily:null, mastery:{},
  studyMode:'flash', flashIdx:0, flipped:false,
  wordIdx:0, exclude:-1, exclude2:-1, excludeRound:-1, blindRound:-1,
  reviewIdx:0, reviewFlipped:false, reviewMode:'quiz',
  sceneIdx:0, sceneTimer:null,
  groupDone:new Set(),          /* 已通过【复习关】的关卡 ID */
  reviewPass:{},                /* 复习关中已答对的词：{gid:[wordId]} */
  reviewQuizPass:{},            /* 复习关中“选择词意”已答对的词：{gid:[wordId]} */
  reviewSpellPass:{},           /* 复习关中“拼写单词”已答对的词：{gid:[wordId]} */
  activeGroup:-1,               /* 当前正在学习/复习的组索引 */
  checkinDays:new Set(),        /* 打卡日历：已打卡日期集合 */
  checkinDaily:{day:'',count:0},/* 当天累计背词（两赛道合计，跨天归零），满 50 自动打卡 */
  avatar:'jett', rankScope:'friends', studyStage:'learn', lessonOpen:false,
  levelData:{}                  /* 四级/六级两套独立学习档案 */
};
const coins = ()=> Math.max(0, S.coinEarned - S.coinSpent);

/* ---------- 四级 / 六级双系统：学习数据按赛道隔离 ----------
   隔离：单词、难词本、记忆强度、关卡与复习进度、学习位置、今日计数
   共用：账号、好友、PK/排行榜、英雄羁绊与单词币、阅读、作文模板、打卡日历 */
const LV_FIELDS=['learned','favs','mastery','groupDone','reviewPass','reviewQuizPass',
  'reviewSpellPass','activeGroup','flashIdx','wordIdx','reviewIdx','studyMode','reviewMode','daily'];
const SET_FIELDS=['learned','favs','groupDone'];
function packLevel(lv){
  if(!lv) return;
  const o={};
  LV_FIELDS.forEach(k=>{
    const v=S[k];
    o[k]=SET_FIELDS.includes(k) ? [...v] : (v&&typeof v==='object' ? JSON.parse(JSON.stringify(v)) : v);
  });
  S.levelData[lv]=o;
}
function applyLevel(lv){
  if(!lv) return;
  const o=S.levelData[lv]||{};
  LV_FIELDS.forEach(k=>{
    const v=o[k];
    if(SET_FIELDS.includes(k)) S[k]=new Set(v||[]);
    else if(v&&typeof v==='object') S[k]=JSON.parse(JSON.stringify(v));
    else if(v!==undefined && v!==null && v!=='') S[k]=v;
    else S[k]=(k==='activeGroup'?-1:(k==='daily'?null:(k==='studyMode'?'flash':(k==='reviewMode'?'quiz':0))));
  });
  if(!S.studyMode) S.studyMode='flash';
  if(!S.reviewMode) S.reviewMode='quiz';
  /* 数值/索引字段做边界收敛，防止脏值导致复习队列越界 */
  ['flashIdx','wordIdx','reviewIdx'].forEach(k=>{ if(!Number.isFinite(S[k])||S[k]<0) S[k]=0; });
}
function switchLevel(lv){
  if(!LEVEL_NAME[lv]) return;
  const changed = S.level && S.level!==lv;
  if(changed) packLevel(S.level);
  S.level=lv;
  applyLevel(lv);
  /* 切换赛道 = 换一套系统，清空所有临时/本题态，避免把 A 赛道的按钮状态带进 B 赛道 */
  S._rq=null; S.flipped=false; S.reviewFlipped=false;
  S.exclude=-1; S.exclude2=-1; S.excludeRound=-1; S.blindRound=-1;
  return changed;
}

function loadLocal(){
  try{
    const d = JSON.parse(localStorage.getItem('six_youyue_v2')||'{}');
    S.token=d.token||null; S.me=d.me||null;
    S.learned=new Set(d.learned||[]); S.favs=new Set(d.favs||[]);
    S.bonds=d.bonds||{jett:0}; S.heroes=d.heroes||['jett']; S.active=d.active||'jett';
    S.localXp=d.localXp||0; S.daily=d.daily||null;
    S.coinEarned=d.coinEarned||0; S.coinSpent=d.coinSpent||0;
    S.coinDay=d.coinDay||''; S.coinWordIds=d.coinWordIds||[];
    S.level=d.level||null; S.mastery=d.mastery||{};
    S.studyMode=d.studyMode||'flash'; S.flashIdx=d.flashIdx||0; S.flipped=false;
    S.reviewMode=d.reviewMode||'quiz';
    S.groupDone=new Set(d.groupDone||[]);
    S.reviewPass=d.reviewPass||{};
    S.reviewQuizPass=d.reviewQuizPass||{};
    S.reviewSpellPass=d.reviewSpellPass||{};
    /* 兼容旧存档：以前只有一套 through 记录，两种模式都算已过 */
    Object.keys(S.reviewPass).forEach(gid=>{
      if(!S.reviewQuizPass[gid]) S.reviewQuizPass[gid]=S.reviewPass[gid].slice();
      if(!S.reviewSpellPass[gid]) S.reviewSpellPass[gid]=S.reviewPass[gid].slice();
    });
    S.activeGroup=d.activeGroup??-1;
    S.checkinDays=new Set(d.checkinDays||[]);
    S.checkinDaily=(d.checkinDaily&&typeof d.checkinDaily==='object')?d.checkinDaily:{day:'',count:0};
    S.avatar=d.avatar||(d.me&&d.me.avatar)||d.active||'jett';
    /* 双赛道档案：新存档直接读 levelData；旧存档把当前这一套迁到它所属赛道 */
    S.levelData = (d.levelData&&typeof d.levelData==='object') ? d.levelData : {};
    if(!d.levelData){
      const lv=d.level||'cet6';
      S.levelData[lv]={
        learned:[...S.learned], favs:[...S.favs], mastery:JSON.parse(JSON.stringify(S.mastery)),
        groupDone:[...S.groupDone], reviewPass:JSON.parse(JSON.stringify(S.reviewPass)),
        reviewQuizPass:JSON.parse(JSON.stringify(S.reviewQuizPass)),
        reviewSpellPass:JSON.parse(JSON.stringify(S.reviewSpellPass)),
        activeGroup:S.activeGroup, flashIdx:S.flashIdx, wordIdx:S.wordIdx,
        reviewIdx:S.reviewIdx, studyMode:S.studyMode, reviewMode:S.reviewMode, daily:S.daily
      };
    }
    /* 把另一套缺失的字段补全，保证切换时不会拿到 undefined */
    ['cet4','cet6'].forEach(lv=>{
      const cur=S.levelData[lv]||(S.levelData[lv]={});
      LV_FIELDS.forEach(k=>{
        if(cur[k]===undefined){
          cur[k]=(k==='learned'||k==='favs'||k==='groupDone')?[]:
            (k==='activeGroup'?-1:
             (k==='daily'?null:
              (k==='studyMode'?'flash':
               (k==='reviewMode'?'quiz':
                (k==='mastery'||k==='reviewPass'||k==='reviewQuizPass'||k==='reviewSpellPass'?{}:0)))));
        }
      });
    });
    if(S.level) applyLevel(S.level);
  }catch(e){}
}
function saveLocal(){
  if(S.level) packLevel(S.level);   /* 先把当前赛道的进度写进它自己的档案 */
  localStorage.setItem('six_youyue_v2',JSON.stringify({
    token:S.token, me:S.me, learned:[...S.learned], favs:[...S.favs],
    bonds:S.bonds, heroes:S.heroes, active:S.active, localXp:S.localXp, daily:S.daily,
    coinEarned:S.coinEarned, coinSpent:S.coinSpent, coinDay:S.coinDay, coinWordIds:S.coinWordIds,
    level:S.level, mastery:S.mastery,
    studyMode:S.studyMode, flashIdx:S.flashIdx, reviewMode:S.reviewMode,
    groupDone:[...S.groupDone], reviewPass:S.reviewPass,
    reviewQuizPass:S.reviewQuizPass, reviewSpellPass:S.reviewSpellPass,
    activeGroup:S.activeGroup,
    checkinDays:[...S.checkinDays], checkinDaily:S.checkinDaily, avatar:S.avatar,
    levelData:S.levelData
  }));
}
function todayKey(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function dailyCount(){
  if(!S.daily || S.daily.day!==todayKey()) S.daily={day:todayKey(),count:0};
  return S.daily.count;
}
function addDaily(){
  if(!S.daily || S.daily.day!==todayKey()) S.daily={day:todayKey(),count:0};
  S.daily.count++;
  return S.daily.count;
}
// 背词领币：新词、复习都算；同一个词每天最多领 1 币，防止反复刷同一个词
function earnCoin(id){
  if(S.coinDay!==todayKey()){ S.coinDay=todayKey(); S.coinWordIds=[]; }
  if(S.coinWordIds.includes(id)) return false;
  S.coinWordIds.push(id);
  S.coinEarned++;
  return true;
}
const dailyDone = ()=> dailyCount()>=50;
const ESSAY_UNLOCK=50;
/* 竞技场与作文模板已全面开放，不再与背词量绑定 */
const arenaUnlocked = ()=> true;
const remainUnlock = ()=> 0;

async function api(path, method, data){
  const opt={method:method||'GET',headers:{'Content-Type':'application/json'}};
  if(data){
    data = Object.assign({},data);
    if(S.token && S.me && path!=='/register' && path!=='/login'){
      data.name=S.me.name; data.token=S.token;
    }
    opt.body=JSON.stringify(data);
  }
  const r=await fetch('/api'+path,opt);
  let j; try{ j=await r.json(); }catch(e){ const er=new Error('服务器开小差了'); er.status=r.status||0; throw er; }
  if(!r.ok || j.ok===false){ const er=new Error(j.error||'请求失败'); er.status=r.status||400; throw er; }
  return j;
}
function toast(msg){
  let box=$('#toast');
  if(!box){ box=document.createElement('div'); box.id='toast'; document.body.appendChild(box); }
  const t=document.createElement('div'); t.className='toast'; t.textContent=msg;
  box.appendChild(t); setTimeout(()=>t.remove(),2800);
}
function speak(text,lang){
  if(!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang=lang||'en-US'; u.rate=.85; speechSynthesis.speak(u);
}
const bondOf = id => S.bonds[id]||0;
const BOND_STEPS=[0,8,25,50,80,120];   // 五级羁绊阈值：Lv1=8, Lv2=25, Lv3=50, Lv4=80, Lv5=120（每级≈累计背词数）
const bondLevel = id => { const b=bondOf(id); return b>=120?5:b>=80?4:b>=50?3:b>=25?2:b>=8?1:0; };
function bondProgress(id){
  const b=bondOf(id), lv=bondLevel(id);
  if(lv>=5) return 100;
  const lo=BOND_STEPS[lv], hi=BOND_STEPS[lv+1];
  return Math.round((b-lo)/(hi-lo)*100);
}
const speakZh = text => speak(text,'zh-CN');

/* SVG 图标库（禁止 emoji，统一用矢量图标） */
const ICN = {
  coin:'<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 010 3h-3a1.5 1.5 0 000 3h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  book:'<svg viewBox="0 0 24 24" class="ic"><path d="M6 2h12a1 1 0 011 1v18l-3-2-3 2-3-2-3 2V3a1 1 0 011-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 7h6M9 11h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  doc:'<svg viewBox="0 0 24 24" class="ic"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14 2v6h6M8 13h8M8 17h6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  headphones:'<svg viewBox="0 0 24 24" class="ic"><path d="M4 14a8 8 0 0116 0M4 14v4a2 2 0 002 2h1v-6H6a2 2 0 00-2 2zM20 14v4a2 2 0 01-2 2h-1v-6h1a2 2 0 012 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  trophy:'<svg viewBox="0 0 24 24" class="ic"><path d="M6 4h12v3a6 6 0 01-12 0V4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 5H3v2a3 3 0 003 3M18 5h3v2a3 3 0 01-3 3M9 13v4h6v-4M7 21h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  sword:'<svg viewBox="0 0 24 24" class="ic"><path d="M14.5 3l5 5L9 18.5l-2-2L14.5 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7 17l-4 4M5 15l-2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  target:'<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  refresh:'<svg viewBox="0 0 24 24" class="ic"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5M21 12a9 9 0 01-15 6.7L3 16M3 21v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock:'<svg viewBox="0 0 24 24" class="ic"><rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V7a4 4 0 018 0v4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  check:'<svg viewBox="0 0 24 24" class="ic"><path d="M5 12l5 5L20 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cross:'<svg viewBox="0 0 24 24" class="ic"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  speaker:'<svg viewBox="0 0 24 24" class="ic"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8a5 5 0 010 8M18.5 5.5a9 9 0 010 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  star:'<svg viewBox="0 0 24 24" class="ic"><path d="M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7z" fill="currentColor"/></svg>',
  pen:'<svg viewBox="0 0 24 24" class="ic"><path d="M3 17.2V21h3.8L17 10.8 13.2 7 3 17.2zM20.7 7.1l-3-3a1 1 0 00-1.4 0l-2 2 3.4 3.4 2-2a1 1 0 000-1.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  fire:'<svg viewBox="0 0 24 24" class="ic"><path d="M12 2s4 4 4 8a4 4 0 11-8 0c0-2 1-3 1-3s-3 1-3 5a6 6 0 1012 0c0-6-6-10-6-10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  grid:'<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="3" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="3" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="13" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="13" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  user:'<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  chart:'<svg viewBox="0 0 24 24" class="ic"><path d="M3 3v18h18M7 14l3-3 3 3 5-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gamepad:'<svg viewBox="0 0 24 24" class="ic"><rect x="2" y="7" width="20" height="10" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 12h3M8.5 10.5v3M15 11h.01M17 13h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};
/* 小游戏原创线性插画：统一圆角、双色描边、无表情符号 */
/* 捷风（Jett）主题：风刃 / 飞刀 / 回旋标，青绿高光 */
const GAME_ART = {
  /* 速记：三把疾风飞刀 + 速度轨迹 */
  speed:'<svg viewBox="0 0 64 64" class="game-svg" aria-hidden="true"><defs><linearGradient id="jettA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8fff2"/><stop offset="1" stop-color="#39e6c0"/></linearGradient></defs><path d="M8 44c10 2 16-2 20-10" fill="none" stroke="#8ff5dd" stroke-width="2" stroke-linecap="round" opacity=".55"/><path d="M12 54c12 0 20-6 24-16" fill="none" stroke="#8ff5dd" stroke-width="2" stroke-linecap="round" opacity=".35"/><path d="M26 40L50 8l6 4-22 34-10 2 2-8z" fill="url(#jettA)" stroke="#eafff8" stroke-width="1"/><path d="M32 50L56 26l4 5-21 23-10 1 3-5z" fill="url(#jettA)" stroke="#eafff8" stroke-width="1" opacity=".9"/><path d="M18 54L34 36l5 4-14 16-7 1v-3z" fill="url(#jettA)" stroke="#eafff8" stroke-width="1" opacity=".85"/></svg>',
  /* 拼写：风旋环抱字母 A */
  spell:'<svg viewBox="0 0 64 64" class="game-svg" aria-hidden="true"><defs><linearGradient id="jettB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eafff8"/><stop offset="1" stop-color="#4fd8e8"/></linearGradient></defs><path d="M32 6a26 26 0 0124 16" fill="none" stroke="#8ff5dd" stroke-width="2.5" stroke-linecap="round" opacity=".7"/><path d="M58 34a26 26 0 01-18 23" fill="none" stroke="#8ff5dd" stroke-width="2.5" stroke-linecap="round" opacity=".7"/><path d="M23 48L32 18l10 30M27 37h11" fill="none" stroke="url(#jettB)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 8l8-2-2 8-4-2-2-4z" fill="url(#jettB)"/></svg>',
  /* 错题：风盾 + 勾，回到复习队列 */
  fav:'<svg viewBox="0 0 64 64" class="game-svg" aria-hidden="true"><defs><linearGradient id="jettC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8fff2"/><stop offset="1" stop-color="#39e6c0"/></linearGradient></defs><path d="M32 5l22 8v17c0 15-9 24-22 30C19 54 10 45 10 30V13l22-8z" fill="none" stroke="#8ff5dd" stroke-width="2.5" opacity=".75"/><path d="M32 11l16 6v13c0 11-6 18-16 23-10-5-16-12-16-23V17l16-6z" fill="rgba(80,220,190,.10)" stroke="#d8fff2" stroke-width="1"/><path d="M22 32l7 7 15-16" fill="none" stroke="url(#jettC)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

/* 打卡：当天两赛道合计背满 CHECKIN_GOAL 个新词自动打卡，无需手动点击 */
const CHECKIN_GOAL = 50;
function autoCheckinOnLearn(){
  const tk=todayKey();
  if(!S.checkinDaily || S.checkinDaily.day!==tk) S.checkinDaily={day:tk,count:0};
  S.checkinDaily.count++;
  const already=S.checkinDays.has(tk);
  if(!already && S.checkinDaily.count>=CHECKIN_GOAL){
    S.checkinDays.add(tk);
    return true;   // 本次刚好达成打卡
  }
  return false;
}

/* 打卡日历 */
function renderCalendar(){
  const now=new Date();
  const y=now.getFullYear(), m=now.getMonth();
  const firstDay=new Date(y,m,1).getDay();
  const daysInMonth=new Date(y,m+1,0).getDate();
  const today=now.getDate();
  const tk=todayKey();
  const monthNames=['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
  const headers=['日','一','二','三','四','五','六'];
  let html=`<div class="cal-title"><b>${y}年 ${monthNames[m]}</b><span>已打卡 ${S.checkinDays.size} 天</span></div>`;
  html+='<div class="checkin-calendar">';
  headers.forEach(h=>html+=`<div class="cal-header">${h}</div>`);
  for(let i=0;i<firstDay;i++) html+='<div class="cal-day other"></div>';
  for(let d=1;d<=daysInMonth;d++){
    const dk=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    const checked=S.checkinDays.has(dk);
    const isToday=d===today;
    /* 已打卡：深色磨砂玻璃 + 日期下方画一个小对勾（SVG），不可点击取消 */
    const tick='<span class="cal-done"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    html+=`<div class="cal-day ${isToday?'today':''} ${checked?'checked':''}" title="${checked?'已打卡':'当天背满 50 词自动打卡'}"><span class="cal-num">${d}</span>${checked?tick:''}</div>`;
  }
  html+='</div>';
  return html;
}

/* ---------- 关卡制：每关 50 词，【背词关】→【复习关】→ 下一关 ---------- */
const GROUP_SIZE = 50;
const groupId = (lv,idx)=> (lv||S.level||'cet6')+'_'+idx;
function wordGroups(lv){
  const pool=wordPool(lv);
  const gs=[];
  for(let i=0;i<pool.length;i+=GROUP_SIZE) gs.push(pool.slice(i,i+GROUP_SIZE));
  return gs;
}
/* 本关复习已通过的词 id 列表（兼容旧结构） */
function reviewPassed(gid){
  return S.reviewPass[gid]||[];
}
function markReviewPass(gid,wordId,mode){
  const shared=S.reviewPass[gid]||(S.reviewPass[gid]=[]);
  if(!shared.includes(wordId)) shared.push(wordId);
  const key=mode==='spell'?'reviewSpellPass':'reviewQuizPass';
  const arr=S[key][gid]||(S[key][gid]=[]);
  if(!arr.includes(wordId)) arr.push(wordId);
  saveLocal();
}
/* 当前复习模式下，该词是否已答对 */
function modePassed(gid,wordId,mode){
  const key=mode==='spell'?'reviewSpellPass':'reviewQuizPass';
  return (S[key][gid]||[]).includes(wordId);
}
/* 本关两种复习模式是否都全部答对 */
function allModesPassed(gid){
  const parts=gid.split('_'), lv=parts.slice(0,-1).join('_')||S.level, idx=Number(parts[parts.length-1]);
  const g=wordGroups(lv)[idx];
  if(!g) return false;
  return g.every(w=>modePassed(gid,w.id,'quiz')&&modePassed(gid,w.id,'spell'));
}
/* 关卡状态机：completed / locked / reviewing / learning */
function groupInfo(idx,lv){
  const L=lv||S.level;
  const gs=wordGroups(L);
  if(idx<0||idx>=gs.length) return {state:'locked',group:[],learned:0,total:0,passed:0,idx};
  const g=gs[idx], gid=groupId(L,idx);
  /* 本关全部 50 词必须都在“认识自测”里掌握，才计入背词完成 */
  const learnedInG=g.filter(w=>S.learned.has(w.id)).length;
  const passed=reviewPassed(gid).filter(id=>g.some(w=>w.id===id)).length;
  const reviewDone=S.groupDone.has(gid);
  const prevDone = idx===0 || S.groupDone.has(groupId(L,idx-1));
  const quizDone=g.filter(w=>modePassed(gid,w.id,'quiz')).length;
  const spellDone=g.filter(w=>modePassed(gid,w.id,'spell')).length;
  const base={group:g,learned:learnedInG,total:g.length,passed,quizDone,spellDone,idx,gid};
  if(reviewDone) return Object.assign(base,{state:'completed'});
  if(!prevDone) return Object.assign(base,{state:'locked'});
  if(learnedInG>=g.length) return Object.assign(base,{state:'reviewing'});
  return Object.assign(base,{state:'learning'});
}
function currentGroupIdx(lv){
  const L=lv||S.level;
  const gs=wordGroups(L);
  for(let i=0;i<gs.length;i++){
    const st=groupInfo(i,L).state;
    if(st==='learning'||st==='reviewing') return i;
  }
  return gs.length ? gs.length-1 : -1;
}
function totalGroups(lv){ return wordGroups(lv||S.level).length; }
/* 当前正在进行的那一关（用于顶部“继续学习”） */
function currentStage(){
  const idx=currentGroupIdx();
  const info=groupInfo(idx);
  return {idx,info,stage:info.state==='reviewing'?'review':'learn'};
}

/* 记忆强度：0-5 级，忘了归零，记住逐级提升 */
function updateMastery(id, ok){
  const e = S.mastery[id] || {box:0, seen:0, right:0, wrong:0, due:0};
  e.seen++;
  if(ok){
    e.right++; e.box=Math.min(5,e.box+1);
    const gaps=[0,10*60e3,24*3600e3,3*24*3600e3,7*24*3600e3,15*24*3600e3];
    e.due=Date.now()+gaps[e.box];
    if(e.box>=3 && S.favs.has(id)) S.favs.delete(id);
  }else{
    e.wrong++; e.box=0; e.due=Date.now();
    S.favs.add(id);
  }
  S.mastery[id]=e; saveLocal(); syncProgress();
}
// 复习队列 = 当前关卡这一组的全部单词，未通过的排前面，错得多的优先
function reviewQueue(){
  const idx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
  const info=groupInfo(idx);
  const g=(info.group&&info.group.length)?info.group:wordPool();
  const gid=groupId(S.level,idx);
  const passed=new Set(reviewPassed(gid));
  const mode=S.reviewMode||'quiz';
  const scored=g.map(w=>{
    const e=S.mastery[w.id]||{};
    return {w,pass:modePassed(gid,w.id,mode)?1:0,wrong:e.wrong||0};
  });
  scored.sort((a,b)=> (a.pass-b.pass) || (b.wrong-a.wrong));
  return scored.map(x=>x.w);
}

/* 开头选择四级 / 六级 */
function showLevelGate(force){
  const gate=$('#levelGate'); if(!gate) return;
  gate.innerHTML=`<div class="gate-bg" style="background:linear-gradient(180deg,rgba(9,14,20,.86),rgba(9,14,20,.94)),url('/images/clove-graffiti.jpg') center 35%/cover;padding:40px 34px;border:1px solid var(--line);box-shadow:0 24px 80px rgba(0,0,0,.7);clip-path:polygon(0 0,calc(100% - 26px) 0,100% 26px,100% 100%,26px 100%,0 calc(100% - 26px))">
    <div class="gate-head"><div class="gate-logo">6</div><h2>选择你的赛道</h2>
      <p>一个账号，两套独立系统：单词、关卡、复习进度和难词本各自记录，互不干扰。<br>排行榜、PK 竞技场、阅读真题与作文模板两赛道通用。</p></div>
    <div class="gate-cards">
      <button class="gate-card cet4 ${S.level==='cet4'?'on':''}" data-level="cet4">
        <span class="gate-kicker">COLLEGE ENGLISH TEST · BAND 4</span>
        <span class="gate-num">四级</span><span class="gate-en">CET-4</span>
        <span class="gate-desc">${ALL_WORDS.filter(w=>w.level==='cet4').length} 个四级高频词 · 基础夯实，稳步上分</span>
        <span class="gate-go">进入四级赛道 →</span>
      </button>
      <button class="gate-card cet6 ${S.level==='cet6'?'on':''}" data-level="cet6">
        <span class="gate-kicker">COLLEGE ENGLISH TEST · BAND 6</span>
        <span class="gate-num">六级</span><span class="gate-en">CET-6</span>
        <span class="gate-desc">${ALL_WORDS.filter(w=>w.level==='cet6').length} 个六级真题词 · 高频冲刺，直击考点</span>
        <span class="gate-go">进入六级赛道 →</span>
      </button>
    </div>
    ${force?'<button class="btn ghost" id="gateCancel" style="margin-top:20px">先不切换</button>':''}
  </div>`;
  gate.classList.add('on');
  $$('.gate-card',gate).forEach(b=>b.onclick=()=>{
    const lv=b.dataset.level;
    const changed = S.level!==lv;
    switchLevel(lv); saveLocal(); gate.classList.remove('on'); render();
    toast(changed?`已切换到 ${LEVEL_NAME[lv]}，两套学习进度互不干扰`:`当前就是 ${LEVEL_NAME[lv]}`);
  });
  if($('#gateCancel',gate)) $('#gateCancel',gate).onclick=()=>gate.classList.remove('on');
}
function setLevel(level){ switchLevel(level); saveLocal(); render(); }

function setView(v){
  if(S.sceneTimer){ clearInterval(S.sceneTimer); S.sceneTimer=null; }
  S.view=v; render();
}

function ensureGlobalCompanion(){
  const box=$('#globalCompanion'), stage=$('#global3d');
  if(!box||!stage) return;
  const h=HERO[S.active]||HERO.jett;
  if(location.search.includes('no3d')||!window.Companion3D){ box.style.display='none'; return; }
  box.style.display='';
  if(stage.dataset.hero!==h.id){
    stage.dataset.hero=h.id;
    box.style.setProperty('--buddy',h.color||'#ff4655');
    Companion3D.mount(stage,h.color||'#ff4655');
    const bubble=$('#gcBubble'); if(bubble) bubble.textContent=`我是 ${h.name}，这一程我陪你。`;
  }
  const talk=$('#gcTalk');
  if(talk&&!talk.dataset.bound){
    talk.dataset.bound='1';
    talk.onclick=(e)=>{ e.stopPropagation(); openAIChat(); };
  }
  if(box&&!box.dataset.clickBound){
    box.dataset.clickBound='1';
    box.onclick=()=>openAIChat();
    box.onkeydown=(e)=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openAIChat(); } };
  }
}

function render(){
  const app=$('#app');
  document.body.className = S.view==='words' ? 'view-words' : '';
  app.innerHTML = `<div class="sidebar">
      <div class="brand" id="brandBtn"><div class="mk">6</div><h1>六级有约<small>LEXICAL ARENA</small></h1></div>
      <div class="side-foot">LEXICAL<br>ARENA<br>2026</div>
    </div>
    ${topbar()}
    <main class="main"><div class="wrap">
      <div class="view ${S.view==='home'?'on':''}" id="v-home"></div>
      <div class="view ${S.view==='words'?'on':''}" id="v-words"></div>
      <div class="view ${S.view==='favs'?'on':''}" id="v-favs"></div>
      <div class="view ${S.view==='heroes'?'on':''}" id="v-heroes"></div>
      <div class="view ${S.view==='reading'?'on':''}" id="v-reading"></div>
      <div class="view ${S.view==='listening'?'on':''}" id="v-listening"></div>
      <div class="view ${S.view==='essay'?'on':''}" id="v-essay"></div>
      <div class="view ${S.view==='games'?'on':''}" id="v-games"></div>
      <div class="view ${S.view==='arena'?'on':''}" id="v-arena"></div>
      <div class="view ${S.view==='rank'?'on':''}" id="v-rank"></div>
    </div></main>
    <div class="modal" id="heroModal"></div>
    <div class="modal" id="loginModal"></div>
    <div class="modal" id="avatarModal"></div>
    <div id="levelGate"></div>
    <div id="toast"></div>`;
  bindTop();
  syncArcNav();
  ({home:renderHome,words:renderWords,favs:renderFavs,heroes:renderHeroes,reading:renderReading,
    listening:renderListening,essay:renderEssay,games:renderGames,arena:renderArena,rank:renderRank}[S.view]||renderWords)();
  if(!S.level) showLevelGate();
  ensureGlobalCompanion();
}

function topbar(){
  const me=S.me;
  return `<div class="topbar">
    <div class="userbar">
      <button class="level-chip" id="levelChip" title="切换四级 / 六级">${S.level==='cet4'?'CET-4':'CET-6'}<span>切换赛道</span></button>
      ${me?`<div class="mini-stat"><b>${esc(me.rank||'青铜')}</b><span>段位</span></div>`:''}
      <div class="mini-stat"><b>${S.learned.size}</b><span>已背</span></div>
      <div class="mini-stat coin"><b>${coins()}</b><span>单词币</span></div>
      <div class="uchip" id="userChip" title="从图库更换头像"><img src="${avatarSrc(S.avatar||(me&&me.avatar))}"><div class="tx"><b>${me?esc(me.name):'学习游客'}</b><span>${me?'Lv.'+(me.level||1):'选择我的头像'}</span></div><svg viewBox="0 0 24 24"><path d="M8 10l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></div>
      ${me?`<button class="btn sm ghost" id="logoutBtn">退出</button>`:`<button class="btn sm gold" id="loginEntry">登录 / 注册</button>`}
    </div></div>`;
}
/* ---------- 右侧半圆弧导航：DOM 常驻，点击平滑滑到弧线居中 ---------- */
const ARC_ITEMS=[['home','基地'],['words','背单词'],['favs','难词本'],['heroes','英雄池'],['reading','阅读'],['listening','听力'],['essay','作文'],['games','小游戏'],['arena','竞技场'],['rank','排行榜']];
function initArcNav(){
  const box=$('#arcNav'); if(!box||box.dataset.ready) return;
  box.dataset.ready='1';
  box.innerHTML=ARC_ITEMS.map(([k,t])=>`<button type="button" data-v="${k}" aria-label="${t}"><span class="an-t">${t}</span><span class="badge"></span></button>`).join('');
  $$('#arcNav button').forEach(b=>b.onclick=()=>setView(b.dataset.v));
  window.addEventListener('resize',layoutArc);
  syncArcNav();
}
function syncArcNav(){
  const box=$('#arcNav'); if(!box) return;
  $$('#arcNav button').forEach(b=>{
    const k=b.dataset.v;
    b.classList.toggle('on',S.view===k);
    if(k==='essay') b.classList.toggle('locked',!dailyDone());
    if(k==='arena'){
      b.classList.toggle('locked',!arenaUnlocked());
      const n=S.invites.length+S.friendReqs.length, badge=b.querySelector('.badge');
      /* 收到好友/PK申请亮红点；正在竞技场查看时消掉 */
      const show=arenaUnlocked()&&n>0&&!(S.view==='arena'&&S.arenaTab==='friends');
      badge.textContent=show?'':'';
      b.classList.toggle('has-alert',show);
    }
  });
  layoutArc();
}
function layoutArc(){
  const box=$('#arcNav'); if(!box) return;
  const btns=[...box.querySelectorAll('button')]; if(!btns.length) return;
  let ai=btns.findIndex(b=>b.classList.contains('on')); if(ai<0) ai=0;
  const W=window.innerWidth, H=window.innerHeight;
  const cx=-20, cy=H*0.47, R=Math.min(280,H*0.32+30), step=18, N=btns.length;
  btns.forEach((b,i)=>{
    let d=i-ai;
    if(d>N/2) d-=N;
    if(d<-N/2) d+=N;
    const a=d*step*Math.PI/180;
    const sc=Math.max(.58,1-Math.abs(d)*0.09);
    const op=Math.abs(d)>4.2?0:Math.max(.18,1-Math.abs(d)*0.17);
    b.style.setProperty('--x',(cx+R*Math.cos(a)).toFixed(1)+'px');
    b.style.setProperty('--y',(cy+R*Math.sin(a)).toFixed(1)+'px');
    b.style.setProperty('--sc',sc.toFixed(3));
    b.style.setProperty('--op',op.toFixed(3));
    b.style.zIndex=String(50-Math.round(Math.abs(d)));
    b.style.pointerEvents=op<0.12?'none':'auto';
  });
}
function bindTop(){
  $('#brandBtn').onclick=()=>setView('home');
  if($('#levelChip')) $('#levelChip').onclick=()=>showLevelGate(true);
  if($('#userChip')) $('#userChip').onclick=()=>openAvatarPicker();
  if($('#loginEntry')) $('#loginEntry').onclick=()=>showLoginModal();
  if($('#logoutBtn')) $('#logoutBtn').onclick=async()=>{
    try{ await api('/logout','POST',{}); }catch(e){}
    S.me=null; S.token=null; saveLocal(); toast('已退出'); render();
  };
}

/* ---------- 登录（仅竞技场需要） ---------- */
let loginMode='login', loginAvatar='jett';
function loginFormHtml(mode){
  return `<h2>${mode==='login'?'欢迎回来，召唤师':'创建你的账号'}</h2>
    <p class="tip">${mode==='login'?'输入网名继续你的竞技之旅':'起个网名就能和好友对战，无需密码'}</p>
    <div class="field"><label>你的网名</label><input id="nameIn" maxlength="16" placeholder="给自己起个响亮的名字" autocomplete="off"></div>
    ${mode==='register'?`<div class="field"><label>选择同行英雄</label><div class="login-avatar">
      ${['jett','sage','sova','killjoy','neon','omen'].map(id=>`<div class="av ${id===loginAvatar?'on':''}" data-av="${id}"><img src="${IMGS[id]}"></div>`).join('')}
    </div></div>`:''}
    <div class="err" id="loginErr"></div>
    <button class="btn wide" id="loginBtn">${mode==='login'?'登录':'注册并开始'}</button>
    <div class="login-switch">${mode==='login'?'还没有账号？':'已经有账号？'}<b id="switchBtn">${mode==='login'?'立即注册':'去登录'}</b></div>`;
}
function bindLoginForm(root, onDone){
  $$('.av',root).forEach(a=>a.onclick=()=>{ loginAvatar=a.dataset.av; $$('.av',root).forEach(x=>x.classList.remove('on')); a.classList.add('on'); });
  $('#switchBtn',root).onclick=()=>{
    loginMode=loginMode==='login'?'register':'login';
    root.innerHTML=loginFormHtml(loginMode);
    bindLoginForm(root,onDone);
  };
  const go=async()=>{
    const name=$('#nameIn',root).value.trim();
    const err=$('#loginErr',root); err.textContent='';
    if(!name){ err.textContent='请输入网名'; return; }
    try{
      let r;
      if(loginMode==='register') r=await api('/register','POST',{name,avatar:loginAvatar});
      else r=await api('/login','POST',{name});
      S.token=r.token; S.me=r.user;
      /* 登录前若在本机选过照片，登录后自动补传到账号，让好友也能看到 */
      const pending=localStorage.getItem('six_avatar_local');
      S.avatar=r.user.avatar||loginAvatar;
      if(pending && (!r.user.avatar || r.user.avatar==='jett' || r.user.avatar==='local:pending')){
        try{
          const up=await api('/avatar/upload','POST',{data:pending});
          if(up&&up.avatar){ S.avatar=up.avatar; if(S.me) S.me.avatar=up.avatar; }
        }catch(e){}
      }
      if(loginMode==='register'){
        S.active=loginAvatar;
        S.heroes=Array.from(new Set([...(S.heroes||[]), loginAvatar])); // 保留本地已解锁英雄
        S.bonds[loginAvatar]=S.bonds[loginAvatar]||0;
      }
      saveLocal();
      await syncProgress();
      const m=$('#loginModal'); if(m) m.classList.remove('on');
      toast(loginMode==='register'?'账号创建成功，开打吧！':'欢迎回来！');
      onDone&&onDone();
    }catch(e){ err.textContent=e.message; }
  };
  $('#loginBtn',root).onclick=go;
  $('#nameIn',root).onkeydown=e=>{ if(e.key==='Enter') go(); };
}
function showLoginModal(){
  loginMode='login';
  const m=$('#loginModal');
  m.innerHTML=`<div class="login-card">${loginFormHtml(loginMode)}<button class="close" id="loginClose">×</button></div>`;
  m.classList.add('on');
  $('#loginClose').onclick=()=>m.classList.remove('on');
  m.onclick=e=>{ if(e.target===m) m.classList.remove('on'); };
  bindLoginForm($('#loginModal .login-card'), ()=>render());
}

/* ---------- 个人头像：从项目图库中挑选 ---------- */
function avatarGallery(){
  const heroes=HEROES.slice(0,18).map(h=>({v:h.id,src:IMGS[h.id],label:h.name,group:'英雄'}));
  const scenes=AVATAR_SCENES.map((f,i)=>({v:'scene:'+f,src:'/images/'+f,label:SCENES[i]?SCENES[i].t:'伙伴插画',group:'插画'}));
  const art=['lobby-dinner.jpg','7cbe458db65aa4e57f31c2a73765c005.jpg','b51ab444bc13999b0a9e1f4948c36fbe.jpg','e3745100cc5a90a23a9d39ebff1e28cd.jpg','676159f8c6c89fb2205f2fa7bbe39bf3.jpg','bc43ccd3dbc91f413ed9ce7d717448be.jpg']
    .map((f,i)=>({v:'keyart:'+f,src:'/images/keyart/'+f,label:'主视觉 '+(i+1),group:'主视觉'}));
  return [heroes,scenes,art];
}
function openAvatarPicker(){
  const m=$('#avatarModal'); if(!m) return;
  const cur=S.avatar||'jett';
  const groups=avatarGallery();
  m.innerHTML=`<div class="avatar-modal">
    <button class="close" id="avatarClose" aria-label="关闭">×</button>
    <span class="modal-kicker">PROFILE GALLERY</span>
    <h2>选择你的头像</h2>
    <p>可从本地照片/图库上传，或从英雄、伙伴插画和主视觉图库中挑一张；好友和排行榜也会显示它。</p>
    <div class="avatar-preview"><img id="avatarPreview" src="${avatarSrc(cur)}"><div><span>当前选择</span><b id="avatarPreviewName">我的学习形象</b></div></div>
    <label class="avatar-upload" for="avatarFileInput"><svg viewBox="0 0 24 24" class="ic-inline"><path d="M12 16V4m0 0L8 8m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> 从本地照片 / 图库选择</label>
    <input type="file" id="avatarFileInput" accept="image/*" hidden>
    <div class="avatar-groups">${groups.map((g,gi)=>`
      <section><h3>${g[0].group}</h3><div class="avatar-grid">${g.map(a=>`
        <button class="avatar-choice ${a.v===cur?'on':''}" data-av="${esc(a.v)}" data-name="${esc(a.label)}" title="${esc(a.label)}">
          <img src="${a.src}" loading="lazy" alt="${esc(a.label)}"><span>${esc(a.label)}</span>
        </button>`).join('')}</div></section>`).join('')}</div>
    <div class="avatar-actions"><button class="btn ghost" id="avatarCancel">取消</button><button class="btn" id="avatarSave">保存头像</button></div>
  </div>`;
  m.classList.add('on');
  let picked=cur;
  const close=()=>m.classList.remove('on');
  $('#avatarClose').onclick=close; $('#avatarCancel').onclick=close;
  m.onclick=e=>{ if(e.target===m) close(); };
  $$('.avatar-choice',m).forEach(b=>b.onclick=()=>{
    picked=b.dataset.av;
    $$('.avatar-choice',m).forEach(x=>x.classList.remove('on'));
    b.classList.add('on');
    $('#avatarPreview').src=b.querySelector('img').src;
    $('#avatarPreviewName').textContent=b.dataset.name;
  });
  $('#avatarFileInput').onchange=e=>{
    const f=e.target.files&&e.target.files[0]; if(!f) return;
    if(!/^image\//.test(f.type)){ toast('请选择图片文件'); return; }
    const rd=new FileReader();
    rd.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        /* 居中裁成正方形并压到 256×256，控制体积便于上传与展示 */
        const N=256, cv=document.createElement('canvas'); cv.width=N; cv.height=N;
        const cx=cv.getContext('2d'), side=Math.min(img.width,img.height);
        cx.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,N,N);
        const data=cv.toDataURL('image/jpeg',0.82);
        picked='local:pending';
        try{ localStorage.setItem('six_avatar_local',data); }catch(err){}
        $('#avatarPreview').src=data;
        $('#avatarPreviewName').textContent='本地照片（保存后生效）';
        $$('.avatar-choice',m).forEach(x=>x.classList.remove('on'));
        toast('照片已选好，点「保存头像」完成');
      };
      img.onerror=()=>toast('这张图片读取失败，换一张试试');
      img.src=rd.result;
    };
    rd.readAsDataURL(f);
  };
  $('#avatarSave').onclick=async()=>{
    let finalPick=picked;
    if(picked==='local:pending'){
      const data=localStorage.getItem('six_avatar_local');
      if(S.me&&data){
        try{
          const r=await api('/avatar/upload','POST',{data});
          finalPick=r.avatar;
        }catch(e){ finalPick='local:pending'; }
      } else finalPick='local:pending';
    }
    S.avatar=finalPick;
    if(S.me) S.me.avatar=finalPick;
    saveLocal();
    if($('.userbar')) renderTopStats();
    try{ await syncProgress(); }catch(e){}
    close(); toast(finalPick==='local:pending'?'头像已保存在本机':'头像已更新，好友也能看到');
  };
}

/* ---------- 伙伴插画：轮播 + 相册 ---------- */
function showScene(i){
  S.sceneIdx=(i+SCENES.length)%SCENES.length;
  const s=SCENES[S.sceneIdx], img=$('#sceneImg'), copy=$('.scene-copy');
  if(img){ img.src=sceneSrc(s); img.alt=s.t; }
  if(copy){
    const tag=copy.querySelector('.scene-tag'), h3=copy.querySelector('h3'), p=copy.querySelector('p');
    if(tag) tag.textContent=`MEMORY · ${String(S.sceneIdx+1).padStart(2,'0')} / ${String(SCENES.length).padStart(2,'0')}`;
    if(h3) h3.textContent=s.t;
    if(p) p.textContent=s.d;
  }
  $$('.scene-dots .dot').forEach((d,j)=>d.classList.toggle('on',j===S.sceneIdx));
}
function openGallery(i){
  let box=$('#galleryLightbox');
  if(!box){ box=document.createElement('div'); box.id='galleryLightbox'; box.className='lightbox'; document.body.appendChild(box); }
  let idx=i;
  const onKey=e=>{
    if(e.key==='Escape') close();
    if(e.key==='ArrowLeft') $('#lbPrev',box)?.click();
    if(e.key==='ArrowRight') $('#lbNext',box)?.click();
  };
  const close=()=>{ box.classList.remove('on'); document.removeEventListener('keydown',onKey); };
  const paint=()=>{
    const s=SCENES[idx];
    box.innerHTML=`<button class="lb-close" id="lbClose" title="关闭">×</button>
      <button class="lb-nav prev" id="lbPrev" title="上一张">‹</button>
      <img src="${sceneSrc(s)}" alt="${esc(s.t)}">
      <button class="lb-nav next" id="lbNext" title="下一张">›</button>
      <div class="lb-cap"><b>${esc(s.t)}</b><span>${esc(s.d)}</span><em>${idx+1} / ${SCENES.length}</em></div>`;
    $('#lbClose',box).onclick=close;
    $('#lbPrev',box).onclick=()=>{ idx=(idx-1+SCENES.length)%SCENES.length; paint(); };
    $('#lbNext',box).onclick=()=>{ idx=(idx+1)%SCENES.length; paint(); };
  };
  box.onclick=e=>{ if(e.target===box) close(); };
  document.addEventListener('keydown',onKey);
  paint(); box.classList.add('on');
}

/* ---------- 全站背景：20 张高清壁纸顺序来回轮换 ---------- */
let bgTop='a', bgIdx=0, bgDir=1;
function pickBg(){
  if(BG_POOL.length>1){
    bgIdx += bgDir;
    if(bgIdx>=BG_POOL.length){ bgIdx=BG_POOL.length-2; bgDir=-1; }
    else if(bgIdx<0){ bgIdx=1; bgDir=1; }
  }
  return '/images/'+BG_POOL[bgIdx];
}
function paintBg(){
  const next=bgTop==='a'?'b':'a', el=$('.bg-'+next);
  if(!el) return;
  el.style.backgroundImage=`url("${pickBg()}")`;
  el.classList.add('show');
  const old=$('.bg-'+bgTop); if(old) old.classList.remove('show');
  bgTop=next;
}
function startSiteBg(){
  /* 首屏使用第 1 张 4K 壁纸，之后按池顺序来回轮换（淡入淡出，不抢眼） */
  const first=$('.bg-a');
  if(first){ first.style.backgroundImage=`url("/images/${BG_POOL[0]}")`; first.classList.add('show'); bgIdx=0; bgDir=1; }
  clearInterval(window._bgTimer);
  window._bgTimer=setInterval(paintBg,24000);
}

/* ---------- 基地 ---------- */
function renderHome(){
  const me=S.me, h=HERO[S.active]||HERO.jett;
  const cgIdx=currentGroupIdx();
  const cgInfo=cgIdx>=0?groupInfo(cgIdx):null;
  $('#v-home').innerHTML=`
    <h2 class="sec-title">欢迎来到 <span>六级有约</span></h2>
    <p class="sec-sub">一进来就是背单词：自测认不认识、真题词频全标注，背词赚单词币自选英雄。竞技场与作文模板随时开放。</p>
    <div class="scene-banner" id="sceneBanner">
      <img id="sceneImg" src="${sceneSrc(SCENES[S.sceneIdx])}" alt="${esc(SCENES[S.sceneIdx].t)}">
      <div class="scene-shade"></div>
      <div class="scene-copy">
        <span class="scene-tag">MEMORY · ${String(S.sceneIdx+1).padStart(2,'0')} / ${String(SCENES.length).padStart(2,'0')}</span>
        <h3>${esc(SCENES[S.sceneIdx].t)}</h3>
        <p>${esc(SCENES[S.sceneIdx].d)}</p>
      </div>
      <button class="scene-next" id="sceneNext" title="下一张">›</button>
      <div class="scene-dots">${SCENES.map((s,i)=>`<button class="dot ${i===S.sceneIdx?'on':''}" data-i="${i}" title="${esc(s.t)}"></button>`).join('')}</div>
    </div>
    <div class="grid2">
      <div class="panel" style="--hc:${h.color}">
        <h2>出战英雄 · ${h.name}</h2>
        <div style="display:flex;gap:16px;align-items:center">
          <img src="${IMGS[h.id]}" style="width:110px;height:140px;object-fit:cover;object-position:top center;border-radius:12px;border:1px solid ${h.color}">
          <div style="flex:1">
            <div style="color:${h.color};letter-spacing:3px;font-weight:800;font-size:.7rem">${h.en}</div>
            <p style="color:var(--sub);font-size:.84rem;line-height:1.6;margin:8px 0">${esc(h.tag||h.vibe||'')}</p>
            <div class="statline"><span>羁绊等级</span><b>Lv.${bondLevel(h.id)}</b></div>
            <button class="btn sm" id="toHeroes" style="margin-top:10px">英雄详情</button>
          </div></div></div>
      <div class="panel">
        <h2>今日进度</h2>
        <div class="grid3" style="gap:10px">
          <div class="stat-box" style="--hc:var(--red)"><b>${S.learned.size}</b><span>已掌握词</span></div>
          <div class="stat-box" style="--hc:var(--gold)"><b>${coins()}</b><span>单词币</span></div>
          <div class="stat-box" style="--hc:var(--purple);cursor:pointer" id="toFavs"><b>${S.favs.size}</b><span>难词本 →</span></div>
          <div class="stat-box" style="--hc:var(--cyan)"><b>${arenaUnlocked()?'已解锁':remainUnlock()}</b><span>${arenaUnlocked()?'竞技场':'还差词数'}</span></div>
        </div>
        <div class="pbar"><i style="width:${Math.min(100,S.learned.size/UNLOCK_AT*100)}%"></i></div>
        <p style="color:var(--sub);font-size:.78rem">竞技场解锁进度 ${Math.min(100,Math.round(S.learned.size/UNLOCK_AT*100))}%</p>
        ${cgInfo?`<div class="statline" style="margin-top:10px"><span>当前关卡</span><b style="color:${h.color}">第${cgIdx+1}关 · ${cgInfo.learned}/${cgInfo.total}词</b></div>`:''}
        <button class="btn wide" id="toWords" style="margin-top:6px">开始背单词 →</button>
      </div>
    </div>
    <div class="grid2">
      <div class="panel">
        <h2>打卡日历</h2>
        <p class="sub">每天背满 ${CHECKIN_GOAL} 个新词自动打卡，坚持就是胜利</p>
        ${renderCalendar()}
      </div>
      <div class="panel">
        <h2>快速开始</h2>
        <div class="quick-grid">
          <button class="game-card" style="--hc:var(--red)" data-go="words"><div class="ic-svg">${ICN.book}</div><h3>背单词</h3><p>关卡制 · 50词一关</p></button>
          <button class="game-card" style="--hc:var(--cyan)" data-go="reading"><div class="ic-svg">${ICN.doc}</div><h3>阅读</h3><p>真题风格阅读</p></button>
          <button class="game-card" style="--hc:var(--gold)" data-go="listening"><div class="ic-svg">${ICN.headphones}</div><h3>听力</h3><p>每日精听训练</p></button>
          <button class="game-card" style="--hc:var(--green)" data-go="games"><div class="ic-svg">${ICN.gamepad}</div><h3>小游戏</h3><p>趣味记词</p></button>
        </div>
      </div>
    </div>
    <div class="panel home-rank">
      <div class="cal-title"><div><h2>今日领先者</h2><p class="sub" style="margin:4px 0 0">加好友，就能在完整榜单里互相比较。</p></div><button class="btn sm ghost" id="homeRankMore">查看完整榜单</button></div>
      <div id="homeRankList"><div class="empty">正在读取排行…</div></div>
    </div>
    <div class="panel gallery-panel">
      <h2>伙伴相册 <span style="color:var(--sub);font-size:.68rem;font-weight:600;letter-spacing:1px">${SCENES.length} 张</span></h2>
      <p class="sub">一起背词的伙伴们的日常瞬间。点开可以翻页看大图。</p>
      <div class="scene-grid">${SCENES.map((s,i)=>`<button class="scene-thumb" data-i="${i}" title="${esc(s.t)}"><img src="${sceneSrc(s)}" loading="lazy"><span>${esc(s.t)}</span></button>`).join('')}</div>
    </div>`;
  showScene(S.sceneIdx);
  clearInterval(S.sceneTimer);
  S.sceneTimer=setInterval(()=>{ if(S.view==='home') showScene(S.sceneIdx+1); },5200);
  $('#sceneNext').onclick=()=>showScene(S.sceneIdx+1);
  $('#sceneImg').onclick=()=>showScene(S.sceneIdx+1);
  $$('.scene-dots .dot').forEach(d=>d.onclick=()=>showScene(+d.dataset.i));
  $$('.scene-thumb').forEach(t=>t.onclick=()=>openGallery(+t.dataset.i));
  $('#toHeroes').onclick=()=>setView('heroes');
  $('#toWords').onclick=()=>setView('words');
  $('#toFavs').onclick=()=>setView('favs');
  $$('.game-card').forEach(c=>c.onclick=()=>setView(c.dataset.go));
  $('#homeRankMore').onclick=()=>setView('rank');
  loadHomeRank();
}
async function loadHomeRank(){
  const box=$('#homeRankList'); if(!box||S.view!=='home') return;
  if(!S.me||!S.token){
    box.innerHTML='<div class="empty">登录后查看好友榜，和真实好友比排名</div>';
    return;
  }
  try{
    const r=await api('/rank'+rankScopeQuery('friends'));
    if(S.view!=='home'||!$('#homeRankList')) return;
    const list=(r.list||[]).slice(0,4);
    box.innerHTML=list.length?`<div class="home-rank-grid">${list.map(u=>`<div class="home-rank-item"><b>#${u.rankNo}</b><img src="${avatarSrc(u.avatar)}" alt="${esc(u.name)}"><span>${esc(u.name)}</span><small>${u.xp||0} XP</small></div>`).join('')}</div>`:'<div class="empty">好友榜还没有成员，先添加真实好友吧</div>';
  }catch(e){ box.innerHTML='<div class="empty">排行榜暂时不可用</div>'; }
}

/* ---------- 英雄池 ---------- */
function renderHeroes(){
  $('#v-heroes').innerHTML=`<div class="hero-banner" style="background-image:linear-gradient(90deg,rgba(11,17,25,.94),rgba(11,17,25,.18)),url('/images/birthday-crew.jpg')">
      <span>THE CREW · 伙伴集结</span><h3>背词路上，不是一个人在战斗</h3><p>解锁英雄，带上伙伴一起冲。</p>
    </div>
    <h2 class="sec-title">英雄池 <span>HERO POOL</span></h2>
    <p class="sec-sub">每背 1 个词得 1 单词币，攒够 ${HERO_COST} 币可自选解锁任意一位英雄，解锁谁由你决定。</p>
    <div class="notice" style="display:block;border-color:var(--gold);color:var(--gold);background:rgba(255,197,66,.07)">
      当前单词币 <b>${coins()}</b> / ${HERO_COST} · 已解锁 ${S.heroes.length}/${HEROES.length} 位英雄
    </div>
    <div class="hero-grid">${HEROES.map(h=>{
      const unlocked=S.heroes.includes(h.id), bond=bondOf(h.id), lv=bondLevel(h.id);
      return `<div class="hcard ${unlocked?'':'locked'} ${S.active===h.id?'active':''}" data-h="${h.id}" style="--hc:${h.color}">
        <div class="art"><img src="${IMGS[h.id]}"></div><div class="shine"></div>
        ${S.active===h.id?'<span class="active-badge">出战中</span>':''}
        <span class="num">${String(h.num).padStart(2,'0')}</span><span class="role">${h.role}</span>
        <div class="info"><div class="nm">${h.name}</div><div class="en">${h.en}</div>
          <div class="bond"><i style="width:${Math.min(100,bond/1.5)}%"></i></div></div>
        <span class="lv">${unlocked?'羁绊 '+lv:(coins()>=HERO_COST?'可解锁':''+HERO_COST+' 币解锁')}</span></div>`;
    }).join('')}</div>`;
  $$('.hcard').forEach(c=>c.onclick=()=>openHeroDetail(c.dataset.h));
}
function unlockHero(id){
  const h=HERO[id]; if(!h||S.heroes.includes(id)) return;
  if(coins()<HERO_COST){ toast(`还差 ${HERO_COST-coins()} 单词币，继续背词吧`); return; }
  S.coinSpent += HERO_COST;
  S.heroes.push(id);
  S.bonds[id]=S.bonds[id]||0;
  S.active=id;
  saveLocal(); syncProgress();
  const m=$('#heroModal'); if(m) m.classList.remove('on');
  toast(`已用 ${HERO_COST} 单词币解锁 ${h.name}，并设为出战`);
  render();
}
function skillInfo(h){
  const map={
    '决斗者':{name:'疾风洞察',desc:'抢先洞察题目，排除错误选项并让答对加分。羁绊 Lv.4 起一次排除两个选项。',key:'insight'},
    '哨卫':{name:'守护回血',desc:'激活守护盾：本回合答错按羁绊等级回血、答对额外加分。',key:'guard'},
    '控场':{name:'迷雾干扰',desc:'向对手扔迷雾使其选项模糊。羁绊 Lv.1≈5秒 → Lv.5≈11秒。',key:'blind'},
    '先锋':{name:'侦查干扰',desc:'干扰对手视线使其选项模糊。羁绊越高，干扰持续越久。',key:'blind'}
  };
  return map[h.role]||map['决斗者'];
}
function openHeroDetail(id){
  const h=HERO[id]; if(!h) return;
  const bond=bondOf(id), lv=bondLevel(id), sk=skillInfo(h);
  const modal=$('#heroModal');
  modal.innerHTML=`<div class="hdetail" style="--hc:${h.color}">
    <div class="top"><img src="${IMGS[id]}"><button class="close" id="hdClose">×</button></div>
    <div class="body">
      <div class="nm">${h.name}</div><div class="en">${h.en} · ${h.role}</div>
      <p class="tagline">${esc(h.tag||h.vibe||'')}</p>
      <div class="stat-row">
        <div class="stat-box"><b>${lv}</b><span>羁绊等级 / 5</span></div>
        <div class="stat-box"><b>${bond}</b><span>累计背词</span></div>
        <div class="stat-box"><b>${bondProgress(id)}%</b><span>下级进度</span></div>
      </div>
      <div class="skill-card"><span class="tier">Lv.${lv} 技能</span><h4>◆ ${sk.name}</h4><p>${sk.desc}</p></div>
      <h4 style="margin:18px 0 4px;color:var(--sub);font-size:.8rem;letter-spacing:2px">英雄语音 · 点击播放</h4>
      <div class="lines">${(h.lines.greet||[]).slice(0,4).map(l=>`<div class="line"><button class="voice" data-say="${esc(l)}"><svg viewBox="0 0 24 24" class="ic-inline"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><span>“${esc(l)}”</span></div>`).join('')}</div>
      ${S.heroes.includes(id)
        ? `<button class="btn ${S.active===id?'ghost':''}" id="setActive" style="margin-top:18px">${S.active===id?'当前出战中':'设为出战英雄'}</button>`
        : `<button class="btn gold" id="unlockHero" style="margin-top:18px" ${coins()<HERO_COST?'disabled':''}>${HERO_COST} 单词币解锁${coins()<HERO_COST?`（还差 ${HERO_COST-coins()}）`:''}</button>`}
    </div></div>`;
  modal.classList.add('on');
  $('#hdClose').onclick=()=>modal.classList.remove('on');
  modal.onclick=e=>{ if(e.target===modal) modal.classList.remove('on'); };
  $$('.voice',modal).forEach(b=>b.onclick=()=>speakZh(b.dataset.say));
  if($('#unlockHero')) $('#unlockHero').onclick=()=>unlockHero(id);
  if($('#setActive')) $('#setActive').onclick=()=>{
    S.active=id; saveLocal(); toast(`${h.name} 已出战`); modal.classList.remove('on'); render();
  };
}

/* ---------- 背单词：认识自测 / 精读 / 复习面板 ---------- */
/* ---------- 节点路径视图 ---------- */
function renderWordPath(h){
  const groups=wordGroups(S.level);
  const curIdx=currentGroupIdx();
  const doneCount=groups.filter((_,i)=>S.groupDone.has(groupId(S.level,i))).length;
  const totalLearned=S.learned.size;
  $('#v-words').innerHTML=`<div class="word-path-wrap">
    <div class="path-hero-bar panel" style="--hc:${h.color}">
      <img src="${IMGS[h.id]}" class="path-hero-img">
      <div class="path-hero-info">
        <span style="color:${h.color};font-size:.7rem;letter-spacing:3px;font-weight:800">${h.en||''}</span>
        <h2>${h.name} · 单词远征</h2>
        <p>${S.level==='cet4'?'四级':'六级'}词库 ${groups.length*GROUP_SIZE} 词，每关 ${GROUP_SIZE} 词。背完→复习→解锁下一关，线性推进，不可跳级。</p>
      </div>
      <div class="path-stats">
        <div class="ps-item"><b>${doneCount}</b><span>已通关</span></div>
        <div class="ps-item"><b>${totalLearned}</b><span>已掌握</span></div>
        <div class="ps-item"><b>${groups.length}</b><span>总关卡</span></div>
      </div>
    </div>
    <div class="word-path" id="wordPath">
      ${groups.map((g,i)=>{
        const info=groupInfo(i);
        const zig=[0,55,25,-15,-40][i%5];
        return `<div class="wnode ${info.state}" style="--zig:${zig}px" data-g="${i}">
          <div class="wn-connector"></div>
          <div class="wn-circle">
            ${info.state==='completed'?ICN.star:
              info.state==='reviewing'?'<svg viewBox="0 0 24 24" style="width:24px;height:24px;color:var(--cyan);fill:none;stroke:currentColor;stroke-width:2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0115-6.7L21 8M21 3v5h-5M21 12a9 9 0 01-15 6.7L3 16M3 21v-5h5"/></svg>':
              info.state==='current'?'<svg viewBox="0 0 24 24" style="width:24px;height:24px;color:var(--red);fill:none;stroke:currentColor;stroke-width:2" stroke-linejoin="round"><path d="M6 2h12a1 1 0 011 1v18l-3-2-3 2-3-2-3 2V3a1 1 0 011-1z"/><path d="M9 7h6M9 11h6" stroke-width="1.5" stroke-linecap="round"/></svg>':
              ICN.lock}
          </div>
          <div class="wn-label">
            <b>第 ${i+1} 关</b>
            <span>${info.state==='completed'?'已通关':info.state==='reviewing'?'待复习':info.state==='current'?'进行中':'锁定'}</span>
            <span class="wn-prog">${info.learned}/${info.total}${info.state==='reviewing'?` · 选${info.quizDone}/拼${info.spellDone}`:''}</span>
          </div>
        </div>`;
      }).join('')}
    </div>
    <div class="path-tips">
      <div class="path-tip"><span class="pt-ic" style="color:var(--gold)">${ICN.star}</span><span>已通关：50词全部背完+复习完成</span></div>
      <div class="path-tip"><span class="pt-ic" style="color:var(--red)">${ICN.book}</span><span>进行中：正在背这一关的新词</span></div>
      <div class="path-tip"><span class="pt-ic" style="color:var(--cyan)">${ICN.refresh}</span><span>待复习：50词背完，需进入复习通关</span></div>
      <div class="path-tip"><span class="pt-ic" style="color:var(--dim)">${ICN.lock}</span><span>锁定：完成前一关后自动解锁</span></div>
    </div>
  </div>`;
  $$('.wnode').forEach(n=>{
    n.onclick=()=>{
      const idx=+n.dataset.g;
      const info=groupInfo(idx);
      if(info.state==='locked'){ toast('先完成前面的关卡才能解锁'); return; }
      S.activeGroup=idx;
      /* 已通关关卡：仍可打开复习面板重新复习 */
      if(info.state==='completed'){ S.studyMode='review'; S.reviewIdx=0; S.reviewFlipped=false; S._rq=null; }
      else if(info.state==='reviewing'){ S.studyMode='review'; S.reviewIdx=0; S.reviewFlipped=false; }
      else { S.studyMode='flash'; S.flashIdx=0; S.flipped=false; }
      saveLocal(); renderWords();
    };
  });
}

function renderWords(){
  const h=HERO[S.active]||HERO.jett;
  if(S.studyMode==='path' || (S.studyMode!=='flash'&&S.studyMode!=='review'&&S.studyMode!=='list')){
    renderWordPath(h);
    return;
  }
  const lines=h.lines.study||['专注一点，词一个一个记。'];
  const line=lines[Math.floor(Math.random()*lines.length)];
  const gIdx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
  const gInfo=groupInfo(gIdx);
  /* 没背完本关全部 50 词，又不曾通关，不许进复习面板；已通关关卡可随时回来复习 */
  const reviewOK=gInfo.state==='reviewing'||gInfo.state==='completed';
  if(S.studyMode==='review' && !reviewOK){
    S.studyMode='flash'; S.flashIdx=0; S.flipped=false; saveLocal();
    toast('先把本关 50 个词全部背完，才解锁复习面板');
  }
  const pool=gInfo.group||wordPool();
  const canReview=reviewOK;
  const modeBar=`<div class="modebar">
    <button class="btn sm ghost" id="backToPath" style="margin-right:auto">← 返回关卡</button>
    <button class="modebtn ${S.studyMode==='flash'?'on':''}" data-mode="flash">认识自测</button>
    <button class="modebtn ${S.studyMode==='review'?'on':''}" data-mode="review" ${canReview?'':'disabled title="背完本关全部 50 词后解锁"'}>复习面板${canReview?(gInfo.state==='completed'?' · 可复习':''):' · 未解锁'}</button>
    <button class="modebtn ${S.studyMode==='list'?'on':''}" data-mode="list">精读列表</button>
    <span class="coin-chip">第${gIdx+1}关 · ${S.level==='cet4'?'四级':'六级'} · ${coins()} 币</span>
  </div>`;
  $('#v-words').innerHTML=`<div class="study-layout">
    <div class="panel" style="--hc:${h.color}">
      <div class="study-head"><div><h2>第 ${gIdx+1} 关 · 单词精读 <span class="pill ${S.level==='cet4'?'B':'S'}">${LEVEL_NAME[S.level]||''}</span></h2>
      <p class="sub">本关 ${pool.length} 词，背完后进入复习，复习通过即可解锁下一关。点击单词听发音。</p></div>
      <div class="study-count"><b>${gInfo.learned}</b><span>本关已背</span></div></div>
      ${modeBar}
      <div id="studyBody"></div>
      <div class="notice ${dailyDone()?'ok':''}" style="display:block">
        作文模板随时开放
      </div>
    </div>
    <div class="companion" style="--hc:${h.color}">
      <div class="companion-note"><img src="${IMGS[h.id]}" alt="${esc(h.name)}"><div><span>YOUR STUDY PARTNER</span><b>${h.name} 正在陪你背词</b></div></div>
      <div class="bubble" id="heroBubble">${esc(line)}</div>
      <button class="btn sm ghost wide" id="heroEncourage" style="margin-top:10px">听 ${h.name} 的鼓励</button>
      <div class="panel" style="margin-top:14px">
        <h2>${h.name} 的羁绊</h2>
        <div class="statline"><span>羁绊等级</span><b style="color:var(--gold)">Lv.${bondLevel(h.id)} / 5</b></div>
        <div class="pbar"><i style="width:${bondProgress(h.id)}%"></i></div>
      </div>
    </div></div>`;
  $('#backToPath').onclick=()=>{ S.studyMode='path'; saveLocal(); renderWords(); };
  $$('[data-mode]').forEach(b=>b.onclick=()=>{
    if(b.dataset.mode==='review' && !['reviewing','completed'].includes(groupInfo(gIdx).state)){
      toast('先把本关 50 个词全部背完，才解锁复习面板'); return;
    }
    S.studyMode=b.dataset.mode; S.flipped=false; saveLocal(); renderWords();
  });
  $('#heroEncourage').onclick=()=>{
    const arr=h.lines.encourage||h.lines.study||[];
    const t=arr[Math.floor(Math.random()*arr.length)];
    const bub=$('#heroBubble'); if(bub) bub.textContent='"'+t+'"';
    speakZh(t);
  };
  if(S.studyMode==='flash') renderFlash();
  else if(S.studyMode==='review') renderReview();
  else renderList();
  setTimeout(()=>{
    const el=$('#v-words'), panel=$('.panel',el), card=$('.flashcard',el);
    if(el&&panel&&location.search.includes('debugwords')){
      const r=el.getBoundingClientRect(), pr=panel.getBoundingClientRect();
      document.title='WORDSDEBUG view='+getComputedStyle(el).display+' rect='+Math.round(r.width)+'x'+Math.round(r.height)+'@'+Math.round(r.left)+','+Math.round(r.top)+
        ' panel='+getComputedStyle(panel).display+' '+getComputedStyle(panel).backgroundColor+' '+Math.round(pr.width)+'x'+Math.round(pr.height)+
        ' card='+(card?Math.round(card.getBoundingClientRect().height):'none')+' z='+getComputedStyle(el).zIndex+' opacity='+getComputedStyle(el).opacity;
    }
  },300);
}
function flashWord(){
  const idx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
  const info=groupInfo(idx);
  const g=info.group;
  if(!g||!g.length) return wordPool()[0];
  return g[Math.min(S.flashIdx,g.length-1)];
}
function freqInfo(n){
  n=Number(n)||0;
  if(n>=20) return ['超高频','var(--red)'];
  if(n>=10) return ['高频','var(--gold)'];
  if(n>=5) return ['中频','var(--cyan)'];
  return ['低频','var(--dim)'];
}
function renderFlash(){
  const body=$('#studyBody'); if(!body) return;
  const idx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
  const info=groupInfo(idx);
  const g=info.group; if(!g||!g.length) return;
  const w=flashWord(), learned=S.learned.has(w.id), fav=S.favs.has(w.id);
  const fi=freqInfo(w.freq), freq=w.freq||0;
  body.innerHTML=`
    <div class="flash-progress"><span>第 ${Math.min(S.flashIdx+1,g.length)} / ${g.length} 词</span><span>已掌握 ${info.learned} · ${coins()}</span></div>
    <div class="pbar"><i style="width:${(S.flashIdx+1)/g.length*100}%"></i></div>
    <div class="flashcard ${S.flipped?'flipped':''}" id="flashcard">
      ${!S.flipped?`
      <div class="fc-face fc-front">
        <span class="fc-tag" style="color:${fi[1]}">真题 ×${freq} · ${fi[0]}</span>
        <div class="fc-word sayable" data-say="${esc(w.w)}">${esc(w.w)} <span class="say"><svg viewBox="0 0 24 24" class="say-ic"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span></div>
        <div class="fc-pos">${esc(w.pos)}</div>
        <div class="fc-hint">先在心里想中文意思，再翻卡核对</div>
        <div class="fc-actions">
          <button class="btn ghost" id="fcFlip">看释义 / 不认识 →</button>
          <button class="btn green" id="fcKnow">我认识</button>
        </div>
      </div>`:`
      <div class="fc-face fc-back">
        <span class="fc-tag" style="color:${fi[1]}">真题 ×${freq} · ${fi[0]}</span>
        <div class="fc-word-sm">${esc(w.w)} <span class="fc-pos-inline">${esc(w.pos)}</span></div>
        <div class="fc-meaning">${esc(w.m)}</div>
        ${w.syn?`<div class="fc-syn">近义词：${esc(w.syn)}</div>`:''}
        <div class="fc-actions">
          <button class="btn green" id="fcGot">记住了</button>
          <button class="btn ghost" id="fcForgot">没记住 · 加生词本</button>
        </div>
      </div>`}
    </div>
    <div class="flash-nav">
      <button class="btn sm ghost" id="fcPrev">← 上一个</button>
      <button class="btn sm ${fav?'gold':'ghost'}" id="fcFav">${fav?'已收藏':'收藏难词'}</button>
      <button class="btn sm ghost" id="fcSkip">跳过 →</button>
    </div>
    ${learned?'<div class="fc-done">这个词已掌握</div>':''}`;
  const say=$('.fc-word.sayable',body); if(say) say.onclick=()=>speak(w.w);
  if($('#fcFlip',body)) $('#fcFlip',body).onclick=()=>{ S.flipped=true; renderFlash(); };
  if($('#fcKnow',body)) $('#fcKnow',body).onclick=()=>markFlash(true);
  if($('#fcGot',body)) $('#fcGot',body).onclick=()=>markFlash(true);
  if($('#fcForgot',body)) $('#fcForgot',body).onclick=()=>markFlash(false);
  $('#fcPrev',body).onclick=()=>{ S.flashIdx=Math.max(0,S.flashIdx-1); S.flipped=false; saveLocal(); renderFlash(); };
  $('#fcSkip',body).onclick=()=>nextFlash();
  $('#fcFav',body).onclick=()=>{ toggleFav(w.id); renderFlash(); };
}
function nextFlash(){
  const idx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
  const info=groupInfo(idx);
  const g=info.group;
  if(!g||!g.length){ S.studyMode='path'; saveLocal(); renderWords(); return; }
  if(S.flashIdx+1>=g.length){
    /* 本关单词全部学完，自动进入复习 */
    toast('本关 '+g.length+' 词已全部学完，进入复习通关！');
    S.studyMode='review'; S.reviewIdx=0; S.reviewFlipped=false; saveLocal(); renderWords();
    return;
  }
  S.flashIdx++;
  S.flipped=false; saveLocal(); renderFlash();
}
function markFlash(know){
  const w=flashWord();
  updateMastery(w.id,know);
  if(know){
    const wasNew = !S.learned.has(w.id);
    toggleLearn(w.id);
    if(!wasNew) toast('复习完成 · 单词币 +1');
    nextFlash();
  }
  else {
    if(!S.favs.has(w.id)){ S.favs.add(w.id); toast('已加入生词本'); }
    else toast('已在生词本中');
    saveLocal(); syncProgress(); nextFlash();
  }
}
function renderList(){
  const body=$('#studyBody'); if(!body) return;
  const pool=wordPool();
  const start=Math.min(S.wordIdx,Math.max(0,pool.length-40)), list=pool.slice(start,start+40);
  body.innerHTML=`
    <h3 style="color:var(--sub);font-size:.82rem;margin:14px 0 10px">精读列表 · ${start+1}–${start+list.length}（真题词频已标注）</h3>
    <div id="wordList">${list.map((w,i)=>`
      <div class="wordrow ${S.learned.has(w.id)?'learned':''}">
        <span style="color:var(--dim);font-size:.72rem;min-width:26px">${start+i+1}</span>
        <span class="w sayable" data-say="${esc(w.w)}" style="cursor:pointer">${esc(w.w)} <span class="say"><svg viewBox="0 0 24 24" class="say-ic"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span></span>
        <span class="m">${esc(w.m)}</span>
        <span class="freq-badge" title="真题出现次数">真题 ×${w.freq||0}</span>
        <span class="pill ${w.rank}">${w.rank}</span>
        <span class="fav ${S.favs.has(w.id)?'on':''}" data-fav="${w.id}"><svg viewBox="0 0 24 24" class="ic-inline"><path d="M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7z" fill="currentColor"/></svg></span>
        <button class="btn sm ${S.learned.has(w.id)?'green':'ghost'}" data-learn="${w.id}">${S.learned.has(w.id)?'已掌握':'<svg viewBox="0 0 24 24" class="ic-inline"><path d="M5 12l5 5L20 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</button>
      </div>`).join('')}</div>
    <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
      <button class="btn ghost" id="prevPage">← 上一组</button>
      <button class="btn" id="nextPage">下一组 →</button>
    </div>`;
  $$('.sayable',body).forEach(el=>el.onclick=()=>speak(el.dataset.say));
  $$('[data-fav]',body).forEach(el=>el.onclick=()=>toggleFav(+el.dataset.fav));
  $$('[data-learn]',body).forEach(el=>el.onclick=()=>toggleLearn(+el.dataset.learn));
  $('#prevPage',body).onclick=()=>{ S.wordIdx=Math.max(0,S.wordIdx-40); S.flipped=false; renderWords(); };
  $('#nextPage',body).onclick=()=>{ S.wordIdx=Math.min(Math.max(0,pool.length-40),S.wordIdx+40); S.flipped=false; renderWords(); };
}

/* ---------- 复习面板：艾宾浩斯式记忆强度 + 难词优先 ---------- */
function renderReview(){
  const body=$('#studyBody'); if(!body) return;
  const curIdx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
  if(!['reviewing','completed'].includes(groupInfo(curIdx).state)){
    S.studyMode='flash'; S.flashIdx=0; saveLocal(); renderWords(); return;
  }
  const lvName=S.level==='cet4'?'四级 CET-4':'六级 CET-6';
  const q=reviewQueue();
  if(S.reviewIdx>=q.length){
    if(checkReviewComplete(q,body)) return;
    S.reviewIdx=0;
  }
  const box=q[S.reviewIdx];
  const mastered=wordPool().filter(w=>S.mastery[w.id]&&S.mastery[w.id].box>=3).length;
  const due=q.filter(w=>{const e=S.mastery[w.id];return e&&e.due<=Date.now();}).length;
  const mode=S.reviewMode||'quiz';
  const stats=`<div class="notice" style="display:block;color:var(--sub);font-size:.74rem;margin-bottom:10px">
    当前复习赛道：<b style="color:${S.level==='cet4'?'var(--cyan)':'var(--red)'}">${lvName}</b> · 四级与六级错词分开记录</div>
  <div class="review-stats">
    <div class="stat-box" style="--hc:var(--red)"><b>${q.length}</b><span>待复习</span></div>
    <div class="stat-box" style="--hc:var(--gold)"><b>${due}</b><span>今日到期</span></div>
    <div class="stat-box" style="--hc:var(--green)"><b>${mastered}</b><span>已进入长期记忆</span></div>
  </div>
  <div class="review-modes">
    <button class="rmode ${mode==='quiz'?'on':''}" data-rmode="quiz">选择译义<small>中/英互选 · 三个干扰项</small></button>
    <button class="rmode ${mode==='spell'?'on':''}" data-rmode="spell">拼写单词<small>看中文 · 写出英文</small></button>
  </div>`;
  if(!box){
    const otherDue=ALL_WORDS.filter(w=>w.level!==S.level&&(S.favs.has(w.id)||(S.mastery[w.id]&&(S.mastery[w.id].box<3||S.mastery[w.id].due<=Date.now())))).length;
    body.innerHTML=`${stats}<div class="empty" style="padding:50px 20px">
      <div class="big-ic"><svg viewBox="0 0 24 24" class="ic-inline"><path d="M5 12l5 5L20 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>${lvName} 当前没有需要复习的词。<br>
      去「认识自测」（${lvName}）点「没记住」，词会自动进入复习面板。${otherDue?`<br>另一赛道有 ${otherDue} 个待复习词，切换赛道即可查看。`:''}</div>`;
    bindReviewModes(); return;
  }
  if(mode==='spell') renderReviewSpell(body,box,q,stats); else renderReviewQuiz(body,box,q,stats);
  bindReviewModes();
}
function bindReviewModes(){
  $$('[data-rmode]').forEach(b=>b.onclick=()=>{
    /* 换模式后队列顺序不同，从头开始练这一模式的 50 词 */
    S.reviewMode=b.dataset.rmode==='spell'?'spell':'quiz';
    S.reviewIdx=0; S._rq=null; saveLocal(); renderReview();
  });
}
/* 复习 · 模式一：选择译义（中/英互选，三个错误干扰项） */
function renderReviewQuiz(body,box,q,stats){
  const _idx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
  const _gid=groupId(S.level,_idx);
  if(!S._rq||S._rq.id!==box.id){           // 缓存本题选项，避免重渲染时乱跳
    const mode=Math.random()<.5?'c2e':'e2c';
    const qText=mode==='c2e'?box.m:box.w;
    const answerVal=mode==='c2e'?box.w:box.m;
    const src=wordPool().length>=4?wordPool():ALL_WORDS;
    const distract=[]; let gd=0;
    while(distract.length<3&&gd++<300){const d=src[Math.floor(Math.random()*src.length)];const v=mode==='c2e'?d.w:d.m;if(v&&v!==answerVal&&v!==qText&&!distract.includes(v))distract.push(v);}
    S._rq={id:box.id,mode,qText,answerVal,opts:shuffle(distract.slice(0,3).concat([answerVal]))};
  }
  const c=S._rq, e=S.mastery[box.id]||{box:0};
  const doneInMode=q.filter(w=>modePassed(_gid,w.id,S.reviewMode)).length;
  body.innerHTML=`${stats}
    <div class="review-card">
      <div class="rv-top"><span class="pill ${box.level==='cet4'?'B':'S'}">${box.level==='cet4'?'四级':'六级'}</span>
        <span style="color:var(--sub);font-size:.74rem">记忆 Lv.${e.box} · ${doneInMode}/${q.length}</span></div>
      <div class="rv-progress"><i style="width:${Math.round(doneInMode/q.length*100)}%"></i></div>
      <div class="qmeta" style="margin:8px 0 4px">${c.mode==='c2e'?'题干是中文 · 选出正确英文':'题干是英文 · 选出正确中文'}</div>
      <div class="question ${c.mode==='c2e'?'cn':'sayable'}" ${c.mode==='e2c'?`data-say="${esc(box.w)}" style="cursor:pointer"`:''}>${esc(c.qText)}${c.mode==='e2c'?' <span class="say"><svg viewBox="0 0 24 24" class="say-ic"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>':''}</div>
      <div class="opts" style="margin-top:16px">${c.opts.map((o,i)=>`<div class="opt" data-o="${i}"><span class="k">${'ABCD'[i]}</span>${esc(o)}</div>`).join('')}</div>
      <div class="rv-feed" id="rvFeed"></div>
    </div>`;
  const sq=$('.question.sayable',body); if(sq) sq.onclick=()=>speak(box.w);
  $$('[data-o]',body).forEach(b=>b.onclick=()=>{
    if(body.dataset.done==='1') return; body.dataset.done='1';
    const picked=c.opts[+b.dataset.o], right=picked===c.answerVal;
    b.classList.add(right?'correct':'wrong');
    if(!right) $$('[data-o]',body).forEach(x=>{ if(c.opts[+x.dataset.o]===c.answerVal) x.classList.add('correct'); });
    updateMastery(box.id,right);
    if(right) markReviewPass(_gid,box.id,'quiz');
    if(right&&!S.learned.has(box.id)) toggleLearn(box.id);
    const feed=$('#rvFeed');
    if(feed) feed.innerHTML=right?`<span style="color:var(--green)">回答正确，记忆提升</span>`:`<span style="color:var(--red)">正确答案：${esc(c.answerVal)}</span> · 已加入难词本`;
    setTimeout(()=>{ body.dataset.done=''; nextReview(); }, right?700:1600);
  });
}
/* 复习 · 模式二：看中文拼写英文 */
function renderReviewSpell(body,box,q,stats){
  const e=S.mastery[box.id]||{box:0};
  const _idx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
  const _gid=groupId(S.level,_idx);
  const doneInMode=q.filter(w=>modePassed(_gid,w.id,S.reviewMode)).length;
  /* 字母顺序打乱，既可点字母块，也可直接用键盘（隐藏输入框捕获，不在白框里打字） */
  const letters=shuffle(box.w.split(''));
  body.innerHTML=`${stats}
    <div class="review-card spell-review">
      <div class="rv-top"><span class="pill ${box.level==='cet4'?'B':'S'}">${box.level==='cet4'?'四级':'六级'}</span>
        <span style="color:var(--sub);font-size:.86rem">记忆 Lv.${e.box} · ${doneInMode}/${q.length}</span></div>
      <div class="rv-progress"><i style="width:${Math.round(doneInMode/q.length*100)}%"></i></div>
      <div class="spell-cn-hint">看中文，拼出英文单词 · 共 ${box.w.length} 个字母</div>
      <div class="spell-cn-main">${esc(box.m)}</div>
      <div class="spell-pos">${esc(box.pos||'')}</div>
      <button class="spell-audio" id="rvSay" style="margin-top:10px">听发音</button>
      <div class="spell-blanks" id="rvBlanks">${Array.from({length:box.w.length},()=>'<span class="sb"></span>').join('')}</div>
      <input class="rv-hidden-input" id="rvInput" maxlength="${box.w.length}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="拼写单词">
      <div class="spell-letters" id="rvLetters">${letters.map(c=>`<button class="spell-letter" type="button" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="rv-actions">
        <button class="btn" id="rvSubmit">提交</button>
        <button class="btn ghost sm" id="rvHint">提示首字母</button>
        <button class="btn ghost sm" id="rvClear">清空</button>
      </div>
      <div class="rv-feed" id="rvFeed"></div>
    </div>`;
  $('#rvSay').onclick=()=>speak(box.w);
  const input=$('#rvInput');
  const paint=()=>{
    const val=input.value.toLowerCase();
    $$('.sb',body).forEach((el,i)=>{
      el.textContent=val[i]||'';
      el.classList.toggle('filled',!!val[i]);
    });
  };
  input.oninput=paint;
  $$('#rvLetters .spell-letter',body).forEach(b=>b.onclick=()=>{
    if(body.dataset.done==='1'||!b.dataset.c) return;
    if(input.value.length>=box.w.length) return;
    input.value+=b.dataset.c; paint(); input.focus();
  });
  const submit=()=>{
    if(body.dataset.done==='1') return;
    const val=input.value.trim().toLowerCase(); if(!val) return;
    body.dataset.done='1';
    const right=val===box.w.toLowerCase();
    updateMastery(box.id,right);
    if(right) markReviewPass(_gid,box.id,'spell');
    else toast('已加入难词本');
    if(right&&!S.learned.has(box.id)) toggleLearn(box.id);
    const feed=$('#rvFeed');
    if(feed) feed.innerHTML=right
      ? `<span style="color:var(--green)">拼写正确，记忆提升</span>`
      : `<span style="color:var(--red)">回答错误</span> · 正确拼写：<b class="sayable" data-say="${esc(box.w)}" style="color:var(--gold);cursor:pointer">${esc(box.w)}</b> · 已加入难词本`;
    const sf=$('#rvFeed .sayable'); if(sf) sf.onclick=()=>speak(box.w);
    if(right) speak(box.w);
    setTimeout(()=>{ body.dataset.done=''; nextReview(); }, right?700:1900);
  };
  $('#rvSubmit').onclick=submit;
  input.onkeydown=ev=>{ if(ev.key==='Enter'){ ev.preventDefault(); submit(); } };
  $('#rvHint').onclick=()=>{ if(body.dataset.done==='1') return; input.value=box.w[0]; paint(); input.focus(); };
  $('#rvClear').onclick=()=>{ if(body.dataset.done==='1') return; input.value=''; paint(); input.focus(); };
  setTimeout(()=>{ try{ input.focus(); }catch(e){} },0);
}
function nextReview(){
  const body=$('#studyBody');
  const q=reviewQueue();
  if(!q.length){ checkReviewComplete(q,body); return; }
  const mode=S.reviewMode==='spell'?'spell':'quiz';
  const idx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
  const gid=groupId(S.level,idx);
  /* 队列里已答对的词直接跳过，保证两个模式各自把没过的一一做完 */
  let i=S.reviewIdx+1;
  while(i<q.length && modePassed(gid,q[i].id,mode)) i++;
  if(i>=q.length){
    S.reviewIdx=q.length-1;
    if(checkReviewComplete(q,body)) return;
    S.reviewIdx=0;
  } else S.reviewIdx=i;
  S.reviewFlipped=false; S._rq=null; saveLocal(); renderReview();
}
/* 真正通关：写入通关记录、回关卡页、解锁下一关 */
function finishGroup(idx,gid){
  S.groupDone.add(gid);
  S.studyMode='path'; S.activeGroup=-1; S.reviewIdx=0; S._rq=null;
  saveLocal();
  toast('第'+(idx+1)+'关复习通关，下一关已解锁');
  renderWords();
}
/* 某个复习模式全部答对后：显示透明磨砂「已完成」面板，由用户点按钮进入下一步 */
function renderReviewDone(body,mode,allDone,idx,gid){
  const g=wordGroups(S.level)[idx]||[];
  const label=mode==='quiz'?'选择词意':'拼写单词';
  const isRevisit=groupInfo(idx).state==='completed'; /* 已通关关卡回来复习 */
  const title=allDone?(isRevisit?'复习已完成':'本关通关')
    :`${label} · 已完成`;
  const desc=allDone
    ? (isRevisit?'第 '+(idx+1)+' 关两种复习模式都已完成，可以继续下一关了。'
                :`本关 ${g.length} 词已全部完成「${label}」和另一种模式，下一关已解锁。`)
    : `本关 ${g.length} 词已全部完成「${label}」，继续另一种模式即可通关。`;
  body.innerHTML=`<div class="review-done-glass">
    <div class="rd-ic">${ICN.star}</div>
    <h3>${title}</h3>
    <p>${desc}</p>
    <div class="rd-actions">${allDone
      ? `<button class="btn" id="rdNext">进入下一复习阶段 ›</button>`
      : `<button class="btn" id="rdNext">开始${mode==='quiz'?'拼写单词':'选择词意'} ›</button>`}</div>
  </div>`;
  const btn=$('#rdNext',body)||$('#rdNext');
  if(btn) btn.onclick=()=>{
    if(allDone){
      /* 先写入通关记录（否则下一关会锁死），再进入下一关 */
      S.groupDone.add(gid);
      /* 进入下一关；若已是最后一关则回关卡路线图 */
      const next=idx+1, total=wordGroups(S.level).length;
      if(next>=total){
        S.studyMode='path'; S.activeGroup=-1; S.reviewIdx=0; S._rq=null; saveLocal();
        toast('已经是最后一关，全部复习完成！'); renderWords(); return;
      }
      const st=groupInfo(next).state;
      S.activeGroup=next;
      S.studyMode=(st==='reviewing'||st==='completed')?'review':'flash';
      S.reviewMode='quiz'; S.reviewIdx=0; S.reviewFlipped=false; S._rq=null;
      S.flashIdx=0; S.flipped=false;
      saveLocal();
      toast('已进入第 '+(next+1)+' 关'+(S.studyMode==='review'?'复习阶段':'背词阶段'));
      renderWords();
    }
    else{ S.reviewMode=mode==='quiz'?'spell':'quiz'; S.reviewIdx=0; S._rq=null; saveLocal(); renderReview(); }
  };
}
function checkReviewComplete(q,body){
  if(!q.length||S.reviewIdx+1>=q.length){
    const idx=S.activeGroup>=0?S.activeGroup:currentGroupIdx();
    if(idx>=0){
      const info=groupInfo(idx);
      if(info.state==='reviewing'||info.state==='current'||info.state==='completed'){
        const gid=groupId(S.level,idx), g=info.group||[];
        const mode=S.reviewMode==='spell'?'spell':'quiz';
        const curDone=g.length>0&&g.every(w=>modePassed(gid,w.id,mode));
        if(curDone){
          const allDone=allModesPassed(gid);
          if(body){ renderReviewDone(body,mode,allDone,idx,gid); return true; }
          /* 无面板兜底：保持原行为 */
          if(allDone){ finishGroup(idx,gid); return true; }
          S.reviewMode=mode==='quiz'?'spell':'quiz'; S.reviewIdx=0; S._rq=null; saveLocal(); renderReview(); return true;
        }
        const label=(m)=>m==='quiz'?'选择词意':'拼写单词';
        S.reviewIdx=0; S._rq=null; saveLocal();
        toast('还有没答对的词，继续'+label(mode));
        renderReview(); return true;
      }
    }
  }
  return false;
}
/* ---------- 难词本 ---------- */
function renderFavs(){
  const box=$('#v-favs'); if(!box) return;
  const lvName=S.level==='cet4'?'四级 CET-4':'六级 CET-6';
  const list=wordPool().filter(w=>S.favs.has(w.id));
  const otherCount=ALL_WORDS.filter(w=>w.level!==S.level&&S.favs.has(w.id)).length;
  const pending=list.filter(w=>!S.learned.has(w.id));
  box.innerHTML=`<h2 class="sec-title">难词本 <span>WORD BOOK</span> <span class="pill ${S.level==='cet4'?'B':'S'}" style="margin-left:8px;vertical-align:middle">${lvName}</span></h2>
    <p class="sec-sub">只显示当前赛道（${lvName}）的错题与难词。背词点「没记住」、PK 答错的词会自动收进来。${otherCount?`切换赛道可查看另外 <b style="color:var(--gold)">${otherCount}</b> 个难词。`:''}</p>
    <div class="grid3" style="margin-bottom:18px">
      <div class="stat-box" style="--hc:var(--gold)"><b>${list.length}</b><span>难词总数</span></div>
      <div class="stat-box" style="--hc:var(--red)"><b>${pending.length}</b><span>待攻克</span></div>
      <div class="stat-box" style="--hc:var(--green)"><b>${list.length-pending.length}</b><span>已掌握</span></div>
    </div>
    <div class="searchbar">
      <button class="btn sm" id="favQuiz">难词速测</button>
      <button class="btn sm ghost" id="favClear">清理已掌握</button>
      <span style="align-self:center;color:var(--sub);font-size:.8rem">可发音、标记掌握或移出难词本</span>
    </div>
    <div class="panel">${list.length?list.map(w=>`
      <div class="wordrow ${S.learned.has(w.id)?'learned':''}">
        <span class="w sayable" data-say="${esc(w.w)}" style="cursor:pointer">${esc(w.w)} <span class="say"><svg viewBox="0 0 24 24" class="say-ic"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span></span>
        <span class="m">${esc(w.pos)} ${esc(w.m)} ${w.syn?`<span style="color:var(--dim)">· ${esc(w.syn)}</span>`:''}</span>
        <span class="freq-badge">真题 ×${w.freq||0}</span>
        <span class="pill ${w.rank}">${w.rank}</span>
        <button class="btn sm ${S.learned.has(w.id)?'green':'ghost'}" data-learn="${w.id}">${S.learned.has(w.id)?'已掌握':'掌握'}</button>
        <span class="fav on" data-remove="${w.id}" title="移出难词本" style="cursor:pointer"><svg viewBox="0 0 24 24" class="ic-inline"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></span>
      </div>`).join(''):`<div class="empty">${lvName} 的难词本还是空的。去「背单词」（${lvName}）翻卡点「没记住」，或 PK 答错该赛道的词，会自动收进来。${otherCount?`<br>另一赛道有 ${otherCount} 个难词，切到对应赛道即可查看。`:''}</div>`}
    </div>`;
  $$('.sayable',box).forEach(el=>el.onclick=()=>speak(el.dataset.say));
  $$('[data-learn]',box).forEach(el=>el.onclick=()=>{ toggleLearn(+el.dataset.learn); renderFavs(); });
  $$('[data-remove]',box).forEach(el=>el.onclick=()=>{
    S.favs.delete(+el.dataset.remove); saveLocal(); syncProgress(); toast('已移出难词本'); renderFavs();
  });
  $('#favQuiz',box).onclick=()=>{
    if(!list.length){ toast('难词本还是空的'); return; }
    setView('games'); setTimeout(()=>startMiniGame('fav'),0);
  };
  $('#favClear',box).onclick=()=>{
    const done=list.filter(w=>S.learned.has(w.id)).map(w=>w.id);
    if(!done.length){ toast('还没有已掌握的难词'); return; }
    done.forEach(id=>S.favs.delete(id)); saveLocal(); syncProgress();
    toast(`清理了 ${done.length} 个已掌握的难词`); renderFavs();
  };
}
function toggleFav(id){
  if(S.favs.has(id)) S.favs.delete(id); else { S.favs.add(id); toast('已加入难词本'); }
  saveLocal(); syncProgress(); renderWords();
}
function toggleLearn(id){
  const isNew = !S.learned.has(id);
  let checkinJust=false;
  if(isNew){
    S.learned.add(id);
    S.bonds[S.active]=(S.bonds[S.active]||0)+1;
    checkinJust=autoCheckinOnLearn();   /* 当天背满 50 词自动打卡 */
  }
  earnCoin(id);
  S.localXp+=5;
  const dc = isNew ? addDaily() : dailyCount();
  const essayJust = dc===ESSAY_UNLOCK;
  const arenaJust = S.learned.size===UNLOCK_AT;
  const coinJust  = S.coinEarned===HERO_COST;
  saveLocal(); syncProgress(); renderWords(); renderTopStats();
  if(arenaJust||essayJust||coinJust){ renderNavOnly(); }
  if(checkinJust) toast('今日背满 50 词，已自动打卡');
  else if(arenaJust) toast('竞技场已解锁！点导航「竞技场」和好友开打');
  else if(essayJust) toast('今日达标！作文模板已解锁');
  else if(coinJust) toast('攒够 40 单词币！去英雄池自选解锁一位英雄');
}
function renderNavOnly(){
  syncArcNav();
}
function renderTopStats(){
  const b=$('.userbar'); if(!b) return;
  const me=S.me;
  b.innerHTML=`
    <button class="level-chip" id="levelChip" title="切换四级 / 六级">${S.level==='cet4'?'CET-4':'CET-6'}<span>切换赛道</span></button>
    ${me?`<div class="mini-stat"><b>${esc(me.rank||'青铜')}</b><span>段位</span></div>`:''}
    <div class="mini-stat"><b>${S.learned.size}</b><span>已背</span></div>
    <div class="mini-stat coin"><b>${coins()}</b><span>单词币</span></div>
    <div class="uchip" id="userChip" title="从图库更换头像"><img src="${avatarSrc(S.avatar||(me&&me.avatar))}"><div class="tx"><b>${me?esc(me.name):'学习游客'}</b><span>${me?'Lv.'+(me.level||1):'选择我的头像'}</span></div><svg viewBox="0 0 24 24"><path d="M8 10l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></div>
    ${me?`<button class="btn sm ghost" id="logoutBtn">退出</button>`:`<button class="btn sm gold" id="loginEntry">登录 / 注册</button>`}`;
  if($('#levelChip')) $('#levelChip').onclick=()=>showLevelGate(true);
  if($('#userChip')) $('#userChip').onclick=()=>openAvatarPicker();
  if($('#loginEntry')) $('#loginEntry').onclick=()=>showLoginModal();
  if($('#logoutBtn')) $('#logoutBtn').onclick=async()=>{
    try{ await api('/logout','POST',{}); }catch(e){}
    S.me=null; S.token=null; saveLocal(); toast('已退出'); render();
  };
}
async function syncProgress(){
  if(!S.me||!S.token) return;
  try{
    /* 排行榜统一：两赛道已掌握词合并上报；本地学习记录仍按赛道隔离 */
    const allLearned=[...new Set([...(S.levelData.cet4&&S.levelData.cet4.learned||[]),...(S.levelData.cet6&&S.levelData.cet6.learned||[])])];
    const r=await api('/sync','POST',{full:{learned:allLearned.length?allLearned:[...S.learned],favs:[...S.favs],heroes:S.heroes,bonds:S.bonds,xp:S.localXp,active:S.active,avatar:S.avatar,coinEarned:S.coinEarned,coinSpent:S.coinSpent}});
    if(r.user){ S.me=Object.assign({},S.me,{xp:r.user.xp,level:r.user.level,rank:r.user.rank}); }
  }catch(e){}
}

/* ---------- 阅读 ---------- */
let readingCur=null;
function renderReading(){
  const list=DATA.readings||[];
  if(readingCur){ renderReadingDetail(readingCur); return; }
  $('#v-reading').innerHTML=`<h2 class="sec-title">阅读 <span>READING</span></h2>
    <p class="sec-sub">真题风格阅读与选词填空，做完立刻看解析。</p>
    <div class="grid2">${list.map(r=>`
      <div class="game-card" style="--hc:var(--cyan)" data-r="${r.id}">
        <span class="pill B">${esc(r.level)}</span>
        <h3>${esc(r.title)}</h3>
        <p>${esc(r.text.slice(0,90))}… · ${(r.questions||[]).length} 道题</p>
      </div>`).join('')}</div>`;
  $$('[data-r]').forEach(c=>c.onclick=()=>{ readingCur=+c.dataset.r; renderReading(); });
}
function renderReadingDetail(id){
  const r=(DATA.readings||[]).find(x=>x.id===id); if(!r){ readingCur=null; return renderReading(); }
  const paras=r.text.split(/\n+/);
  $('#v-reading').innerHTML=`<button class="btn ghost sm" id="readBack">← 返回列表</button>
    <div class="panel" style="margin-top:14px">
      <h2>${esc(r.title)} <span class="pill B">${esc(r.level)}</span></h2>
      <div style="font-size:1rem;line-height:1.9;color:#d6e2ec;margin:16px 0">${paras.map(p=>`<p style="margin:0 0 12px">${esc(p)}</p>`).join('')}</div>
    </div>
    <div class="panel"><h2>题目</h2><div id="readQs">
      ${(r.questions||[]).map((q,qi)=>`
        <div class="rquestion" data-qi="${qi}" style="margin-bottom:18px">
          <p style="font-weight:700;margin-bottom:10px">${qi+1}. ${esc(q.q)}</p>
          <div class="ropts">${q.opts.map((o,oi)=>`<div class="opt" data-oi="${oi}"><span class="k">${'ABCD'[oi]}</span>${esc(o)}</div>`).join('')}</div>
          <div class="exp" style="display:none;color:var(--cyan);font-size:.82rem;margin-top:10px;line-height:1.6">${esc(q.exp||'')}</div>
        </div>`).join('')}
    </div></div>`;
  $('#readBack').onclick=()=>{ readingCur=null; renderReading(); };
  $$('.rquestion').forEach(block=>{
    const qi=+block.dataset.qi, q=r.questions[qi];
    $$('.opt',block).forEach(o=>o.onclick=()=>{
      const oi=+o.dataset.oi;
      $$('.opt',block).forEach(x=>{
        x.onclick=null;
        if(+x.dataset.oi===q.a) x.classList.add('right');
      });
      if(oi!==q.a) o.classList.add('wrong');
      $('.exp',block).style.display='block';
    });
  });
}

/* ---------- 听力 ---------- */
function renderListening(){
  const list=DATA.listening||[];
  const box=$('#v-listening');
  box.innerHTML=`<h2 class="sec-title">听力 <span>LISTENING</span></h2>
    <p class="sec-sub">按场景给出今日精听推荐与方法，配合「每日英语听力」App 效果更好。</p>
    <div class="grid2">${list.map((l,i)=>`
      <div class="panel">
        <h2>${esc(l.day)}</h2>
        <p style="color:var(--cyan);font-size:.86rem;margin:6px 0 12px">${esc(l.focus)}</p>
        <ul style="color:var(--sub);font-size:.82rem;line-height:1.9;padding-left:18px;margin:0 0 14px">
          ${(l.tips||[]).map(t=>`<li>${esc(t)}</li>`).join('')}
        </ul>
        <div class="listening-search">搜索词：<b>${esc(l.search||l.focus)}</b></div>
        <div class="listening-actions">
          <a class="btn sm cyan" target="_blank" rel="noopener"
             href="https://ting.eudic.net/ting/">打开「每日英语听力」↗</a>
          <button class="btn sm ghost" type="button" data-copy="${esc(l.search||l.focus)}">复制搜索词</button>
        </div>
      </div>`).join('')}</div>
    <div class="notice" style="display:block;margin-top:6px">网页版没有站内搜索框：点上方链接进入官网后，用「复制搜索词」粘贴到 App 或站内搜索即可找到对应素材。</div>`;
  $$('[data-copy]',box).forEach(b=>b.onclick=()=>{
    const text=b.dataset.copy||'';
    const done=()=>toast('已复制搜索词：'+text);
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done).catch(()=>fallbackCopy(text,done));
    } else fallbackCopy(text,done);
  });
}
function fallbackCopy(text,done){
  try{
    const ta=document.createElement('textarea');
    ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select();
    const ok=document.execCommand('copy');
    document.body.removeChild(ta);
    if(ok) done(); else toast('复制失败，请手动选择文字');
  }catch(e){ toast('复制失败，请手动选择文字'); }
}

/* ---------- 作文模板（每日50词解锁） ---------- */
let essayCur=null;
function renderEssay(){
  const list=DATA.templates||[];
  if(essayCur!==null){ renderEssayDetail(essayCur); return; }
  $('#v-essay').innerHTML=`<h2 class="sec-title">作文模板 <span>WRITING</span></h2>
    <p class="sec-sub">10 套四六级高频作文模板，套用即成文。</p>
    <div class="grid2">${list.map(t=>`
      <div class="game-card" style="--hc:var(--gold)" data-e="${t.id}">
        <span class="pill S">${esc(t.topic)}</span>
        <h3>${esc(t.title)}</h3>
        <p>点击查看模板与填空示例</p>
      </div>`).join('')}</div>`;
  $$('[data-e]').forEach(c=>c.onclick=()=>{ essayCur=+c.dataset.e; renderEssay(); });
}
function renderEssayDetail(id){
  const t=(DATA.templates||[]).find(x=>x.id===id); if(!t){ essayCur=null; return renderEssay(); }
  $('#v-essay').innerHTML=`<button class="btn ghost sm" id="essayBack">← 返回模板列表</button>
    <div class="panel" style="margin-top:14px">
      <h2>${esc(t.title)}</h2>
      <p class="sub">${esc(t.topic)}</p>
      <div style="font-size:1rem;line-height:2;white-space:pre-wrap;color:#e3edf5;background:#0d1620;border:1px solid var(--line);padding:20px">${esc(t.en)}</div>
      ${t.zh?`<div style="color:var(--sub);font-size:.9rem;line-height:1.9;margin-top:16px">${esc(t.zh)}</div>`:''}
    </div>`;
  $('#essayBack').onclick=()=>{ essayCur=null; renderEssay(); };
}

/* ---------- 竞技场（背够80词 + 登录） ---------- */
function renderArena(){
  if(!arenaUnlocked()){
    $('#v-arena').innerHTML=`<div class="panel" style="text-align:center;padding:50px 20px">
      <h2>竞技场尚未解锁</h2>
      <p class="sub">累计背够 ${UNLOCK_AT} 个单词解锁竞技场，就能加好友、建房间打 PK。<br>当前 ${S.learned.size}/${UNLOCK_AT}，还差 ${remainUnlock()} 个。</p>
      <button class="btn" id="arenaGoWords">去背单词 →</button></div>`;
    $('#arenaGoWords').onclick=()=>setView('words'); return;
  }
  if(!S.me){
    $('#v-arena').innerHTML=`<div class="panel" style="text-align:center;padding:44px 20px">
      <h2>竞技场已解锁！</h2>
      <p class="sub">和好友对战需要身份。起个网名（无需密码）即可加好友、建房间 PK。</p>
      <button class="btn" id="arenaLogin">起网名进入竞技场</button></div>`;
    $('#arenaLogin').onclick=()=>showLoginModal(); return;
  }
  // 已登录
  if(S.room && S.room.state==='playing'){ renderBattle(); return; }
  if(S.room && S.room.state==='finished'){ renderResult(); return; }
  $('#v-arena').innerHTML=`<h2 class="sec-title">竞技场 <span>ARENA</span></h2>
    <div class="skillbar" style="margin-bottom:16px">
      <button class="skillbtn ${S.arenaTab==='friends'?'sel':''}" data-tab="friends" style="--hc:var(--cyan)">好友圈${S.invites.length?' · '+S.invites.length+' 条邀请':''}</button>
      <button class="skillbtn ${S.arenaTab==='pk'?'sel':''}" data-tab="pk" style="--hc:var(--red)">PK 对战</button>
    </div>
    <div id="arenaBody"></div>`;
  $$('[data-tab]').forEach(b=>b.onclick=()=>{ S.arenaTab=b.dataset.tab; renderArena(); });
  if(S.arenaTab==='friends') renderFriendsBody(); else renderPKBody();
  refreshSocial();
}
function renderFriendsBody(){
  const box=$('#arenaBody'); if(!box) return;
  box.innerHTML=`<div class="grid2">
    <div class="panel">
      <h2>查找玩家 / 好友</h2>
      <div class="searchbar"><input id="searchIn" placeholder="输入好友的网名搜索…" maxlength="16"><button class="btn" id="searchBtn">搜索</button></div>
      <div id="searchResult"><div class="empty">输入网名开始搜索</div></div>
      <h2 style="margin-top:20px">好友申请 <span id="reqCount" style="color:var(--sub);font-size:.8rem"></span></h2>
      <div id="reqList"><div class="empty">加载中…</div></div>
      <h2 style="margin-top:20px">我的好友 <span id="fcount" style="color:var(--sub);font-size:.8rem"></span></h2>
      <div id="friendList"><div class="empty">加载中…</div></div>
    </div>
    <div class="panel">
      <h2>消息中心</h2>
      <p class="sub">好友申请需对方同意；PK 邀请在下方接受。</p>
      <div id="inviteBox"></div>
      <h2 style="margin-top:18px">聊天</h2>
      <div id="chatArea"><div class="empty">点击好友的「聊天」开始对话</div></div>
    </div></div>`;
  $('#searchBtn').onclick=doSearch;
  $('#searchIn').onkeydown=e=>{if(e.key==='Enter')doSearch();};
  renderFriendList();
}
async function refreshSocial(){
  if(!S.me) return;
  try{
    const r=await api('/friends?name='+encodeURIComponent(S.me.name));
    S.friends=r.friends||[];
    if(S.view==='arena'&&S.arenaTab==='friends') renderFriendList();
  }catch(e){}
  try{
    const r2=await api('/invites?name='+encodeURIComponent(S.me.name));
    S.invites=r2.invites||[];
  }catch(e){}
  try{
    const r3=await api('/friend/requests?name='+encodeURIComponent(S.me.name));
    S.friendReqs=r3.requests||[];
    renderNavOnly();
    if(S.view==='arena'&&S.arenaTab==='friends') renderReqList();
  }catch(e){}
}
function renderReqList(){
  const box=$('#reqList'); if(!box) return;
  const c=$('#reqCount'); if(c) c.textContent=`（${S.friendReqs.length}）`;
  if(!S.friendReqs.length){ box.innerHTML='<div class="empty">暂无好友申请</div>'; return; }
  box.innerHTML=S.friendReqs.map(r=>`<div class="friend" style="border-color:var(--gold)">
    <img src="${avatarSrc(r.user.avatar)}"><div class="meta">
      <b>${esc(r.from)} 想加你为好友</b><span>${r.user.rank} · 已背 ${r.user.learned} 词 · ${r.user.coins||0}</span></div>
    <button class="btn sm green" data-accept="${r.id}">同意</button>
    <button class="btn sm ghost" data-reject="${r.id}">忽略</button></div>`).join('');
  $$('[data-accept]',box).forEach(b=>b.onclick=async()=>{
    try{ await api('/friend/accept','POST',{id:b.dataset.accept}); toast('已同意，你们成为好友啦'); refreshSocial(); }
    catch(e){ toast(e.message); }
  });
  $$('[data-reject]',box).forEach(b=>b.onclick=async()=>{
    try{ await api('/friend/reject','POST',{id:b.dataset.reject}); refreshSocial(); }catch(e){}
  });
}
async function doSearch(){
  const q=$('#searchIn').value.trim(); if(!q) return;
  try{
    const r=await api('/search?q='+encodeURIComponent(q));
    const box=$('#searchResult');
    if(!r.users.length){ box.innerHTML='<div class="empty">没有找到这个玩家</div>'; return; }
    box.innerHTML=r.users.filter(u=>u.name!==S.me.name).map(u=>`
      <div class="friend"><img src="${avatarSrc(u.avatar)}"><div class="meta">
        <b>${esc(u.name)} <span class="dot ${u.online?'on':''}"></span><span style="font-size:.66rem;color:var(--sub)">${u.online?'在线':'离线'}</span></b>
        <span>${u.rank} · 已背 ${u.learned} 词 · PK ${u.pkWin} 胜</span></div>
        <button class="btn sm ${S.friends.some(f=>f.name===u.name)?'ghost':''}" data-add="${esc(u.name)}">${S.friends.some(f=>f.name===u.name)?'已添加':'+ 好友'}</button></div>`).join('');
    $$('[data-add]').forEach(b=>b.onclick=async()=>{
      if(b.dataset.add===S.me.name) return;
      try{
        const r=await api('/friend/add','POST',{target:b.dataset.add});
        toast(r.accepted?'TA 也申请过你，你们已成为好友啦':'好友申请已发送，等 TA 同意吧');
        refreshSocial(); doSearch();
      }catch(e){ toast(e.message); }
    });
  }catch(e){ toast(e.message); }
}
function renderFriendList(){
  const box=$('#friendList'); if(!box) return;
  const fc=$('#fcount'); if(fc) fc.textContent=`（${S.friends.length}）`;
  if(!S.friends.length){ box.innerHTML='<div class="empty">还没有好友，搜索名字添加吧</div>'; return; }
  box.innerHTML=S.friends.map(f=>`
    <div class="friend"><img src="${avatarSrc(f.avatar)}"><div class="meta">
      <b>${esc(f.name)} <span class="dot ${f.online?'on':''}"></span></b>
      <span>${f.rank} · 已背 ${f.learned} 词 · ${f.pkWin} 胜 ${f.pkLose} 负</span></div>
      <button class="btn sm ghost" data-chat="${esc(f.name)}">聊天</button>
      <button class="btn sm" data-pk="${esc(f.name)}">PK</button></div>`).join('');
  $$('[data-chat]').forEach(b=>b.onclick=()=>openChat(b.dataset.chat));
  $$('[data-pk]').forEach(b=>b.onclick=()=>invitePK(b.dataset.pk));
  renderInvites();
}
function renderInvites(){
  const box=$('#inviteBox'); if(!box) return;
  if(!S.invites.length){ box.innerHTML='<div style="color:var(--sub);font-size:.8rem;margin-bottom:14px">暂无新邀请</div>'; return; }
  box.innerHTML=S.invites.map(i=>`<div class="friend" style="border-color:var(--gold)">
    <div class="meta"><b>${esc(i.from)} 邀请你 PK</b><span>英雄：${HERO[i.hero]?HERO[i.hero].name:i.hero}</span></div>
    <button class="btn sm gold" data-room="${i.room}">接受</button></div>`).join('');
  $$('[data-room]').forEach(b=>b.onclick=()=>{
    S.arenaTab='pk'; joinRoomById(b.dataset.room);
  });
}
async function openChat(name){
  S.chatWith=name;
  $('#chatArea').innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
    <b>与 ${esc(name)} 对话</b><button class="btn sm ghost" id="chatPk">邀请PK</button></div>
    <div class="chatbox" id="chatbox"><div class="empty">加载消息…</div></div>
    <div class="chatbar"><input id="chatInput" placeholder="说点什么…" maxlength="200"><button class="btn" id="chatSend">发送</button></div>`;
  $('#chatPk').onclick=()=>invitePK(name);
  $('#chatSend').onclick=sendChat;
  $('#chatInput').onkeydown=e=>{if(e.key==='Enter')sendChat();};
  loadChat();
  if(S.chatPoll) clearInterval(S.chatPoll);
  S.chatPoll=setInterval(()=>{
    if(S.view==='arena'&&S.arenaTab==='friends'&&S.chatWith&&$('#chatbox')) loadChat();
  },2500);
}
async function loadChat(){
  try{
    const r=await api('/chat?me='+encodeURIComponent(S.me.name)+'&with='+encodeURIComponent(S.chatWith));
    const box=$('#chatbox'); if(!box) return;
    box.innerHTML=r.msgs.length?r.msgs.map(m=>`<div class="msg ${m.from===S.me.name?'me':'them'}">${esc(m.text)}<span class="t">${new Date(m.ts).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</span></div>`).join(''):'<div class="empty">还没有消息，打个招呼吧</div>';
    box.scrollTop=box.scrollHeight;
  }catch(e){}
}
async function sendChat(){
  const t=$('#chatInput').value.trim(); if(!t) return;
  $('#chatInput').value='';
  try{ await api('/chat','POST',{to:S.chatWith,text:t}); loadChat(); }catch(e){toast(e.message);}
}
async function invitePK(target){
  try{
    const r=await api('/pk/create','POST',{hero:S.active,rounds:20,levelMode:'mixed'});
    S.room=r.room;
    await api('/invite','POST',{to:target,room:r.room.id,hero:S.active});
    S.arenaTab='pk'; renderArena(); renderPKLobby();
    toast(`已邀请 ${target}，把房间号发给他`);
  }catch(e){toast(e.message);}
}

/* ---------- PK ---------- */
function renderPKBody(){
  const box=$('#arenaBody'); if(!box) return;
  box.innerHTML=`<div class="grid2">
    <div class="panel">
      <h2>创建房间</h2>
      <p class="sub">每局随机抽题、互不重复，默认 20 回合。<b style="color:var(--gold)">四级 + 六级混合词库</b>，两个水平的玩家都能一起打。答错的词会自动收进生词本。</p>
      <p style="color:var(--sub);font-size:.82rem">当前出战：<b style="color:${HERO[S.active].color}">${HERO[S.active].name}</b> · 在英雄池可切换</p>
      <div class="field" style="margin-top:14px"><label>回合数</label>
        <select id="roundSel" style="width:100%;background:#0d1620;border:1px solid var(--line);color:var(--ink);padding:12px">
          <option value="10">10 回合 · 快速</option><option value="20" selected>20 回合 · 标准</option><option value="30">30 回合 · 耐力</option>
        </select></div>
      <button class="btn wide" id="createRoom">创建房间 →</button>
    </div>
    <div class="panel">
      <h2>加入房间</h2>
      <p class="sub">输入好友发来的 6 位房间号。</p>
      <div class="searchbar"><input id="roomIn" placeholder="房间号，如 A3F9K2" maxlength="6" style="text-transform:uppercase;letter-spacing:3px"><button class="btn cyan" id="joinRoomBtn">加入</button></div>
      <h2 style="margin-top:20px">等待中的房间</h2>
      <div id="roomList"><div class="empty">加载中…</div></div>
    </div></div>`;
  $('#createRoom').onclick=createRoom;
  $('#joinRoomBtn').onclick=()=>joinRoomById($('#roomIn').value.trim().toUpperCase());
  loadRoomList();
}
async function loadRoomList(){
  try{
    const r=await api('/pk/list');
    const box=$('#roomList'); if(!box) return;
    box.innerHTML=r.rooms.length?r.rooms.map(rm=>`
      <div class="friend"><div class="meta"><b>房间 ${rm.id}</b><span>${esc(rm.host)} · ${HERO[rm.hostHero]?HERO[rm.hostHero].name:rm.hostHero} · ${rm.rounds} 回合</span></div>
      <button class="btn sm cyan" data-join="${rm.id}">加入</button></div>`).join(''):'<div class="empty">暂无房间，创建一个吧</div>';
    $$('[data-join]').forEach(b=>b.onclick=()=>joinRoomById(b.dataset.join));
  }catch(e){}
}
async function createRoom(){
  try{
    const r=await api('/pk/create','POST',{hero:S.active,rounds:+$('#roundSel').value||20,levelMode:'mixed'});
    S.room=r.room; renderPKLobby();
  }catch(e){toast(e.message);}
}
async function joinRoomById(id){
  if(!id){toast('请输入房间号');return;}
  try{
    const r=await api('/pk/join','POST',{id,hero:S.active});
    S.room=r.room; renderPKLobby();
  }catch(e){toast(e.message);}
}
function renderPKLobby(){
  const r=S.room;
  $('#v-arena').innerHTML=`<div class="view on"><div class="panel" style="text-align:center">
    <h2>房间已就绪</h2><p class="sub">把房间号发给好友，或去好友圈邀请 TA · 四级 + 六级混合词库对战</p>
    <div class="roomcode">${r.id}</div>
    <div class="pk-hero" style="max-width:520px;margin:22px auto">
      <div class="pk-side a"><img src="${IMGS[r.hostHero]}"><b>${esc(r.host)}</b></div>
      <div class="vs">VS</div>
      <div class="pk-side b" style="--hc:var(--cyan)">${r.guest?`<img src="${IMGS[r.guestHero]}"><b>${esc(r.guest)}</b>`:'<div style="padding:40px 0;color:var(--dim)">等待好友…</div>'}</div>
    </div>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
      ${r.host===S.me.name?`<button class="btn" id="startBtn" ${r.guest?'':'disabled'}>${r.guest?'开始对战':'等待好友加入'}</button>`:''}
      <button class="btn ghost" id="copyCode">复制房间号</button>
      <button class="btn ghost" id="leaveLobby">退出</button>
    </div>
  </div></div>`;
  if($('#startBtn')) $('#startBtn').onclick=async()=>{
    try{ const x=await api('/pk/start','POST',{id:r.id}); S.room=x.room; startPolling(); renderBattle(); }
    catch(e){toast(e.message);}
  };
  $('#copyCode').onclick=()=>{
    if(navigator.clipboard) navigator.clipboard.writeText(r.id).then(()=>toast('房间号已复制')).catch(()=>toast('房间号：'+r.id));
    else toast('房间号：'+r.id);
  };
  $('#leaveLobby').onclick=()=>{ S.room=null; renderArena(); };
  if(r.host===S.me.name&&!r.guest){
    clearInterval(S.lobbyPoll);
    S.lobbyPoll=setInterval(async()=>{
      if(!S.room||S.room.state!=='waiting'||S.room.guest){ clearInterval(S.lobbyPoll); return; }
      try{ const x=await api('/pk/room?id='+S.room.id); if(x.room.guest){ S.room=x.room; clearInterval(S.lobbyPoll); renderPKLobby(); } }catch(e){}
    },1000);
  }
  if(r.host!==S.me.name&&r.guest===S.me.name) startPolling();
}
// 读取「我自己的」当前题号：每人独立进度，互不等候
function myQi(r){ if(!r) return 0; if(typeof r.myQi==='number') return r.myQi; return r.progress && r.progress[S.me.name]!==undefined ? r.progress[S.me.name] : 0; }
function startPolling(){
  stopPolling();
  // 轮询只拉「我自己当前这一题 + 双方比分 + 技能状态」，数据量极小，保证流畅
  S.poll=setInterval(async()=>{
    if(!S.room) return stopPolling();
    try{
      const x=await api('/pk/room?id='+S.room.id+'&name='+encodeURIComponent(S.me.name));
      const old=S.room, nr=x.room;
      if(nr.state==='finished'){ S.room=nr; stopPolling(); renderResult(); return; }
      // 丢弃过期响应：自己已答完进下一题时，旧响应会把题面拉回去（乱跳的元凶）
      if(myQi(nr) < myQi(old)) return;
      S.room=nr;
      if(old.state!=='playing'&&nr.state==='playing'){ renderBattle(); return; }
      if(myQi(nr)!==myQi(old)){ S_picked=-1; S.exclude=-1; S.exclude2=-1; S.excludeRound=-1; S.blindRound=-1; renderBattle(); }
      else updateBattleLive();
    }catch(e){}
  },1000);
}
function stopPolling(){ if(S.poll){clearInterval(S.poll);S.poll=null;} }
let S_picked=-1, blindTimer=null;
function renderBattle(){
  const r=S.room, qi=myQi(r), q=r.question;   // 服务端只下发「我当前这一题」
  const iAmHost=r.host===S.me.name;
  const myHero=iAmHost?r.hostHero:r.guestHero;
  const h=HERO[myHero]||HERO.jett;
  const bond=bondOf(myHero), lv=bondLevel(myHero);
  const sk=skillInfo(h);
  // 我已答完全部题：只等待对手完成，不再显示题目（避免空白乱跳）
  if(!q){
    $('#v-arena').innerHTML=`<div class="view on"><div class="panel" style="--hc:${h.color};text-align:center;padding:48px 20px">
      
      <h2>你已答完全部 ${r.total} 题！</h2>
      <p class="sub">得分 <b style="color:var(--gold);font-size:1.4rem">${r.scores[S.me.name]||0}</b>，正在等待对手完成…</p>
      <div class="pk-hero" style="max-width:460px;margin:18px auto 0">
        <div class="pk-side a"><img src="${IMGS[r.hostHero]}"><b>${esc(r.host)}</b><div class="score">${r.scores[r.host]||0}</div></div>
        <div class="vs">VS</div>
        <div class="pk-side b" style="--hc:var(--cyan)"><img src="${IMGS[r.guestHero]}"><b>${esc(r.guest)}</b><div class="score">${r.scores[r.guest]||0}</div></div>
      </div></div></div>`;
    startPolling(); return;
  }
  const isBlind=r.blind && r.blind.target===S.me.name && r.blind.until>Date.now();
  const answered=false; // 独立进度：答完已自动进入下一题，不存在「等待对手」
  const skillOn=r.guardOn||r.insightOn;
  const exclude=(S.excludeRound===qi)?S.exclude:-1;
  const exclude2=(S.excludeRound===qi)?(S.exclude2===undefined?-1:S.exclude2):-1;
  const skillUsed=!!r.skillUsed;  /* 一局一次：服务端按整局下发 */
  $('#v-arena').innerHTML=`<div class="view on"><div class="panel" style="--hc:${h.color}">
    <div class="pk-hero">
      <div class="pk-side a"><img src="${IMGS[r.hostHero]}"><b>${esc(r.host)}</b><div class="score">${r.scores[r.host]||0}</div></div>
      <div class="vs">VS</div>
      <div class="pk-side b" style="--hc:var(--cyan)"><img src="${IMGS[r.guestHero]}"><b>${esc(r.guest)}</b><div class="score">${r.scores[r.guest]||0}</div></div>
    </div>
    <div class="round-dots">${Array.from({length:r.total},(_,i)=>`<i class="${i<qi?'done':i===qi?'now':''}"></i>`).join('')}</div>
    <div class="skillbar">
      <button class="skillbtn" id="skillBtn" style="--hc:${h.color}" ${(bond<1||answered||skillUsed)?'disabled':''}>
        ◆ ${sk.name} <small>${skillUsed?'<svg viewBox="0 0 24 24" class="ic-inline"><path d="M5 12l5 5L20 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> 本局已发动':bond>=1?'羁绊 '+bond+' · 点击发动':'先背词提升羁绊'}${answered?' · 本题已作答':''}</small></button>
      <div class="skillbtn" style="--hc:var(--gold);cursor:default">当前英雄 ${h.name}<small>羁绊 ${bond} · ${sk.name}</small></div>
    </div>
    ${exclude>=0?`<div class="notice" style="--hc:var(--cyan);display:block"><svg viewBox="0 0 24 24" class="sk-ic"><path d="M13 2L4 14h7l-2 8 9-12h-7l2-8z" fill="currentColor"/></svg> 疾风洞察：已帮你排除 ${exclude2>=0?'两个':'一个'}错误选项</div>`:''}
    ${skillOn&&sk.key==='guard'?`<div class="notice" style="--hc:var(--green);display:block"><svg viewBox="0 0 24 24" class="sk-ic"><path d="M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5l8-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg> 守护已激活：本回合答错按羁绊等级回血、答对额外加分</div>`:''}
    <div class="qcard">
      <div class="qmeta">第 ${qi+1}/${r.total} 回合 · ${q.level==='cet4'?'四级词':'六级词'} · ${q.type==='c2e'?'看中文选英文':'看英文选中文'}</div>
      <div class="question ${q.type==='c2e'?'cn':''}" data-say="${q.type==='e2c'?esc(q.q):''}" style="${q.type==='e2c'?'cursor:pointer':''}">${esc(q.q)}</div>
      ${q.type==='e2c'?`<div style="color:var(--dim);font-size:.7rem;margin-top:8px">点击英文可听发音 <svg viewBox="0 0 24 24" class="ic-inline"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></div>`:''}
    </div>
    <div class="opts">${q.options.map((o,i)=>`<div class="opt ${isBlind?'blur':''} ${(i===exclude||i===exclude2)?'excluded':''}" data-opt="${i}"><span class="k">${'ABCD'[i]}</span>${esc(o)}</div>`).join('')}</div>
    <div id="battleMsg" style="text-align:center;color:var(--sub);font-size:.82rem;margin-top:14px">${isBlind?'<svg viewBox="0 0 24 24" class="sk-ic"><path d="M3 8c4-3 14-3 18 0M3 12c4-3 14-3 18 0M3 16c4-3 14-3 18 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> 对手释放了迷雾，选项已模糊！':'选择正确答案，答完立即进入下一题'}</div>
  </div></div>`;
  $$('.opt').forEach(o=>o.onclick=()=>{
    if(o.classList.contains('excluded')){ toast('这个选项已被排除'); return; }
    submitAnswer(+o.dataset.opt);
  });
  const sayEl=$('.question[data-say]'); if(sayEl&&sayEl.dataset.say) sayEl.onclick=()=>speak(sayEl.dataset.say);
  if($('#skillBtn')) $('#skillBtn').onclick=()=>useSkill(sk.key);
  startPolling();
}
function updateBattleLive(){
  const r=S.room; if(!r||r.state!=='playing') return;
  const qi=myQi(r);
  const isBlind=r.blind&&r.blind.target===S.me.name&&r.blind.until>Date.now();
  $$('.opt').forEach(o=>o.classList.toggle('blur',isBlind));
  const m=$('#battleMsg');
  if(m && !isBlind) m.textContent='选择正确答案，答完立即进入下一题';
  // 迷雾到期后本地立刻清除，不必等下一次轮询
  if(blindTimer){ clearTimeout(blindTimer); blindTimer=null; }
  if(isBlind){
    const left=r.blind.until-Date.now();
    if(left>0) blindTimer=setTimeout(()=>{
      $$('.opt').forEach(o=>o.classList.remove('blur'));
      const mm=$('#battleMsg'); if(mm) mm.textContent='选择正确答案，答完立即进入下一题';
    },left);
  }
}
let answering=false;
async function submitAnswer(i){
  const r=S.room, qi=myQi(r);
  if(answering) return;                 // 本地防重复提交，避免连点抖动
  if(r.blind && r.blind.target===S.me.name && r.blind.until>Date.now()){
    toast('<svg viewBox="0 0 24 24" class="sk-ic"><path d="M3 8c4-3 14-3 18 0M3 12c4-3 14-3 18 0M3 16c4-3 14-3 18 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> 迷雾未散，等一下再答～'); return;
  }
  answering=true;
  $$('.opt').forEach(o=>o.classList.add('disabled'));
  try{
    const q=r.question;
    const x=await api('/pk/answer','POST',{id:r.id,qi,answer:i});
    const advanced = myQi(x.room) > qi;
    S.room=x.room;
    if(x.correct===false){
      if(q&&q.wid&&!S.favs.has(q.wid)){ S.favs.add(q.wid); saveLocal(); syncProgress(); }
      toast(`答错了！「${q?q.word:''}」已加入生词本`);
    } else if(x.correct) toast(`答对！+${x.pts} 分`);
    if(advanced){ S_picked=-1; S.exclude=-1; S.exclude2=-1; S.excludeRound=-1; S.blindRound=-1; }
    if(x.room.state==='finished'){ stopPolling(); renderResult(); return; }
    renderBattle();
  }catch(e){toast(e.message);}
  finally{ answering=false; }
}
async function useSkill(key){
  try{
    const x=await api('/pk/skill','POST',{id:S.room.id,type:key});
    S.room=x.room; const qi=myQi(S.room);
    if(key==='blind'){ S.blindRound=qi; toast(' 干扰成功！对手这道题的选项已变模糊'+(x.tier>=4?'（高羁绊·更持久）':'')); }
    else if(key==='insight'){
      if(typeof x.exclude==='number'&&x.exclude>=0){
        S.exclude=x.exclude; S.exclude2=(typeof x.exclude2==='number'?x.exclude2:-1); S.excludeRound=qi;
        toast('<svg viewBox="0 0 24 24" class="sk-ic"><path d="M13 2L4 14h7l-2 8 9-12h-7l2-8z" fill="currentColor"/></svg> 疾风洞察：已排除 '+(x.exclude2>=0?'两个':'一个')+'错误选项！');
      } else toast('<svg viewBox="0 0 24 24" class="sk-ic"><path d="M13 2L4 14h7l-2 8 9-12h-7l2-8z" fill="currentColor"/></svg> 洞察发动，答对额外加分');
    }
    else if(key==='guard') toast('<svg viewBox="0 0 24 24" class="sk-ic"><path d="M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5l8-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg> 守护已激活：本回合答错按羁绊等级回血');
    renderBattle();
  }catch(e){toast(e.message);}
}
async function renderResult(){
  stopPolling();
  const r=S.room; if(!r) return renderArena();
  const win=r.winner===S.me.name, draw=r.winner==='draw';
  try{ const x=await api('/pk/leave','POST',{id:r.id}); S.me=Object.assign({},S.me,{xp:x.user.xp,level:x.user.level,rank:x.user.rank}); saveLocal(); }catch(e){}
  $('#v-arena').innerHTML=`<div class="view on"><div class="result panel" style="--hc:${win?'var(--gold)':'var(--cyan)'}">
    <div class="big ${draw?'draw':win?'win':'lose'}">${draw?'平 局':win?'胜 利！':'惜 败'}</div>
    <p style="color:var(--sub);margin:8px 0 22px">${draw?'势均力敌，再来一局？':win?'漂亮！羁绊技能用得不错':'别灰心，多背词提升羁绊再来'}</p>
    <div class="pk-hero" style="max-width:460px;margin:0 auto 22px">
      <div class="pk-side a"><img src="${IMGS[r.hostHero]}"><b>${esc(r.host)}</b><div class="score">${r.scores[r.host]||0}</div></div>
      <div class="vs">VS</div>
      <div class="pk-side b" style="--hc:var(--cyan)"><img src="${IMGS[r.guestHero]}"><b>${esc(r.guest)}</b><div class="score">${r.scores[r.guest]||0}</div></div>
    </div>
    <button class="btn" id="againBtn">再来一局</button>
    <button class="btn ghost" id="backArena">返回竞技场</button>
  </div></div>`;
  $('#againBtn').onclick=()=>{ S.room=null; renderArena(); };
  $('#backArena').onclick=()=>{ S.room=null; S.arenaTab='pk'; renderArena(); };
}

/* ---------- 小游戏 ---------- */
function renderGames(){
  $('#v-games').innerHTML=`<div class="mini-banner" style="background-image:linear-gradient(90deg,rgba(11,17,25,.92),rgba(11,17,25,.2)),url('/images/night-market.jpg')">
      <span>MINI GAME NIGHT</span><b>换个方式记单词，边玩边上分</b>
    </div>
    <h2 class="sec-title">小游戏 <span>MINI GAMES</span></h2>
    <p class="sec-sub">换个方式记单词，边玩边上分。</p>
    <div class="grid3 game-grid">
      <button class="game-card game-launch" style="--hc:#ff6b78" id="g-speed"><span class="game-art red">${GAME_ART.speed}</span><span class="game-tag">REACTION</span><h3>速记挑战</h3><p>15 道题快速选译，考验反应速度。</p><span class="game-go">开始挑战 <svg viewBox="0 0 24 24"><path d="M5 12h13M13 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>
      <button class="game-card game-launch" style="--hc:#8b7cf6" id="g-spell"><span class="game-art purple">${GAME_ART.spell}</span><span class="game-tag">SPELLING</span><h3>单词拼写</h3><p>打乱的字母重新拼成单词，检验真功夫。</p><span class="game-go">开始拼写 <svg viewBox="0 0 24 24"><path d="M5 12h13M13 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>
      <button class="game-card game-launch" style="--hc:#e8a838" id="g-fav"><span class="game-art gold">${GAME_ART.fav}</span><span class="game-tag">REVIEW</span><h3>难词复习</h3><p>反复练习收藏的难词，直到记牢。</p><span class="game-go">开始复习 <svg viewBox="0 0 24 24"><path d="M5 12h13M13 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>
    </div>
    <div class="panel" id="gamePanel" style="margin-top:18px;display:none"></div>`;
  $('#g-speed').onclick=()=>startMiniGame('speed');
  $('#g-spell').onclick=()=>startMiniGame('spell');
  $('#g-fav').onclick=()=>startMiniGame('fav');
}
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function startMiniGame(type){
  let pool=type==='fav' ? wordPool().filter(w=>S.favs.has(w.id)) : wordPool();
  if(!pool.length){ toast(type==='fav'?`${S.level==='cet4'?'四级':'六级'}难词本还是空的，去「背单词」翻卡点「没记住」吧`:'词库为空'); return; }
  const panel=$('#gamePanel'); panel.style.display='block';
  let score=0,n=0; const total=type==='speed'?15:10;
  function end(){
    panel.innerHTML=`<div class="result"><div class="big win">${score} 分</div><p style="color:var(--sub)">完成 ${total} 题 · 答错的词已进复习面板</p>
      <button class="btn" id="again">再来一局</button></div>`;
    $('#again').onclick=()=>startMiniGame(type);
    if(score>0){ S.localXp+=score; saveLocal(); syncProgress(); renderTopStats(); }
  }
  function next(){
    if(n>=total){ end(); return; }
    const w=pool[Math.floor(Math.random()*pool.length)];
    if(type==='spell'){
      /* 拼写：中文题干 + 可点击发音 + 每个字母一根横线 */
      const letters=shuffle(w.w.split(''));
      let stack=[];
      panel.innerHTML=`<h2><svg viewBox="0 0 24 24" class="ic-inline"><path d="M10 3H6a2 2 0 00-2 2v3a2 2 0 002 2h2a2 2 0 012 2v1a2 2 0 002 2h3a2 2 0 002-2v-1a2 2 0 011-1.7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2a2 2 0 01-2 2H8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg> 单词拼写 <span style="color:var(--sub);font-size:.8rem">${n+1}/${total} · ${score} 分</span></h2>
        <div class="qcard" style="margin:12px 0">
          <div class="qmeta">拼出这个意思的英文单词 · 点击可听发音</div>
          <button class="spell-audio" id="spellSay"><svg viewBox="0 0 24 24" class="ic-inline"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> 点击听单词读音</button>
          <div class="question cn">${esc(w.m)}</div>
          <div class="spell-blanks" id="spellBlanks">${Array.from({length:w.w.length},()=>'<span class="sb"></span>').join('')}</div>
          <div class="spell-tip">共 ${w.w.length} 个字母 · 点击下方字母填入横线</div>
          <div id="spellAnswer" style="margin-top:8px;min-height:22px"></div>
        </div>
        <div class="opts spell-opts" id="spellOpts">${letters.map((c,i)=>`<div class="opt" data-i="${i}" data-c="${esc(c)}">${esc(c)}</div>`).join('')}</div>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="btn sm ghost" id="spellUndo">↶ 撤销</button>
          <button class="btn sm ghost" id="spellClear">清空</button>
        </div>`;
      const paint=()=>{
        $$('.sb',panel).forEach((el,i)=>el.textContent=stack[i]?stack[i].c:'');
      };
      $('#spellSay').onclick=()=>speak(w.w);
      $$('#spellOpts .opt').forEach(o=>o.onclick=()=>{
        if(o.classList.contains('used')) return;
        stack.push({i:+o.dataset.i,c:o.dataset.c});
        o.classList.add('used'); paint();
        if(stack.length===w.w.length){
          const built=stack.map(x=>x.c).join('');
          const right=built===w.w;
          n++; if(right){ score+=10; toast('拼对啦！+10'); } else toast('答案是 '+w.w);
          updateMastery(w.id,right);
          const ans=$('#spellAnswer');
          if(ans) ans.innerHTML=right?`<span style="color:var(--green)"><svg viewBox="0 0 24 24" class="ic-inline"><path d="M5 12l5 5L20 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> 正确</span>`:
            `正确答案：<b class="sayable" data-say="${esc(w.w)}" style="color:var(--gold);cursor:pointer">${esc(w.w)}</b>`;
          const say=$('#spellAnswer .sayable'); if(say) say.onclick=()=>speak(say.dataset.say);
          setTimeout(next,1100);
        }
      });
      $('#spellUndo').onclick=()=>{
        const last=stack.pop(); if(!last) return;
        const o=$(`#spellOpts .opt[data-i="${last.i}"]`); if(o) o.classList.remove('used'); paint();
      };
      $('#spellClear').onclick=()=>{
        stack=[]; $$('#spellOpts .opt').forEach(o=>o.classList.remove('used')); paint();
      };
      return;
    }
    /* 速记 / 难词速测：中文题干 → 英文答案；英文题干 → 中文答案，语言不再混在一起 */
    const mode=Math.random()<.5?'c2e':'e2c';
    const qText=mode==='c2e'?w.m:w.w;
    const answerVal=mode==='c2e'?w.w:w.m;
    const src=pool.length>=4?pool:ALL_WORDS;
    const distract=[]; let guard=0;
    while(distract.length<3 && guard++<200){
      const d=src[Math.floor(Math.random()*src.length)];
      const v=mode==='c2e'?d.w:d.m;
      if(v && v!==answerVal && v!==qText && !distract.includes(v)) distract.push(v);
    }
    const opts=shuffle(distract.slice(0,3).concat([answerVal]));
    panel.innerHTML=`<h2>${type==='speed'?'<svg viewBox="0 0 24 24" class="sk-ic"><path d="M13 2L4 14h7l-2 8 9-12h-7l2-8z" fill="currentColor"/></svg> 速记挑战':'<svg viewBox="0 0 24 24" class="sk-ic"><path d="M12 3l2.3 6.7H21l-5.4 4 2 6.6-5.6-4-5.6 4 2-6.6-5.4-4h6.7L12 3z" fill="currentColor"/></svg> 难词复习'} <span style="color:var(--sub);font-size:.8rem">${n+1}/${total} · ${score} 分</span></h2>
      <div class="qcard" style="margin-top:12px">
        <div class="qmeta">${mode==='c2e'?'题干是中文，请选出英文单词':'题干是英文，请选出中文意思'}</div>
        <div class="question ${mode==='c2e'?'cn':'sayable'}" ${mode==='e2c'?`data-say="${esc(w.w)}"`:''}>${esc(qText)}${mode==='e2c'?' <span class="say"><svg viewBox="0 0 24 24" class="say-ic"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>':''}</div>
      </div>
      <div class="opts">${opts.map((o,i)=>`<div class="opt" data-o="${i}"><span class="k">${'ABCD'[i]}</span>${esc(o)}</div>`).join('')}</div>`;
    const sayQ=$('.sayable',panel); if(sayQ) sayQ.onclick=()=>speak(w.w);
    $$('[data-o]').forEach(b=>b.onclick=()=>{
      if(panel.dataset.done==='1') return;
      panel.dataset.done='1';
      const picked=opts[+b.dataset.o], right=picked===answerVal;
      n++; if(right) score+=10;
      updateMastery(w.id,right);   /* 答错会自动写进难词本 */
      b.classList.add(right?'correct':'wrong');
      if(!right){
        /* 把正确选项也高亮出来，并明确告知已收进难词本 */
        $$('[data-o]',panel).forEach(x=>{ if(opts[+x.dataset.o]===answerVal) x.classList.add('correct'); });
        toast('已加入难词本');
      }
      let feed=$('#gameFeed',panel);
      if(!feed){
        feed=document.createElement('div');
        feed.id='gameFeed'; feed.className='rv-feed game-feed';
        panel.appendChild(feed);
      }
      feed.innerHTML=right
        ? `<span style="color:var(--green)">回答正确 · 记忆提升</span>`
        : `<span style="color:var(--red)">回答错误</span> · 正确答案：<b${mode==='c2e'?` class="sayable" data-say="${esc(w.w)}" style="color:var(--gold);cursor:pointer"`:''}>${esc(answerVal)}</b> · 已加入难词本`;
      const sf=$('#gameFeed .sayable',panel); if(sf) sf.onclick=()=>speak(w.w);
      setTimeout(()=>{ panel.dataset.done=''; next(); }, right?800:1800);
    });
  }
  next();
}

/* ---------- 排行榜：好友榜 / 全服榜 + 前三领奖台 ---------- */
function rankRows(list){
  const max=Math.max(1,...list.map(u=>u.xp||0));
  return list.map(u=>{
    const me=S.me && u.name===S.me.name;
    return `<div class="rank-row ${me?'me':''}">
      <span class="rank-no">${String(u.rankNo).padStart(2,'0')}</span>
      <img src="${avatarSrc(u.avatar)}" alt="${esc(u.name)}">
      <div class="rr-meta"><b>${esc(u.name)}${me?'<em>你</em>':''}</b><span>${esc(u.rank||'青铜')} · 已背 ${u.learned||0} 词 · PK ${u.pkWin||0} 胜</span><i><b style="width:${Math.max(3,Math.round((u.xp||0)/max*100))}%"></b></i></div>
      <strong>${u.xp||0}<small>XP</small></strong>
    </div>`;
  }).join('');
}
function rankPodium(list){
  const order=[list[1],list[0],list[2]];
  return `<div class="rank-podium">${order.map((u,i)=>{
    if(!u) return `<div class="podium-slot p${[2,1,3][i]}"><div class="podium-empty">虚位以待</div><b>#${[2,1,3][i]}</b></div>`;
    const me=S.me&&u.name===S.me.name;
    return `<div class="podium-slot p${[2,1,3][i]} ${me?'me':''}">
      ${[2,1,3][i]===1?'<svg class="crown" viewBox="0 0 24 24"><path d="M3 7l4 4 5-7 5 7 4-4-2 12H5L3 7z" fill="currentColor"/></svg>':''}
      <div class="podium-avatar"><img src="${avatarSrc(u.avatar)}" alt="${esc(u.name)}"></div>
      <b>${esc(u.name)}${me?'<em>你</em>':''}</b><span>${u.xp||0} XP</span><strong>#${u.rankNo}</strong>
    </div>`;
  }).join('')}</div>`;
}
function rankScopeQuery(scope){
  if(scope==='friends'){
    return S.me && S.token
      ? '?scope=friends&name='+encodeURIComponent(S.me.name)+'&token='+encodeURIComponent(S.token)
      : '?scope=friends';
  }
  return '';
}
async function loadRank(scope){
  S.rankScope=scope;
  $$('.rank-tab').forEach(b=>b.classList.toggle('on',b.dataset.scope===scope));
  const board=$('#rankBoard'); if(!board) return;
  if(scope==='friends'&&!S.me){
    board.innerHTML=`<div class="rank-empty"><h3>登录后，和好友比一比谁是榜首</h3><p>好友榜只显示你与已添加好友的经验排名。</p><button class="btn" id="rankLogin">登录并加入</button></div>`;
    $('#rankLogin').onclick=showLoginModal;
    return;
  }
  board.innerHTML='<div class="empty">正在读取排行榜…</div>';
  try{
    const r=await api('/rank'+rankScopeQuery(scope));
    if(S.rankScope!==scope||S.view!=='rank') return;
    const list=r.list||[];
    if(!list.length){
      board.innerHTML=`<div class="rank-empty"><h3>${scope==='friends'?'好友榜还没有成员':'还没有玩家上榜'}</h3><p>${scope==='friends'?'在右侧搜索网名、发送好友申请，对方同意后即可同榜比较。':'背几个单词并完成同步，就能在这里看到自己。'}</p></div>`;
      return;
    }
    const leader=list[0], mine=list.find(u=>S.me&&u.name===S.me.name);
    board.innerHTML=`<div class="rank-hero"><span>${scope==='friends'?'FRIEND LEADERBOARD':'GLOBAL LEADERBOARD'}</span><h3>${esc(leader.name)} 暂时领跑</h3><p>${mine?`你目前第 ${mine.rankNo} 名，距离榜首 ${Math.max(0,(leader.xp||0)-(mine.xp||0))} XP`:'登录后也可以加入排行'}</p></div>
      ${rankPodium(list)}<div class="rank-list">${rankRows(list)}</div>`;
  }catch(e){
    board.innerHTML=`<div class="empty">排行榜加载失败：${esc(e.message)}</div>`;
  }
}
function renderAddFriend(){
  const box=$('#rankAddBox'); if(!box) return;
  if(!S.me){
    box.innerHTML='<p>先登录，才能搜索并添加好友。</p><button class="btn sm" id="rankLogin2">登录</button>';
    $('#rankLogin2').onclick=showLoginModal; return;
  }
  box.innerHTML=`<div class="searchbar compact"><input id="rankFriendIn" maxlength="16" placeholder="输入好友的网名"><button class="btn sm" id="rankSearchBtn">搜索</button></div><div id="rankFriendResult"></div>`;
  const go=async()=>{
    const q=$('#rankFriendIn').value.trim(), out=$('#rankFriendResult');
    if(!q){ out.innerHTML='<span class="hint">请输入网名</span>'; return; }
    out.innerHTML='<span class="hint">搜索中…</span>';
    try{
      const r=await api('/search?q='+encodeURIComponent(q));
      const users=(r.users||[]).filter(u=>u.name!==S.me.name);
      out.innerHTML=users.length?users.map(u=>`<div class="rank-add-row"><img src="${avatarSrc(u.avatar)}"><span>${esc(u.name)}</span><button class="btn sm ghost" data-add="${esc(u.name)}">加好友</button></div>`).join(''):'<span class="hint">没有找到这个玩家</span>';
      $$('[data-add]',out).forEach(b=>b.onclick=async()=>{
        try{ await api('/friend/add','POST',{target:b.dataset.add}); toast('好友申请已发送'); b.textContent='已申请'; b.disabled=true; }
        catch(e){ toast(e.message); }
      });
    }catch(e){ out.innerHTML=`<span class="hint">${esc(e.message)}</span>`; }
  };
  $('#rankSearchBtn').onclick=go;
  $('#rankFriendIn').onkeydown=e=>{ if(e.key==='Enter') go(); };
}
async function renderRank(){
  S.rankScope='friends'; // 默认只显示真实好友榜
  $('#v-rank').innerHTML=`<h2 class="sec-title">排行榜 <span>LEADERBOARD</span></h2>
    <p class="sec-sub">把好友拉进同一张榜单，看看谁才是今天的背词榜首。</p>
    <div class="rank-layout">
      <div class="panel rank-main">
        <div class="rank-tabs"><button class="rank-tab" data-scope="friends">好友榜</button><button class="rank-tab" data-scope="all">全服榜</button></div>
        <div id="rankBoard"></div>
      </div>
      <aside class="panel rank-side">
        <span class="modal-kicker">FRIEND CHALLENGE</span><h2>加好友，比排名</h2>
        <p class="sub">好友申请通过后，双方经验和背词数会出现在好友榜里。</p>
        <div id="rankAddBox"></div>
        <div class="rank-tip"><svg viewBox="0 0 24 24"><path d="M12 3l2.3 6.7H21l-5.4 4 2 6.6-5.6-4-5.6 4 2-6.6-5.4-4h6.7L12 3z" fill="currentColor"/></svg><span>前三名会站上领奖台，榜首有金色皇冠。</span></div>
      </aside>
    </div>`;
  $$('.rank-tab').forEach(b=>b.onclick=()=>loadRank(b.dataset.scope));
  renderAddFriend();
  await loadRank(S.rankScope);
}

/* ---------- 学习助手：本地知识库实时检索 ---------- */
/* 数据源：词库 ALL_WORDS / 阅读真题 DATA.readings / 作文模板 DATA.templates / 听力 DATA.listening / 当前学习状态 */
const AI_STATE = {open:false, busy:false};

function aiStateText(state){
  return {completed:'已通关',reviewing:'待复习',learning:'背词中',locked:'未解锁'}[state]||state;
}
/* 在当前页面的知识里检索，返回结构化答案 */
function aiSearch(raw){
  const q=String(raw||'').trim();
  if(!q) return {title:'想问点什么？', lines:['可以问我单词释义、阅读真题、作文模板、听力方法或你的学习进度。']};

  /* 1. 学习进度（读当前状态） */
  if(/进度|多少词|关卡|第几关|打卡|掌握|单词币|解锁/.test(q)){
    const idx=currentGroupIdx(), info=groupInfo(idx);
    return {title:'你的学习进度', lines:[
      `当前第 ${idx+1} 关 · ${aiStateText(info.state)}`,
      `本关背词 ${info.learned}/${info.total}，复习答对 ${info.passed}/${info.total}`,
      `累计掌握 ${S.learned.size} 词 · 难词本 ${S.favs.size} 词 · 单词币 ${coins()}`,
      `已打卡 ${S.checkinDays.size} 天 · 今天背了 ${dailyCount()} 词`,
      info.state==='reviewing' ? '这一关的词已经背完，去复习模块全部答对才能进入下一关。'
        : info.state==='completed' ? '这一关已通关，下一关已经解锁。'
        : '背完这一关 50 个词，才会解锁复习关。'
    ]};
  }

  /* 2. 关卡规则 */
  if(/规则|怎么玩|怎么解锁|复习关|一关一关|流程/.test(q)){
    return {title:'关卡解锁规则', lines:[
      '每一关 50 个词，按真题词频从高到低排列。',
      '第一步：背完本关 50 个词，复习按钮才会解锁。',
      '第二步：复习关把这 50 个词全部答对，才写入通关记录。',
      '第三步：上一关通关后，下一关才会从「未解锁」变成可进入。',
      '作文模板和竞技场不设背词解锁，随时可以进入。'
    ]};
  }

  /* 3. 单词检索：英文精确命中只显示那一个词；中文须完整命中释义词条，最多列 3 个 */
  const cleaned=q.trim();
  /* 含英文单词即可精确查（如「flexible 什么意思」「翻译 happy」），不只限纯英文输入 */
  const enInQ=(cleaned.match(/[a-zA-Z][a-zA-Z'’-]*/g)||[]).filter(s=>s.length>1);
  let hits=[];
  if(enInQ.length){
    const w0=enInQ[0].toLowerCase();
    const variants=[w0];
    if(w0.endsWith('s')&&w0.length>3) variants.push(w0.slice(0,-1));
    if(w0.endsWith('es')&&w0.length>4) variants.push(w0.slice(0,-2));
    if(w0.endsWith('ed')&&w0.length>4) variants.push(w0.slice(0,-2),w0.slice(0,-1));
    if(w0.endsWith('ing')&&w0.length>5) variants.push(w0.slice(0,-3),w0.slice(0,-3)+'e');
    const exact=ALL_WORDS.filter(x=>variants.includes(String(x.w).toLowerCase()))
      .sort((a,b)=>(b.freq||0)-(a.freq||0));
    if(exact.length) return {title:'单词释义', words:[exact[0]]};
    /* 本地没有 → 交给在线词典（aiAsk 里兜底），此处不返回，避免列出一堆词 */
  } else {
    /* 中文：按标点/空格拆成词条，要求释义或近义词里“完整包含整个中文词”，不再用单字泛匹配 */
    const zhWords=(cleaned.match(/[\u4e00-\u9fa5]{2,6}/g)||[]);
    let zhHits=[];
    zhWords.forEach(zw=>{
      ALL_WORDS.forEach(x=>{
        const m=String(x.m||''), syn=String(x.syn||'');
        const field=m+' '+syn;
        /* 用分隔符切开释义词条，只有词条等于或明确包含该中文词才算命中 */
        const parts=field.split(/[，,；;、\s（）()\/]/).filter(Boolean);
        if(parts.some(p=>p===zw||p.includes(zw)) && !zhHits.includes(x)) zhHits.push(x);
      });
    });
    zhHits.sort((a,b)=>(b.freq||0)-(a.freq||0));
    if(zhHits.length) hits=zhHits.slice(0,3);
  }
  if(hits.length) return {title:hits.length===1?'单词释义':`找到 ${hits.length} 个相关单词`, words:hits.slice(0,3)};

  /* 4. 作文模板 */
  if(/作文|写作|模板|essay|句式|开头|结尾/.test(q)){
    const key=q.replace(/[^\u4e00-\u9fa5a-zA-Z]/g,'').toLowerCase();
    let list=(DATA.templates||[]);
    if(key.length>1){
      const f=list.filter(t=>String(t.topic+t.title+t.zh).toLowerCase().includes(key));
      if(f.length) list=f;
    }
    return {title:'作文模板', templates:list.slice(0,3)};
  }

  /* 5. 阅读真题 */
  if(/阅读|文章|真题|passage|精读|题目/.test(q)){
    const key=q.replace(/[^\u4e00-\u9fa5a-zA-Z]/g,'').toLowerCase();
    let list=(DATA.readings||[]).filter(r=>!S.level||!r.level||r.level===S.level||r.level===LEVEL_NAME[S.level]);
    if(!list.length) list=(DATA.readings||[]);
    if(key.length>1){
      const f=list.filter(r=>String(r.title+r.text).toLowerCase().includes(key));
      if(f.length) list=f;
    }
    return {title:'阅读真题', readings:list.slice(0,3)};
  }

  /* 6. 听力 */
  if(/听力|精听|listening|听到/.test(q)){
    return {title:'听力训练', listening:(DATA.listening||[]).slice(0,3)};
  }

  /* 7. 兜底引导 */
  return {title:'我还不会这个', lines:[
    '我现在能实时检索这几类内容：',
    '· 单词：直接输入英文词，或输入中文意思（例：flexible、灵活的）',
    '· 作文：问「推荐作文模板」「利弊类作文怎么写」',
    '· 阅读：问「有哪些阅读真题」「habit 这篇文章」',
    '· 听力：问「听力怎么练」',
    '· 学习：问「我的学习进度」「怎么解锁下一关」'
  ]};
}

function aiAnswerHTML(a){
  if(a.words){
    return a.words.map(w=>`<div class="ai-word">
      <div class="aw-top"><b>${esc(w.w)}</b><span class="aw-pos">${esc(w.pos||'')}</span><span class="aw-rank">${esc(w.rank||'')} · 真题 ×${w.freq||0}</span></div>
      <div class="aw-mean">${esc(w.m||'')}</div>
      ${w.syn?`<div class="aw-syn">近义：${esc(w.syn)}</div>`:''}
      <div class="aw-state">${S.learned.has(w.id)?'已加入掌握词库':S.favs.has(w.id)?'在你的难词本里':'还没背到这个词'}</div>
    </div>`).join('');
  }
  if(a.templates){
    return a.templates.map(t=>`<div class="ai-block">
      <b>${esc(t.title)}</b><span class="ai-tag">${esc(t.topic)}</span>
      <div class="ai-body">${esc(String(t.zh||'').slice(0,160))}</div>
      <div class="ai-body ai-en">${esc(String(t.en||'').split('\n')[0].slice(0,180))}</div>
    </div>`).join('');
  }
  if(a.readings){
    return a.readings.map(r=>`<div class="ai-block">
      <b>${esc(r.title)}</b><span class="ai-tag">${esc(r.level||'')} · ${(r.questions||[]).length} 题</span>
      <div class="ai-body">${esc(String(r.text||'').replace(/\s+/g,' ').slice(0,180))}…</div>
    </div>`).join('');
  }
  if(a.listening){
    return a.listening.map(l=>`<div class="ai-block">
      <b>${esc(l.day||'听力训练')}</b><span class="ai-tag">${esc(l.focus||'')}</span>
      <div class="ai-body">${(l.tips||[]).map(t=>'· '+esc(t)).join('<br>')}</div>
    </div>`).join('');
  }
  return (a.lines||[]).map(s=>`<div class="ai-line">${esc(s)}</div>`).join('');
}

/* 在线词典结果：本地词库查不到时由 /api/dict 返回 */
function aiDictHTML(d){
  const defs=(d.defs||[]).map((s,i)=>`<div class="dict-def"><i>${i+1}</i>${esc(s)}</div>`).join('');
  const exam=(d.exam||[]).map(x=>`<span>${esc(x)}</span>`).join('');
  const phrases=(d.phrases||[]).map(p=>`<div>${esc(p)}</div>`).join('');
  return `<div class="ai-dict">
    <div class="dict-head"><b>${esc(d.word)}</b>${d.phonetic?`<span class="dict-ph">/${esc(d.phonetic)}/</span>`:''}<span class="dict-src">完整词典</span></div>
    ${defs?`<div class="dict-defs">${defs}</div>`:''}
    ${exam?`<div class="dict-exam">${exam}</div>`:''}
    ${phrases?`<div class="dict-phrases"><b>常用搭配</b>${phrases}</div>`:''}
  </div>`;
}

function aiPush(role,html){
  const box=$('#aiMsgs'); if(!box) return;
  const row=document.createElement('div');
  row.className='ai-msg '+(role==='me'?'me':'bot');
  if(role==='me'){ row.textContent=html; }
  else{ row.innerHTML=`<div class="ai-avatar"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5zM20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5V5.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></div><div class="ai-bubble"></div>`; $('.ai-bubble',row).innerHTML=html; }
  box.appendChild(row); box.scrollTop=box.scrollHeight;
}

function aiAsk(q){
  if(AI_STATE.busy) return;
  aiPush('me',q);
  const ans=aiSearch(q);
  /* 本地词库只有四六级高频词；查不到时自动走服务端完整词典 */
  const en=String(q).match(/[a-zA-Z][a-zA-Z'’-]*/);
  const zh=String(q).match(/[\u4e00-\u9fa5]{1,4}/);
  const zhQ=zh && !/词|意思|翻译|什么|怎么|多少|推荐|进度/.test(zh[0]) ? zh[0] : '';
  const dictQ=en && en[0].length>1 ? en[0] : zhQ;
  const useDict=ans.title==='我还不会这个' && !!dictQ;
  const html=useDict
    ? '<div class="ai-ans-title">正在查完整词典…</div><div class="ai-line">稍等，正在检索更多单词。</div>'
    : `<div class="ai-ans-title">${esc(ans.title)}</div>${aiAnswerHTML(ans)}`;
  const bubbleDelay=Math.min(260,60+String(q).length*12);
  AI_STATE.busy=true;
  aiPush('bot',html);
  setTimeout(async()=>{
    const row=$('#aiMsgs .ai-msg.bot:last-child .ai-bubble');
    if(useDict && row){
      try{
        const r=await fetch('/api/dict?q='+encodeURIComponent(dictQ));
        const j=await r.json();
        if(j.ok && j.word){
          row.innerHTML=`<div class="ai-ans-title">${esc(j.word)} · 完整词典</div>${aiDictHTML(j)}`;
        }else{
          row.innerHTML=`<div class="ai-ans-title">在线词典暂时不可用</div>${aiAnswerHTML(ans)}`;
        }
      }catch(e){
        if(row) row.innerHTML=`<div class="ai-ans-title">离线中，先看看本地知识</div>${aiAnswerHTML(ans)}`;
      }
      const box=$('#aiMsgs'); if(box) box.scrollTop=box.scrollHeight;
    }
    AI_STATE.busy=false;
    const bubble=$('#gcBubble'); if(bubble) bubble.textContent='还有想问的？随时点我。';
  },bubbleDelay);
}

function openAIChat(){
  /* 拖动结束后的一瞬间不要误触打开聊天 */
  const icon=$('#globalCompanion');
  if(icon&&icon.dataset.justDragged==='1') return;
  const chat=$('#aiChat'); if(!chat) return;
  if(AI_STATE.open){ chat.hidden=true; AI_STATE.open=false; return; }
  chat.hidden=false; AI_STATE.open=true;
  const msgs=$('#aiMsgs');
  if(!msgs||!msgs.children.length){
    const h=HERO[S.active]||HERO.jett;
    aiPush('bot',`<div class="ai-ans-title">嗨，我是 ${esc(h.name)} 的学习助手</div>
      <div class="ai-line">内置四六级高频词 + 在线完整词典，任何英文单词或中文词都能查；也能查阅读真题、作文模板、听力方法和你的关卡进度。</div>
      <div class="ai-line">直接问单词，或者点下面的快捷问题试试。</div>`);
  }
  const inp=$('#aiInput'); if(inp) setTimeout(()=>inp.focus(),60);
}

function initAIChat(){
  const chat=$('#aiChat'); if(!chat||chat.dataset.ready) return;
  chat.dataset.ready='1';
  const close=$('#aiClose'); if(close) close.onclick=()=>{ chat.hidden=true; AI_STATE.open=false; };
  const form=$('#aiForm');
  if(form) form.onsubmit=e=>{
    e.preventDefault();
    const inp=$('#aiInput'); const v=inp&&inp.value.trim();
    if(!v) return;
    inp.value=''; aiAsk(v);
  };
  $$('#aiQuick button').forEach(b=>b.onclick=()=>aiAsk(b.dataset.q));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&AI_STATE.open){ chat.hidden=true; AI_STATE.open=false; }
  });
}

/* ---------- 开场动画：Valorant 短片 + 角色动画（带原声、无抖音水印），播完淡出，每个浏览会话只播一次 ---------- */
function initIntro(){
  const ov=$('#introOverlay'), v=$('#introVideo'), skip=$('#introSkip'), sound=$('#introSound');
  if(!ov||!v) return;
  let closed=false, soundOn=false;
  /* 浏览器禁止有声视频自动播放：先静音起播，用户一点页面或点按钮立即开声 */
  const enableSound=()=>{
    if(soundOn||closed) return;
    soundOn=true;
    try{
      v.muted=false; v.volume=1;
      const p=v.play(); if(p&&p.catch) p.catch(()=>{});
    }catch(e){}
    if(sound) sound.hidden=true;
  };
  const finish=()=>{
    if(closed) return; closed=true;
    ov.classList.add('fade-out');
    if(sound) sound.hidden=true;
    try{ sessionStorage.setItem('six_youyue_intro_seen','1'); }catch(e){}
    setTimeout(()=>{ ov.hidden=true; try{ v.pause(); }catch(e){} },560);
  };
  if(skip) skip.onclick=finish;
  if(sound) sound.onclick=enableSound;
  /* 首次任意点击/按键都视为用户手势，自动打开声音 */
  document.addEventListener('pointerdown',enableSound,{once:true,passive:true});
  document.addEventListener('keydown',enableSound,{once:true});
  v.addEventListener('ended',finish);
  v.addEventListener('error',finish);
  /* 自动播放被拦截、文件缺失或播放停滞时，不要卡住主页 */
  setTimeout(()=>{ if(!closed && v.readyState<2) finish(); },2500);
  /* 完整开场约 24 秒（Valorant 4.35s + 角色动画 19.5s），留出淡出余量 */
  setTimeout(finish,25000);
  try{
    if(sessionStorage.getItem('six_youyue_intro_seen') &&
       !new URLSearchParams(location.search).has('intro')){
      closed=true; ov.hidden=true; return;
    }
  }catch(e){}
  const p=v.play(); if(p&&p.catch) p.catch(()=>{});
}

/* ---------- 学习助手可拖动：图标与聊天窗都支持，位置本地保存 ---------- */
function makeDraggable(el, storageKey, handle){
  if(!el) return;
  let saved=null;
  try{ saved=JSON.parse(localStorage.getItem(storageKey)||'null'); }catch(e){}
  const clamp=(x,y)=>{
    const w=el.offsetWidth||0, h=el.offsetHeight||0;
    return {
      x:Math.max(0,Math.min(x,Math.max(0,innerWidth-w))),
      y:Math.max(0,Math.min(y,Math.max(0,innerHeight-h)))
    };
  };
  const place=(x,y,save)=>{
    const p=clamp(x,y);
    el.style.setProperty('left',p.x+'px','important');
    el.style.setProperty('top',p.y+'px','important');
    el.style.setProperty('right','auto','important');
    el.style.setProperty('bottom','auto','important');
    if(save) try{ localStorage.setItem(storageKey,JSON.stringify(p)); }catch(e){}
  };
  if(saved && isFinite(saved.x) && isFinite(saved.y)) place(saved.x,saved.y,false);
  const h=handle||el;
  let dragging=false, sx=0, sy=0, ox=0, oy=0, moved=false;
  h.addEventListener('pointerdown',e=>{
    if(e.button!==undefined && e.button!==0) return;
    if(handle && e.target.closest && e.target.closest('button')) return;
    const r=el.getBoundingClientRect();
    sx=e.clientX; sy=e.clientY; ox=r.left; oy=r.top; moved=false; dragging=true;
    el.classList.add('dragging');
    try{ h.setPointerCapture(e.pointerId); }catch(e){}
  });
  h.addEventListener('pointermove',e=>{
    if(!dragging) return;
    const dx=e.clientX-sx, dy=e.clientY-sy;
    if(Math.abs(dx)>5 || Math.abs(dy)>5) moved=true;
    if(moved) place(ox+dx,oy+dy,false);
  });
  const end=e=>{
    if(!dragging) return;
    dragging=false;
    el.classList.remove('dragging');
    if(moved){
      place(ox+(e.clientX-sx),oy+(e.clientY-sy),true);
      el.dataset.justDragged='1';
      setTimeout(()=>{ el.dataset.justDragged=''; },140);
    }
  };
  h.addEventListener('pointerup',end);
  h.addEventListener('pointercancel',end);
  window.addEventListener('resize',()=>{
    const r=el.getBoundingClientRect();
    place(r.left,r.top,false);
  });
}

/* ---------- 启动：直接进背单词 ---------- */
loadLocal();
// 预览参数：?level=cet6&view=home&no3d=1，方便快速检查不同页面
try{
  const qp=new URLSearchParams(location.search);
  if(qp.get('level')==='cet4'||qp.get('level')==='cet6') switchLevel(qp.get('level'));
  const vv=qp.get('view');
  if(['home','words','favs','heroes','reading','listening','essay','games','arena','rank'].includes(vv)) S.view=vv;
}catch(e){}
initArcNav();
render();
initAIChat();
makeDraggable($('#globalCompanion'),'six_ai_icon_pos');
makeDraggable($('#aiChat'),'six_ai_chat_pos',$('#aiChat .ai-head'));
/* 预览参数：?ai=1 直接展开助手窗口 */
try{ if(new URLSearchParams(location.search).has('ai')) openAIChat(); }catch(e){}
startSiteBg();
initIntro();
// 若之前登录过，后台静默校验登录态（失败则退回游客，不影响背词）
if(S.token&&S.me){
  api('/me?name='+encodeURIComponent(S.me.name)+'&token='+S.token).then(r=>{
    S.me=r.user;
    if(r.user.avatar){ S.avatar=r.user.avatar; saveLocal(); }
    const f=r.user;
    S.bonds=f.bonds||S.bonds;
    const serverHeroes=f.heroes||[];
    S.heroes=Array.from(new Set([...S.heroes,...serverHeroes]));
    S.coinEarned=Math.max(S.coinEarned,f.coinEarned||0);
    S.coinSpent=Math.max(S.coinSpent,f.coinSpent||0);
    saveLocal();
    if(S.view!=='words') render();
  }).catch(e=>{
    /* 只有服务端明确判定口令失效(401/404)才退回游客；
       网络错误、超时或服务重启导致的 5xx 一律保留本地登录态，
       避免关掉网页再打开时因偶发请求失败而"信息全没了"。 */
    if(e && (e.status===401 || e.status===404)){
      S.me=null; S.token=null; saveLocal(); if(S.view==='arena') render();
    }
    /* 其它情况：本地 token/me 保持原样，下次打开仍显示原账号 */
  });
}
/* 全局定时拉取好友/PK申请数：让竞技场红点在任何页面都能及时亮起 */
if(!window._socialTimer){
  window._socialTimer=setInterval(()=>{ if(S.token&&S.me) refreshSocial(); },12000);
}
