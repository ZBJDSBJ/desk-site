// 回归测试：node tests/run.js（无需安装依赖）
// 把 index.html 里的脚本放进带桩的环境运行，核对默认方案的数字、参数限制、模板、状态存取和分享链接。
// 注意：下面的“基线数字”是当前版本的输出，用来防止改坏，不是独立证明数字正确；规则本身要靠真实案例验证。
const fs=require('fs'),path=require('path');
global.DeskEngine=require('../engine.js');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
function El(){const e={rows:[],children:[],style:{},dataset:{},classList:{toggle(){},add(){}},_h:'',value:undefined,
appendChild(c){e.children.push(c);if(c&&c._isTr)e.rows.push(c);return c},deleteRow(){e.rows.pop()},remove(){},querySelector(){return null},querySelectorAll(){return[]},addEventListener(){},setAttribute(){},setPointerCapture(){},click(){},
getContext(){return new Proxy({}, {get:(t,k)=>k==='measureText'?()=>({width:100}):()=>{},set:()=>true})},get clientWidth(){return 800},get clientHeight(){return 600}};
Object.defineProperty(e,'innerHTML',{set(v){e._h=v;e.rows=[];e.children=[];if(/<th>/.test(v))e.rows=[1]},get(){return e._h}});return e}
const els=global.els={};global.document={getElementById(i){return els[i]||(els[i]=El())},createElement(t){const e=El();e._isTr=t==='tr';return e},createTextNode(){return{}},querySelector(){return El()},body:El()};
global.window={addEventListener(){}};global.devicePixelRatio=1;global.requestAnimationFrame=()=>{};
class O{constructor(){this.children=[];this.position={set(){},copy(){},x:0,y:0,z:0};this.rotation={};this.scale={set(){},x:1};this.geometry={dispose(){}};this.material={};this.visible=true;this.repeat={set(){}};this.holes=[];this.matrix={makeBasis(){return this},setPosition(){return this}};this.userData={}}
add(c){this.children.push(c);return this}remove(c){const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1)}translateX(){return this}translateY(){return this}translateZ(){return this}clone(){return new O()}absarc(){}absellipse(){}translate(){return this}dispose(){}rotateX(){}rotateZ(){}quadraticCurveTo(){}closePath(){}}
class V{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}clone(){return new V(this.x,this.y,this.z)}sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this}add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this}normalize(){return this}multiplyScalar(k){this.x*=k;this.y*=k;this.z*=k;return this}copy(){return this}set(){return this}setFromMatrixColumn(){return this}addScaledVector(){return this}}
global.THREE=new Proxy({},{get:(t,k)=>{if(k==='Vector3')return V;if(k==='Shape')return class extends O{moveTo(){}lineTo(){}};return class extends O{constructor(){super();this.domElement=El()}setPixelRatio(){}setSize(){}render(){}updateProjectionMatrix(){}lookAt(){}setFromPoints(){return this}}}});
els.dcOn=El();els.dcOn.checked=true;els.bs=El();els.bs.checked=true;els.bw=El();els.bw.checked=true;els.bg=El();els.lk=El();els.lk.checked=true;els.bl=El();els.bl.value='6000';els.kf=El();els.kf.value='3';
let fails=0;global.__t=(name,ok,info)=>{console.log((ok?'PASS ':'FAIL ')+name+(ok?'':'  → '+info));if(!ok)fails++};
const tests=`
;(function(){var t=__t,eq=function(a,b){return JSON.stringify(a)===JSON.stringify(b)},bad=function(){return els.chk.children.filter(function(d){return d.textContent&&d.textContent[0]==='✗'}).length};
els.chk.children.length=0;build();
t('默认值：桌高 760、纵梁 2710、立柱 670',K.H===760&&P.RL===2710&&LG===670,[K.H,P.RL,LG]);
t('立柱与纵梁平齐，中立柱对准拼缝，左右对称：295 / 1605 / 2915',eq([P.xL,P.xM,P.xR],[295,1605,2915]),[P.xL,P.xM,P.xR]);
var b=Object.keys(bom).sort().map(function(k){return k+'x'+bom[k]});
t('型材清单基线',eq(b,["3060 下横档(进深)|450x2","3060 下横档|1220x2","3060 横梁|450x3","3060 纵梁(前)|2710x1","3060 纵梁(后)|2710x1","3090 横梁(两端)|450x2","3090 立柱|670x5","榉木条 30×30 内面|730x10","榉木条 30×30 外面|730x10"]),b);
setS('A');t('画出来的五金件数量 = 引擎统计数量',eq(HWd,HWc),[HWd,HWc]);t('方案 A 五金件基线',eq([HWc.brk,HWc.tbk,HWc.nut,HWc.scr,HWc.wsc,HWc.ft,HWc.cap],[32,20,174,84,20,5,4]),HWc);
setS('B');t('方案 B 五金件基线',eq([HWc.brk,HWc.con,HWc.nut,HWc.scr,HWc.s20],[6,36,148,32,36]),HWc);setS('A');
var kf=3,p3=PLAN.filter(function(p){return p.spec==='3060'})[0];
t('下料：3060 共 9 段全部排上、2 根 6000',p3.bars.length===2&&p3.bars.reduce(function(a,r){return a+r.items.length},0)===9,p3.bars.length);
t('下料：每根不超长',PLAN.every(function(p){return p.bars.every(function(r){return r.items.reduce(function(a,x){return a+x.len},0)+(r.items.length-1)*kf<=p.L0})}),'');
t('默认方案没有校验错误',bad()===0,bad());
var f=function(d,k){return d.filter(function(r){return r[1]===k})[0]};
f(PD,'RL')[5](99999);t('纵梁长度被限制在桌面内',P.x0+P.RL<=K.LW+K.RW-10,P.x0+P.RL);
f(PD,'x0')[5](0);t('纵梁起点不进柱子缺口',P.x0>=K.NX+20,P.x0);
f(PD,'x0')[5](245);f(PD,'RL')[5](2710);
var j=JSON.stringify(getState());f(PD,'RL')[5](2000);setState(JSON.parse(j));t('方案状态保存再还原',JSON.stringify(getState())===j,'');
var enc=btoa(unescape(encodeURIComponent(j))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,''),s2=enc.replace(/-/g,'+').replace(/_/g,'/');while(s2.length%4)s2+='=';
t('分享链接编码再解码',decodeURIComponent(escape(atob(s2)))===j,'');
var threw=false;try{setState({v:2})}catch(e){threw=true}t('错误格式的方案文件被拒绝',threw,'');
els.bs.checked=false;build();t('关闭榉木条后清单里没有木条和相关螺丝',Object.keys(bom).length===7&&!HWc.sst&&!HWc.wsh,[Object.keys(bom).length,HWc]);els.bs.checked=true;build();
els.bg.checked=true;build();t('加木塞后：画出来的数量 = 引擎数量，且木塞数 = 孔数',eq(HWd,HWc)&&HWc.plg===HWc.sst,[HWd,HWc]);els.bg.checked=false;build();
TPL.forEach(function(tp,i){els.chk.children.length=0;applyTpl(i);t('模板 '+i+' 无校验错误：'+tp.n,bad()===0,bad())});
applyTpl(0);
})();`;
const i=js.lastIndexOf('})();');
const code="var location={hash:'',href:'http://x/'},navigator={},localStorage;\n"+js.slice(0,i)+tests+'\n'+js.slice(i);
try{(0,eval)(code)}catch(e){console.log('FAIL 脚本运行出错 → '+e.stack);fails++}
console.log(fails?('\n'+fails+' 项失败'):'\n全部通过');process.exit(fails?1:0);
