'use strict'
const viewMemory={},lastLesson={},indexScroll={},tablet=matchMedia('(min-width: 760px) and (min-height: 511px)')
function stashModule(){
 const key=page
 const info={sub,top:main.scrollTop,archiveType,question,answer:showAnswer,wordQuery,wordPage,wordMode,level,langMode}
 const paper=$('#paper')
 if(paper)info.paper=paper.scrollTop
 if(sub===null)indexScroll[key]=main.scrollTop
 info.libraryTop=indexScroll[key]||0
 if(key==='video')info.libraryTab=libraryTab
 if(key==='essay'&&paper)info.expanded=all('main details').map(d=>d.open)

 if(!S.private)put('view:'+key,info)
 if(key==='talk'){info.sample=$('#sample')?.value;info.input=$('#chatInput')?.value}
 if(key==='vocab'&&$('#spell'))info.spell=$('#spell').value
 viewMemory[key]=info
}
function restoreModule(key){
 if(key===page)return
 const state=viewMemory[key]||(!S.private&&get('view:'+key,null))
 const k=state?.sub??null
 let id=k
 if(k!==null){
  if(key==='video'&&!findVideo(k)||key==='vocab'&&k!=='star'&&!DATA.decks[k]||key==='essay'&&!DATA.essays[k]||key==='sentence'&&!DATA.groups[k]&&!findVideo(k))id=null
 }
 const filter=state?.archiveType||'all'
 if(key==='vocab'){wordQuery=state?.wordQuery||'';wordMode=state?.wordMode||S.wordMode||'recall'}
 if(key==='sentence')level=state?.level||''
 if(key==='lang')langMode=state?.langMode||'words'
 previous=page==='more'?[['more',null,main.scrollTop]]:[]
 indexScroll[key]=state?.libraryTop||0
 if(key==='video'&&state?.libraryTab)libraryTab=state.libraryTab
 if(id!==null)previous.push([key,null,indexScroll[key]])
 go(key,id,false)
 if(key==='history'||key==='saved'){archiveType=filter;archive()}
 if(!state)return
 if(key==='vocab'&&wordQuery&&wordList.length){wordPage=Math.min(state.wordPage,wordList.length-1);wordUI()}
 if(key==='sentence'&&state.answer&&state.question===question&&$('#task [data-a=revealQ]'))revealQ($('#task [data-a=revealQ]'),true)
 if(key==='talk'&&$('#sample')){$('#sample').value=state.sample||0;if($('#chatInput'))$('#chatInput').value=state.input||''}
 if(key==='essay'&&state.expanded)all('main details').forEach((d,i)=>d.open=state.expanded[i]??true)
 if(key==='vocab'&&$('#spell')&&state.spell)$('#spell').value=state.spell
 main.scrollTop=state.top||0
 if($('#paper'))$('#paper').scrollTop=state.paper||0
}
function moduleTabs(){
 const titles={video:['视频库','视频精学'],vocab:['词库','单词学习'],sentence:['句子库','句子练习'],essay:['作文库','作文练习']}
 if(sub!==null&&titles[page]){
  lastLesson[page]=sub
  if(!S.private)put('last:'+page,sub)
 }
 if(!titles[page])return
 const head=document.createElement('div')
 head.className='moduleTabs'
 head.innerHTML=titles[page].map((name,i)=>btn('studyTab',name,i,(sub!==null)===!!i?'chosen':'')).join('')
 header.prepend(head)
}
function studyTab(i){
 if(!i){
  if(sub===null)return
  if(previous[previous.length-1]?.[0]===page&&previous[previous.length-1][1]===null)previous.pop()
  go(page,null,false);main.scrollTop=indexScroll[page]||0;return
 }
 if(sub!==null)return
 let id=lastLesson[page]??(!S.private?get('last:'+page,null):null)
 if(page==='video'){
  const recent=!S.private&&S.history.find(n=>n.kind==='video'&&findVideo(n.v))
  id=recent?.v??id
  return openVideo(findVideo(id)?.id||'lesson1')
 }
 go(page,id??0)
}
function bookSpread(){
 const target=$('#words'),area=target.clientWidth
 const pages=area>=600?2:1
 const per=Math.max(3,Math.min(12,Math.floor((main.clientHeight-160)/(S.ipa?69:58))))
 wordCount=per*pages
 const max=Math.ceil(wordList.length/wordCount),no=Math.min(max,Math.floor(wordPage/wordCount)+1)
 const leaf=i=>'<section class="leaf">'+wordList.slice(wordPage+i*per,wordPage+(i+1)*per).map((w,n)=>{
  const d=lookup(w),note=wordNote(w)
  return '<div class="leafRow '+(saved(note)?'marked':'')+'"><small>'+(wordPage+i*per+n+1)+'</small><span><button class="headword '+d.pos+'"'+act('word',w)+'>'+h(w)+'</button>'+
   (S.ipa&&d.ipa?'<button class="phonetic"'+act('speak',w)+' aria-label="朗读 '+h(w)+'">/'+h(d.ipa)+'/</button>':'')+'</span>'+
   '<button class="bookMeaning"'+act('word',w)+'><span class="'+d.pos+'">'+h(posNames[d.pos])+'</span>'+(revealed?'<span>'+h(d.full.replace(/\n/g,' · '))+'</span>':'')+'</button>'+star('listStar',note,w)+'</div>'
 }).join('')+'</section>'
 target.innerHTML='<div class="row between"><small>'+wordList.length+' 词</small>'+btn('reveal',revealed?'隐藏释义':'查看释义','','accent')+'</div><div class="spread">'+leaf(0)+(pages>1?leaf(1):'')+'</div>'+
 '<div class="row between">'+ic('wordStep','arrow-left','上一页',-1)+'<label>第 <input id="leafNo" aria-label="页码" type="number" min="1" max="'+max+'" value="'+no+'"> / '+max+' 页</label>'+ic('wordStep','arrow-right','下一页',1)+'</div>'
 $('#leafNo').onchange=e=>{wordPage=(Math.max(1,Math.min(max,Math.round(+e.target.value)||1))-1)*wordCount;if(!wordQuery)S.page['book'+sub]=wordPage;save();bookSpread()}
}
function wordExtras(key,info={}){
 const el=$('#wordExtras')
 if(!el||selected?.x!==key)return
 const d=lookup(key),forms=Object.entries(info.forms||{}).map(([label,s])=>label+' '+s)
 const related=(a=[])=>a.map(englishWord=>english(englishWord)).join(' · ')
 const line=(name,html)=>html?'<div class="detailLine"><b>'+name+'</b>'+html+'</div>':''
 const senses=info.meanings?.map(m=>m.slice(0,2).join(' ')).join('；')||d.full
 const pairs=info.phrases||[],ex=info.examples||[]
 const links=info.synonyms||[],opp=info.antonyms||[],family=info.derived||[]
 const branch=(name,text,c)=>text?'<section class="'+c+'"><b>'+name+'</b><span>'+h(text)+'</span></section>':''
 const left=branch('词性',posNames[d.pos],'adj')+branch('词形',forms.slice(0,3).join(' · ')||d.lemma,'noun')+branch('近义',links.slice(0,3).join(' · '),'other')
 const right=branch('搭配',pairs.slice(0,2).map(p=>p[0]+' '+p[1]).join(' · '),'adv')+branch('释义',senses,'verb')+branch('派生 / 反义',[...family,...opp].slice(0,3).join(' · '),'pron')
 const graph=S.graph?'<div class="mind"><div>'+left+'</div><strong>'+h(key)+'</strong><div>'+right+'</div></div>':''
 const audio=['us','uk'].filter(k=>info[k]).map(k=>btn('accentRead',(k==='us'?'美 ':'英 ')+'/'+info[k]+'/',k,'soft','volume-2')).join('')
 el.innerHTML='<div class="soundLine">'+audio+'</div>'+graph+
 line('常用义',h(senses!==d.full?senses:''))+line('标签',h([...(info.tags||[]),info.rank].filter(Boolean).join(' · ')))+
 line('英英释义',(info.english||[]).map(x=>'<p>'+h(x[0])+' '+english(x[1])+'</p>').join(''))+
 line('词形',h(forms.join(' · ')))+line('词根与用法',h([info.roots,info.usage].filter(Boolean).join(' · ')))+
 line('近义词',related(links))+line('反义词',related(opp))+line('派生词',related(family))+
 (S.examples?line('例句',ex.map(e=>'<p>'+english(e[0])+'<br>'+h(e[1])+'</p>').join('')):'')+
 line('搭配',pairs.map(p=>'<p>'+btn('speak',p[0],p[0],'accent')+' '+h(p[1])+'</p>').join(''))
}
function enableTouch(){
 let touch,hold,block=0
 const cancel=()=>{clearTimeout(hold);touch=null}
 document.addEventListener('touchstart',e=>{
  cancel()
  if(e.touches.length!==1||!$('#veil').hidden)return
  const el=e.target,point=e.touches[0]
  if(el.closest('nav,header,.tabs,textarea,select,video,.tools'))return
  const tag=el.closest('[data-a=word],[data-term],[data-a=speak],.fields label,.fields input')
  const field=el.closest('.fields input')
  if(!field&&el.closest('input'))return
  touch={x:point.clientX,y:point.clientY,page,sub}
  const word=field?(showAnswer?field.placeholder:field.value):tag?.dataset.term||tag?.dataset.v
  if(tag&&S.press&&word&&/^[A-Za-z]+(?:['’-][a-z]+)*$/i.test(word)){
   hold=setTimeout(()=>{if(!touch)return;cancel();block=Date.now()+520;handle('word',word)},330)
  }
 },{passive:true})
 document.addEventListener('touchmove',e=>{
  if(!touch)return
  const p=e.touches[0]
  if(e.touches.length!==1||Math.abs(touch.y-p.clientY)>36)return cancel()
  if(Math.abs(touch.x-p.clientX)>10)clearTimeout(hold)
 },{passive:true})
 document.addEventListener('touchcancel',cancel)
 document.addEventListener('touchend',e=>{
  const start=touch;cancel()
  if(!start||start.page!==page||start.sub!==sub||sub===null)return
  const dx=start.x-e.changedTouches[0].clientX
  if(Math.abs(dx)<60||getSelection()?.toString().trim())return
  const dir=Math.sign(dx)
  if(page==='vocab'&&wordList.length)stepWord(dir)
  else if(page==='sentence')stepQ(dir)
  else if(page==='essay')go(page,Math.max(0,Math.min(DATA.essays.length-1,sub+dir)),false)
  else if(page==='video')jump(idx+dir)
  else return
  block=Date.now()+330
 },{passive:true})
 document.addEventListener('click',e=>{if(Date.now()<block){e.preventDefault();e.stopImmediatePropagation()}},true)
 const pick=document.createElement('button')
 pick.id='pickText';pick.textContent='划词翻译';pick.hidden=true;document.body.append(pick)
 let selectedText=''
 document.addEventListener('selectionchange',()=>{
  const sel=getSelection(),field=document.activeElement
  selectedText=field?.matches('input,textarea')?field.value.slice(field.selectionStart,field.selectionEnd).trim():sel.toString().trim()
  pick.hidden=!S.pickText||!selectedText||selectedText.length>4500||field?.type==='password'
 })
 pick.onpointerdown=e=>{e.preventDefault();const s=selectedText;pick.hidden=true;getSelection().removeAllRanges();if(s){if(native)native.selectedText(s);else receiveSelection(s)}}
}

let aheadToken=0,readingAhead=false,readyTimer,playWhenReady,translatedLines=new Map(),aheadSaved=0
function saveAhead(){
 if(readingAhead&&!S.private&&aheadTime>0&&put('sub:'+sub,rows)){
  put('asr:'+sub,aheadTime);aheadSaved=aheadTime
 }
}
function stopAhead(){
 saveAhead()
 if(readingAhead)native?.prepareVideo?.('',0,0,false)
 aheadToken++;readingAhead=false;clearTimeout(readyTimer);playWhenReady=null
}
function beginAhead(){
 const v=currentVideo
 if(!v.local||!native?.prepareVideo)return
 const checkpoint=S.private?0:get('asr:'+v.id,0)
 if(rows.length&&(!checkpoint||checkpoint<0))return
 const token=++aheadToken
 readingAhead=native.prepareVideo(v.url||v.id,token,rows.length?checkpoint:0,!!S.speakers)
 if(readingAhead){
  aheadSaved=aheadTime=rows.length?checkpoint:0
  if(!rows.length)$('.cues').innerHTML='<div class="panel center">正在提前识别语音…</div>'
  aheadStatus()
 }else if(!rows.length)$('.cues .stack')?.insertAdjacentHTML('beforeend','<p>当前视频无法预读，请导入字幕。</p>')
}
function aheadStatus(){
 const box=$('#aheadStatus')
 if(!box)return
 box.textContent=[readingAhead?'预识别 '+clock(aheadTime):'',cueJob?'预译 '+(rows.length-cueJob.remaining.size-1)+' / '+rows.length:''].filter(Boolean).join(' · ')
 if(playWhenReady&&rows[Math.max(0,idx)]?.zh)playWhenReady()
}
let aheadTime=0
// Suppress only immediate, complete repeated ASR sentences too long for the clip.
// Do not touch short deliberate repetitions, separate turns or imported subtitles.
function cleanDecodedLine(text,seconds){
 const line=text.trim().replace(/\s+/g,' ')
 const doubled=/^(.+?[.!?])(?:\s+\1)+$/i.exec(line)
 if(!doubled||seconds<=0)return line
 const count=(doubled[1].match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[]).length
 return count>=5&&line.split(' ').length>seconds*3.3?doubled[1]:line
}
function videoSegment(token,start,end,text,who=-1){
 if(token!==aheadToken||!readingAhead||!$('video'))return
 aheadTime=end
 if(text){
  if(rows.length>=3000){videoPrepared(token,false);return}
  text=cleanDecodedLine(text,end-start).replace(/([a-zA-Z])(\d)/g,"$1 $2").replace(/(\d)([a-zA-Z]{3,})/g,"$1 $2")
  const i=rows.length
  rows.push({start,end,en:text,zh:translatedLines.get(text)||'',sp:who>0?String.fromCharCode(64+who):'',groupVersion:who>=0?2:0})
  if(!i)$('.cues').innerHTML=''
  $('.cues').insertAdjacentHTML('beforeend',cueHTML(rows[i],i,false))
  sync(true)
  if(!rows[i].zh){
   if(cueJob)cueJob.remaining.add(i)
   else startCueQueue()
  }
 }
 if(!aheadSaved||end-aheadSaved>15)saveAhead()
 aheadStatus()
}
function videoPrepared(token,ok){
 if(token!==aheadToken||!readingAhead)return
 saveAhead();readingAhead=false
 if(!ok)native?.prepareVideo?.('',0,0,false)
 if(!S.private&&ok&&rows.length&&put('sub:'+sub,rows))put('asr:'+sub,-1)
 if(!rows.length)renderCues()
 if(!ok||!rows.length)toast(!ok?'预识别中断，可导入字幕':'未识别到语音，可导入字幕')
 if(!cueJob)playWhenReady?.()
 aheadStatus()
}
