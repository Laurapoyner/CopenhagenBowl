'use strict';
const one=(s,root=document)=>root.querySelector(s)
const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
const mast=one('#mast'), burger=one('.burger'), nav=one('#navigation')
const small=matchMedia('(max-width:740px)')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const linked=all('a',nav).map(a=>[a,one(a.hash)])
function menu(isOpen) {
  document.body.classList.toggle('menu',isOpen)
  burger.setAttribute('aria-expanded',String(isOpen))
  burger.setAttribute('aria-label',isOpen?'Close menu':'Open menu')
}
burger.onclick=()=>menu(!document.body.classList.contains('menu'))
document.addEventListener('click',e=>{if(!e.target.closest('.burger'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu')){menu(false);burger.focus()}})
matchMedia('(max-width:1000px)').addEventListener('change',()=>menu(false))
let last=null
function follow(){
 mast.classList.toggle('stuck',scrollY>35)
 let active=""
 for(const [a,section] of linked){
   const b=section.getBoundingClientRect()
   if(b.top<138 && b.bottom>90 && !(section.id==='livestream'&&b.top<0&&location.hash!=='#livestream'&&!small.matches)){
    active=section.id
   }
 }
 const schedule=one('#schedule').getBoundingClientRect()
 if(!active&&schedule.top<window.innerHeight&&schedule.top>100)active="home"
 if(schedule.top<=100&&schedule.bottom>112&&!small.matches&&location.hash!=='#livestream')active='schedule'
 if(one('#contact').getBoundingClientRect().top<=112) active=''
 if(last!==active){linked.forEach(([a,t])=>t.id===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));last=active}
}
addEventListener('scroll',follow,{passive:true})
addEventListener('resize',follow)
addEventListener('hashchange',follow)
follow()
const band=one('.panorama video')
const hero=one('#opening'), meter=one('.timebar>div')
const autoVideos=all('.film video')
function chooseSource(){
 const cut=small.matches?'phone':'wide'
 const time=hero.currentTime
 hero.poster='media/'+cut+'.webp'
 hero.dataset.src='media/'+cut+'.mp4?v=6'
 hero.autoplay=false
 if(hero.getAttribute('src')){
   hero.src=hero.dataset.src
   hero.addEventListener('loadedmetadata',()=>{hero.currentTime=time},{once:true})
 }
}
function chooseBand(){
 const cut=small.matches?'panorama-mobile':'panorama'
 const src='media/'+cut+'.mp4'
 if(band.dataset.src===src)return
 const time=band.currentTime
 band.poster='media/'+cut+'.webp'
 band.dataset.src=src
 if(band.getAttribute('src')){
   band.src=src
   band.addEventListener('loadedmetadata',()=>{band.currentTime=Math.min(time,band.duration||0)},{once:true})
 }
}
chooseSource()
chooseBand()
hero.addEventListener('timeupdate',()=>meter.style.transform='scaleX('+(hero.currentTime/hero.duration||0)+')')
const userPaused=new WeakSet(), inView=new WeakSet(), wantsMotion=new WeakSet()
function state(v){
 const button=one('.toggle',v.closest('.film'))
 button.classList.toggle('paused',v.paused)
 button.setAttribute('aria-label',v.paused?'Play video':'Pause video')
}
function manage(v){
 const canAuto=(!reduce.matches&&!navigator.connection?.saveData)||wantsMotion.has(v)
 const run=inView.has(v)&&!document.hidden&&!one('dialog[open]')&&!userPaused.has(v)&&canAuto
 if(!run){if(!v.paused)v.pause();state(v);return}
 if(!v.getAttribute('src'))v.src=v.dataset.src
 v.defaultMuted=true;v.muted=true;v.playsInline=true
 if(v.paused)v.play().catch(()=>state(v))
}
function syncVideos(){autoVideos.forEach(manage);syncStory()}
const observer=new IntersectionObserver(entries=>{
 for (const {target,intersectionRatio} of entries){
   if(intersectionRatio>=.12)inView.add(target);else inView.delete(target)
   manage(target)
 }
},{threshold:[0,.12]})
autoVideos.forEach(v=>{
 const button=one('.toggle',v.closest('.film'))
 button.onclick=()=>{
  if(v.paused){userPaused.delete(v);wantsMotion.add(v);inView.add(v)}
  else{userPaused.add(v);wantsMotion.delete(v)}
  manage(v)
 }
 v.addEventListener('pause',()=>state(v))
 v.addEventListener('play',()=>state(v))
 v.addEventListener('error',()=>{state(v);button.classList.add('paused')})
 state(v);observer.observe(v)
})
reduce.addEventListener('change',syncVideos)
small.addEventListener('change',()=>{chooseSource();chooseBand();manage(hero);manage(band)})
document.addEventListener('visibilitychange',syncVideos)
window.addEventListener('pageshow',syncVideos)
const archive=one('#archive-dialog'), modal=one('#media-dialog'), viewer=one('#viewer')
function show(dialog){
 dialog.showModal();stopSlide();syncGallery();syncVideos();dialog.scrollTop=0
 all('.walk video').forEach(v=>v.pause())
}
for(const dlg of [archive,modal]){
 one('.close',dlg).onclick=()=>dlg.close()
 dlg.addEventListener('close',()=>{viewer.replaceChildren();syncVideos()})
 dlg.addEventListener('click',e=>{if(e.target===viewer||e.target===dlg&&dlg===modal)dlg.close()})
}
all('[data-archive]').forEach(button=>button.onclick=()=>{
 show(archive);window.openArchive(button.dataset.archive)
})
const strip=one('.strip'), pictures=all('[data-photo] img')
let current=0
function photo(index){
 current=(index+pictures.length)%pictures.length
 modal.classList.remove('reel')
 const img=pictures[current].cloneNode()
 img.loading='eager';img.removeAttribute('aria-hidden')
 viewer.replaceChildren(img)
 if(!modal.open)show(modal)
}
all('[data-photo]').forEach(b=>b.onclick=()=>photo(+b.dataset.photo))
all('[data-slide]').forEach(b=>b.onclick=()=>photo(current+(+b.dataset.slide)))
modal.addEventListener('keydown',e=>{
 if(modal.classList.contains('reel'))return
 if(e.key==='ArrowRight')photo(current+1)
 if(e.key==='ArrowLeft')photo(current-1)
})
let swipe
modal.addEventListener('touchstart',e=>swipe=e.touches[0].clientX,{passive:true})
modal.addEventListener('touchend',e=>{
 if(modal.classList.contains('reel'))return
 const dx=swipe-e.changedTouches[0].clientX
 if(Math.abs(dx)>50)photo(current+Math.sign(dx))
},{passive:true})
const galleryToggle=one('.gallery-toggle')
let paused=reduce.matches, direction=1, onScreen=false, hovered=false, dragging=false
let timer=0, frame=0
function syncGallery(){
 clearTimeout(timer)
 galleryToggle.classList.toggle('paused',paused)
 galleryToggle.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow')
 if(onScreen&&!paused&&!hovered&&!dragging&&!document.hidden&&!one('dialog[open]')&&!strip.querySelector(':focus-visible')){
  timer=setTimeout(()=>move(direction,true),6000)
 }
}
function stopSlide(){
 cancelAnimationFrame(frame)
 strip.classList.remove('moving')
}
function move(step,auto=false){
 clearTimeout(timer)
 stopSlide()
 const from=strip.scrollLeft, end=strip.scrollWidth-strip.clientWidth
 if(end<=0)return
 if((from>=end-2&&step>0)||(from<=2&&step<0))step=-step
 direction=step
 const pitch=strip.children[1].offsetLeft-strip.firstElementChild.offsetLeft
 const index=step>0?Math.floor((from+2)/pitch)+1:Math.ceil((from-2)/pitch)-1
 const to=Math.max(0,Math.min(end,pitch*index))
 const ms=reduce.matches?0:auto?1550:550
 const start=performance.now()
 strip.classList.add('moving')
 function slide(now){
  const t=ms?Math.min(1,Math.max(0,(now-start)/ms)):1
  strip.scrollLeft=from+(to-from)*(.5-.5*Math.cos(t*Math.PI))
  if(t<1)frame=requestAnimationFrame(slide)
  else{strip.classList.remove('moving');syncGallery()}
 }
 frame=requestAnimationFrame(slide)
}
galleryToggle.onclick=()=>{paused=!paused;if(paused)stopSlide();syncGallery()}
all('[data-move]').forEach(b=>b.onclick=()=>move(+b.dataset.move))
new IntersectionObserver(([entry])=>{
 onScreen=entry.isIntersecting
 if(!onScreen)stopSlide()
 syncGallery()
},{threshold:0.22}).observe(strip)
strip.addEventListener('pointerenter',e=>{hovered=e.pointerType==='mouse';syncGallery()})
strip.addEventListener('pointerleave',()=>{hovered=false;dragging=false;syncGallery()})
strip.addEventListener('pointerdown',()=>{dragging=true;stopSlide();syncGallery()})
for(const event of ['pointerup','pointercancel','focusin','focusout']){
 strip.addEventListener(event,()=>{dragging=false;requestAnimationFrame(syncGallery)})
}
strip.addEventListener('wheel',()=>{stopSlide();syncGallery()},{passive:true})
reduce.addEventListener('change',()=>{paused=reduce.matches;stopSlide();syncGallery()})
document.addEventListener('visibilitychange',syncGallery)
for(const dialog of [modal,archive])dialog.addEventListener('close',syncGallery)
syncGallery()
one('a[href="#coed"]').addEventListener('click',()=>one('#coed').open=true)
all('details').forEach(d=>d.addEventListener('toggle',()=>{if(!d.open)all('video',d).forEach(v=>v.pause())}))
all('.walk video').forEach(v=>v.onplay=()=>all('.walk video').forEach(w=>{if(v!==w)w.pause()}))

// One play at a time. The other photos stay visible in their own frames.
const story=one('.cuts'), tiles=all('.play-tile',story), clips=tiles.map(t=>one('video',t)), backdrop=all('.sideline img')
let activeClip=0, storyInView=false, storyPaused=false, manualMotion=false
const unavailable=new Set()
let loadingTimer
function expectPlayback(i){
 clearTimeout(loadingTimer)
 loadingTimer=setTimeout(()=>{
  const v=clips[i]
  if(i===activeClip&&storyInView&&!storyPaused&&!document.hidden&&!one('dialog[open]')&&v.readyState<3&&!v.paused)recoverClip(i)
 },12000)
}
function advanceClip(){
 for(let step=1;step<=clips.length;step++){
  const index=(activeClip+step)%clips.length
  if(!unavailable.has(index)){selectClip(index);return}
 }
}
function recoverClip(i){
 const v=clips[i]
 if(i!==activeClip||!v.getAttribute('src')||unavailable.has(i))return
 clearTimeout(loadingTimer)
 tiles[i].classList.remove('screening')
 if(v.dataset.backup&&v.getAttribute('src')!==v.dataset.backup){
  v.src=v.dataset.backup
  syncStory()
  return
 }
 unavailable.add(i)
 v.pause()
 reflectClip(i)
 if(!storyPaused)advanceClip()
}
function reflectClip(i){
 const tile=tiles[i],v=clips[i]
 const playing=!v.paused&&!v.ended&&i===activeClip
 tile.classList.toggle('playing',playing)
 tile.setAttribute('aria-label',(playing?'Pause ':'Play ')+tile.dataset.label.toLowerCase())
}
function syncStory(){
 const autoAllowed=manualMotion||(!reduce.matches&&!navigator.connection?.saveData)
 const run=autoAllowed&&storyInView&&!storyPaused&&!document.hidden&&!one('dialog[open]')
 for(const [i,v] of clips.entries()){
  if(i===activeClip)continue
  if(!v.paused)v.pause()
  tiles[i].classList.remove('screening')
  reflectClip(i)
 }
 const video=clips[activeClip]
 if(!run||unavailable.has(activeClip)){clearTimeout(loadingTimer);if(!video.paused)video.pause();reflectClip(activeClip);return}
 if(!video.getAttribute('src'))video.src=video.dataset.src
 else if(video.error){recoverClip(activeClip);return}
 video.defaultMuted=true;video.muted=true;video.playsInline=true
 if(video.paused){
  const i=activeClip
  expectPlayback(i)
  video.play().catch(()=>reflectClip(i))
 }
}
function selectClip(index){
 activeClip=index
 story.dataset.current=String(index)
 tiles.forEach((t,i)=>{
  t.classList.toggle('current',i===index)
  backdrop[i].classList.toggle('selected',i===index)
 })
 const v=clips[index]
 if(v.readyState>0&&!v.error)v.currentTime=0
 syncStory()
}
clips.forEach((v,i)=>{
 tiles[i].onclick=()=>{
  manualMotion=true;storyInView=true
  if(unavailable.delete(i))v.src=v.dataset.src
  if(activeClip!==i){storyPaused=false;selectClip(i)}
  else{storyPaused=!v.paused;syncStory()}
 }
 v.addEventListener('playing',()=>{
  if(i!==activeClip){v.pause();return}
  clearTimeout(loadingTimer)
  tiles[i].classList.add('screening')
  reflectClip(i)
 })
 v.addEventListener('pause',()=>reflectClip(i))
 v.addEventListener('ended',()=>{
  if(i===activeClip&&!storyPaused)advanceClip()
 })
 v.addEventListener('waiting',()=>{if(i===activeClip)expectPlayback(i)})
 v.addEventListener('error',()=>recoverClip(i))
 reflectClip(i)
})
new IntersectionObserver(([entry])=>{
 storyInView=entry.intersectionRatio>=.24
 syncStory()
},{threshold:[0,.24]}).observe(story)
reduce.addEventListener('change',()=>{manualMotion=false;syncStory()})
