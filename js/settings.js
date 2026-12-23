/* Settings: tab title and icon, volume */
// ---------- settings ----------
const DEFAULT_SETTINGS={title:document.title,icon:'',volume:100};
let settings={...DEFAULT_SETTINGS};
try{ const saved=JSON.parse(localStorage.getItem('prismSettings')); if(saved) for(const k of Object.keys(DEFAULT_SETTINGS)) if(k in saved) settings[k]=saved[k]; }catch(e){}
function saveSettings(){ try{ localStorage.setItem('prismSettings',JSON.stringify(settings)); }catch(e){} }
const setVol=document.getElementById('setVol');
const setTitle=document.getElementById('setTitle'), setFile=document.getElementById('setFile'), iconPreview=document.getElementById('setIconPreview');
function applyTab(){
  document.title=settings.title||DEFAULT_SETTINGS.title;
  let link=document.querySelector('link[rel="icon"]');
  if(!link){ link=document.createElement('link'); link.rel='icon'; document.head.appendChild(link); }
  if(settings.icon){ link.href=settings.icon; iconPreview.src=settings.icon; iconPreview.hidden=false; }
  else { link.removeAttribute('href'); iconPreview.hidden=true; }
  setTitle.value=settings.title;
}
// volume: when music is added, set audio.volume = window.siteVolume (and call applyVolume after creating it)
function applyVolume(){
  const v=Math.max(0,Math.min(100,Number(settings.volume)));
  window.siteVolume=v/100; window.siteMuted=v===0;
  document.querySelectorAll('audio,video').forEach(m=>{ m.volume=window.siteVolume; m.muted=window.siteMuted; });
  setVol.value=v; setVol.style.setProperty('--fill',v+'%');
  document.getElementById('setVolLabel').textContent=v===0?'Muted':v+'%';
}
setVol.addEventListener('input',()=>{ settings.volume=Number(setVol.value); applyVolume(); saveSettings(); });
setTitle.addEventListener('input',()=>{ settings.title=setTitle.value; applyTab(); saveSettings(); });

document.getElementById('setUploadBtn').addEventListener('click',()=>setFile.click());
document.getElementById('setIconRemove').addEventListener('click',()=>{ settings.icon=''; applyTab(); saveSettings(); });
setFile.addEventListener('change',()=>{
  const file=setFile.files[0]; if(!file) return;
  const url=URL.createObjectURL(file), img=new Image();
  img.onload=()=>{
    const c=document.createElement('canvas'); c.width=c.height=64;
    const iw=img.naturalWidth||64, ih=img.naturalHeight||64, sq=Math.min(iw,ih);
    c.getContext('2d').drawImage(img,(iw-sq)/2,(ih-sq)/2,sq,sq,0,0,64,64);
    settings.icon=c.toDataURL('image/png');
    URL.revokeObjectURL(url); applyTab(); saveSettings();
  };
  img.src=url; setFile.value='';
});
document.getElementById('setReset').addEventListener('click',()=>{ settings={...DEFAULT_SETTINGS}; applyTab(); applyVolume(); saveSettings(); });
applyTab(); applyVolume();
