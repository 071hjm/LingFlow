'use strict'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const main=$('main'), header=$('header'), native=window.Device||null
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">'+shapes[n]+'</svg>'
shapes.gear='<circle cx="12" cy="12" r="3"/><path d="M9 3l1-1h4l1 3 2 1 3-.5 2 4-2 2v2l2 2-2 4-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-4 2-2v-2l-2-2 2-4 3 .5 2-1Z"/>'
shapes.chat='<path d="M21 14a4 4 0 0 1-4 4H9l-6 4V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4zM8 10v2m4-5v7m4-5v3"/>'
shapes.globe='<circle cx="12" cy="12" r="9.6"/><path d="M2.5 12h19M12 2.5a16 16 0 0 1 0 19 16 16 0 0 1 0-19Z"/>'
shapes.history='<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-1v5l3 2"/>'
shapes.mic='<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'
const modes={video:['视频','square-play'],vocab:['单词','book-open-text'],sentence:['句子','text-cursor-input'],lang:['语种','globe'],essay:['作文','pencil'],talk:['口语','chat'],translate:['翻译','languages'],saved:['收藏','bookmark'],history:['历史','history'],settings:['设置','gear'],more:['更多','ellipsis']}
const languages={zh:'中文',en:'英语',ja:'日语',ko:'韩语',fr:'法语',de:'德语',th:'泰语',es:'西班牙语',it:'意大利语',pt:'葡萄牙语',ru:'俄语',vi:'越南语',ar:'阿拉伯语',id:'印尼语',tr:'土耳其语'}
const skins={day:'白天',night:'黑夜',clouds:'云朵',aurora:'海面',dunes:'沙丘'}
const posNames={noun:'名词',verb:'动词',adv:'副词',adj:'形容词',pron:'代词',other:'其他'}
function get(k,alt){try{return JSON.parse(localStorage.getItem(k))??alt}catch{return alt}}
let timer
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,2300)}
function put(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{toast('存储空间不足，请移除部分本机字幕');return false}}
const S=Object.assign({sidebarClosed:false,wordMini:true,graph:true,press:true,examples:true,pickText:true,bilingual:true,speakers:true,expire:true,hold:2,skin:'aurora',pos:true,ipa:true,gloss:true,autoRead:true,us:true,private:false,goal:20,local:[],progress:{},stars:[],history:[],page:{},known:{},lang:'ja',topics:{},practice:'write',speed:1,autoNext:true,repeat:false},get('lingflow',{}))
function save(){put('lingflow',S)}
const entries=Object.entries
const act=(a,v='')=>' data-a="'+a+'" data-v="'+h(v)+'"'
const btn=(a,label,v='',cl='soft',pic='')=>'<button class="'+cl+'"'+act(a,v)+'>'+(pic?icon(pic):'')+h(label)+'</button>'
const ic=(a,pic,label,v='',cl='')=>'<button class="icon '+cl+'" aria-label="'+h(label)+'"'+act(a,v)+'>'+icon(pic)+'</button>'
const section=(title,right='')=>'<div class="section"><h2>'+h(title)+'</h2>'+right+'</div>'
const pill=t=>'<span class="pill">'+h(t)+'</span>'
const tabs=(a,opts,value)=>'<div class="tabs">'+entries(opts).map(([k,l])=>btn(a,l,k,k==value?'active':'')).join('')+'</div>'
const select=(id,obj,val,label)=>'<select aria-label="'+h(label)+'" id="'+id+'">'+entries(obj).map(([k,l])=>'<option value="'+h(k)+'" '+(val==k?'selected':'')+'>'+h(l)+'</option>').join('')+'</select>'
const grid=(stuff,cl='')=>'<div class="grid '+cl+'">'+(stuff||'<p class="dim">暂无内容</p>')+'</div>'
const item=(a,v,tag,title,desc='')=>'<button class="panel rowitem"'+act(a,v)+'><span class="badge">'+tag+'</span><span class="grow"><b>'+h(title)+'</b><small class="clamp">'+h(desc)+'</small></span></button>'
const clock=t=>Math.floor((t||0)/60)+':'+String(Math.floor(t||0)%60).padStart(2,'0')
const now=()=>new Date().toDateString()
const pct=n=>'<span class="progress"><i style="width:'+Math.min(100,Math.max(0,n||0))+'%"></i></span>'
const note=(kind,x,y='',v='',lang='en')=>({kind,x,y,v,lang,id:JSON.stringify([kind,x,v,lang])})
const saved=n=>S.stars.some(t=>t.id===n.id)
const star=(a,n,v='')=>ic(a,'bookmark',saved(n)?'取消收藏':'收藏',v,saved(n)?'on':'')
function toggle(n,el){
 if(saved(n)){S.stars=S.stars.filter(t=>t.id!==n.id);toast('已取消收藏')}
 else{S.stars.unshift(n);toast('已收藏')}
 if(el){el.classList.toggle('on',saved(n));el.setAttribute('aria-label',saved(n)?'取消收藏':'收藏')}
 save()
}
function record(n){
 if(S.private)return
 S.history=[{...n,time:Date.now()},...S.history.filter(t=>t.id!==n.id)].slice(0,200);save()
}
function say(text,code='en'){
 if(!text)return
 const l=code==='en'?(S.us?'en-US':'en-GB'):code==='zh'?'zh-CN':code
 if(native)native.speak(text.substring(0,3500),l)
 else if(window.speechSynthesis){speechSynthesis.cancel();
 const voices=speechSynthesis.getVoices().filter(v=>v.localService)
 const chosen=voices.find(v=>v.lang===l)||voices.find(v=>v.lang.startsWith(l.split('-')[0]))
 if(!chosen)return toast('请先在系统设置中安装该语言的离线语音')
 const utter=new SpeechSynthesisUtterance(text);utter.voice=chosen;utter.lang=l;speechSynthesis.speak(utter)}
}
for(const [key,[meaning,short]] of Object.entries(FORMS)){
 if(DATA.lex[key]){DATA.lex[key][3]=meaning;DATA.lex[key][1]=short}
}
function lookup(w){
 const s=w.toLowerCase().replace(/’/g,"'")
 const [pos,short,us,full,uk,lemma]=Object.prototype.hasOwnProperty.call(DATA.lex,s)?DATA.lex[s]:[]
 return {pos:Object.prototype.hasOwnProperty.call(PARTS,s)?PARTS[s]:pos||(/ly$/.test(s)?'adv':/(ed|ing)$/.test(s)?'verb':'other'),short:short||'',full:full||short||'',ipa:S.us?us||uk:uk||us,lemma}
}
const token=/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g
// Use inline spans in card buttons so tapping still opens the whole entry.
function inlineEnglish(text){
 return String(text??'').split(/([A-Za-z]+(?:['’\-][A-Za-z]+)*)/).map((s,i)=>i%2?'<span class="'+lookup(s).pos+'" data-term="'+h(s)+'">'+h(s)+'</span>':h(s)).join('')
}
function english(text,annotate=false){
 let out='',i=0
 for(const m of text.matchAll(token)){
  const w=m[0],d=lookup(w)
  const end=m.index+w.length
  const punctuation=annotate?'':text.slice(end).match(/^[.,!?:;…’”"。，！？；：]+/)?.[0]||''
  out+=h(text.slice(i,m.index))+(punctuation?'<span class="wordEnd">':'')+'<button class="word '+d.pos+'"'+act('word',w)+'>'+h(w)
  if(annotate&&S.ipa&&d.ipa)out+='<small>/'+h(d.ipa)+'/</small>'
  if(annotate&&S.gloss&&d.short)out+='<small>'+h(d.short.split(/[，；,]/)[0])+'</small>'
  out+='</button>'
  if(punctuation)out+=h(punctuation)+'</span>'
  i=end+punctuation.length
 }
 return out+h(text.slice(i))
}
const wordNote=w=>note('vocab',w.toLowerCase(),lookup(w).full)
let selected
function rememberDefinition(key,[full,ipa,lemma]){
 if(!full||!/^[-a-z'’]+$/.test(key))return
 if(Object.prototype.hasOwnProperty.call(DATA.lex,key)){
  const item=DATA.lex[key];if(!item[2]&&ipa)item[2]=ipa
  return
 }
 DATA.lex[key]=[lookup(key).pos,full.split(/[\n，；]/)[0].replace(/^[a-z]+\.\s*/,''),ipa,full,ipa,lemma]
}
function storeOnlineWords(batch,bookmarks){
 for(const [w,details] of batch){
  rememberDefinition(w,details)
  const n=wordNote(w)
  if(bookmarks){if(!saved(n))S.stars.unshift(n)}
  else if(!S.private)S.history=[{...n,time:Date.now()},...S.history.filter(t=>t.id!==n.id)].slice(0,200)
 }
 save()
 if(page==='saved'||page==='history')archive()
}
function showDefinition(key,details){
 rememberDefinition(key,details)
 if(selected?.x!==key||!$('#wordDefinition')||!details[0])return
 const d=lookup(key)
 $('#wordDefinition').textContent=d.full
 $('#wordIpa').textContent=d.ipa?'/'+d.ipa+'/':''
 selected.y=d.full
 for(const n of [...S.stars,...S.history])if(n.id===selected.id)n.y=d.full
 save()
}
function showWord(w){
 selected=wordNote(w)
 const d=lookup(w)
 record(selected)
 if(native&&(!d.full||!d.ipa))native.definition(w.toLowerCase())
 sheet('单词详情','<div class="stack"><div class="row"><h1 class="grow '+d.pos+'">'+h(w)+'</h1>'+ic('speak','volume-2','朗读',w)+star('wordStar',selected)+'</div><div class="row">'+(d.pos?pill(posNames[d.pos]):'')+'<span class="dim" id="wordIpa">'+(d.ipa?'/'+h(d.ipa)+'/':'')+'</span></div><div id="wordDefinition" style="white-space:pre-wrap">'+h(d.full||'离线词库未收录')+'</div>'+(d.lemma&&lookup(d.lemma).full?btn('word','原形 · '+d.lemma,d.lemma):'')+'</div>')
 $('#sheet').insertAdjacentHTML('beforeend','<div id="wordExtras"></div>')
 wordExtras(selected.x,CARDS[selected.x.toLowerCase()]||{})
 native?.wordDetails?.(selected.x)
 if(S.autoRead)say(w)
}
function sheet(title,body){$('#sheet').innerHTML='<div class="row between"><h2>'+h(title)+'</h2>'+ic('close','x','关闭')+'</div>'+body;$('#veil').hidden=false;$('#sheet').scrollTop=0}
function closeSheet(){$('#veil').hidden=true;$('#sheet').innerHTML=''}
$('#veil').onclick=e=>{if(e.target===$('#veil'))closeSheet()}
let page='video',sub=null,previous=[],autoTimer,full=false,connected=false
const headerActions=()=>ic('go','bookmark','收藏','saved')+ic('go','gear','设置','settings')
function toolbar(title='',actions=headerActions()){
 header.innerHTML=(title?ic('back','arrow-left','返回')+'<h1 class="grow clamp">'+h(title)+'</h1>':'<div class="brand"><img alt="" src="logo-'+S.skin+'.svg">VocaSail</div><span class="push"></span>')+actions+ic('menu','ellipsis','导航','','landMenu')
 moduleTabs()
 header.insertAdjacentHTML('afterbegin','<button type="button" id="sidebarToggle" class="icon" data-a="sidebar" aria-controls="modules"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><rect x="2.5" y="3.5" width="19" height="17" rx="3"/><path d="M9 4v16"/><path class="arrow" d="m16.5 9-3 3 3 3"/></svg></button>')
 syncSidebar()
}
function syncSidebar(){
 const toggle=$('#sidebarToggle')
 const collapsed=!!S.sidebarClosed
 $('#app').classList.toggle('sidebarClosed',collapsed)
 toggle.title=collapsed?'展开侧栏':'收起侧栏'
 toggle.setAttribute('aria-label',toggle.title)
 toggle.setAttribute('aria-expanded',String(!collapsed))
}
function go(p,k=null,push=true){
 stopAhead()
 finishCueQueue()
 cueObserver?.disconnect()
 suspend();closeSheet()
 if(full)fullMode(false)
 if(push&&(page!==p||sub!==k))previous.push([page,sub,main.scrollTop])
 if(previous.length>16)previous.shift()
 page=p;sub=k;draw()
}
function backPage(){
 if(window.closeVoicePicker?.())return true
 if(!$('#veil').hidden){closeSheet();return true}
 if(full){fullMode(false);return true}
 if(previous.length){let [p,k,y]=previous.pop();go(p,k,false);main.scrollTop=y;return true}
 if(sub!==null||page!=='video'){go('video',null,false);return true}
 return false
}
function suspend(){stashModule();saveAhead();if(cueJob?.dirty&&!S.private)put('sub:'+cueJob.key,cueJob.rows);clearTimeout(followTimer);clearTimeout(autoTimer);const v=$('video');if(v){storeTime();v.pause();native?.classify('',0,'')}}
function draw(){
 clearTimeout(autoTimer)
 document.documentElement.dataset.skin=S.skin
 document.body.classList.toggle('noColor',!S.pos);native?.wordColors(S.pos);native?.cardOptions?.(S.graph,S.examples,S.press);native?.videoHold?.(S.expire?S.hold:-1)
 $('nav').innerHTML=entries(modes).map(([k,[l,pic]],i)=>btn('nav',l,k,(i<4?'':k==='more'?'phone ':'sideOnly ')+(page===k||k==='more'&&!['video','vocab','sentence','lang'].includes(page)?'active':''),pic)).join('')
 main.className='';main.scrollTop=0
 toolbar()
 if(page==='video')sub===null?library():player()
 if(page==='vocab')sub===null?books():book()
 if(page==='sentence')sub===null?groups():exercise()
 if(page==='essay')sub===null?essays():essay()
 if(page==='lang')languagesPage()
 if(page==='more')more()
 if(page==='talk')talk()
 if(page==='translate')translate()
 if(page==='saved'||page==='history')archive()
 if(page==='settings')settings()
 if(page!=='video'&&sub===null&&page!=='more')toolbar(modes[page][0],page==='settings'?'':headerActions())
}
function menuItems(allItems){return grid(entries(modes).filter(([k],i)=>k!=='more'&&(allItems||i>=4)).map(([k,[l,p]])=>item('go',k,icon(p),l)).join(''),'tiles')}
function more(){main.innerHTML=section('更多')+menuItems(false)+(native?section('跨应用')+item('captions','',icon('subtitles'),'实时字幕','识别其他应用的播放声音')+item('selectionHelp','',icon('languages'),'划词翻译','在系统选中文字菜单中使用'):'')}
let libraryTab='inside',searchTerm=''
function resetSearch(){}
document.addEventListener('error',e=>{
 const t=e.target
 if(t.tagName==='IMG'&&t.closest('.poster,.hero')){t.outerHTML='<span class="round">'+icon('square-play')+'</span>'}
},true)
function videoList(){return [...DATA.videos,...S.local]}
const findVideo=id=>videoList().find(v=>v.id===id)
const videoNote=v=>note('video',v.title,v.description||v.author||'本机视频',v.id)
function poster(v){
 const src=v.poster||(!v.url&&!v.local?v.id+'.jpg':'')
 return src?'<img loading="lazy" referrerpolicy="no-referrer" alt="" src="'+h(src)+'">':'<span class="round">'+icon('square-play')+'</span>'
}
function videoCard(v){
 const p=!S.private&&S.progress[v.id]
 return '<button class="card"'+act('openVideo',v.id)+'><div class="poster">'+poster(v)+(v.duration?'<span class="duration">'+clock(v.duration)+'</span>':'')+(p&&v.duration?pct(p*100/v.duration):'')+'</div><div class="cardText"><b>'+inlineEnglish(v.title)+'</b><small>'+h(v.author||((v.level||'本机')+' · '+(v.count||v.rows?.length||0)+' 句'))+'</small></div></button>'
}
function library(){
 toolbar('',ic('go','history','历史','history')+headerActions())
 main.innerHTML='<div class="bar" style="margin:6px 0 15px"><h1>视频库</h1><div class="row">'+(native?ic('captions','subtitles','跨应用实时字幕'):'')+ic('search','search','搜索课程')+btn('import','导入','','soft','plus')+'</div></div><div id="filter" '+(searchTerm?'':'hidden')+'><div class="row" style="margin-bottom:12px"><input type="search" enterkeyhint="search" id="search" placeholder="课程、作者或关键词" value="'+h(searchTerm)+'">'+btn('platformSearch','搜索','','primary')+'</div></div><div id="library"></div>'
 $('#search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();handle('platformSearch')}}
 $('#search').onsearch=()=>{if(searchTerm.trim())handle('platformSearch')}
 $('#search').oninput=e=>{resetSearch();searchTerm=e.target.value;listVideos()}
 listVideos()
}
function listVideos(){
 const q=searchTerm.trim().toLowerCase(),allVideos=videoList()
 const recent=!q&&!S.private&&S.history.find(n=>n.kind==='video'&&allVideos.some(x=>x.id===n.v))
 const v=recent&&allVideos.find(x=>x.id===recent.v)
 let s=''
 if(v){
  const t=S.progress[v.id]||0,d=v.duration||0
  const time=t&&d?clock(t)+' / '+clock(d):t?clock(t):d?clock(d):''
  s='<button class="hero"'+act('openVideo',v.id)+'>'+poster(v)+'<div><span class="label">'+icon('history')+'最近播放</span></div><div><div class="row between"><div class="grow"><b class="clamp">'+inlineEnglish(v.title)+'</b><p class="clamp">'+inlineEnglish(v.description||v.author||(v.url?'在线视频':'本机视频'))+'</p>'+(time?'<p>'+time+'</p>':'')+'</div><span class="round">'+icon('play')+'</span></div>'+(t&&d?pct(t*100/d):'')+'</div></button>'
 }
 let list=allVideos.filter(r=>q?(r.title+' '+(r.author||'')).toLowerCase().includes(q):r.id!==v?.id&&(libraryTab==='inside'?(!r.url||r.local):!!r.url&&!r.local))
 $('#library').innerHTML=s+section(q?'搜索结果 · '+list.length:'课程',q?btn('search','清除'):pill('离线学习'))+grid(list.map(videoCard).join(''),'videos')
}
let currentVideo,rows=[],idx=-1,lastTime=-1,lockedUntil=0,activeRow=null
function openVideo(id){
 const v=findVideo(id)
 if(!v)return toast('视频已移除')
 if(!native&&v.local&&!localFiles.has(id))return chooseLocal(false,id)
 go('video',id)
}
function videoFile(id,title){
 if(!findVideo(id))S.local.unshift({id,title,local:true,rows:[]})
 save();openVideo(id)
}
function player(){
 currentVideo=findVideo(sub)
 if(!currentVideo||(!native&&currentVideo.local&&!localFiles.has(sub))){sub=null;return library()}
 const v=currentVideo

 rows=v.local?get('sub:'+v.id,[]):v.rows
 if(v.local)for(const r of rows)if(r.groupVersion!==2&&!r.manualVoice&&/^[A-Z]$/.test(r.sp))r.sp=''
 idx=-1;lastTime=-1;lockedUntil=0
 toolbar(v.title,star('videoStar',videoNote(v))+ic('videoMenu','ellipsis','播放选项'))
 main.className='vidmode'
 main.innerHTML='<div class="lessonLeft"><div class="player"><video preload="auto" playsinline controls controlslist="nofullscreen nodownload" disablepictureinpicture></video></div><div class="tools">'+ic('skip','skip-back','上一句','-1')+ic('replay','rotate-ccw','重播本句')+ic('skip','skip-forward','下一句','1')+btn('loop','单句','',S.repeat?'soft':'')+btn('speed',S.speed+'×','','')+ic('full','maximize','全屏')+'</div><small id="aheadStatus"></small><div id="phrase" class="panel" hidden></div></div><div class="cues"></div>'
 const media=$('video')
 const restore=S.private?0:S.progress[v.id]||0
 media.onplaying=()=>{
  if(!media.isConnected)return
  if(!media.dataset.played&&!full&&!tablet.matches&&(native?.horizontal?.()??matchMedia('(orientation: landscape)').matches))fullMode(true)
  if(media.dataset.played)return
  media.dataset.played='1'
  record(videoNote(v))
 }
 media.onloadedmetadata=()=>{
  if(!media.isConnected)return
  if(v.local&&Number.isFinite(media.duration)){v.duration=media.duration;save()}
  media.playbackRate=S.speed
  sync(true)
 }
 function begin(){
  media.oncanplay=null
  if(!media.isConnected)return
  if(!media.currentTime&&restore>0&&restore<media.duration-1)media.currentTime=restore
  if((readingAhead||cueJob)&&!rows[Math.max(idx,0)]?.zh&&media.paused){
   const release=()=>{playWhenReady=null;clearTimeout(readyTimer);if(media.isConnected&&!media.dataset.played&&!document.hidden)media.play().catch(()=>{})}
   playWhenReady=release;readyTimer=setTimeout(release,5000)
  }else media.play().catch(()=>{})
 }
 media.oncanplay=begin
 if(v.local&&!v.url&&!S.private&&!v.poster){
  const capture=()=>{
   if(!media.isConnected||!media.videoWidth||!media.videoHeight||S.private)return
   try{
    const canvas=document.createElement('canvas')
    canvas.width=480;canvas.height=270
    const scale=Math.max(canvas.width/media.videoWidth,canvas.height/media.videoHeight)
    const w=media.videoWidth*scale,h=media.videoHeight*scale
    const g=canvas.getContext('2d');g.drawImage(media,(480-w)/2,(270-h)/2,w,h)
    const pixels=g.getImageData(0,0,480,270).data
    let visible=false
    for(let i=0;i<pixels.length;i+=320)if(pixels[i]+pixels[i+1]+pixels[i+2]>50){visible=true;break}
    if(!visible)return
    const poster=canvas.toDataURL('image/jpeg',.70)
    if(poster.length<100000){v.poster=poster;if(!put('lingflow',S))delete v.poster}
   }catch{}
  }
  media.addEventListener('playing',()=>{
   setTimeout(capture,1250);setTimeout(()=>{if(!v.poster)capture()},3500)
  },{once:true})
 }
 media.onpause=()=>{if(media.isConnected)storeTime()}
 media.ontimeupdate=()=>sync(false)
 media.onseeked=()=>sync(true)
 media.onerror=()=>{
  if(!media.isConnected)return
  toast('无法播放，请检查文件授权或使用 H.264 MP4')
 }
 if(!v.local)media.poster=v.id+'.jpg'
 media.src=v.local?(native?v.id:localFiles.get(v.id)):v.id+'.mp4'
 translatedLines=new Map(rows.filter(r=>r.zh).map(r=>[r.en,r.zh]));renderCues();aheadTime=0;beginAhead()
}
let followTimer,voiceUntil=-1
function tagVoice(file,i,who,at){
 if(file!==currentVideo?.id||!S.speakers||!rows[i]||rows[i].start!==at||rows[i].manualVoice||!$('.cues'))return
 rows[i].sp=who?String.fromCharCode(64+who):''
 rows[i].groupVersion=2
 const tag=$('.cues').children[i]?.querySelector('time b')
 if(tag)tag.textContent=rows[i].sp
 if(!S.private)put('sub:'+file,rows)
}
function classify(i){
 if(!native||!S.speakers||!currentVideo?.id.startsWith('local-'))return
 if(i<voiceUntil&&i>=voiceUntil-8)return
 const seed=new Map(),batch=[]
 for(let j=0;j<rows.length;j++){
  const r=rows[j]
  if(r.manualVoice)continue
  if(r.groupVersion===2){
   if(r.sp&&r.end-r.start>=1&&!seed.has(r.sp))seed.set(r.sp,[r.start,r.end,r.sp.charCodeAt(0)-64,j])
  }else if(j>=i&&j<i+8)batch.push([r.start,r.end,0,j])
 }
 voiceUntil=i+8
 if(batch.length||i===0&&seed.size)native.classify(currentVideo.id,i,JSON.stringify([...seed.values(),...batch]))
}
let cueObserver,cueJob
let cueGeneration=0
function finishCueQueue(){
 if(cueJob?.dirty&&!S.private)put('sub:'+cueJob.key,cueJob.rows)
 cueJob=null
}
function startCueQueue(){
 finishCueQueue()
 if(!native||!currentVideo.local||!rows.length)return
 const indexes=rows.flatMap((r,i)=>!r.zh&&/[a-z一-鿿ぁ-ヺ가-힣]/i.test(r.en)?[i]:[])
 if(!indexes.length)return
 cueJob={key:currentVideo.id,gen:++cueGeneration,rows,remaining:new Set(indexes),dirty:0}
 nextCueTranslation()
}
function nextCueTranslation(){
 const job=cueJob
 if(!job||job.rows!==rows||!$('.cues'))return
 if(!job.remaining.size){finishCueQueue();aheadStatus();return}
 let i=job.remaining.values().next().value
 for(let k=Math.max(0,idx);k<Math.min(rows.length,idx+10);k++)if(job.remaining.has(k)){i=k;break}
 job.remaining.delete(i);aheadStatus()
 native.subtitleTranslation(job.gen,i,rows[i].en)
}
function cueTranslated(gen,i,zh){
 const job=cueJob
 if(!job||job.gen!==gen||job.rows!==rows||!$('.cues'))return
 if(zh&&!rows[i].zh){
  rows[i].zh=zh
  if(!S.private&&currentVideo.local)translatedLines.set(rows[i].en,zh)
  for(const k of job.remaining)if(rows[k].en===rows[i].en){
   rows[k].zh=zh;job.remaining.delete(k)
   $('.cues').children[k].querySelector('.text p').textContent=zh
  }
  const item=$('.cues').children[i]?.querySelector('.text p')
  if(item)item.textContent=zh
  if($('#phrase>p')&&rows[idx]?.zh)$('#phrase>p').textContent=rows[idx].zh
  if(Date.now()>=lockedUntil&&i<=idx)alignCue()
  if(++job.dirty>=12&&!S.private&&put('sub:'+job.key,rows))job.dirty=0
 }
 nextCueTranslation()
}
function cueHTML(r,i,lazy){return '<div class="cue"'+act('cue',i)+'><time>'+clock(r.start)+'<b>'+(S.speakers?h(r.sp):'')+'</b></time><div class="text">'+(lazy?h(r.en):english(r.en))+'<p>'+h(r.zh)+'</p></div>'+star('cueStar',cueNote(i),i)+'</div>'}
function renderCues(){
 cueObserver?.disconnect()
 voiceUntil=-1
 idx=-1;activeRow=null
 $('.cues').innerHTML=rows.map((r,i)=>cueHTML(r,i,rows.length>220)).join('')||'<div class="panel stack center"><b>添加双语时间轴</b>'+btn('subtitle','导入 SRT / VTT','','soft','subtitles')+'</div>'
 if(rows.length>220){
  cueObserver=new IntersectionObserver((entries,observer)=>{
   for(const entry of entries)if(entry.isIntersecting){
    const node=entry.target,r=rows[+node.dataset.v]
    if(node.isConnected&&r)node.querySelector('.text').innerHTML=english(r.en)+'<p>'+h(r.zh)+'</p>'
    observer.unobserve(node)
   }
  },{root:$('.cues'),rootMargin:'450px 0px'})
  for(const node of all('.cue'))cueObserver.observe(node)
 }
 $('.cues').ontouchstart=()=>lockedUntil=Date.now()+3300
 $('.cues').ontouchend=()=>{clearTimeout(followTimer);followTimer=setTimeout(()=>{if($('video'))alignCue(true)},3400)}
 sync(true);startCueQueue()
}
function cueNote(i){const r=rows[i];return note('sentence',r.en,r.zh,'','en')}
function storeTime(){
 const m=$('video')
 if(!m||!currentVideo||!m.readyState||m.error||m.seeking||!m.dataset.played||S.private)return
 S.progress[currentVideo.id]=m.ended?0:m.currentTime;save()
}
function sync(force){
 const m=$('video');if(!m)return
 const t=m.currentTime
 if(Math.abs(lastTime-t)>2){lastTime=t;storeTime()}
 if(!rows.length)return
 if(!force&&S.repeat&&idx>=0&&!m.seeking&&!m.paused&&t>=rows[idx].end&&t<rows[idx].end+.55){m.currentTime=rows[idx].start;return}
 let a=0,b=rows.length-1
 while(a<b){const mid=Math.ceil((a+b)/2);if(rows[mid].start<=t)a=mid;else b=mid-1}
 if(idx===a&&!force)return
 idx=a;classify(a);const r=rows[a],box=$('.cues'),ph=$('#phrase')
 if(!ph.hidden&&ph.dataset.index==a&&activeRow===box.children[a]){if(force&&Date.now()>=lockedUntil)alignCue();return}
 activeRow?.classList.remove('active');activeRow=box.children[a];activeRow.classList.add('active')

 ph.hidden=false;ph.dataset.index=a
 ph.innerHTML='<div class="annotated">'+english(r.en,true)+'</div><p>'+h(r.zh)+'</p>'
 ph.scrollTop=0
 if(Date.now()>=lockedUntil)alignCue(!force)
}
function jump(i){
 const m=$('video')
 if(!rows.length||!m)return
 i=Math.max(0,Math.min(rows.length-1,+i));lockedUntil=0;m.currentTime=rows[i].start;sync(true);m.play().catch(()=>{})
}
function rotateVideo(landscape){
 const media=$('video')
 if(!media)return
 if(!landscape&&full)fullMode(false)
 else if(landscape&&!tablet.matches&&!full&&!media.paused&&!media.ended)fullMode(true)
}
if(!native?.horizontal)matchMedia('(orientation: landscape)').addEventListener('change',e=>rotateVideo(e.matches))
function openCaptionWord(word){
 const m=$('video');if(!full||!m)return
 m.pause();showWord(word)
}
function fullMode(on){
 full=on;$('#app').classList.toggle('full',on);native?.full(on)
 $('#app').classList.toggle('nativeOverlay',!!native?.caption&&full)
 lastCaption=null;endedSince=0
 if(on)refreshCaption()
 const b=$('[data-a=full]')
 if(b){b.innerHTML=icon(full?'minimize':'maximize');b.setAttribute('aria-label',on?'退出全屏':'全屏')}
 if(!on)alignCue()
}
function alignCue(smooth=false){
 const box=$('.cues')
 if(box&&activeRow?.isConnected&&!full){
  const dy=activeRow.getBoundingClientRect().top-box.getBoundingClientRect().top
  const phone=matchMedia('(max-width:759px),(max-height:510px)').matches
  box.style.setProperty('--tail',phone?Math.max(0,box.clientHeight-box.lastElementChild.offsetHeight)+'px':'0px')
  box.scrollTo({top:box.scrollTop+dy-(phone?0:(box.clientHeight-activeRow.offsetHeight)/2),behavior:smooth?'smooth':'auto'})
 }
}
let resizeTimer
window.addEventListener('resize',()=>{
 clearTimeout(resizeTimer)
 resizeTimer=setTimeout(()=>{
  if($('video'))alignCue()
  if($('.spread')&&!document.activeElement?.matches('input'))bookSpread()
  if(document.activeElement?.matches('input,textarea'))document.activeElement.scrollIntoView({block:'nearest'})
 },120)
})
function videoMenu(){
 sheet('播放选项','<div class="stack">'+(currentVideo.local?btn('subtitle','导入或替换字幕','','soft','subtitles')+btn('removeVideo','从视频库移除','','danger','trash-2'):'')+btn('addGroup','用这些字幕练习句子','','soft','text-cursor-input')+btn('go','播放与朗读设置','settings','','gear')+'</div>')
}
function subtitleFile(txt){
 if(!$('video')||!currentVideo?.local)return
 function sec(s){return s.replace(',','.').split(':').reduce((t,n)=>t*60+Number(n),0)}
 const out=[]
 for(const block of txt.replace(/\r/g,'').split(/\n[ \t]*\n+/)){
  const lines=block.split('\n'),j=lines.findIndex(s=>s.includes('-->'))
  if(j<0)continue
  const ts=lines[j].match(/\d+(?::\d+){1,2}[.,]\d+/g)
  if(!ts||ts.length<2)continue
  const parts=lines.slice(j+1).map(s=>s.replace(/<[^>]*>/g,'').trim()).filter(Boolean)
  if(!parts.length)continue
  const speaker=lines.slice(j+1).join(' ').match(/<v ([^>]{1,32})>/i)
  const en=parts.filter(s=>!/[一-鿿]/.test(s)).join(' '),zh=parts.filter(s=>/[一-鿿]/.test(s)).join('')
  if(sec(ts[1])>sec(ts[0]))out.push({manualVoice:!!speaker,sp:speaker?speaker[1]:'',start:sec(ts[0]),end:sec(ts[1]),en:en||zh,zh:en?zh:''})
 }
 if(!out.length)return toast('未识别到有效时间轴')
 if(out.length>3000)return toast('字幕过长，请按章节拆分至 3000 条以内')
 out.sort((a,b)=>a.start-b.start)
 finishCueQueue()
 stopAhead()
 if(!put('sub:'+sub,out))return
put('asr:'+sub,0);$('#aheadStatus').textContent=''
 rows=out;currentVideo.count=out.length;save();renderCues();toast('已导入 '+out.length+' 句')
}


const opts=(items,prop)=>Object.fromEntries(items.map((r,i)=>[i,r[prop]]))
function books(){
 const n=Object.values(S.known).filter(d=>d===now()).length
 main.innerHTML='<div class="panel stack"><div class="row between"><b>今日已学</b>'+pill(n+' / '+S.goal+' 词')+'</div>'+pct(100*n/S.goal)+'</div>'+section('我的词库',btn('book','收藏单词','star','accent','bookmark'))+grid(DATA.decks.map((d,i)=>item('book',i,icon('book-open-text'),d.title,d.words.length+' 词')).join(''),'tiles')
}
let wordMode=S.wordMode||'recall',wordQuery='',wordList=[],wordPage=0,wordCount=0,revealed=false
function book(){
 if(sub==='star')for(const n of S.stars)if(n.kind==='vocab'&&n.y)rememberDefinition(n.x,[n.y,'',''])
 const deck=sub==='star'?{key:'star',title:'收藏单词',words:S.stars.filter(r=>r.kind==='vocab').map(r=>r.x)}:DATA.decks[sub]
 toolbar(deck.title,ic('wordSearch','search','搜索本词库'))
 main.innerHTML='<div class="stack">'+tabs('wordMode',{recall:'看词回忆',table:'单词表',book:'单词书',spell:'拼写'},wordMode)+'<input id="wordSearch" type="search" placeholder="拼写或中文释义" value="'+h(wordQuery)+'" '+(wordQuery?'':'hidden')+'><div id="words" class="stack"></div></div>'
 $('#wordSearch').oninput=e=>{wordQuery=e.target.value;loadList()}
 function loadList(){
  const q=wordQuery.trim().toLowerCase()
  wordList=deck.words.filter(w=>Object.prototype.hasOwnProperty.call(DATA.lex,w)&&(!q||w.includes(q)||lookup(w).full.includes(q)))
  wordPage=wordQuery?0:Math.min(S.page['book'+sub]||0,Math.max(0,wordList.length-1));revealed=!!S.revealed;wordUI()
 }
 loadList()
}
function wordUI(){
 const box=$('#words'),w=wordList[wordPage]
 if(!w){box.innerHTML='<p class="panel dim center">暂无匹配的单词</p>';return}
 if(wordMode==='book')return bookSpread()
 const d=lookup(w),n=wordNote(w),table=wordMode==='table',spell=wordMode==='spell'
 wordCount=table?20:1
 box.innerHTML='<div class="row between">'+pill((wordPage+1)+(table?' – '+Math.min(wordPage+wordCount,wordList.length):'')+' / '+wordList.length)+btn('reveal',revealed?'隐藏释义':'查看释义','','accent')+'</div>'+
 (table?'<div class="grid">'+wordList.slice(wordPage,wordPage+wordCount).map((t,j)=>{
   const x=lookup(t)
   return '<div class="panel row" style="padding:7px 9px"><button class="grow" style="display:grid;text-align:left;justify-content:start"'+act('word',t)+'><b class="'+x.pos+'">'+h(t)+'</b>'+(S.ipa&&x.ipa?'<small>/'+h(x.ipa)+'/</small>':'')+(revealed?'<small>'+h(x.short)+'</small>':'')+'</button>'+star('listStar',wordNote(t),t)+'</div>'
 }).join('')+'</div>':
 '<div class="panel stack"><div class="row between">'+pill(posNames[d.pos]||'词汇')+star('listStar',n,w)+'</div><div class="flash">'+(spell?'<h2 style="font-size:23px">'+h(d.short)+'</h2><input id="spell" class="center" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="输入英文单词"><b id="spellMark"></b>':'')+
 (!spell||revealed?'<h2 class="'+d.pos+'"'+act('word',w)+'>'+h(w)+'</h2>':'')+btn('speak',(!spell||revealed)&&S.ipa&&d.ipa?'/'+d.ipa+'/':'发音',w,'accent','volume-2')+(revealed?'<p>'+(spell?inlineEnglish(w):h(d.full))+'</p>':'')+'</div></div>')+
 '<div class="row">'+btn('wordStep','上一个',-1,'soft grow')+btn('wordStep',table?'下一页':'认识，下一个',1,'primary grow')+'</div>'
 if(!table){record(n);if(spell)$('#spell').oninput=e=>{$('#spellMark').textContent=e.target.value.trim().toLowerCase()===w.toLowerCase()?'✓ 正确':e.target.value.length>=w.length?'请再试试':''}}
}
function stepWord(dir){
 if(dir>0&&!['book','table'].includes(wordMode))S.known[wordList[wordPage]]=now()
 wordPage=dir<0?Math.max(0,wordPage-wordCount):wordPage+wordCount>=wordList.length?0:wordPage+wordCount
 if(!wordQuery)S.page['book'+sub]=wordPage
 save();wordUI();main.scrollTop=0
 if(wordMode==='book'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  $('.spread')?.animate([{opacity:.64,transform:'perspective(850px) rotateY('+dir*8+'deg) translateX('+dir*12+'px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'})
 }
}
let level='',practiceGroup,question=0,showAnswer=false
function groups(){
 const filtered=DATA.groups.map((g,i)=>({...g,i})).filter(g=>!level||g.rows[0].level===level)
 main.innerHTML='<div class="row between"><h2>句子库</h2>'+select('level',{'':'全部难度',A1:'A1',A2:'A2',B1:'B1',B2:'B2'},level,'难度')+'</div>'+section('场景与句式',pill(filtered.length+' 组'))+grid(filtered.map(g=>item('group',g.i,g.rows[0].level||icon('audio-lines'),g.title,(S.page['g'+g.i]||0)+1+' / '+g.rows.length+' · '+g.frame)).join(''))
 $('#level').onchange=e=>{level=e.target.value;groups()}
}
function exercise(){
 practiceGroup=typeof sub==='number'?DATA.groups[sub]:{title:findVideo(sub)?.title,rows:findVideo(sub)?.local?get('sub:'+sub,[]):(findVideo(sub)?.rows||[])}
 if(!practiceGroup?.rows.length)return backPage()
 toolbar(practiceGroup.title,ic('go','gear','练习设置','settings'))
 question=Math.min(S.page['g'+sub]||0,practiceGroup.rows.length-1)
 main.innerHTML='<div class="stack">'+tabs('practice',{write:'中译英',reverse:'英译中',memory:'多句背诵'},S.practice)+'<div id="task" class="stack"></div></div>'
 questionUI()
}
function qRow(){return practiceGroup.rows[question]}
function qKey(){return 'ans:'+S.practice+':'+sub+':'+question}
function questionUI(){
 clearTimeout(autoTimer)
 const t=$('#task'),r=qRow(),allRows=practiceGroup.rows,reverse=S.practice==='reverse',memory=S.practice==='memory'
 showAnswer=false
 const n=note('sentence',r.en,r.zh)
 const track=get(qKey(),[])
 const wordArray=r.en.match(token)||[]
 const actions='<div class="row">'+btn('qStep',memory?'上一页':'上一题',-1,'soft grow')+btn('qStep',memory?'下一页':'下一题',1,'primary grow')+'</div>'
 const meta='<div class="row">'+pill((question+1)+' / '+allRows.length)+'<span class="push"></span>'+ic('speak','volume-2','朗读',r.en)+star('qStar',n)+'</div>'
 if(memory){
  t.innerHTML=grid(allRows.slice(question,question+5).map((s,i)=>'<div class="panel"><div class="row">'+pill(question+i+1)+'<span class="push"></span>'+ic('speak','volume-2','朗读',s.en)+star('memoryStar',note('sentence',s.en,s.zh),question+i)+'</div><div class="text">'+english(s.en)+'</div><p class="dim">'+h(s.zh)+'</p></div>').join(''))+actions
  return
 }
 const manual=reverse||!wordArray.length||!r.zh
 t.innerHTML='<div class="panel stack">'+meta+pct(100*(question+1)/allRows.length)+'<div class="stack center" style="padding:16px 0"><h1>'+(reverse||!r.zh?english(r.en):h(r.zh))+'</h1>'+
 (manual?'<textarea id="reverse" rows="3" placeholder="写下你的翻译">'+h(track[0]||'')+'</textarea><p id="reference" class="dim" hidden>'+(reverse?h(r.zh):english(r.en))+'</p>':'<div class="fields">'+wordArray.map((w,i)=>{
   const d=lookup(w)
   return '<label class="'+d.pos+'" style="width:'+Math.max(58,Math.min(210,w.length*11+18))+'px"><input class="'+d.pos+'" aria-label="第 '+(i+1)+' 个单词" autocorrect="off" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+h(track[i]||'')+'" enterkeyhint="next"><small>'+h(posNames[d.pos])+'</small><small></small></label>'
 }).join('')+'</div>')+'<div id="check" class="accent"></div></div><div class="row between">'+btn('resetQ','清空本题','','dim')+btn('revealQ','显示答案')+'</div></div>'+actions
 record(n)
 if(manual){$('#reverse').oninput=e=>put(qKey(),[e.target.value]);return}
 const fields=all('.fields input')
 const eq=(value,w)=>value.trim().replaceAll('’',"'")===w.replaceAll('’',"'")
 fields.forEach((el,i)=>{
  el.oninput=e=>{
    if(e.isComposing)return
    clearTimeout(autoTimer)
    put(qKey(),fields.map(f=>f.value))
    const ok=eq(el.value,wordArray[i])
    el.classList.toggle('bad',!ok&&el.value.length>=wordArray[i].length)
    if(ok&&fields[i+1])fields[i+1].focus()
    const complete=fields.every((f,j)=>eq(f.value,wordArray[j]))
    $('#check').textContent=complete?'✓ 全部正确':el.classList.contains('bad')?'检查拼写和大小写':''
    if(complete&&S.autoNext&&question<allRows.length-1)autoTimer=setTimeout(()=>stepQ(1),2000)
  }
  el.onkeydown=e=>{if(e.key==='ArrowLeft')fields[i-1]?.focus();if(e.key==='ArrowRight'||e.key==='Enter'||e.key===' '){e.preventDefault();fields[i+1]?.focus()}if(e.key==='Backspace'&&!el.value)fields[i-1]?.focus()}
 })
}
function stepQ(dir){
 let total=practiceGroup.rows.length
 question+=dir*(S.practice==='memory'?5:1)
 if(question<0)question=0
 if(question>=total)question=0
 S.page['g'+sub]=question;save();questionUI();main.scrollTop=0
}
function revealQ(el,restoring=false){
 showAnswer=!showAnswer;el.textContent=showAnswer?'隐藏答案':'显示答案'
 const w=qRow().en.match(token)||[]
 if($('#reference'))$('#reference').hidden=!showAnswer
 all('.fields input').forEach((f,i)=>{
  const d=lookup(w[i]);f.placeholder=showAnswer?w[i]:''
  const s=f.nextElementSibling
  s.textContent=showAnswer&&d.ipa?'/'+d.ipa+'/':posNames[d.pos]||''
  s.nextElementSibling.textContent=showAnswer?d.short:''
  s.parentNode.querySelectorAll('small').forEach(l=>{l.onclick=e=>{e.preventDefault();if(showAnswer)showWord(w[i])}})
 })
 if(!restoring&&showAnswer&&S.autoRead)say(qRow().en)
}
function essays(){
 main.innerHTML=section('作文库',pill(DATA.essays.length+' 篇'))+grid(DATA.essays.map((e,i)=>item('essay',i,e.level||icon('pencil'),e.title,(get('paper:'+i,'')?'草稿 · ':'')+(e.genre||e.task||'自由写作'))).join(''))
}
function essay(){
 const e=DATA.essays[sub],k='paper:'+sub,n=note('essay',e.title,e.task,sub)
 toolbar(e.title,star('essayStar',n))
 const count=()=>{const val=$('#paper').value;$('#wc').textContent=(val.match(token)||[]).length+' 词'}
 main.innerHTML='<div class="stack">'+(e.task?'<details class="panel" open><summary>'+h(e.task)+'</summary><p class="dim" style="margin:9px 0">'+h(e.outline.join(' · '))+'</p>'+e.phrases.map(p=>'<span class="pill">'+inlineEnglish(p)+'</span>').join(' ')+'</details>':'')+'<div class="duo stack"><div class="panel stack"><div class="row between"><b>我的作文</b>'+pill(e.min?e.min+' – '+e.max+' 词':'自由写作')+'</div><textarea class="paper" id="paper" placeholder="Start writing…">'+h(get(k,''))+'</textarea><div class="row between"><small id="wc"></small>'+btn('copy','复制作文','paper','accent')+'</div></div>'+(e.sample?'<details class="panel" open><summary>参考范文</summary><div class="text" style="white-space:pre-line">'+english(e.sample)+'</div>'+btn('speak','朗读',e.sample,'soft','volume-2')+'</details>':'')+'</div></div>'
 count();$('#paper').oninput=e=>{put(k,e.target.value);count()};record(n)
}
let langMode='words'
function languagesPage(){
 const code=S.lang,groups=DATA.langs[code],i=S.topics[code]||0,topic=groups[i]
 const favs=S.stars.filter(s=>s.kind==='lang'&&s.lang===code)
 const opts1=topic.sentences?{words:'单词',sentences:'会话',quiz:'练习',saved:'收藏'}:{words:'单词',quiz:'练习',saved:'收藏'}
 if(code==='ja')opts1.kana='五十音'
 if(!opts1[langMode])langMode='words'
 const rows=langMode==='saved'?favs.map(n=>[n.x,'',n.y]):langMode==='sentences'?topic.sentences:topic.words
 main.innerHTML='<div class="stack"><div class="row">'+select('langCode',Object.fromEntries(Object.keys(DATA.langs).map(c=>[c,languages[c]])),code,'学习语言')+select('topic',opts(groups,'title'),i,'场景')+ic('voices','volume-2','选择语音包')+'</div>'+tabs('langMode',opts1,langMode)+'<div id="langList"></div></div>'
 $('#langCode').onchange=e=>{S.lang=e.target.value;save();languagesPage()}
 $('#topic').onchange=e=>{S.topics[code]=+e.target.value;save();languagesPage()}
 if(langMode==='kana'){
  $('#langList').innerHTML=DATA.kana.map(g=>section(g.name)+g.rows.map(line=>'<div class="kana">'+line.map(r=>r?'<button class="soft"'+act('foreign',r[0])+'><b>'+h(r[0])+' '+h(r[1])+'</b><small>'+h(r[2])+'</small></button>':'<span></span>').join('')+'</div>').join('')).join('')
 }else if(langMode==='quiz')quiz()
 else $('#langList').innerHTML=grid(rows.map(([w,ipa,zh],j)=>'<div class="panel" style="padding:10px"><div class="row between">'+ic('foreign','volume-2','朗读',w)+star('foreignStar',note('lang',w,zh,'',code),JSON.stringify([w,zh]))+'</div><button class="grow" style="text-align:left;display:block;width:100%"'+act('foreign',w)+'><h2 lang="'+code+'" dir="auto">'+h(w)+'</h2><p class="accent">'+h(ipa)+'</p><p class="dim">'+h(zh)+'</p></button></div>').join(''),langMode==='words'?'tiles':'')
}
let quizAnswer=''
function quiz(){
 const list=DATA.langs[S.lang][S.topics[S.lang]||0].words
 const [term,kana,zh]=list[Math.floor(Math.random()*list.length)]
 quizAnswer=zh
 const options=[...new Set(list.map(x=>x[2]).filter(t=>t!==zh))].sort(()=>Math.random()-.5).slice(0,3).concat(zh).sort(()=>Math.random()-.5)
 $('#langList').innerHTML='<div class="panel stack"><div class="flash"><h2>'+h(term)+'</h2>'+btn('foreign',kana||'朗读',term,'accent','volume-2')+'</div>'+grid(options.map(t=>btn('answer',t,t)).join(''),'tiles')+'<div id="feedback"></div>'+btn('quiz','下一题','','primary')+'</div>'
}


let archiveType='all',archiveRows=[]
function archive(){
 const list=page==='saved'?S.stars:S.history, filtered=archiveRows=list.filter(n=>archiveType==='all'||n.kind===archiveType)
 const buttons={all:'全部',video:'视频',vocab:'单词',sentence:'句子',lang:'语种',essay:'作文',translate:'翻译'}
 main.innerHTML='<div class="stack">'+tabs('archive',buttons,archiveType)+'<div class="bar">'+pill(filtered.length+' 条')+(page==='history'&&filtered.length?btn('clearHistory','清空'+buttons[archiveType],'','danger'):'')+'</div>'+grid(filtered.map((n,i)=>'<div class="panel row" style="padding:9px">'+
 '<div role="button" class="grow"'+act('record',i)+'><small>'+h(buttons[n.kind])+' · '+h(n.time?new Date(n.time).toLocaleDateString():languages[n.lang])+'</small><b class="clamp '+(n.kind==='vocab'?lookup(n.x).pos:'')+'">'+(n.lang==='en'||n.kind==='sentence'||n.kind==='vocab'?inlineEnglish(n.x):h(n.x))+'</b><small class="clamp">'+(n.kind==='translate'&&n.v==='en'?inlineEnglish(n.y):h(n.y))+'</small></div>'+ic('delete','trash-2','移除',i)+'</div>').join(''))+'</div>'
}
function review(n){
 if(n.kind==='video')return openVideo(n.v)
 if(n.kind==='essay')return go('essay',n.v)
 if(n.kind==='vocab')return showWord(n.x)
 sheet(modes[n.kind][0],'<div class="stack"><div class="text">'+(n.lang==='en'?english(n.x):h(n.x))+'</div><p>'+(n.kind==='translate'&&n.v==='en'?english(n.y):h(n.y))+'</p>'+btn('listenRecord','朗读',n.id,'soft','volume-2')+'</div>')
}
let trNote=null
function talk(){
 const sample=DATA.videos[0].rows
 main.innerHTML='<div class="stack">'+section('跟读练习')+'<div class="panel stack"><small>在水果摊买水果</small>'+select('sample',opts(sample,'en'),0,'练习句')+'<div class="flash" id="repeatLine"></div>'+btn('guide','朗读示范','','primary','volume-2')+'</div><p class="dim">请先安装系统离线英语语音。跟着示范练习，不录音。</p></div>'
 $('#sample').onchange=()=>{const r=sample[$('#sample').selectedIndex];$('#repeatLine').innerHTML='<div class="annotated">'+english(r.en,true)+'</div><p>'+h(r.zh)+'</p>'}
 $('#sample').onchange()
}
let trInput='',from='auto',to='zh'
let translationId=0,showTranslation=null
function receiveSelection(text){
 trInput=text;from='auto';to=/[一-鿿]/.test(text)&&!/[ぁ-ヺ]/.test(text)?'en':'zh'
 go('translate');doTr(false)
}
function translated(id,value,ok){
 if(id!==translationId)return
 if(!ok&&!$('#translation'))return
 if(ok)showTranslation?.(value)
 else $('#translation').textContent=value
}
function renderTranslation(){
 if(!trNote||trNote.x!==trInput.trim()||trNote.v!==to||!$('#translation'))return
 const result=trNote.y,target=to
 $('#translation').innerHTML='<div class="panel stack"><div class="row">'+pill(languages[target])+'<span class="push"></span>'+ic('sayTr','volume-2','朗读译文')+star('trStar',trNote)+'</div><p class="text" dir="auto">'+(target==='en'?english(result,true):h(result))+'</p></div>'
}
function translate(){
 main.innerHTML='<div class="stack"><div class="row between">'+select('from',{auto:'自动识别',...languages},from,'原文')+ic('swap','arrow-right','互换语言')+select('to',languages,to,'目标语言')+'</div><textarea id="source" rows="5" placeholder="输入要翻译的内容">'+h(trInput)+'</textarea><div class="row">'+btn('localTr','离线查询','','soft grow')+'</div><div id="translation"></div><p class="dim">'+(native?'内置英文短句译中文。其他方向仅查询随附词句。':'查询内置词条和例句，支持中英文双向查词。')+'</p></div>'
 renderTranslation()
 $('#source').oninput=e=>{trInput=e.target.value;translationId++;trNote=null;$('#translation').textContent=''}
 $('#from').onchange=e=>{from=e.target.value;translationId++;trNote=null;$('#translation').textContent=''}
 $('#to').onchange=e=>{to=e.target.value;translationId++;trNote=null;$('#translation').textContent=''}
}
function doTr(ai){
 const text=trInput.trim();translationId++
 if(!text)return toast('请输入内容')
 const target=to,source=from==='auto'?(/[ぁ-ヺ]/.test(text)?'ja':/[一-鿿]/.test(text)?'zh':'en'):from
 const display=(result,lang)=>{
  if(!result||text!==trInput.trim()||target!==to)return
  trNote=note('translate',text,result,target,lang)
  record(trNote)
  renderTranslation()
 }
 const match=s=>s?.trim().toLowerCase()===text.toLowerCase()
 if(target==='zh'&&source==='en'&&lookup(text).full)return display(lookup(text).full,'en')
 if(target==='en'&&source==='zh'){
  const hits=Object.keys(DATA.lex).filter(k=>DATA.lex[k][1].split(/[，,、；;]/).some(match))
  if(hits.length)return display(hits.slice(0,8).join(', '),'zh')
 }
 for(const [code,topics] of entries({...DATA.langs,en:DATA.groups})){
  for(const topic of topics){
   for(const r of [...(topic.words||[]),...(topic.sentences||[]),...(topic.rows||[])]){
    const a=r.en||r[0],b=r.zh||r[2]
    if(target==='zh'&&(from==='auto'||source===code)&&match(a))return display(b,code)
    if(source==='zh'&&target===code&&match(b))return display(a,'zh')
   }
  }
 }
 if(native){
  showTranslation=r=>display(r,source)
  $('#translation').textContent='查询中…'
  native.translate(translationId,text,from,to)
 }else $('#translation').textContent='离线词库未收录这条翻译'
}
function captions(){
 sheet('跨应用实时字幕','<div class="stack"><p class="dim">Android 10 及以上。已内置离线识别，首次使用请允许悬浮窗、音频和系统共享。授权后自动切换。在精学中优先预译，切到其他应用时显示实时悬浮字幕。不录屏、不采集麦克风。</p><label class="row between">双语字幕<input class="toggle" type="checkbox" id="both" '+(S.bilingual?'checked':'')+'></label><p class="dim">本版支持英语识别和英译中，字幕可能有误。点悬浮窗 × 或通知即可停止。</p><div id="asrActions" class="stack"></div></div>')
 $('#both').onchange=e=>{S.bilingual=e.target.checked;save()}
 if(native)captionProgress(JSON.parse(native.voices('list','')))
}
function captionProgress(data){
 const box=$('#asrActions');if(!box)return
 const job=data.job
 if(native.activeCaptions())box.innerHTML=btn('stopCaptions','停止实时字幕','','danger')
 else if(data.asr)box.innerHTML=btn('startCaptions','授权并自动切换','','primary')
 else box.textContent='内置字幕资源不可用，请重新安装完整应用'
}
function settings(){
 const toggleList={wordMini:'悬停显示单词小卡与收藏',graph:'单词知识图谱',examples:'词卡例句',press:'长按查词',pickText:'应用内划词翻译',speakers:'多人翻译 · 显示说话人',expire:'悬浮字幕句末自动隐藏',pos:'按词性着色',ipa:'显示音标',gloss:'逐词释义',autoRead:'点词和显示答案时朗读',autoNext:'答对后 2 秒换题',us:'优先使用美式发音',private:'无痕浏览'}
 if(native)delete toggleList.wordMini;else delete toggleList.expire
 main.innerHTML='<div class="stack">'+section('皮肤')+'<div class="panel row between">'+entries(skins).map(([k,l])=>'<button class="skinButton '+(S.skin===k?'soft':'')+'"'+act('skin',k)+'><img class="skin" src="logo-'+k+'.svg">'+l+'</button>').join('')+'</div><div class="panel stack">'+entries(toggleList).map(([k,l])=>'<label class="row between">'+l+'<input class="toggle" type="checkbox" data-pref="'+k+'" '+(S[k]?'checked':'')+'></label>').join('')+'<div class="row between">句末停留时间'+select('hold',Object.fromEntries(Array.from({length:16},(_,i)=>[i,i+' 秒'])),S.hold,'句末停留时间')+'</div><div class="row between">每日单词目标'+select('goal',{5:'5 词',10:'10 词',20:'20 词',30:'30 词',50:'50 词',100:'100 词'},S.goal,'目标')+'</div></div>'+(native?btn('selectionHelp','在其他应用划词翻译','','soft','languages'):'')+btn('go','管理历史','history','soft','history')+'<p class="dim">学习记录保存在本机。无痕浏览会暂停新增历史和视频进度，练习草稿、收藏和每日计数仍保留。</p><p class="dim">VocaSail 词帆 · 离线版 1.3.2　离线内容来自 VocaSail 课程、ECDICT、IPA Dictionary、Unicode CLDR 及 Lucide。</p></div>'
 all('[data-pref]').forEach(el=>el.onchange=()=>{S[el.dataset.pref]=el.checked;save();document.body.classList.toggle('noColor',!S.pos);native?.wordColors(S.pos);native?.cardOptions?.(S.graph,S.examples,S.press);native?.videoHold?.(S.expire?S.hold:-1)})

 if(!native)$('#hold').parentElement.hidden=true
 $('#hold').onchange=e=>{S.hold=+e.target.value;save();native?.videoHold?.(S.expire?S.hold:-1)}
 $('#goal').onchange=e=>{S.goal=+e.target.value;save()}
}
function safeTitle(s){try{return decodeURIComponent(s)}catch{return s}}
function handle(a,v,el){
 switch(a){
 case 'captions':captions();break
 case 'selectionHelp':sheet('划词翻译','<p>在应用中选中文字，点「划词翻译」。在浏览器、阅读器等应用长按选中文字，点「⋮」再选「VocaSail 划词翻译」或「翻译」。也可以通过「分享」将文字发给 VocaSail。只读取你选中的文字，不在后台监控剪贴板。</p>');break
 case 'startCaptions':native?.startCaptions(!!S.bilingual,S.expire?S.hold:-1,S.speakers);break
 case 'stopCaptions':native?.stopCaptions();closeSheet();break
 case 'menu':return sheet('导航',menuItems(true))
 case 'close':return closeSheet()
 case 'back':return backPage()
 case 'sidebar':
  S.sidebarClosed=!S.sidebarClosed;save();syncSidebar()
  requestAnimationFrame(()=>{
   if($('.spread'))bookSpread()
   if($('video'))alignCue(false)
  })
  break
 case 'studyTab':studyTab(+v);break
 case 'accentRead':say(selected.x,v==='us'?'en-US':'en-GB');break
 case 'nav':case 'go':
  closeSheet()
  if(v==='favorites'){archiveType='vocab';go('saved');break}
  if(a==='nav'||page==='more')restoreModule(v);else go(v)
  break
 case 'skin':S.skin=v;native?.icon(v);save();draw();break
 case 'search':$('#filter').hidden=!$('#filter').hidden;if($('#filter').hidden){resetSearch();$('#search').value=searchTerm='';listVideos()}else $('#search').focus();break
 case 'platformSearch':$('#search').blur();listVideos();break
 case 'openVideo':openVideo(v);break
 case 'import':if(native)native.pick(false);else chooseLocal(false);break
 case 'videoStar':toggle(videoNote(currentVideo),el);break
 case 'wordStar':toggle(selected,el);break
 case 'videoMenu':videoMenu();break
 case 'removeVideo':sheet('仅移除本机记录，保留原文件',btn('confirmRemove','确认移除','','danger'));break
 case 'confirmRemove':{
  const id=sub
  S.local=S.local.filter(r=>r.id!==id)
  S.history=S.history.filter(r=>!(r.kind==='video'&&r.v===id));S.stars=S.stars.filter(r=>!(r.kind==='video'&&r.v===id))
  stopAhead();finishCueQueue();native?.remove(id);if(localFiles.has(id)){URL.revokeObjectURL(localFiles.get(id));localFiles.delete(id)}localStorage.removeItem('sub:'+id);localStorage.removeItem('asr:'+id)
  previous=[];go('video',null,false);delete S.progress[id];save();break
 }
 case 'subtitle':closeSheet();$('video').pause();native?native.pick(true):chooseLocal(true);break
 case 'cue':jump(v);break
 case 'skip':jump(idx+Number(v));break
 case 'replay':jump(idx);break
 case 'loop':S.repeat=!S.repeat;save();el.classList.toggle('soft',S.repeat);break
 case 'speed':sheet('播放速度',grid([0.5,0.75,1,1.25,1.5,2].map(s=>btn('rate',s+'×',s,s===S.speed?'primary':'soft')).join(''),'tiles'));break
 case 'rate':S.speed=Number(v);save();$('video').playbackRate=S.speed;$('[data-a=speed]').textContent=v+'×';closeSheet();break
 case 'full':fullMode(!full);break
 case 'cueStar':toggle(cueNote(+v),el);break
 case 'addGroup':if(!rows.length||!rows.some(r=>/[a-z]/i.test(r.en)))return toast('请先添加英文字幕');go('sentence',sub);break
 case 'word':if($('video'))$('video').pause();clearTimeout(autoTimer);showWord(v);break
 case 'speak':say(v);break
 case 'book':wordQuery='';go('vocab',v==='star'?v:+v);break
 case 'wordMode':S.wordMode=wordMode=v;save();book();break
 case 'wordSearch':{
  const input=$('#wordSearch');input.hidden=!input.hidden;if(input.hidden){wordQuery='';book()}else input.focus();break
 }
 case 'wordStep':stepWord(+v);break
 case 'listStar':toggle(wordNote(v),el);el.closest('.leafRow')?.classList.toggle('marked',saved(wordNote(v)));break
 case 'reveal':S.revealed=revealed=!revealed;save();wordUI();break
 case 'group':go('sentence',+v);break
 case 'practice':S.practice=v;save();exercise();break
 case 'qStep':stepQ(+v);break
 case 'qStar':toggle(note('sentence',qRow().en,qRow().zh),el);break
 case 'memoryStar':{const r=practiceGroup.rows[+v];toggle(note('sentence',r.en,r.zh),el);break}
 case 'resetQ':localStorage.removeItem(qKey());questionUI();break
 case 'revealQ':revealQ(el);break
 case 'essay':go('essay',+v);break
 case 'essayStar':{const e=DATA.essays[sub];toggle(note('essay',e.title,e.task,sub),el);break}
 case 'copy':navigator.clipboard.writeText($('#'+v).value).then(()=>toast('已复制')).catch(()=>toast('请长按选中文字复制'));break
 case 'langMode':langMode=v;languagesPage();break
 case 'voices':showVoicePicker(S.lang);break
 case 'foreign':say(v,S.lang);break
 case 'foreignStar':{const [x,y]=JSON.parse(v);toggle(note('lang',x,y,'',S.lang),el);if(langMode==='saved')languagesPage();break}
 case 'quiz':quiz();break
 case 'answer':$('#feedback').textContent=v===quizAnswer?'✓ 正确':'答案 · '+quizAnswer;break
 case 'archive':archiveType=v;archive();break
 case 'record':review(archiveRows[+v]);break
 case 'listenRecord':{const n=archiveRows.find(r=>r.id===v);if(n)say(n.x,n.lang);break}
 case 'delete':{const k=page==='saved'?'stars':'history';S[k]=S[k].filter(n=>n.id!==archiveRows[+v].id);save();archive();break}
 case 'clearHistory':sheet('确认清空选中的历史记录？',btn('clearYes','清空','','danger'));break
 case 'clearYes':S.history=S.history.filter(n=>!archiveRows.includes(n));save();archive();closeSheet();break
 case 'guide':say($('#sample').selectedOptions[0].textContent);break
 case 'swap':if(from==='auto')from=trNote?.lang||'en';[from,to]=[to,from];if(trNote)trInput=trNote.y;translate();break
 case 'localTr':doTr(false);break
 
 case 'trStar':toggle(trNote,el);break
 case 'sayTr':say(trNote.y,trNote.v);break
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]')
 if(el)handle(el.dataset.a,el.dataset.v,el)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')backPage()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
let endedSince=0,shownCaption,lastCaption
function refreshCaption(){
 if(!full)return
 const m=$('video'),r=rows[idx]
 if(!m)return
 if(!r){sendCaption('');return}
 if(shownCaption!==r||(m.currentTime<r.end&&!m.ended)){endedSince=0;shownCaption=r}
 else if(!endedSince)endedSince=Date.now()
 const expired=m.currentTime<r.start||S.expire&&(m.currentTime>=r.end+S.hold||endedSince>0&&Date.now()-endedSince>=1000*S.hold)
 $('#phrase').classList.toggle('expired',expired)
 sendCaption(expired?'':[r.en,r.zh].filter(Boolean).join('\n'))
}
function sendCaption(text){
 const sheet=!$('#veil').hidden, key=(sheet?'1':'0')+text
 if(lastCaption!==key){lastCaption=key;native?.caption?.(text,sheet)}
}
setInterval(refreshCaption,100)
window.addEventListener('pagehide',suspend)
native?.icon(S.skin)
enableTouch()
if(!native)installDesktop()
draw()
native?.ready()

