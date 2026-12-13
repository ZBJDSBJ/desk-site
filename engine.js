/* 铝型材书桌设计引擎：纯计算，不依赖页面和 3D。
   输入一个“方案状态”，输出：参数限制、派生尺寸和型材清单、五金件实例和数量、校验结果、下料方案、装配步骤。
   状态结构：{K:前置条件, P:方案参数, D:抽屉柜, S:'A'|'B'连接方式, L:1|0立柱与纵梁平齐, dc:1|0是否有抽屉柜} */
(function(g){
var clone=function(o){return JSON.parse(JSON.stringify(o))};
function defaults(){return{K:{LW:1605,RW:1380,D:600,TH:30,H:760,NX:183,NY:240,CW:600,CH:2400},P:{x0:245,RL:2710,xL:290,xM:1600,xR:2910,sh:150},D:{w:450,d:440,h:700,x:1276,z:300},S:'A',L:1,dc:1,B:{on:1,n:2,e:15,g:30,len:30,bore:6.5,cb:13,cbd:8,wash:1,plug:0}}}
var ORD={kc:['LW','RW','D','TH','H','NX','NY'],pu:['x0','RL','xL','xM','xR','sh'],dc:['w','d','h','x','z'],bs:['n','e','g','len','bore','cb','cbd']};
// 参数允许范围：由前置条件和已定参数推导
function limit(grp,k,st){var K=st.K,P=st.P,Dc=st.D,W=K.LW+K.RW,e=P.x0+P.RL,r;
if(grp==='kc')r={LW:[Math.max(800,K.NX+300),2200],RW:[0,2200],D:[Math.max(400,K.NY+200),900],TH:[18,50],H:[Math.max(600,K.TH+360),900],NX:[0,Math.min(400,K.LW-300)],NY:[0,Math.min(500,K.D-200)]}[k];
else if(grp==='pu')r={x0:[Math.max(0,K.NX+20),Math.min(K.RW>0?K.LW-15:1e9,600,W-10-900)],RL:[Math.max(900,K.RW>0?K.LW+15-P.x0:0),W-10-P.x0],xL:[Math.max(K.NX+65,P.x0+45),e-45-780],xM:[P.xL+390,P.xR-390],xR:[P.xL+780,e-45],sh:[100,Math.max(150,K.H-K.TH-60-150)]}[k];
else if(grp==='dc')r={w:[300,Math.min(900,W)],d:[300,K.D],h:[500,800],x:[Dc.w/2,W-Dc.w/2],z:[Dc.d/2,K.D-Dc.d/2]}[k];
else if(grp==='bs')r={n:[1,3],e:[10,40],g:[20,60],len:[20,40],bore:[6,7.5],cb:[11,16],cbd:[5,15]}[k];
return r?[r[0],Math.max(r[0],r[1])]:null}
function clampGroup(st,grp,obj){ORD[grp].forEach(function(k){var a=limit(grp,k,st);obj[k]=Math.max(a[0],Math.min(a[1],+obj[k]||0))})}
function normalize(s){var st=clone(s);st.B=Object.assign({},defaults().B,st.B||{});clampGroup(st,'kc',st.K);if(st.K.RW>0&&st.K.RW<800)st.K.RW=st.K.RW<400?0:800;clampGroup(st,'pu',st.P);clampGroup(st,'pu',st.P);
if(st.L){if(st.B.on&&st.K.RW>0){var xn=st.K.LW-st.P.RL/2;if(xn>=limit('pu','x0',st)[0]&&xn+st.P.RL<=st.K.LW+st.K.RW-10)st.P.x0=xn}
st.P.xL=st.P.x0+45;st.P.xR=st.P.x0+st.P.RL-45;st.P.xM=st.B.on?(st.K.RW>0?st.K.LW:(st.P.xL+st.P.xR)/2):Math.round((st.P.xL+st.P.xR)/2)}
clampGroup(st,'dc',st.D);clampGroup(st,'bs',st.B);st.B.n=Math.round(st.B.n);st.B.wash=st.B.wash?1:0;st.B.plug=st.B.plug?1:0;st.B.on=st.B.on?1:0;return st}
function holesOf(y0,y1,B){var a=[],o=[],i;for(i=0;i<B.n;i++){a.push(y0+B.e+i*B.g);a.push(y1-B.e-i*B.g)}a.sort(function(x,y){return x-y});a.forEach(function(v){if(!o.length||v-o[o.length-1]>=10)o.push(v)});return o}
// 木条孔位：每个孔后面是什么槽（立柱的竖槽 / 纵梁的横槽），以及孔位是否开对
function holeTarget(y,d){var LG=d.LG;if(y<LG-8)return'立柱槽';if(Math.abs(y-(LG+15))<1.5)return'纵梁下槽';if(Math.abs(y-(LG+45))<1.5)return'纵梁上槽';return'未对准'}
function drillPlan(st,d){var g={};d.strips.forEach(function(q){var k=q.face+'|'+q.y0+'|'+q.y1;if(!g[k])g[k]={face:q.face,L:q.L,y0:q.y0,y1:q.y1,qty:0,holes:q.holes.map(function(y){return{off:y-q.y0,abs:y,target:holeTarget(y,d)}})};g[k].qty++});return Object.keys(g).map(function(k){return g[k]}).sort(function(a,b){return a.face<b.face?-1:a.face>b.face?1:b.L-a.L})}
function holeProblems(st,d){var o=[],seen={},LG=d.LG;d.strips.forEach(function(q){q.holes.forEach(function(y){var m=null;
if(Math.abs(y-LG)<8)m='孔位（离地 '+Math.round(y)+'）正好在立柱和纵梁的接缝处，离接缝不到 8 mm';
else if(y>LG+8&&holeTarget(y,d)==='未对准')m='孔位没有对准纵梁的槽：离地 '+Math.round(y)+' mm，纵梁的槽在 '+(LG+15)+' 和 '+(LG+45);
if(m&&!seen[m]){seen[m]=1;o.push(m)}})});return o}
// 派生：立柱高度、横梁位置、全部型材件、型材清单、碰撞体
function derive(st){var K=st.K,P=st.P,LW=K.LW,W=LW+K.RW,D=K.D,NX=K.NX,NY=K.NY,zf=-60,zb=-(D-60),zm=-D/2,BL=Math.max(1,D-150),a1=Math.max(1,P.xM-P.xL-90),a2=Math.max(1,P.xR-P.xM-90),LG=K.H-K.TH-60;
var legs=[[P.xL,zf,LG],[P.xL,zb,LG],[P.xM,zb,LG],[P.xR,zf,LG],[P.xR,zb,LG]],fx=K.RW>0?[P.xL,(P.xL+LW)/2,LW,(LW+P.xR)/2,P.xR]:[0,1,2,3,4].map(function(i){return P.xL+i*(P.xR-P.xL)/4}),m=[];
legs.forEach(function(l){m.push({a:90,b:30,L:l[2],axis:'y',x:l[0],y:l[2]/2,z:l[1],tag:'3090 立柱'})});
fx.forEach(function(x,i){var e=i===0||i===4;m.push(e?{a:30,b:90,L:BL,axis:'z',x:x,y:LG+15,z:zm,tag:'3090 横梁(两端)'}:{a:30,b:60,L:BL,axis:'z',x:x,y:LG+30,z:zm,tag:'3060 横梁'})});
m.push({a:30,b:60,L:P.RL,axis:'x',x:P.x0+P.RL/2,y:LG+30,z:zf,tag:'3060 纵梁(前)'},{a:30,b:60,L:P.RL,axis:'x',x:P.x0+P.RL/2,y:LG+30,z:zb,tag:'3060 纵梁(后)'},
{a:30,b:60,L:a1,axis:'x',x:(P.xL+P.xM)/2,y:P.sh,z:zb,tag:'3060 下横档'},{a:30,b:60,L:a2,axis:'x',x:(P.xM+P.xR)/2,y:P.sh,z:zb,tag:'3060 下横档'});
[P.xL,P.xR].forEach(function(x){m.push({a:30,b:60,L:BL,axis:'z',x:x,y:P.sh,z:zm,tag:'3060 下横档(进深)'})});
var strips=[];
if(st.B&&st.B.on){var TOP=K.H-K.TH;legs.forEach(function(l){var out=l[1]===zf?1:-1;[['外面',out],['内面',-out]].forEach(function(f){[-1,1].forEach(function(k){strips.push({tag:'榉木条 30×30 '+f[0],face:f[0],L:TOP,x:l[0]+k*30,y:TOP/2,z:l[1]+f[1]*30,sgn:f[1],y0:0,y1:TOP,holes:holesOf(0,TOP,st.B)})})})})}
var bom={};m.forEach(function(q){var k=q.tag+'|'+q.L;bom[k]=(bom[k]||0)+1});strips.forEach(function(q){var k=q.tag+'|'+q.L;bom[k]=(bom[k]||0)+1});
var obs=legs.map(function(l){return['立柱',[l[0]-45,l[0]+45],[0,l[2]],[l[1]-15,l[1]+15]]});
obs.push(['后下横档',[P.xL+45,P.xM-45],[P.sh-30,P.sh+30],[zb-15,zb+15]],['后下横档',[P.xM+45,P.xR-45],[P.sh-30,P.sh+30],[zb-15,zb+15]],['进深下横档',[P.xL-15,P.xL+15],[P.sh-30,P.sh+30],[zb+15,zf-15]],['进深下横档',[P.xR-15,P.xR+15],[P.sh-30,P.sh+30],[zb+15,zf-15]],['柱子',[0,NX],[0,950],[-D,-(D-NY)]]);
strips.forEach(function(q){obs.push(['榉木条',[q.x-15,q.x+15],[q.y0,q.y1],[q.z-15,q.z+15]])});
return{W:W,D:D,LG:LG,zf:zf,zb:zb,zm:zm,BL:BL,a1:a1,a2:a2,legs:legs,fx:fx,members:m,strips:strips,bom:bom,obstacles:obs}}
// 五金件：返回实例（位置和朝向）和按实例统计的数量
function hardware(st,d){var A=st.S==='A',P=st.P,LW=st.K.LW,LG=d.LG,zf=d.zf,zb=d.zb,e=P.x0+P.RL,EN=[[zf-15,-1],[zb+15,1]],yb=LG+60,items=[],c={};
function cnt(k){c[k]=(c[k]||0)+1}
function bk(C,e1,e2,l,cat,wood){cnt(cat);cnt('b_'+cat);cnt(wood?'tbk':'brk');cnt('scr');cnt('nut');if(wood)cnt('wsc');else{cnt('scr');cnt('nut')}items.push({t:'bk',C:C,e1:e1,e2:e2,l:l,cat:cat,wood:wood?1:0})}
function cn(J,dd,cat){cnt(cat);cnt('c_'+cat);cnt('con');cnt('nut');cnt('s20');items.push({t:'cn',J:J,d:dd,cat:cat})}
var sc=!!(st.B&&st.B.on);function atLeg(x,en){return sc&&d.legs.some(function(l){return Math.abs(l[0]-x)<88&&Math.abs(l[1]-(en[1]<0?zf:zb))<1})}
d.legs.forEach(function(l){cnt('ft');items.push({t:'foot',x:l[0],z:l[1]});[1,-1].forEach(function(s){var cx=l[0]+s*45;if(cx+s*28>=P.x0&&cx+s*28<=e)bk([cx,LG,l[1]],[s,0,0],[0,-1,0],[0,0,1],'leg')})});
d.fx.forEach(function(x){EN.forEach(function(en){if(A&&!atLeg(x,en)){[1,-1].forEach(function(s){bk([x+s*15,LG+45,en[0]],[s,0,0],[0,0,en[1]],[0,1,0],'beam')})}else{[LG+15,LG+45].forEach(function(y){cn([x,y,en[0]],[0,0,en[1]],'beam')})}})});
[P.xL,P.xR].forEach(function(x){EN.forEach(function(en){if(A){[1,-1].forEach(function(s){bk([x,P.sh+s*30,en[0]],[0,0,en[1]],[0,s,0],[1,0,0],'low')})}else{[P.sh-15,P.sh+15].forEach(function(y){cn([x,y,en[0]],[0,0,en[1]],'low')})}})});
[[P.xL+45,1],[P.xM-45,-1],[P.xM+45,1],[P.xR-45,-1]].forEach(function(j){if(A){[1,-1].forEach(function(sy){bk([j[0],P.sh+sy*30,zb],[j[1],0,0],[0,sy,0],[0,0,1],'low')})}else{[P.sh-15,P.sh+15].forEach(function(y){cn([j[0],y,zb],[j[1],0,0],'low')})}});
function avoid(x){var av=d.fx.concat([P.xL,P.xM,P.xR]);for(var r=0;r<2;r++)av.forEach(function(b){if(Math.abs(x-b)<62)x=b+(x>=b?62:-62)});return x}
(st.K.RW>0?[[Math.max(P.x0,0),LW-15],[LW+15,e]]:[[Math.max(P.x0,0),e]]).forEach(function(sg){var len=sg[1]-sg[0],n=Math.max(2,Math.ceil(len/400));for(var i=0;i<n;i++){var x=avoid(sg[0]+(i+.5)*len/n);EN.forEach(function(r){bk([x,yb,r[0]],[0,0,r[1]],[0,-1,0],[1,0,0],'tb',1)})}});
var za=EN[0][0],zc=EN[1][0];if(st.K.RW>0)[1,-1].forEach(function(s){[1,2].forEach(function(i){bk([LW+s*15,yb,za+(zc-za)*i/3],[s,0,0],[0,-1,0],[0,0,1],'tb',1)})});
[[P.x0,-1],[e,1]].forEach(function(q){[zf,zb].forEach(function(z){cnt('cap');items.push({t:'cap',x:q[0],z:z,dx:q[1]})})});
var Bq=st.B||{};d.strips.forEach(function(q){q.holes.forEach(function(y){cnt('sst');cnt('nut');if(Bq.wash)cnt('wsh');if(Bq.plug)cnt('plg');items.push({t:'sst',x:q.x,y:y,z:q.z+q.sgn*15,sgn:q.sgn,cb:Bq.cb,cbd:Bq.cbd,wash:Bq.wash?1:0,plug:Bq.plug?1:0})})});
return{items:items,counts:c}}
// 校验：返回 [级别,文字]，级别 o 正常 / w 提醒 / x 错误；有抽屉柜时一并检查并给出所需桌高
function ov(a,b){return a[0]<b[1]&&b[0]<a[1]}
function stripConflicts(st,d,items){var ax=function(v){return v[0]?0:v[1]?1:2},bx=d.members.map(function(m){var ex=m.axis==='x'?[m.L,m.b,m.a]:m.axis==='z'?[m.a,m.b,m.L]:[m.a,m.L,m.b];return[m.tag,[m.x-ex[0]/2,m.x+ex[0]/2],[m.y-ex[1]/2,m.y+ex[1]/2],[m.z-ex[2]/2,m.z+ex[2]/2]]}),names=[],seen={};
items.filter(function(i){return i.t==='bk'}).forEach(function(i){[[i.e1,i.e2],[i.e2,i.e1]].forEach(function(p){var sz=[0,0,0],c=[0,0,0];sz[ax(p[0])]=28;sz[ax(p[1])]=10;sz[ax(i.l)]=26;for(var k=0;k<3;k++)c[k]=i.C[k]+p[0][k]*14+p[1][k]*5;bx.push(['角码（'+({leg:'立柱–纵梁',beam:'横梁端',low:'下横档',tb:'桌面固定'}[i.cat]||i.cat)+'）',[c[0]-sz[0]/2,c[0]+sz[0]/2],[c[1]-sz[1]/2,c[1]+sz[1]/2],[c[2]-sz[2]/2,c[2]+sz[2]/2]])})});
d.strips.forEach(function(q){var s=[[q.x-15,q.x+15],[q.y0,q.y1],[q.z-15,q.z+15]];bx.forEach(function(o){if(!seen[o[0]]&&ov(s[0],o[1])&&ov(s[1],o[2])&&ov(s[2],o[3])){seen[o[0]]=1;names.push(o[0])}})});return names}
function check(st,d){var K=st.K,P=st.P,Dc=st.D,LW=K.LW,W=d.W,NX=K.NX,LG=d.LG,H=K.H,TH=K.TH,D=K.D,e=P.x0+P.RL,g1=P.xM-P.xL-90,g2=P.xR-P.xM-90,lo=P.xL-45,hi=P.xR+45,zs=P.xR-P.xL-90,o=[],need;
function A(l,m){o.push([l,m])}
if(P.x0<0||e>W-10)A('x','纵梁超出桌面：左端 '+P.x0+'，右端 '+e+'（桌面右端 '+W+'，紧贴柜子，右端须 ≤ '+(W-10)+'）');else A('o','纵梁在桌面内：右端离柜子 '+(W-e)+' mm');
if(P.x0<NX+20)A('x','后纵梁左端进入柱子缺口：起点须 ≥ '+(NX+20));
if(lo<NX+20)A('x','左后立柱离柱子不足 20 mm：左立柱中心须 ≥ '+(NX+65));
if(!(P.xL<P.xM&&P.xM<P.xR))A('x','立柱必须从左到右排列');else if(Math.min(g1,g2)<300)A('x','立柱净间距过小：后下横档 '+g1+' / '+g2+'，不应小于 300');else A('o','后下横档 '+g1+' / '+g2+'；立柱中心距 '+(P.xM-P.xL)+' / '+(P.xR-P.xM));
if(Math.abs(g1-g2)>0.5)A('x','后下横档左右不等长（'+g1+' / '+g2+'），必须对称：中立柱要放在左右立柱的正中');
if(lo<P.x0||hi>e)A('w','立柱外侧（'+lo+' 至 '+hi+'）超出纵梁范围');else A('o','纵梁两端比立柱外侧多出 '+(lo-P.x0)+' / '+(e-hi)+' mm');
if(K.RW>0&&(P.x0>LW-15||e<LW+15))A('x','拼缝（x='+LW+'）下方没有纵梁，拼缝横梁无法连接');
if(P.x0>350||W-e>350)A('w','桌面悬挑 '+P.x0+' / '+(W-e)+' mm，超过 350 偏大');
if(zs>2000)A('w','前纵梁两腿间跨度 '+zs+' mm，中间无腿，装好后需实测下垂');
if(LG<300)A('x','立柱长度 '+LG+' 太短');else A('o','立柱长 '+LG+(K.RW>0?'；中立柱距拼缝 '+Math.abs(P.xM-LW)+' mm':''));
if(d.strips&&d.strips.length){A('o','榉木条 30×30：每根立柱 4 条（两个宽面各 2 条，贴在左右两边，中间槽口留空），每条长 '+(K.H-K.TH)+'（离地到桌板底，全部等长），共 '+d.strips.length+' 条');stripConflicts(st,d,hardware(st,d).items).forEach(function(m){A('x','榉木条与「'+m+'」相交：调整立柱或横梁的位置，或取消榉木条')})}
if(st.B&&st.B.on&&d.strips.length){var B=st.B,wood=30-B.cbd,mn=wood+2+5,mx=wood+9.5,hh=6+(B.wash?1.6:0)+(B.plug?2:0);
if(B.len<mn)A('x','榉木条螺丝 M6×'+B.len+' 太短：木条剩余 '+wood+' + 型材槽唇 2 + 螺母 5，至少 M6×'+Math.ceil(mn));
else if(B.len>mx)A('x','榉木条螺丝 M6×'+B.len+' 太长，会顶到型材槽底：最长 M6×'+Math.floor(mx));
else A('o','榉木条螺丝 M6×'+B.len+'：木条孔底剩余 '+wood+' mm，可用范围 M6×'+Math.ceil(mn)+' 至 M6×'+Math.floor(mx));
if(B.cb<(B.wash?12.5:10.5))A('w','沉孔直径 '+B.cb+' 偏小，放不下'+(B.wash?'垫圈':'螺丝头'));
if(B.cbd<hh)A('w','沉孔深度 '+B.cbd+' 偏浅：螺丝头'+(B.wash?'加垫圈':'')+(B.plug?'加木塞':'')+'至少需要 '+hh+' mm');
if(wood<12)A('w','孔底剩余木厚只有 '+wood+' mm，木条可能开裂');
holeProblems(st,d).forEach(function(m){A('x','榉木条'+m)});if(!holeProblems(st,d).length)A('o','榉木条孔位已核对：孔都在型材槽的正中（立柱竖槽或纵梁上、下两条横槽），避开了接缝和角码螺母')}
if(st.dc){var bx=[Dc.x-Dc.w/2,Dc.x+Dc.w/2],bz=[-Dc.z-Dc.d/2,-Dc.z+Dc.d/2],h=Dc.h,zf=d.zf,zb=d.zb,hit=[],ob=[],cl=1e9,hi2=[['前纵梁',[P.x0,e],[zf-15,zf+15],LG,0],['后纵梁',[P.x0,e],[zb-15,zb+15],LG,0]];need=h+TH+5;
d.obstacles.forEach(function(q){if(q[0]!=='柱子'&&ov(bx,q[1])&&ov([0,h],q[2])&&ov(bz,q[3])&&hit.indexOf(q[0])<0)hit.push(q[0])});
d.fx.forEach(function(x,i){var t=i===0||i===4;hi2.push([t?'3090 横梁':'3060 横梁',[x-15,x+15],[zb+15,zf-15],t?LG-30:LG,t?30:0])});
hi2.forEach(function(q){if(ov(bx,q[1])&&ov(bz,q[2])){if(ob.indexOf(q[0])<0)ob.push(q[0]);cl=Math.min(cl,q[3]-h);need=Math.max(need,h+10+q[4]+60+TH)}});
if(bz[0]<-D||bx[0]<0||bx[1]>W)hit.push('超出桌面范围');
if(hit.length)A('x','抽屉柜与 '+hit.join('、')+' 干涉，需要挪位置或改尺寸');
if(H<need)A('x','抽屉柜 '+h+' 高放不下：'+(ob.length?'会被'+ob.join('、')+'挡住，':'')+'纵梁下沿离地至少 '+(need-60-TH)+'，对应桌高 ≥ '+need+'（当前 '+H+'）');else if(!hit.length)A('o','抽屉柜放得下：柜顶离'+(ob.length?'纵梁/横梁下沿 ':'桌板下沿 ')+(ob.length?cl:H-TH-h)+' mm，纵梁下沿离地 '+LG)}
return{list:o,need:need}}
// 下料：按标准长度和锯口，先装大件
function cutPlan(bom,L0,kf){var by={};Object.keys(bom).forEach(function(k){var p=k.split('|'),sp=p[0].split(' ')[0];if(!/^[0-9]/.test(sp))return;by[sp]=by[sp]||[];for(var i=0;i<bom[k];i++)by[sp].push({len:+p[1],use:p[0].slice(sp.length+1)})});
return Object.keys(by).sort().map(function(sp){var ps=by[sp].sort(function(a,b){return b.len-a.len}),bars=[],bad=[];ps.forEach(function(x){if(x.len>L0){bad.push(x);return}var c=x.len+kf,b=bars.filter(function(r){return r.left>=c})[0];if(!b){b={left:L0+kf,items:[]};bars.push(b)}b.left-=c;b.items.push(x)});return{spec:sp,bars:bars,bad:bad,L0:L0,used:ps.reduce(function(a,x){return a+x.len},0)}})}
function bomRows(bom){return Object.keys(bom).map(function(k){var p=k.split('|'),t=p[0],i=t.indexOf(' ');return{spec:t.slice(0,i),use:t.slice(i+1),len:+p[1],n:bom[k]}}).sort(function(a,b){return a.spec<b.spec?-1:a.spec>b.spec?1:b.len-a.len})}
function steps(st,n,d){var A=st.S==='A',o=['按“下料方案”切好型材，端面去毛刺；5 根立柱底端面中心孔攻 M8 牙，装上脚杯（高度不计入桌高）。','把 M6 滑块螺母从槽口放进各型材槽里，位置对准要装角码或连接件的地方（共 '+(n.nut||0)+' 个，装好后不好再加）。','组装左、右两端框：每端前后各 1 根 3090 立柱，加 1 根 3090 端横梁和 1 根进深下横档，先不拧紧。','装中立柱和 2 段后下横档，保证下横档两端顶紧立柱。','把前、后纵梁分别放到立柱顶上，装立柱–纵梁角码（'+(n.leg||0)+' 个）。','装中间的 3060 横梁'+(st.K.RW>0?'和拼缝横梁':'')+'，'+(A?(st.B&&st.B.on?'用角码连接，和榉木条冲突的立柱位置改用内置连接件':'用角码连接'):'用内置连接件连接')+'（横梁端共 '+(n.beam||0)+' 处）。','整体放在平地上，调平脚杯，再依次拧紧全部螺丝。','装桌面固定角码（'+(n.tbk||0)+' 个），'+(st.K.RW>0?'先放左板再放右板，对齐拼缝；':'放上桌板；')+'木板侧用 16 mm 木螺丝，孔是长圆孔，不要拧死。','装纵梁两端的端盖（'+(n.cap||0)+' 个）。'];if(st.B&&st.B.on){var Bs=st.B;o.splice(2,0,'先做榉木条（30×30，每根立柱 4 条，共 '+(d&&d.strips?d.strips.length:0)+' 条，每条等长，长度 = 立柱 + 纵梁高度，按清单截好）：每条上下两端各钻 '+Bs.n+' 个孔（第 1 个孔离端头 '+Bs.e+'，孔距 '+Bs.g+'），Ø'+Bs.bore+' 通孔加 Ø'+Bs.cb+'×'+Bs.cbd+' 沉孔，铝型材不用钻孔；把 M6 滑块螺母放进对应的型材槽，木条贴在立柱两个宽面的左右两边（中间槽口留空），用 M6×'+Bs.len+' 螺丝'+(Bs.wash?'加垫圈':'')+'拧紧'+(Bs.plug?'，最后在沉孔里塞上装饰木塞':'')+'；外面的条通长到桌板底，上端孔对着纵梁槽，也要拧紧。')}
if(st.dc)o.push('抽屉柜等整体装好后从前面推入，留意柜顶和纵梁下沿的间隙。');return o}
var api={version:1,defaults:defaults,limit:limit,normalize:normalize,derive:derive,hardware:hardware,check:check,drillPlan:drillPlan,holeProblems:holeProblems,cutPlan:cutPlan,bomRows:bomRows,steps:steps};
g.DeskEngine=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
