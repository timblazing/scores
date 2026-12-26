/* The sky. 4px cells, 8x8 Bayer threshold, a little value noise. */
(()=>{const M=(()=>{const m=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++){let r=0;for(let b=1;b<8;b*=2){const X=(x/b|0)%2,Y=(y/b|0)%2;r=r*4+2*((X+Y)%2)+Y}m.push((r+.5)/64)}return m})(),B=(x,y)=>M[(y&7)*8+(x&7)];
const H=(x,y,s)=>{const v=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return v-Math.floor(v)};
const N=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(H(i,j,s)*(1-u)+H(i+1,j,s)*u)*(1-v)+(H(i,j+1,s)*(1-u)+H(i+1,j+1,s)*u)*v};
const F=(x,y,s)=>N(x,y,s)*.62+N(x*2.1,y*2.1,s+3)*.38;
const paint=(cv,c,fn)=>{const w=cv.clientWidth,h=cv.clientHeight,d=2,x=cv.getContext('2d');cv.width=w*d;cv.height=h*d;x.scale(d,d);const W=Math.ceil(w/c),K=Math.ceil(h/c);for(let j=0;j<K;j++)for(let i=0;i<W;i++){const r=fn(i/W,j/K,i,j);if(r&&r[0]>B(i,j)){x.fillStyle=r[1];x.fillRect(i*c,j*c,c,c)}}};
/* data-c colours left to right, data-s where each one ends (0-1), data-r "solid,end" in px */
const sky=(cv,t=1.2)=>{const c=cv.dataset.c.split(','),s=(cv.dataset.s||'').split(',').filter(Boolean).map(Number),[a,e]=cv.dataset.r.split(',').map(Number);paint(cv,4,(u,v,i,j)=>{const k=(j*4-a)/(e-a);if(k>=1)return null;const n=F(i*.03+t*.5,t*.35+j*.02,3),p=u+(B(i+3,j+5)-.5)*.1-(F(j*.06+t,4,5)-.5)*.07,q=s.findIndex(x=>p<x);return[k<=0?2:1-k/(.42+.58*Math.min(1,n*1.35)),c[q<0?c.length-1:q]]})};
const go=()=>{document.querySelectorAll('canvas[data-r]').forEach(c=>sky(c))};
window.drawSky=go;document.readyState==='loading'?addEventListener('DOMContentLoaded',go):go();setTimeout(go,300)})();
