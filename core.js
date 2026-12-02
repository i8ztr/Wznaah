/* ================= Utils ================= */
export const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const DAY=864e5;
export const fmt=n=>Math.round(n||0).toLocaleString("en-US"),R=" ر.س",uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
export const num=s=>{s=String(s||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫]/g,".").replace(/[,،\s]/g,"");const n=parseFloat(s.replace(/[^\d.]/g,""));return isFinite(n)?n:0};
export const ymd=d=>{d=new Date(d);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
export const day0=(d=new Date())=>{d=new Date(d);d.setHours(0,0,0,0);return d};
export const clampD=(y,m,d)=>new Date(y,m,Math.min(Math.max(1,d),new Date(y,m+1,0).getDate()));
export const addMonth=(date,day)=>clampD(date.getFullYear(),date.getMonth()+1,day);
/* ================= Storage ================= */
export const KEY="wiznah_v2",CATS=[["food","🍽️","مطاعم وقهوة"],["shop","🛍️","تسوق"],["fun","🎬","ترفيه"],["move","🚗","مواصلات"],["home","🏠","بيت وفواتير"],["health","💊","صحة"],["other","🧾","أخرى"]];
export const blank=()=>({v:2,onboarded:false,name:"",salary:0,payday:27,balance0:0,since:Date.now(),lastCredit:0,tx:[],bills:[],cats:CATS.map(([id,icon,name])=>({id,icon,name})),budgets:{},goals:[],learn:{}});
export function migrate(){try{const o=JSON.parse(localStorage.getItem("wiznah_v35")||"null");if(!o||!o.salary)return null;const s=blank(),now=new Date();s.onboarded=true;s.salary=+o.salary;s.payday=+o.salaryDay||27;
const nd=d=>{let x=clampD(now.getFullYear(),now.getMonth(),d);return x<day0()?addMonth(x,d):x};
(o.commitments||[]).forEach(c=>s.bills.push({id:uid(),name:c.name,amount:+c.amount,day:+c.dueDay,icon:c.icon||"🧾",left:null,due:+nd(+c.dueDay)}));
(o.debts||[]).forEach(d=>{if(+d.remainingTotal>0)s.bills.push({id:uid(),name:d.name,amount:+d.monthlyPayment,day:+d.dueDay||27,icon:"💳",left:Math.ceil(d.remainingTotal/Math.max(1,d.monthlyPayment)),due:+nd(+d.dueDay||27)})});
const map={};(o.budgets||[]).forEach(b=>{const id="m"+b.id;map[b.id]=id;s.cats.push({id,icon:b.icon||"🧾",name:b.name});s.budgets[id]=+b.amount});
let spent=0;(o.transactions||[]).forEach(t=>{const dt=new Date(t.date);if(t.type==="expense"){s.tx.push({id:uid(),t:"expense",a:+t.amount,n:t.name,c:map[t.budgetId]||"other",d:t.date});if(dt.getMonth()===now.getMonth())spent+=+t.amount}else if(t.type==="income")s.tx.push({id:uid(),t:"income",a:+t.amount,n:t.name,d:t.date})});
(o.savingsPlans||[]).forEach(p=>s.goals.push({id:uid(),name:p.name,icon:p.icon||"🎯",target:+p.target,saved:+p.saved||0,deadline:p.deadline?+new Date(p.deadline):0}));
s.balance0=Math.max(0,s.salary-spent);s.since=Date.now();s.tx=s.tx.filter(t=>t.d<s.since);s.since=0;s.balance0=0;s.lastCredit=+prevPay(s,now);
s.balance0=Math.max(0,s.salary-spent-s.tx.filter(t=>t.t==="income").reduce((a,t)=>a+t.a,0)*0);return s}catch(e){return null}}
export function load(){try{const r=localStorage.getItem(KEY);if(r)return{...blank(),...JSON.parse(r)}}catch(e){}return migrate()||blank()}
export let S=load(),saveT;export function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){console.warn("وِزنة: تعذّر الحفظ",e)}},60)}
window.addEventListener("pagehide",()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}});
/* ================= Calculations ================= */
export function prevPay(s,now=new Date()){let d=clampD(now.getFullYear(),now.getMonth(),s.payday);return d>now?clampD(now.getFullYear(),now.getMonth()-1,s.payday):d}
export function nextPay(s,now=new Date()){const p=prevPay(s,now);return clampD(p.getFullYear(),p.getMonth()+1,s.payday)}
export function autoSalary(){if(!S.onboarded||!S.salary)return;const now=new Date();let c=S.lastCredit||+prevPay(S,now),n=0;for(let i=0;i<24;i++){const b=new Date(c),p=clampD(b.getFullYear(),b.getMonth()+1,S.payday);if(+p<=+now&&+p>c){S.tx.push({id:uid(),t:"income",a:S.salary,n:"راتب",d:+p,auto:1});c=+p;n++}else break}
if(S.lastCredit!==c){S.lastCredit=c;save()}}
export const sgn=t=>t.t==="income"?1:-1;
export const balance=()=>S.balance0+S.tx.filter(t=>t.d>=S.since).reduce((a,t)=>a+sgn(t)*t.a,0);
export function calc(){const now=new Date(),t0=+day0(),cs=+day0(prevPay(S,now)),np=nextPay(S,now),days=Math.max(1,Math.ceil((+np-t0)/DAY)),len=Math.max(1,Math.round((+np-cs)/DAY)),el=Math.max(1,Math.round((t0-cs)/DAY)+1);
const inCycle=S.tx.filter(t=>t.d>=cs),ps=+clampD(new Date(cs).getFullYear(),new Date(cs).getMonth()-1,S.payday),prev=S.tx.filter(t=>t.d>=ps&&t.d<cs);
const sum=(a,t)=>a.filter(x=>x.t===t).reduce((s,x)=>s+x.a,0);
const bal=balance(),due=S.bills.filter(b=>b.left!==0&&b.due<+np).reduce((s,b)=>s+b.amount,0),buf=Math.round(S.salary*.05),safe=Math.max(0,bal-due-buf);
const exp=sum(inCycle,"expense"),pexp=sum(prev,"expense");
return{now,cs,np,days,len,el,bal,due,buf,safe,daily:safe/days,exp,pexp,income:sum(inCycle,"income"),billsPaid:sum(inCycle,"bill"),saved:sum(inCycle,"goal"),pinc:sum(prev,"income"),pbills:sum(prev,"bill"),psaved:sum(prev,"goal"),avg:exp/el,inCycle,prev}}
export const spentCat=(c,id)=>c.inCycle.filter(t=>t.t==="expense"&&t.c===id).reduce((s,t)=>s+t.a,0);
export function canBuy(p){const c=calc(),after=c.safe-p,free=c.bal-c.due;let lv,msg;
if(p>free){lv="bad";msg=`المبلغ أكبر من رصيدك بعد حجز الالتزامات (${fmt(Math.max(0,free))}${R}).`+(c.days<=10?` الراتب بعد ${c.days} يوم.`:"")}
else if(after<0){if(c.days<=10){lv="warn";msg=`تقدر تدفعه، لكنه ياكل من احتياطيك وراح تضغط على أيامك الباقية. الأفضل تنتظر ${c.days} يوم حتى ينزل الراتب.`}else{lv="bad";msg=`يتجاوز مبلغك الآمن (${fmt(c.safe)}${R}) وباقي ${c.days} يوم على الراتب.`}}
else if(c.days<=5&&p>=c.safe*.3){lv="warn";msg=`تقدر، لكن باقي ${c.days} أيام فقط على الراتب. الأفضل تنتظر.`}
else if(p>c.safe*.5){lv="warn";msg=`تقدر، لكنه يستهلك أكثر من نصف مبلغك الآمن. سينخفض من ${fmt(c.safe)} إلى ${fmt(after)}${R}.`}
else{lv="ok";msg=`تقدر تشتريه. سينخفض مبلغك الآمن من ${fmt(c.safe)} إلى ${fmt(after)}${R}، والصرف اليومي من ${fmt(c.daily)} إلى ${fmt(after/c.days)}.`}
return{lv,msg,title:{ok:"🟢 تقدر",warn:"🟡 الأفضل تنتظر",bad:"🔴 لا أنصحك الآن"}[lv]}}
export function insights(){const c=calc(),o=[];
S.cats.forEach(k=>{const b=S.budgets[k.id];if(!b)return;const sp=spentCat(c,k.id);if(sp>b)o.push({p:1,lv:"bad",i:"⚠️",t:`تجاوزت ميزانية ${k.name} بـ ${fmt(sp-b)}${R}.`});else if(sp>b*.85)o.push({p:3,lv:"warn",i:"🟠",t:`قربت تخلص ميزانية ${k.name}: باقي ${fmt(b-sp)}${R}.`})});
S.bills.filter(b=>b.left!==0).forEach(b=>{const d=Math.ceil((b.due-+day0())/DAY);if(d<=3)o.push({p:2,lv:d<0?"bad":"warn",i:"🔔",t:d<0?`${b.name} متأخر ${-d} يوم (${fmt(b.amount)}${R}).`:`عندك ${b.name} ${fmt(b.amount)}${R} ${d===0?"اليوم":d===1?"بكرة":"بعد "+d+" أيام"}.`})});
if(c.safe<=0&&S.salary)o.push({p:1,lv:"bad",i:"🛟",t:"مبلغك الآمن انتهى. أوقف الصرف غير الضروري حتى الراتب."});
if(c.el>=5&&c.pexp>0){const r=c.exp/c.el/(c.pexp/c.len);if(r>1.15)o.push({p:4,lv:"warn",i:"📈",t:`صرفك هذا الشهر أعلى من المعتاد بـ ${Math.round((r-1)*100)}%.`})}
if(c.days<=4)o.push({p:5,lv:"ok",i:"💸",t:`باقي ${c.days} ${c.days<11?"أيام":"يوم"} على الراتب.`});
if(c.avg>=30&&c.days>2){const cut=Math.round(c.avg*.15);o.push({p:6,lv:"ok",i:"💡",t:`لو خففت مصروفك اليومي ${fmt(cut)} ريال، توفر ${fmt(cut*c.days)} ريال قبل الراتب.`})}
if(!o.length)o.push({p:9,lv:"ok",i:"👌",t:c.exp?"أمورك ممتازة هذا الشهر.":"سجّل أول مصروف وأبدأ أحسب لك."});
return o.sort((a,b)=>a.p-b.p)}
export function nextDue(b){const d=new Date(b.due);return+clampD(d.getFullYear(),d.getMonth()+1,b.day)}
export function removeTx(id){const i=S.tx.findIndex(x=>x.id===id);if(i<0)return null;const t=S.tx.splice(i,1)[0];
if(t.t==="goal"&&t.g){const g=S.goals.find(x=>x.id===t.g);if(g)g.saved=Math.max(0,g.saved-t.a)}
if(t.t==="bill"&&t.b){const b=S.bills.find(x=>x.id===t.b);if(b){if(b.left!==null)b.left+=1;const d=new Date(b.due);b.due=+clampD(d.getFullYear(),d.getMonth()-1,b.day)}}return t}
export function restoreTx(t){S.tx.push(t);if(t.t==="goal"&&t.g){const g=S.goals.find(x=>x.id===t.g);if(g)g.saved+=t.a}
if(t.t==="bill"&&t.b){const b=S.bills.find(x=>x.id===t.b);if(b){if(b.left!==null)b.left=Math.max(0,b.left-1);b.due=nextDue(b)}}}
export function setState(next){ S=next; }
