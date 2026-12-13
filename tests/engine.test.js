// 引擎单元测试：node tests/engine.test.js（纯计算，不需要任何桩）
const E=require('../engine.js'),assert=require('assert');let n=0;
function t(name,fn){try{fn();console.log('PASS '+name)}catch(e){console.log('FAIL '+name+'  → '+e.message);n++}}
const base=()=>E.normalize(E.defaults());
t('默认方案归一化：立柱与纵梁平齐，选了榉木条时纵梁以拼缝为中心、中立柱对准拼缝 1605（立柱 295 / 1605 / 2915）',()=>{const st=base();assert.deepStrictEqual([st.P.xL,st.P.xM,st.P.xR],[295,1605,2915]);assert.strictEqual(st.K.H,760)});
t('派生：立柱 670，横梁 5 根，清单 9 项（7 项型材 + 2 项榉木条）',()=>{const d=E.derive(base());assert.strictEqual(d.LG,670);assert.strictEqual(d.fx.length,5);assert.strictEqual(Object.keys(d.bom).length,9);assert.strictEqual(d.bom['3090 立柱|670'],5)});
t('型材总长：3060 约 10.11 m，3090 共 4.25 m',()=>{const r=E.bomRows(E.derive(base()).bom),sum=s=>r.filter(x=>x.spec===s).reduce((a,x)=>a+x.len*x.n,0)/1000;assert.ok(sum('3060')>10&&sum('3060')<10.2);assert.ok(Math.abs(sum('3090')-4.25)<1e-9)});
t('五金件基线：方案 A',()=>{const st=base(),h=E.hardware(st,E.derive(st)).counts;assert.deepStrictEqual([h.brk,h.tbk,h.nut,h.scr,h.wsc,h.ft,h.cap,h.sst],[32,20,174,84,20,5,4,80])});
t('五金件基线：方案 B',()=>{const st=base();st.S='B';const h=E.hardware(st,E.derive(st)).counts;assert.deepStrictEqual([h.brk,h.con,h.nut,h.scr,h.s20,h.sst],[6,36,148,32,36,80]);assert.strictEqual(h.tbk,20)});
t('数量等于实例数：每个 bk/cn 实例对应计数',()=>{const st=base(),r=E.hardware(st,E.derive(st));const bk=r.items.filter(i=>i.t==='bk'&&!i.wood).length,tb=r.items.filter(i=>i.t==='bk'&&i.wood).length;assert.strictEqual(bk,r.counts.brk);assert.strictEqual(tb,r.counts.tbk)});
t('限制：纵梁长度不能超出桌面',()=>{const s=E.defaults();s.P.RL=99999;const st=E.normalize(s);assert.ok(st.P.x0+st.P.RL<=st.K.LW+st.K.RW-10)});
t('限制：纵梁起点不进柱子缺口',()=>{const s=E.defaults();s.P.x0=0;assert.ok(E.normalize(s).P.x0>=203)});
t('限制：板长改小后纵梁自动缩短',()=>{const s=E.defaults();s.K.RW=900;const st=E.normalize(s);assert.ok(st.P.x0+st.P.RL<=st.K.LW+st.K.RW-10)});
t('限制：不平齐模式下立柱间距不小于 390',()=>{const s=E.defaults();s.L=0;s.P.xM=s.P.xL+10;const st=E.normalize(s);assert.ok(st.P.xM-st.P.xL>=390)});
t('校验：默认方案没有错误',()=>{const st=base();assert.strictEqual(E.check(st,E.derive(st)).list.filter(x=>x[0]==='x').length,0)});
t('校验：手动改出错误能被发现（立柱外侧超出纵梁属于提醒）',()=>{const st=base();st.L=0;st.P.xL=100;st.P.xL=Math.max(st.P.xL,0);const d=E.derive(st);const r=E.check(st,d).list;assert.ok(r.some(x=>x[0]==='x'||x[0]==='w'))});
t('抽屉柜：深 440 放得下；深 500 在 760 桌高下放不下，需桌高 800',()=>{let st=base();assert.strictEqual(E.check(st,E.derive(st)).list.filter(x=>x[0]==='x').length,0);st=E.normalize(Object.assign(E.defaults(),{}));st.D.d=500;st.D.z=275;const r=E.check(st,E.derive(st));assert.ok(r.list.some(x=>x[0]==='x'));assert.strictEqual(r.need,800)});
t('抽屉柜：放在横梁位置会提示被横梁挡住',()=>{const st=base();st.D.x=947;const r=E.check(st,E.derive(st));assert.ok(r.list.some(x=>/横梁/.test(x[1])))});
t('下料：3060 共 9 段排进 2 根 6000，每根不超长',()=>{const p=E.cutPlan(E.derive(base()).bom,6000,3).find(x=>x.spec==='3060');assert.strictEqual(p.bars.length,2);assert.strictEqual(p.bars.reduce((a,b)=>a+b.items.length,0),9);p.bars.forEach(b=>assert.ok(b.items.reduce((a,x)=>a+x.len,0)+(b.items.length-1)*3<=6000))});
t('下料：超过标准长度的段被标为无法下料',()=>{const p=E.cutPlan(E.derive(base()).bom,2000,3).find(x=>x.spec==='3060');assert.ok(p.bad.length>0)});
t('装配步骤：有抽屉柜多一步',()=>{const st=base(),h=E.hardware(st,E.derive(st)).counts,a=E.steps(st,h).length;st.dc=0;assert.strictEqual(E.steps(st,h).length,a-1)});
t('无输入污染：normalize 不修改传入对象',()=>{const s=E.defaults(),j=JSON.stringify(s);s.P.RL=99999;const j2=JSON.stringify(s);E.normalize(s);assert.strictEqual(JSON.stringify(s),j2);assert.notStrictEqual(j,j2)});

const single=(LW,D,x0,RL)=>{const s=E.defaults();Object.assign(s.K,{LW,RW:0,D,NX:0,NY:0,H:750});Object.assign(s.P,{x0,RL});s.dc=0;return E.normalize(s)};
t('单板：RW=0 保持 0；小于 400 归为 0；400 到 799 归为 800',()=>{const f=v=>{const s=E.defaults();s.K.RW=v;return E.normalize(s).K.RW};assert.strictEqual(f(0),0);assert.strictEqual(f(300),0);assert.strictEqual(f(500),800);assert.strictEqual(f(700),800);assert.strictEqual(f(1380),1380)});
t('单板：5 根横梁等间距，没有拼缝横梁',()=>{const d=E.derive(single(1400,700,100,1200)),g=d.fx.map((x,i)=>i?x-d.fx[i-1]:0).slice(1);assert.strictEqual(d.fx.length,5);g.forEach(v=>assert.ok(Math.abs(v-g[0])<1e-9));assert.strictEqual(d.W,1400)});
t('单板：纵梁不能超出桌面，也不必盖住拼缝',()=>{const s=E.defaults();Object.assign(s.K,{LW:1400,RW:0,D:700,NX:0,NY:0,H:750});s.P.x0=100;s.P.RL=99999;const st=E.normalize(s);assert.ok(st.P.x0+st.P.RL<=1390);const s2=single(1400,700,100,900);assert.strictEqual(s2.P.RL,900)});
t('单板：五金件里没有拼缝横梁角码，桌面角码只沿纵梁',()=>{const st=single(1400,700,100,1200),r=E.hardware(st,E.derive(st));const tb=r.items.filter(i=>i.t==='bk'&&i.wood);assert.strictEqual(tb.length,2*Math.max(2,Math.ceil(1200/400)));assert.ok(tb.every(i=>Math.abs(i.C[2])>=70))});
t('单板：1400×700 与 1800×800 模板没有校验错误',()=>{[[1400,700,100,1200],[1800,800,100,1600]].forEach(a=>{const st=single(...a);assert.strictEqual(E.check(st,E.derive(st)).list.filter(x=>x[0]==='x').length,0)})});
t('单板：装配步骤不再提拼缝',()=>{const st=single(1400,700,100,1200),h=E.hardware(st,E.derive(st)).counts;assert.ok(!E.steps(st,h).join('').includes('拼缝'))});


t('榉木条：外面通长，离地到桌板底（立柱 670 + 纵梁 60 = 730，条长 730），每根立柱 4 条共 20 条',()=>{const s=base();s.S='B';const d=E.derive(s),TOP=s.K.H-s.K.TH;assert.strictEqual(TOP,730);assert.strictEqual(d.strips.length,20);d.strips.filter(q=>q.face==='外面').forEach(q=>{assert.strictEqual(q.y0,0);assert.strictEqual(q.y1,TOP);assert.strictEqual(q.L,TOP);assert.strictEqual(TOP,d.LG+60)});assert.strictEqual(d.strips.filter(q=>q.face==='外面').length,10)});
t('榉木条：20 条全部等长 730（外面 10 条、内面 10 条），两种方案一样',()=>{['A','B'].forEach(S=>{const s=base();s.S=S;const d=E.derive(s);assert.strictEqual(d.strips.length,20);assert.ok(d.strips.every(q=>q.L===730&&q.y0===0&&q.y1===730));assert.strictEqual(d.bom['榉木条 30×30 外面|730'],10);assert.strictEqual(d.bom['榉木条 30×30 内面|730'],10)})});
t('榉木条：每段上下各 2 个孔（离端头 15 和 45），共 4 孔',()=>{[ 'A','B'].forEach(S=>{const s=base();s.S=S;E.derive(s).strips.forEach(q=>{assert.strictEqual(q.holes.length,4);assert.deepStrictEqual(q.holes,[q.y0+15,q.y0+45,q.y1-45,q.y1-15]);assert.ok(q.holes.every(y=>y>q.y0&&y<q.y1))})})});
t('榉木条：到桌板底的条，上端两个孔正好对着纵梁的两条槽（高 LG+15、LG+45）',()=>{const s=base();s.S='B';const d=E.derive(s);d.strips.filter(q=>q.y1===730).forEach(q=>assert.deepStrictEqual([q.holes[3],q.holes[2]],[d.LG+45,d.LG+15]))});
t('榉木条：每个宽面 2 条，分在左右两边，中间 30 宽槽口留空',()=>{const s=base();s.S='B';const d=E.derive(s);d.legs.forEach(l=>{const out=d.strips.filter(q=>q.face==='外面'&&Math.abs(q.z-l[1])===30&&Math.abs(q.x-l[0])<=30&&Math.sign(q.z-l[1])===(l[1]===d.zf?1:-1));assert.deepStrictEqual(out.map(q=>q.x-l[0]).sort((a,b)=>a-b),[-30,30])})});
const boxes=(d)=>d.members.map(m=>{const ex=m.axis==='x'?[m.L,m.b,m.a]:m.axis==='z'?[m.a,m.b,m.L]:[m.a,m.L,m.b];return[m.tag,[m.x-ex[0]/2,m.x+ex[0]/2],[m.y-ex[1]/2,m.y+ex[1]/2],[m.z-ex[2]/2,m.z+ex[2]/2]]});
t('榉木条：与所有型材（立柱、纵梁、横梁、下横档）不相交，条与条不相交（两种方案）',()=>{['A','B'].forEach(S=>{const s=base();s.S=S;const d=E.derive(s),ov=(a,b)=>a[0]<b[1]-1e-9&&b[0]<a[1]-1e-9,hit=(a,b)=>ov(a[1],b[1])&&ov(a[2],b[2])&&ov(a[3],b[3]),St=d.strips.map(q=>['榉木条',[q.x-15,q.x+15],[q.y0,q.y1],[q.z-15,q.z+15]]);St.forEach(a=>boxes(d).forEach(o=>assert.ok(!hit(a,o),S+' 榉木条与'+o[0]+'相交')));for(let i=0;i<St.length;i++)for(let j=i+1;j<St.length;j++)assert.ok(!hit(St[i],St[j]),S+' 榉木条互相相交')})});
t('榉木条：与所有角码（含螺丝头、桌面角码）不相交，说明连接件调整到位',()=>{['A','B'].forEach(S=>{const s=base();s.S=S;const d=E.derive(s),h=E.hardware(s,d),ov=(a,b)=>a[0]<b[1]&&b[0]<a[1],ax=v=>v[0]?0:v[1]?1:2;h.items.filter(i=>i.t==='bk').forEach(i=>{[[i.e1,i.e2],[i.e2,i.e1]].forEach(([ea,eb])=>{const sz=[0,0,0],c=[0,0,0];sz[ax(ea)]=28;sz[ax(eb)]=10;sz[ax(i.l)]=26;for(let k=0;k<3;k++)c[k]=i.C[k]+ea[k]*14+eb[k]*5;const bx=[0,1,2].map(k=>[c[k]-sz[k]/2,c[k]+sz[k]/2]);d.strips.forEach(q=>assert.ok(!(ov(bx[0],[q.x-15,q.x+15])&&ov(bx[1],[q.y0,q.y1])&&ov(bx[2],[q.z-15,q.z+15])),S+' 榉木条与角码相交（'+i.cat+'）'))})})})});
t('榉木条：关闭后清单里没有榉木条，也没有榉木条的螺丝',()=>{const s=base();s.B.on=0;const d=E.derive(s);assert.strictEqual(d.strips.length,0);assert.ok(Object.keys(d.bom).every(k=>!/榉木条/.test(k)));assert.ok(!E.hardware(s,d).counts.sst)});
t('榉木条：不进铝型材下料方案',()=>{const p=E.cutPlan(E.derive(base()).bom,6000,3);assert.ok(p.every(x=>/^[0-9]/.test(x.spec)))});
t('榉木条：装配步骤写明条数、等长和钻孔要求',()=>{const st=base(),d=E.derive(st),h=E.hardware(st,d).counts,a=E.steps(st,h,d).join('|');assert.ok(a.includes('共 20 条'));assert.ok(a.includes('每条等长'));assert.ok(a.includes('各钻 2 个孔'))});
t('榉木条：不会碰到墙（后腿外面的条离墙至少 10 mm）',()=>{const d=E.derive(base());assert.ok(d.strips.every(q=>q.z-15>=-600+10&&q.z+15<=0))});
t('榉木条：条数与螺丝数一致（每孔 1 螺丝 1 螺母）',()=>{const st=base(),d=E.derive(st),c=E.hardware(st,d).counts;assert.strictEqual(c.sst,d.strips.length*4)});

t('榉木条参数：默认 M6×30、Ø6.5 通孔、Ø13×8 沉孔，带垫圈不带木塞',()=>{const B=base().B;assert.deepStrictEqual([B.n,B.e,B.g,B.len,B.bore,B.cb,B.cbd,B.wash,B.plug],[2,15,30,30,6.5,13,8,1,0])});
t('榉木条参数：每端 3 孔时孔位不重叠、间距不小于 10',()=>{const s=base();s.B.n=3;E.derive(s).strips.forEach(q=>{for(let i=1;i<q.holes.length;i++)assert.ok(q.holes[i]-q.holes[i-1]>=10);assert.ok(q.holes.length>=4&&q.holes.length<=6)})});
t('榉木条螺丝长度检查：M6×30 正常，M6×35 太长，M6×25 太短',()=>{const f=len=>{const s=base();s.B.len=len;return E.check(s,E.derive(s)).list.filter(x=>/榉木条螺丝/.test(x[1]))[0]};assert.strictEqual(f(30)[0],'o');assert.strictEqual(f(35)[0],'x');assert.strictEqual(f(25)[0],'x')});
t('榉木条：垫圈和木塞的数量等于孔数；关掉垫圈后没有垫圈',()=>{const s=base();s.B.plug=1;let d=E.derive(s),c=E.hardware(s,d).counts;assert.strictEqual(c.wsh,c.sst);assert.strictEqual(c.plg,c.sst);s.B.wash=0;s.B.plug=0;d=E.derive(s);c=E.hardware(s,d).counts;assert.ok(!c.wsh&&!c.plg&&c.sst>0)});
t('榉木条：沉孔太浅、太小、上端孔没对准纵梁槽都有提醒',()=>{const w=mod=>{const s=base();mod(s.B);return E.check(s,E.derive(s)).list.filter(x=>x[0]!=='o').map(x=>x[1]).join('|')};assert.ok(/偏浅/.test(w(B=>{B.cbd=6})));assert.ok(/偏小/.test(w(B=>{B.cb=11})));assert.ok(/没有对准纵梁/.test(w(B=>{B.e=20})))});
t('榉木条参数被限制在允许范围内（孔数 1 到 3，螺丝 20 到 40）',()=>{const s=base();s.B.n=9;s.B.len=99;const st=E.normalize(s);assert.strictEqual(st.B.n,3);assert.strictEqual(st.B.len,40)});
t('榉木条：旧方案（没有 B 参数）归一化后按默认补全',()=>{const s=E.defaults();delete s.B;const st=E.normalize(s);assert.strictEqual(st.B.on,1);assert.strictEqual(st.B.len,30)});

t('榉木条孔位：外面木条的孔离下端 15、45，离上端 45、15，对应立柱槽和纵梁下、上槽',()=>{const s=base();s.S='B';const d=E.derive(s),r=E.drillPlan(s,d).find(x=>x.face==='外面');assert.deepStrictEqual(r.holes.map(h=>h.off),[15,45,685,715]);assert.deepStrictEqual(r.holes.map(h=>h.target),['立柱槽','立柱槽','纵梁下槽','纵梁上槽']);assert.strictEqual(r.qty,10)});
t('榉木条孔位：所有孔都落在型材槽正中（立柱槽或纵梁槽），两种方案默认都没有问题',()=>{['A','B'].forEach(S=>{const s=base();s.S=S;const d=E.derive(s);assert.deepStrictEqual(E.holeProblems(s,d),[]);E.drillPlan(s,d).forEach(r=>r.holes.forEach(h=>assert.notStrictEqual(h.target,'未对准')))})});
t('榉木条孔位：木条横向位置正好是立柱槽的中心（立柱中心 ±30）',()=>{const d=E.derive(base());d.strips.forEach(q=>{const l=d.legs.find(l=>Math.abs(q.x-l[0])===30);assert.ok(l,'木条不在立柱槽的位置')})});
t('榉木条孔位：改成没对准纵梁槽时报错（不只是提醒）',()=>{const s=base();s.B.e=20;const r=E.check(s,E.derive(s)).list;assert.ok(r.some(x=>x[0]==='x'&&/没有对准纵梁的槽/.test(x[1])))});
t('榉木条孔位：孔落在立柱和纵梁接缝上时报错',()=>{const s=base();s.S='B';s.B.g=45;const r=E.check(s,E.derive(s)).list;assert.ok(r.some(x=>x[0]==='x'&&/接缝/.test(x[1])))});
t('榉木条孔位：孔位表的条数等于木条总数，孔数等于螺丝数',()=>{const s=base(),d=E.derive(s),p=E.drillPlan(s,d);assert.strictEqual(p.reduce((a,r)=>a+r.qty,0),d.strips.length);assert.strictEqual(p.reduce((a,r)=>a+r.qty*r.holes.length,0),E.hardware(s,d).counts.sst)});

t('连接件调整：方案 A 下和榉木条冲突的 5 个横梁端改用内置连接件，其余横梁端仍用角码',()=>{const s=base(),d=E.derive(s),r=E.hardware(s,d),c=r.counts;assert.strictEqual(c.c_beam,10);assert.strictEqual(c.b_beam,10);assert.strictEqual(c.con,10);assert.strictEqual(c.brk,32);assert.strictEqual(c.s20,10)});
t('连接件调整：进深下横档的角码装在上、下面，落在立柱内面中间的槽口里（不压木条）',()=>{const s=base(),d=E.derive(s),r=E.hardware(s,d);const dep=r.items.filter(i=>i.t==='bk'&&i.cat==='low'&&i.l[0]===1);assert.strictEqual(dep.length,8);dep.forEach(i=>assert.ok([s.P.xL,s.P.xR].includes(i.C[0])))});
t('连接件调整：不选榉木条时方案 A 仍全用角码（42 个），下横档仍对称 1220/1220',()=>{const s=base();s.B.on=0;const s2=E.normalize(s),d=E.derive(s2),c=E.hardware(s2,d).counts;assert.strictEqual(c.brk,42);assert.ok(!c.con);assert.deepStrictEqual([d.a1,d.a2],[1220,1220])});
t('下横档必须对称：选榉木条时中立柱在拼缝正下方，后下横档 1220 / 1220，纵梁起点 250',()=>{const s=base(),d=E.derive(s);assert.deepStrictEqual([d.a1,d.a2],[1220,1220]);assert.strictEqual(s.P.x0,250);assert.strictEqual(s.P.RL,2710)});
t('下横档必须对称：所有模板和两种连接方式下左右等长',()=>{[0,1].forEach(()=>{});['A','B'].forEach(S=>{const s=base();s.S=S;const d=E.derive(s);assert.strictEqual(d.a1,d.a2)});const sg=single(1400,700,100,1200),dg=E.derive(sg);assert.strictEqual(dg.a1,dg.a2);const s0=base();s0.B.on=0;const n0=E.normalize(s0),d0=E.derive(n0);assert.strictEqual(d0.a1,d0.a2)});
t('下横档对称检查：手动把中立柱挪偏会报错',()=>{const s=base();s.L=0;s.P.xM=1500;const r=E.check(s,E.derive(s)).list;assert.ok(r.some(x=>x[0]==='x'&&/必须对称/.test(x[1])))});
t('榉木条冲突检查：手动把中立柱挪离拼缝会报「榉木条与横梁相交」',()=>{const s=base();s.L=0;s.P.xM=1650;const r=E.check(s,E.derive(s)).list;assert.ok(r.some(x=>x[0]==='x'&&/榉木条与/.test(x[1])))});
t('榉木条冲突检查：默认方案两种连接方式都没有冲突',()=>{['A','B'].forEach(S=>{const s=base();s.S=S;assert.strictEqual(E.check(s,E.derive(s)).list.filter(x=>x[0]==='x').length,0)})});
t('单板桌：选了榉木条时中立柱正好在中间横梁下，木条等长且不与横梁相交',()=>{const s=single(1400,700,100,1200);const d=E.derive(s),h=E.hardware(s,d);assert.strictEqual(s.P.xM,d.fx[2]);assert.ok(d.strips.every(q=>q.L===s.K.H-s.K.TH));assert.strictEqual(E.check(s,d).list.filter(x=>x[0]==='x').length,0)});
console.log(n?('\n'+n+' 项失败'):'\n全部通过');process.exit(n?1:0)
