const $=s=>document.querySelector(s)
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kathmandu',hour:'2-digit',minute:'2-digit'})
function tick(){$('time').textContent=clock.format(new Date())+' NPT'}
tick();setInterval(tick,15000)
const menu=$('#menu'),nav=$('nav')
function toggle(on){nav.classList.toggle('open',on);menu.setAttribute('aria-expanded',on)}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
function highlight(){
 let current='#home'
 document.querySelectorAll('section').forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.4)current='#'+s.id})
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)current='#contact'
 nav.querySelectorAll('a').forEach(a=>a.classList.toggle('active',a.hash===current))
}
highlight();addEventListener('scroll',highlight,{passive:true})
const cases=[
['Exposed data can be difficult to spot in large volumes of unstructured information. I wanted to identify signals that warrant an analyst’s attention.','I rebuilt this as an offline Python demo. A supervised text classifier and organization-name matches prioritize local notes for analyst review. The bundled demo uses fictional data and does not collect live data.','A monitoring tool that flags potential exposures for review. A match is a lead for investigation, not proof of an incident.'],
['Security teams need a consistent way to compare risks and explain which issues deserve attention first.','I calculated risks for an information security management system (ISMS) and organized the findings in line with ISO 27001.','A risk register that brings the assessments together so teams can compare risks and plan their response.']]
const modal=$('dialog')
document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{
 $('#caseTitle').textContent=b.textContent
 $('#detail').innerHTML=cases[b.dataset.case].map((p,i)=>'<strong>'+['Problem','My approach','Deliverable'][i]+'</strong><p>'+p+'</p>').join('')
 modal.showModal()
})
$('dialog button').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal&&(e.clientX<modal.getBoundingClientRect().left||e.clientX>modal.getBoundingClientRect().right||e.clientY<modal.getBoundingClientRect().top||e.clientY>modal.getBoundingClientRect().bottom))modal.close()}
const cv=$('canvas'),g=cv.getContext('2d'),M=Math,{sin,cos,PI}=M,D=PI/180,R=398
g.translate(600,540)
function circle(x,y,r,color,stroke=false){
 g.beginPath();g.arc(x,y,r,0,2*PI)
 if(stroke){g.strokeStyle=color;g.stroke()}else{g.fillStyle=color;g.fill()}
}
function glow(x,y,r,c){let gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,c);gr.addColorStop(1,'transparent');circle(x,y,r,gr)}
let seed=115
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const stars=Array.from({length:240},()=>[rand()*1120-560,rand()*990-495,rand()*2+.4])
const nodes=[[85.32,27.7],[0,51],[31,30],[103,1],[139,36],[55,25],[116,40],[73,19],[37,56],[121,14],[77,13],[90,54],[18,-12],[114,-26]]
let t=0,shift=0
function project(lon,lat){
 let a=(lon-65-shift)*D,b=lat*D,z=cos(a)*cos(b),y=sin(b)
 return [R*sin(a)*cos(b),R*(z*sin(.38)-y*cos(.38)),z*cos(.38)+y*sin(.38)]
}
function draw(){
 shift=sin(t*.22)*10
 g.clearRect(-600,-540,1200,1080)
 for(let [x,y,r] of stars)circle(x,y,r,'#69dce980')
 g.lineWidth=1.3
 circle(0,0,450,'#51829445',true)
 for(let a=0;a<360;a+=2){let r=a%10?447:440;g.beginPath();g.moveTo(r*cos(a*D),r*sin(a*D));g.lineTo(453*cos(a*D),453*sin(a*D));g.strokeStyle='#599ea55c';g.stroke()}
 g.shadowColor='#13eccc88';g.shadowBlur=54;circle(0,0,R,'#072334');g.shadowBlur=0
 let grad=g.createRadialGradient(0,-80,50,0,0,R)
 grad.addColorStop(0,'#0a3041');grad.addColorStop(.85,'#061928');grad.addColorStop(1,'#105064')
 circle(0,0,R,grad);circle(0,0,R,'#65f1e6aa',true)
 g.strokeStyle='#49afbe40';g.beginPath()
 for(let k=-180;k<180;k+=15){
 for(let j=0;j<2;j++){
 if(j&&M.abs(k)>75)continue
 let visible=false
 for(let u=-180;u<=180;u+=3){
 if(!j&&M.abs(u)>90)continue
 let [x,y,z]=j?project(u,k):project(k,u)
 if(z>0)visible?g.lineTo(x,y):g.moveTo(x,y)
 visible=z>0
 }}}
 g.stroke()
 const colors=['#29a9bd','#30bcbd','#48d5c7','#6ceada']
 for(let i=0;i<land.length;i+=2){
 let [x,y,z]=project(land[i],land[i+1]);if(z<=0)continue
 let r=1+z*.95
 g.fillStyle=colors[(i/2%4)];g.fillRect(x-r,y-r,2*r,2*r)
 }
 let loc=nodes.map(n=>project(...n))
 for(let [i,j,h] of [[1,0,210],[2,5,110],[5,0,100],[0,4,170],[0,3,85],[1,8,95],[8,6,140],[6,9,70],[7,3,115],[3,13,110],[2,12,120],[10,12,160],[11,4,120],[4,9,90]]){
 let [x,y]=loc[i],[a,b]=loc[j],cx=(x+a)/2,cy=(y+b)/2-h
 g.strokeStyle='#71ffda9c';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,a,b);g.stroke()
 let p=(t*.23+i*.36+j*.11)%1,q=1-p
 circle(x*q*q+2*cx*p*q+a*p*p,y*q*q+2*cy*p*q+b*p*p,3.5,'#cefffa')
 }
 loc.forEach(([x,y,z],i)=>{if(z<0)return;glow(x,y,30,'#35ffd9');circle(x,y,11,'#6affdccc',true);circle(x,y,5,'white')})
 let [x,y]=loc[0];circle(x,y,20+8*sin(t*2),'#8affdd',true)
 g.strokeStyle='#89fbd9';g.beginPath();g.moveTo(x+12,y-12);g.lineTo(x+78,y-103);g.lineTo(x+111,y-103);g.stroke()
 g.fillStyle='#092432';g.fillRect(x+111,y-126,115,45);g.strokeRect(x+111,y-126,115,45);g.fillStyle='#81ffdd';g.font='bold 22px monospace';g.fillText('NEPAL',x+135,y-96)
}
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,last=0
const motion=$('#motion'),pause=motion.innerHTML
function state(){motion.setAttribute('aria-label',playing?'Pause globe':'Play globe');motion.innerHTML=playing?pause:'▶'}
function frame(now){if(!playing)return;if(now-last>45){if(cv.getBoundingClientRect().bottom>0){t+=M.min(.1,(now-last)/1000);draw()}last=now}requestAnimationFrame(frame)}
motion.onclick=()=>{playing=!playing;state();if(playing)requestAnimationFrame(frame)}
state();draw();if(playing)requestAnimationFrame(frame)
