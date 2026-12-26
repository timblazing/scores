/* Tokens and components, in the form the design canvas takes them. index.html expands the same markup locally. */
const TOKENS=[
['--color-ground','color','#0a0a0c','The page. Nothing sits in a card on top of it.'],
['--color-ink','color','#ffffff','Text, rules, icons, the selected mark.'],
['--color-mute','color','#9b9ba3','Second line of anything: record, time, channel, column heads.'],
['--color-line','color','rgba(255,255,255,0.11)','Hairline between rows.'],
['--color-fill','color','rgba(255,255,255,0.12)','Quiet button, switch track, selected tab in the phone bar.'],
['--color-bar','color','rgba(38,38,42,0.82)','The phone tab bar, over an 18px blur.'],
['--color-quiet','color','#3d3d45','Sky when nobody is followed; the last-resort team grey; a timeout already used.'],
['--color-field','color','#1b1b20','The football field and the basketball court.'],
['--color-band','color','#222228','Every other ten yards of the field.'],
['--color-below','color','#6a6a72','The bar under zero, the smaller side of a comparison, court lines and the 50% line.'],
['--color-good','color','#4cc38a','Won, hit, positive.'],
['--color-warn','color','#f0b429','Questionable, delayed.'],
['--color-bad','color','#ff6b61','Lost, missed, out, negative, remove.'],
['--color-qb','color','#f5867c','Fantasy position: quarterback.'],['--color-rb','color','#74d69c','Fantasy position: running back.'],['--color-wr','color','#8db6f5','Fantasy position: receiver.'],['--color-te','color','#ecc35e','Fantasy position: tight end.'],
['--font-display','fontFamily','"Sofia Sans Extra Condensed", sans-serif','Names, scores, headings, clock. Always weight 900, uppercase, line-height 1.'],
['--font-text','fontFamily','"Instrument Sans", sans-serif','Everything else.'],
['--text-small','fontSize','14px','Second lines and tables.'],['--text-body','fontSize','15px','Text.'],['--text-row','fontSize','22px','A name in a list; a team name and the clock in the phone scoreboard (display face).'],['--text-figure','fontSize','28px','A leader stat, the SCORES mark (display face).'],['--text-name','fontSize','42px','A team name at the top of a page; a big stat (display face).'],['--text-score','fontSize','62px','The score or title at the top of a page. The largest size there is (display face).'],
['--radius-pill','radius','99px','Buttons and the phone tab bar. Everything else is square.'],
['--spacing-gutter','spacing','80px','Desktop page margin. 16px on the phone.'],['--spacing-column','spacing','48px','Between columns.'],['--spacing-row','spacing','10px','Above and below a list row.']];
const DISP='font-family:var(--font-display);font-weight:900;text-transform:uppercase;line-height:1;letter-spacing:.002em';
const P=(d,s=22,w=2)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const I={Scores:'M3 6h18v12H3zM12 6v12M7 10v4M17 10v4',Fantasy:'M5 19C3 11 11 3 19 5c2 8-6 16-14 14zM9 15l6-6',Picks:'M4 12l5 5L20 6',Search:'M10.5 4a6.5 6.5 0 100 13 6.500 6.500 0 000-13zM15.500 15.500L20 20',Settings:'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',star:'M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.8z'};
const MARK='<svg width="20" height="20" viewBox="0 0 6 6" fill="currentColor"><path d="M0 0h2v1H0zM3 0h3v3H5V1H3zM0 2h1v1h1v1h1v1h1v1H2V5H1V4H0zM4 4h1v1H4zM2 2h1v1H2z"/></svg>';
const E=(name,opts,def)=>({name,type:'enum',options:opts,default:def||opts[0]});
const im='<img data-doop-prop="logo" src="https://a.espncdn.com/combiner/i?img=/i/teamlogos/nfl/500-dark/det.png&h=160&w=160" alt="">';
const COMPONENTS=[
{name:'Button',description:'An action. primary = the one main action in view; quiet = everything else, including Follow over a sky.',width:120,height:36,props:[E('tone',['primary','quiet'])],
html:`<button class="btn"><span data-doop-prop="label">Follow</span></button>`,
css:`.btn{height:36px;padding:0 18px;border:0;border-radius:var(--radius-pill);font:600 15px/36px var(--font-text);white-space:nowrap;background:var(--color-ink);color:var(--color-ground)}.btn[data-tone="quiet"]{background:var(--color-fill);color:var(--color-ink)}.btn:hover{opacity:.88}.btn:focus-visible{outline:2px solid var(--color-ink);outline-offset:3px}`},
{name:'Tab',description:'One choice in a set: page sections, conference, view. Selected = a 2px white underline. Put several in a row, 26px apart. Never a filled segment.',width:90,height:30,props:[E('active',['false','true'])],
html:`<a class="tab"><span data-doop-prop="label">Standings</span></a>`,
css:`.tab{display:inline-block;padding:0 0 4px;border-bottom:2px solid transparent;font:600 16px/1.4 var(--font-text);color:var(--color-mute);white-space:nowrap}.tab[data-active="true"]{color:var(--color-ink);border-color:var(--color-ink)}.tab:hover{color:var(--color-ink)}`},
{name:'Heading',description:'Starts every section: a small grey title over a hairline, with See all or a note on the right. Quieter than the games under it. No counts.',width:480,height:30,props:[],
html:`<div class="hd"><h2 data-doop-prop="title">College football</h2><span data-doop-prop="note"></span></div>`,
css:`.hd{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:8px;border-bottom:1px solid var(--color-line);color:var(--color-mute)}.hd h2{margin:0;font:600 15px/1.4 var(--font-text)}.hd span{color:var(--color-mute);font:500 14px/1.2 var(--font-text)}`},
{name:'TeamLine',description:'One team inside a GameRow: logo, name, score. dim=true only for the loser after the final.',width:260,height:26,props:[E('dim',['false','true']),{name:'logo',type:'image'}],
html:`<div class="tl">${im}<span data-doop-prop="name">Lions</span><b data-doop-prop="score">27</b></div>`,
css:`.tl{display:flex;gap:10px;align-items:center;height:26px;color:var(--color-ink)}.tl img{width:24px;height:24px;object-fit:contain;flex:none}.tl span{font-size:var(--text-row);white-space:nowrap;${DISP}}.tl b{margin-left:auto;font-size:24px;${DISP}}.tl[data-dim="true"] span,.tl[data-dim="true"] b{opacity:.5}`},
{name:'GameRow',description:'A game in any list. Two TeamLines in the slot; status is the quarter and clock, start time or Final; meta is the channel. look=live puts the status on a white square block, look=quiet greys a start time, plain is for Final. Opens the game.',width:360,height:77,props:[E('look',['quiet','live','plain'])],
html:`<a class="rw"><section data-doop-slot="teams"></section><aside><b data-doop-prop="status">6:30 PM</b><i data-doop-prop="meta">Prime Video</i></aside></a>`,
css:`.rw{display:grid;grid-template-columns:minmax(0,1fr) 96px;align-items:center;padding:var(--spacing-row) 0;border-bottom:1px solid var(--color-line);color:var(--color-ink);font:500 15px/1.35 var(--font-text)}.rw section{display:grid;gap:4px}.rw aside{text-align:right}.rw aside b{display:inline-block;font-weight:600;white-space:nowrap}.rw aside i{display:block}.rw[data-look="quiet"] aside b{color:var(--color-mute)}.rw[data-look="live"] aside b{margin-bottom:3px;padding:.17em .3em .1em;background:var(--color-ink);color:var(--color-ground);font-size:18px;${DISP}}.rw i{font-style:normal;color:var(--color-mute);font-size:var(--text-small);white-space:nowrap}.rw:hover{border-color:var(--color-ink)}`},
{name:'TopTeam',description:'One side of the game at the top of a page. side=away puts the score on the right, home mirrors it. On the phone the logo and score share a line with the name and record under them. ball marks possession; timeouts (football, live only) draws three marks, white for each one left. dim for the loser after the final.',width:425,height:92,props:[E('side',['away','home']),E('size',['desktop','phone']),E('dim',['false','true']),E('ball',['false','true']),E('timeouts',['none','3','2','1','0']),{name:'logo',type:'image'}],
html:`<div class="dt">${im}<div><span><em data-doop-prop="name">Lions</em></span><p><i data-doop-prop="record">11-3</i><u></u></p></div><b data-doop-prop="score">27</b></div>`,
css:`.dt{display:flex;align-items:center;gap:20px;color:var(--color-ink)}.dt[data-side="home"]{flex-direction:row-reverse;text-align:right}.dt img{width:92px;height:92px;object-fit:contain;flex:none}.dt span,.dt p{display:flex;align-items:center;gap:9px;margin:0}.dt[data-side="home"] span,.dt[data-side="home"] p{flex-direction:row-reverse}.dt em{font-size:var(--text-name);font-style:normal;white-space:nowrap;${DISP}}.dt i{font:500 15px/1.4 var(--font-text);color:var(--color-mute)}.dt b{font-size:var(--text-score);margin-left:auto;${DISP}}.dt[data-side="home"] b{margin:0 auto 0 0}.dt[data-dim="true"] em,.dt[data-dim="true"] b{opacity:.5}
.dt[data-ball="true"] span::after{content:"";border:5px solid transparent;border-right:7px solid var(--color-ink);border-left:0}.dt[data-ball="true"][data-side="home"] span::after{border-left:7px solid var(--color-ink);border-right:0}
.dt u{--l:var(--color-quiet);--m:var(--color-quiet);--r:var(--color-quiet);width:42px;height:3px;background:linear-gradient(90deg,var(--l) 0 12px,transparent 12px 15px,var(--m) 15px 27px,transparent 27px 30px,var(--r) 30px)}.dt[data-timeouts="none"] u{display:none}.dt[data-timeouts="3"] u{--l:var(--color-ink);--m:var(--color-ink);--r:var(--color-ink)}.dt[data-timeouts="2"] u{--l:var(--color-ink);--m:var(--color-ink)}.dt[data-timeouts="1"] u{--l:var(--color-ink)}
.dt[data-size="phone"]{display:grid;grid-template-columns:auto 1fr;gap:10px 14px}.dt[data-size="phone"][data-side="home"]{grid-template-columns:1fr auto}.dt[data-size="phone"] img{width:56px;height:56px}.dt[data-size="phone"][data-side="home"] img{order:2}.dt[data-size="phone"] b{font-size:54px;margin:0}.dt[data-size="phone"] div{order:3;grid-column:1/3}.dt[data-size="phone"] em{font-size:var(--text-row)}.dt[data-size="phone"] i{font-size:var(--text-small)}`},
{name:'Stat',description:'One big number. Four in a row at the top of a team or player page.',width:120,height:66,props:[],
html:`<div class="stt"><b data-doop-prop="value">1,470</b><span data-doop-prop="label">Rushing yards</span></div>`,
css:`.stt b{display:block;font-size:var(--text-name);${DISP}}.stt span{font:500 14px/1.4 var(--font-text);color:var(--color-mute);white-space:nowrap}`},
{name:'Person',description:'A player, team or account in a list: picture, name, second line, a value on the right.',width:340,height:56,props:[{name:'logo',type:'image'}],
html:`<a class="ps">${im}<div><span data-doop-prop="name">Jahmyr Gibbs</span><i data-doop-prop="meta">Lions</i></div><b data-doop-prop="value"></b></a>`,
css:`.ps{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--color-line);color:var(--color-ink)}.ps img{width:44px;height:36px;object-fit:contain}.ps span{display:block;font-size:var(--text-row);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${DISP}}.ps i{display:block;font:500 14px/1.35 var(--font-text);color:var(--color-mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ps b{font-size:24px;${DISP}}`},
{name:'Switch',description:'On or off, on the website. The iPhone app uses the native switch.',width:44,height:24,props:[E('on',['true','false'])],auto_props:false,
html:`<span class="sw"><i></i></span>`,
css:`.sw{display:block;width:44px;height:24px;padding:4px;background:var(--color-ink)}.sw i{display:block;width:16px;height:16px;margin-left:20px;background:var(--color-ground)}.sw[data-on="false"]{background:var(--color-fill)}.sw[data-on="false"] i{margin-left:0;background:var(--color-ink)}`},
{name:'Stepper',description:'Steps through weeks or days. Sits at the right end of the tab row.',width:150,height:28,props:[],
html:`<div class="stp">${P(I.left,20)}<span data-doop-prop="label">Week 16</span>${P(I.right,20)}</div>`,
css:`.stp{display:flex;align-items:center;gap:10px;color:var(--color-ink)}.stp span{font-size:var(--text-row);white-space:nowrap;${DISP}}`},
{name:'SiteHeader',description:'Website header. No background: it sits on the solid part of the sky, as wide as the content.',width:1120,height:76,props:[E('active',['today','nfl','cfb','nba','none'])],auto_props:false,
html:`<header class="sh"><div class="wm">${MARK}Scores</div><nav><a class="today">Today</a><a class="nfl">NFL</a><a class="cfb">CFB</a><a class="nba">NBA</a></nav><div class="ic">${P(I.Search,21)}${P(I.Settings,21)}</div></header>`,
css:`.sh{height:76px;display:flex;align-items:center;color:var(--color-ink)}.sh .wm{display:flex;align-items:center;gap:9px;font-size:32px;${DISP}}.sh nav{display:flex;gap:26px;margin-left:36px;font:600 16px/1.4 var(--font-text)}.sh nav a{padding:5px 0 3px;border-bottom:2px solid transparent}.sh[data-active="today"] .today,.sh[data-active="nfl"] .nfl,.sh[data-active="cfb"] .cfb,.sh[data-active="nba"] .nba{border-color:var(--color-ink)}.sh .ic{display:flex;gap:20px;margin-left:auto}`},
{name:'PhoneBar',description:'Top of a phone page that was opened from another: back, and one action. Sits on the solid part of the sky.',width:361,height:44,props:[],
html:`<div class="pb">${P(I.left,24)}<span data-doop-prop="action">Following</span></div>`,
css:`.pb{display:flex;justify-content:space-between;align-items:center;height:36px;color:var(--color-ink);font:600 16px/1 var(--font-text)}.pb svg{margin-left:-6px}`},
{name:'TabBar',description:'The floating pill at the bottom of every phone screen: Scores, Fantasy, Picks, Search, Settings.',width:357,height:62,props:[E('active',['scores','fantasy','picks','search','settings','none'])],auto_props:false,
html:`<div class="pill">${['Scores','Fantasy','Picks','Search','Settings'].map(t=>`<a class="${t.toLowerCase()}">${P(I[t])}<span>${t}</span></a>`).join('')}</div>`,
css:`.pill{display:flex;padding:5px;background:var(--color-bar);backdrop-filter:blur(18px);border:1px solid var(--color-fill);border-radius:var(--radius-pill);color:#d4d4d8}.pill a{flex:1;text-align:center;padding:7px 0 6px;border-radius:var(--radius-pill);font:500 11px/1.4 var(--font-text)}.pill svg{display:block;margin:0 auto 2px}${['scores','fantasy','picks','search','settings'].map(t=>`.pill[data-active="${t}"] .${t}`).join(',')}{background:var(--color-fill);color:var(--color-ink)}`},
];
if(typeof module!=='undefined')module.exports={TOKENS,COMPONENTS};
