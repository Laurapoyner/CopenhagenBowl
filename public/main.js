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

// Use one persistent muted, inline player for all three clips. In particular,
// WebKit can grant playback permission to an individual media element.
const story=one('.cuts'), tiles=all('.play-tile',story), storyPlayer=one('.story-video',story), backdrop=all('.sideline img')
let activeClip=0, storyInView=false, storyPaused=false, manualMotion=false
let loadedClip=-1, loadingTimer, playPending=false, requestId=0, autoplayBlocked=false, storyShowing=false
const unavailable=new Set(), triedBackup=new Set()

function fitStoryPlayer(){
 const tile=tiles[activeClip]
 Object.assign(storyPlayer.style,{
  left:tile.offsetLeft+'px',top:tile.offsetTop+'px',
  width:tile.offsetWidth+'px',height:tile.offsetHeight+'px'
 })
}
const storySize=new ResizeObserver(fitStoryPlayer)
storySize.observe(story)
tiles.forEach(tile=>storySize.observe(tile))
function storyShouldPlay(){
 const autoAllowed=manualMotion||(!reduce.matches&&!navigator.connection?.saveData)
 return autoAllowed&&storyInView&&!storyPaused&&!document.hidden&&!one('dialog[open]')
}
function reflectStory(){
 // iOS may render the browser's large native play button above other
 // elements when autoplay is denied. Keep the actual video surface
 // entirely out of the rendering tree until playback starts.
 const show=storyShowing&&loadedClip===activeClip&&!storyPlayer.paused&&!storyPlayer.ended
 storyPlayer.classList.toggle('is-playing',show)
 tiles.forEach((tile,i)=>{
  const playing=i===activeClip&&show
  tile.classList.toggle('screening',playing)
  tile.classList.toggle('playing',playing)
  tile.setAttribute('aria-label',(playing?'Pause ':'Play ')+tile.dataset.label.toLowerCase())
 })
}
function stopStoryPlayback(){
 storyShowing=false
 clearTimeout(loadingTimer)
 requestId++
 playPending=false
 storyPlayer.autoplay=false
 if(!storyPlayer.paused)storyPlayer.pause()
 reflectStory()
}
function expectPlayback(){
 clearTimeout(loadingTimer)
 const index=activeClip
 loadingTimer=setTimeout(()=>{
  if(index===activeClip&&storyShouldPlay()&&!autoplayBlocked&&storyPlayer.readyState<3&&(!storyPlayer.paused||playPending))recoverClip(index)
 },12000)
}
function advanceClip(){
 for(let step=1;step<=tiles.length;step++){
  const index=(activeClip+step)%tiles.length
  if(!unavailable.has(index)){selectClip(index);return}
 }
 stopStoryPlayback()
}
function recoverClip(index){
 if(index!==activeClip||loadedClip!==index||unavailable.has(index))return
 stopStoryPlayback()
 tiles[index].classList.remove('screening')
 if(tiles[index].dataset.backup&&!triedBackup.has(index)){
  triedBackup.add(index)
  loadedClip=-1
  syncStory()
  return
 }
 unavailable.add(index)
 if(storyShouldPlay())advanceClip()
}
function syncStory(gesture=false){
 if(!storyShouldPlay()||unavailable.has(activeClip)){stopStoryPlayback();return}
 if(gesture)autoplayBlocked=false
 if(autoplayBlocked)return
 // Set all playback flags before attaching a source, including on iOS.
 storyPlayer.defaultMuted=true;storyPlayer.muted=true;storyPlayer.playsInline=true
 storyPlayer.setAttribute('muted','')
 storyPlayer.setAttribute('playsinline','')
 storyPlayer.autoplay=false
 if(loadedClip!==activeClip){
  storyShowing=false
  reflectStory()
  loadedClip=activeClip
  tiles[activeClip].classList.remove('screening')
  storyPlayer.src=triedBackup.has(activeClip)?tiles[activeClip].dataset.backup:tiles[activeClip].dataset.src
 }else if(storyPlayer.error){recoverClip(activeClip);return}
 if(storyPlayer.paused&&!playPending){
  const id=++requestId,index=activeClip
  playPending=true
  expectPlayback()
  storyPlayer.play().then(()=>{
   if(id!==requestId)return
   playPending=false;autoplayBlocked=false;reflectStory()
  }).catch(error=>{
   if(id!==requestId)return
   playPending=false;storyShowing=false;clearTimeout(loadingTimer)
   if(error.name==='NotAllowedError'){
    // Safari Low Power Mode and browser settings may require a real tap.
    // Keep the poster and play control, rather than silently skipping the clip.
    autoplayBlocked=true;storyPlayer.autoplay=false
   }else if(error.name==='NotSupportedError'){recoverClip(index)}
   reflectStory()
  })
 }
}
function selectClip(index,gesture=false){
 stopStoryPlayback()
 activeClip=index
 loadedClip=-1
 autoplayBlocked=false
 story.dataset.current=String(index)
 tiles.forEach((tile,i)=>{
  tile.classList.toggle('current',i===index)
  tile.classList.remove('screening')
  backdrop[i].classList.toggle('selected',i===index)
 })
 fitStoryPlayer()
 syncStory(gesture)
}
tiles.forEach((tile,i)=>{
 tile.onclick=()=>{
  manualMotion=true;storyInView=true
  if(unavailable.delete(i)){triedBackup.delete(i);loadedClip=-1}
  if(activeClip!==i){storyPaused=false;selectClip(i,true)}
  else{
   storyPaused=!storyPlayer.paused&&!storyPlayer.ended
   if(!storyPaused&&storyPlayer.ended){loadedClip=-1}
   syncStory(true)
  }
 }
})
storyPlayer.addEventListener('playing',()=>{
 if(!storyShouldPlay()||loadedClip!==activeClip){stopStoryPlayback();return}
 clearTimeout(loadingTimer)
 autoplayBlocked=false
 storyShowing=true
 reflectStory()
})
storyPlayer.addEventListener('pause',()=>{storyShowing=false;reflectStory()})
storyPlayer.addEventListener('ended',()=>{
 if(loadedClip===activeClip&&!storyPaused)advanceClip()
})
storyPlayer.addEventListener('waiting',()=>{if(storyShouldPlay()&&!autoplayBlocked)expectPlayback()})
storyPlayer.addEventListener('error',()=>recoverClip(activeClip))

new IntersectionObserver(([entry])=>{
 const wasVisible=storyInView
 storyInView=entry.intersectionRatio>=.12
 if(storyInView&&!wasVisible)autoplayBlocked=false
 syncStory()
},{threshold:[0,.12]}).observe(story)
// If automatic playback was denied, a genuine tap in this section is another
// opportunity to start the muted player. The same player continues across clips.
one('#inside').addEventListener('click',e=>{
 if(!e.target.closest('.play-tile')&&autoplayBlocked&&storyInView&&!storyPaused)syncStory(true)
})
reduce.addEventListener('change',()=>{manualMotion=false;syncStory()})
fitStoryPlayer();reflectStory()
