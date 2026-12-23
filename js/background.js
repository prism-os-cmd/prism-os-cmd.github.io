const canvas = document.getElementById('waves');
const ctx = canvas.getContext('2d');
const bgGradient = document.getElementById('bgGradient');
const SCALE = 0.5;
let waveRGB = '0,91,255';
let revealStart = null;
const REVEAL_MS = 2500;
function getRise(t){ if(revealStart===null) return 0; const p=Math.min((t-revealStart)/REVEAL_MS,1); return (1-Math.cos(Math.PI*p))/2; }
function revealBackground(){ if(revealStart!==null) return; revealStart=performance.now(); bgGradient.classList.add('show'); }
function resizeCanvas(){ canvas.width=Math.round((innerWidth+48)*SCALE); canvas.height=Math.round((innerHeight+48)*SCALE); }
resizeCanvas(); addEventListener('resize', resizeCanvas);
function drawWave(time){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const rise=getRise(time); if(rise===0) return;
  const amp=25*SCALE, freq=0.006/SCALE, speed=0.0012;
  const restY=canvas.height*0.7;
  const baseY=restY+(1-rise)*(canvas.height-restY+amp+40);
  ctx.beginPath(); ctx.moveTo(0,canvas.height);
  for(let x=0;x<=canvas.width;x+=2) ctx.lineTo(x, baseY-Math.sin(x*freq+time*speed)*amp);
  ctx.lineTo(canvas.width,canvas.height); ctx.closePath();
  const g=ctx.createLinearGradient(0,baseY-amp,0,canvas.height);
  g.addColorStop(0,`rgba(${waveRGB},0)`); g.addColorStop(0.5,`rgba(${waveRGB},0.6)`); g.addColorStop(1,`rgba(${waveRGB},1)`);
  ctx.fillStyle=g; ctx.fill();
}
(function animate(t){ drawWave(t); requestAnimationFrame(animate); })(0);
