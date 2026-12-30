'use strict'
const localFiles=new Map()
function chooseLocal(subtitle,id){
 const picker=document.createElement('input')
 picker.type='file'; picker.accept=subtitle?'.vtt,.srt':'video/mp4,video/webm'
 picker.onchange=async()=>{
   const file=picker.files[0]
   if(!file)return
   if(subtitle){
     if(file.size>2097152)return toast('字幕文件需小于 2 MB')
     return subtitleFile(await file.text())
   }
   const key='file-'+file.name+'-'+file.size+'-'+file.lastModified
   if(id&&id!==key)return toast('请重新选取同一文件，或通过视频库导入新文件')
   if(!localFiles.has(key))localFiles.set(key,URL.createObjectURL(file))
   videoFile(key,file.name)
 }
 picker.click()
}
function installDesktop(){
 window.speechSynthesis?.getVoices()
 const tip=document.createElement('div')
 tip.id='wordTip';tip.hidden=true
 let timer,target
 const clear=()=>{clearTimeout(timer);tip.hidden=true;target=null}
 const delay=()=>{clearTimeout(timer);timer=setTimeout(clear,260)}
 tip.onpointerenter=()=>clearTimeout(timer)
 tip.onpointerleave=delay
 document.addEventListener('pointerover',e=>{
   if(e.pointerType==='touch'||!S.wordMini||tip.contains(e.target))return
   const el=e.target.closest('[data-a="word"],[data-term]')
   if(!el||el===target)return
   clear()
   const w=el.dataset.v||el.dataset.term
   if(!w)return
   target=el
   timer=setTimeout(()=>{
     if(!el.matches(':hover')||!el.isConnected)return
     const d=lookup(w),card=wordNote(w)
     tip.innerHTML='<button aria-label="收藏单词"></button><strong>'+h(w)+'</strong><small>'+h(d.ipa?'/'+d.ipa+'/':'')+'</small><div>'+h(posNames[d.pos]||'')+'　'+h(d.short||d.full||'暂无释义')+'</div>'
     const star=tip.firstElementChild
     function mark(){star.textContent=saved(card)?'★ 已收藏':'☆ 收藏'}
     mark()
     star.onclick=ev=>{ev.stopPropagation();toggle(card);mark()}
     document.body.append(tip);tip.hidden=false
     const r=el.getBoundingClientRect(),b=tip.getBoundingClientRect()
     tip.style.top=(r.top>b.height+8?r.top-b.height-3:r.bottom+3)+'px'
     tip.style.left=Math.max(5,Math.min(innerWidth-b.width-5,r.left-8))+'px'
   },200)
 })
 document.addEventListener('pointerout',e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget))delay()})
 document.addEventListener('scroll',clear,true)
 window.addEventListener('blur',clear)
 document.addEventListener('pointerdown',e=>{if(!tip.contains(e.target))clear()},true)
 document.addEventListener('keydown',e=>{
   if(!$('#veil').hidden||e.target.closest('input,textarea,select')||!['ArrowLeft','ArrowRight'].includes(e.key))return
   const direction=e.key==='ArrowLeft'?-1:1
   const b=$('[data-a="wordStep"][data-v="'+direction+'"]')||$('[data-a="skip"][data-v="'+direction+'"]')
   if(b&&!b.disabled){e.preventDefault();b.click()}
 })
}
