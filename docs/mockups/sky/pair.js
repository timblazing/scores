/* Team colours for the sky and the win-chance chart. Reference implementation: port this, don't re-derive it.
   Every colour returned carries white text at 4.5:1 and stands off the ground; the two sides aim for FAR apart (OKLab distance) and never fall under .14. */
const PAIR=(()=>{
const FAR=.15,TOP=.18,LOW=.07;
const lin=c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4,gam=c=>Math.round(255*Math.min(1,Math.max(0,c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055)));
const rgb=h=>{const n=parseInt(h.replace('#',''),16);return[n>>16&255,n>>8&255,n&255].map(lin)};
const lum=r=>.2126*r[0]+.7152*r[1]+.0722*r[2];
const lab=([r,g,b])=>{const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const unlab=([L,a,b])=>{const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]};
const hex=r=>'#'+r.map(c=>gam(c).toString(16).padStart(2,'0')).join('');
const ok=r=>r.every(c=>c>-.002&&c<1.002);
/* same hue, moved to lightness L, chroma cut only as far as sRGB needs */
const at=(o,L)=>{let k=1;while(k>0){const r=unlab([L,o[1]*k,o[2]*k]);if(ok(r))return r;k-=.02}return unlab([L,0,0])};
const dist=(a,b)=>{const x=lab(rgb(a)),y=lab(rgb(b));return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
/* tune: keep the hue, bring the lightness into the readable band */
const tune=h=>{const o=lab(rgb(h)),C=Math.hypot(o[1],o[2]);if(C<.035)return o[0]>.5?'#73737b':'#3d3d45';let L=o[0],r=at(o,L);while(lum(r)>TOP)r=at(o,L-=.004);while(lum(r)<LOW)r=at(o,L+=.004);return hex(r)};
/* a team's options, best first: primary, alternate, a deep or bright take on the primary, then greys */
const options=t=>{const p=tune(t.c),o=lab(rgb(p)),v=[p,tune(t.c2)];if(Math.hypot(o[1],o[2])>=.035)for(const d of[-.17,.17]){const r=at(o,o[0]+d);if(lum(r)<=TOP&&lum(r)>=.02)v.push(hex(r))}return[...v,'#73737b','#3d3d45']};
/* The keeper (the followed team, else home) wears its own colour; the other side takes its first option far enough away. */
const pair=(away,home,keep='home')=>{const k=keep==='away'?away:home,o=keep==='away'?home:away,a=tune(k.c),all=options(o),d=all.map(x=>dist(a,x)),n=d.findIndex(x=>x>=FAR),i=n<0?d.indexOf(Math.max(...d)):n,b=all[i];return{a:keep==='away'?a:b,h:keep==='away'?b:a,step:i}};
/* before the game: the same two colours, darker */
const dusk=h=>{const o=lab(rgb(h));return hex(at([o[0],o[1]*.8,o[2]*.8],o[0]*.6))};
return{pair,tune,dusk,dist,options,lum:h=>lum(rgb(h)),FAR}})();
if(typeof module!=='undefined')module.exports=PAIR;
