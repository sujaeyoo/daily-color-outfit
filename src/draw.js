// 플랫레이 그림: 착장 객체를 받아 SVG 문자열을 만든다. 기준 화면은 740 x 960, 중심선 x=370
const Draw = (() => {
  const C = Engine.COLORS;
  let uid = 0;
  const rgb = h => [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const mix = (a,b,t) => { const x=rgb(a),y=rgb(b); return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
  const tone = h => { const L=(rgb(h)[0]*.3+rgb(h)[1]*.59+rgb(h)[2]*.11)/255; return {f:h, hi:mix(h,'#ffffff',L<.25?.17:L<.6?.24:.5), lo:mix(h,'#000000',L<.25?.5:L<.6?.36:.2), ln:L<.25?mix(h,'#ffffff',.26):mix(h,'#000000',.38)}; };
  // 왼쪽 절반 경로를 받아 좌우 대칭 경로를 만든다
  const sym = (p,segs) => { let d=`M${p}`, pts=[p]; for (const s of segs) { d+= s.length===2?`L${s}`:`C${s}`; pts.push(s.slice(-2)); }
    const m=([x,y])=>[740-x,y]; let r=''; for (let i=segs.length-1;i>=0;i--) { const s=segs[i],to=m(pts[i]); if (i===segs.length-1) r+=`L${m(pts[i+1])}`; r+= s.length===2?`L${to}`:`C${m([s[2],s[3]])} ${m([s[0],s[1]])} ${to}`; } return d+r+'Z'; };
  const both = s => `${s}<g transform="matrix(-1 0 0 1 740 0)">${s}</g>`;

  function svg(o, opt={}) {
    const id='f'+(++uid), lite=opt.lite, defs=[]; let nclip=0;
    const pat = (key,w,h,body,tr='') => { defs.push(`<pattern id="${id}${key}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="${tr}">${body}</pattern>`); return `url(#${id}${key})`; };
    // 소재 질감
    const texture = (slot,x,t) => { if (lite) return null; const k=id+slot; let b,w,h,tr='';
      const c1=t.lo,c2=t.hi;
      if (x.m==='코듀로이') { w=7;h=10;b=`<path d="M1 0V10" stroke="${c1}" stroke-width="2.2" opacity=".55"/><path d="M4.4 0V10" stroke="${c2}" stroke-width="1.6" opacity=".35"/>`; }
      else if (x.m==='데님') { w=5;h=5;tr='rotate(38)';b=`<path d="M0 1H5" stroke="${c2}" stroke-width="1" opacity=".32"/><path d="M0 3.4H5" stroke="${c1}" stroke-width=".8" opacity=".22"/>`; }
      else if (['knit','turtle','half','cardi','polo','scarf','bean'].includes(Engine.TYPES[slot][x.t].g)) { w=9;h=8;b=`<path d="M0 0L4.5 5L9 0M0 8L4.5 13L9 8" fill="none" stroke="${c1}" stroke-width="1.2" opacity=".38"/><path d="M0 3L4.5 8L9 3" fill="none" stroke="${c2}" stroke-width=".9" opacity=".26"/>`; }
      else if (x.m==='트위드'||x.m==='플란넬'||(x.m==='울'&&slot==='outer')||(x.m==='캐시미어'&&slot==='outer')) { w=11;h=11;tr='rotate(24)';b=`<path d="M1 2h3M6 5h3M2 8h2M8 9h2" stroke="${c2}" stroke-width="1" opacity=".34"/><path d="M5 1h2M1 5h2M6 8h2" stroke="${c1}" stroke-width="1" opacity=".4"/>`; }
      else if (x.m==='플리스') { w=15;h=14;b=`<path d="M2 5a3 3 0 1 1 4 2M9 3a2.6 2.6 0 1 1 3 3M6 12a2.8 2.8 0 1 1 4-1" fill="none" stroke="${c1}" stroke-width="1.6" opacity=".5"/><path d="M4 9h.1M12 9h.1M1 13h.1" stroke="${c2}" stroke-width="3" stroke-linecap="round" opacity=".6"/>`; }
      else if (x.m==='폴리에스터') { w=11;h=10;b=`<path d="M1.5 0V10" stroke="${c1}" stroke-width="2.4" opacity=".5"/><path d="M5.5 0V10" stroke="${c2}" stroke-width="3" opacity=".4"/>`; }
      else if (x.m==='캔버스'||x.m==='린넨') { w=6;h=6;b=`<path d="M0 1.5H6M0 4.5H6" stroke="${c1}" stroke-width=".8" opacity=".25"/><path d="M1.5 0V6M4.5 0V6" stroke="${c2}" stroke-width=".8" opacity=".3"/>`; }
      else return null; return pat('t'+slot,w,h,b,tr); };
    // 셔츠 스트라이프, 목도리 무늬
    const paint = (slot,x) => { const c=C[x.c]; if (c.id==='bstripe') return pat('p'+slot,14,14,`<path d="M0 0H14V14H0Z" fill="#f1f4f7"/><path d="M3 0V14" stroke="#6d8fb5" stroke-width="3"/>`);
      if (c.id==='mstripe') return pat('p'+slot,30,30,`<path d="M0 0H30V30H0Z" fill="#1d1d20"/><path d="M0 8H30M0 17H30" stroke="#ecebe7" stroke-width="4"/>`);
      if (c.id==='mcheck') return pat('p'+slot,34,34,`<path d="M0 0H34V34H0Z" fill="#222226"/><path d="M0 9H34M9 0V34" stroke="#d9d8d4" stroke-width="3.4" opacity=".85"/><path d="M0 16H34M16 0V34" stroke="#d9d8d4" stroke-width="1.4" opacity=".7"/>`);
      return c.h; };
    const hexOf = x => ({bstripe:'#dfe7ef',mstripe:'#2a2a2d',mcheck:'#2a2a2d'})[x.c]||C[x.c].h;
    // 몸판 하나: 바탕, 질감, 주름, 외곽선
    const cloth = (slot,x,d,folds='',extra='') => { const t=tone(hexOf(x)), tx=texture(slot,x,t), cid=id+'c'+(nclip++); if (!lite) defs.push(`<clipPath id="${cid}"><path d="${d}"/></clipPath>`);
      return `<path d="${d}" fill="${paint(slot,x)}"/>${tx?`<path d="${d}" fill="${tx}"/>`:''}${lite?'':`<g clip-path="url(#${cid})"><g filter="url(#${id}b)" fill="none" stroke-linecap="round">${folds.replace(/LO/g,t.lo).replace(/HI/g,t.hi)}</g></g>`}${extra.replace(/LO/g,t.lo).replace(/HI/g,t.hi).replace(/LN/g,t.ln).replace(/FF/g,t.f)}<path d="${d}" fill="none" stroke="${t.lo}" stroke-width="1.6" stroke-linejoin="round"/>`; };
    const st = 'fill="none" stroke="LN" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    const dash = 'fill="none" stroke="LN" stroke-width="1.5" stroke-dasharray="5 4"';

    // ---- 하의 ----
    const bottom = x => { const g=Engine.TYPES.bottom[x.t].g, sh=g==='shorts';
      const d = sh ? sym([370,398],[[284,398],[270,450,250,540,240,628],[352,642],[356,600,366,575,370,556]]) : sym([370,398],[[284,398],[270,470,240,600,232,730],[228,800,236,850,248,884],[350,892],[350,800,362,650,370,566]]);
      const fold = sh ? both(`<path d="M300 430C290 500 280 560 262 620" stroke="LO" stroke-width="14" opacity=".45"/><path d="M335 470C325 530 322 580 318 630" stroke="HI" stroke-width="12" opacity=".5"/>`)
        : both(`<path d="M240 600C280 620 310 612 362 590" stroke="LO" stroke-width="13" opacity=".5"/><path d="M236 640C280 664 316 654 356 640" stroke="HI" stroke-width="11" opacity=".5"/><path d="M234 720C270 742 310 738 350 716" stroke="LO" stroke-width="12" opacity=".5"/><path d="M234 758C270 780 310 776 350 756" stroke="HI" stroke-width="11" opacity=".45"/><path d="M240 820C280 838 310 834 348 822" stroke="LO" stroke-width="10" opacity=".45"/><path d="M250 470C236 600 226 700 238 880" stroke="LO" stroke-width="16" opacity=".42"/><path d="M306 440C296 560 290 700 296 870" stroke="HI" stroke-width="${x.m==='데님'?34:16}" opacity="${x.m==='데님'?.55:.32}"/>`)+`<path d="M340 470C356 500 384 500 400 470" stroke="LO" stroke-width="9" opacity=".5"/>`;
      let e=`<path d="M284 398H456V418H282Z" fill="LO" opacity=".25"/><path d="M282 420H458" ${st}/><path d="M370 420C371 470 372 510 370 562" ${st}/>`;
      const hem = sh?`<path d="M242 616L353 630" ${dash}/>`:`<path d="M245 870L350 878" ${dash}/>`;
      if (g==='denim') e+=both(`<path d="M296 420C298 446 288 458 274 460" ${st}/><path d="M300 420C302 450 290 463 273 465" ${dash}/>${hem}<path d="M300 398V420M340 398V420" ${st}/>`)+`<path d="M382 422C384 460 384 488 372 508" ${dash}/><circle cx="370" cy="409" r="4.6" fill="#b08a55"/>`;
      if (g==='cord'||g==='chino'||g==='shorts') e+=both(`<path d="M304 420L280 474" ${st}/>${hem}`)+`<circle cx="370" cy="409" r="4" fill="LN"/>`;
      if (g==='slacks') e+=both(`<path d="M322 420C312 560 300 720 298 886" ${st} opacity=".8"/><path d="M306 420L284 476" ${st}/><path d="M340 420L338 446" ${st}/>`);
      if (g==='fatig') e+=both(`<path d="M292 432H340V496C326 506 306 506 286 498Z" ${st}/>${hem}<path d="M252 640L330 650" ${dash} opacity=".7"/>`)+`<circle cx="370" cy="409" r="4" fill="LN"/>`;
      if (g==='track') e+=both(`<path d="M289 420C266 560 240 700 246 882" fill="none" stroke="${x.c==='black'||x.c==='navy'?'#e9e9e6':'LO'}" stroke-width="5"/><path d="M292 404V416M306 404V416M320 404V416M334 404V416M348 404V416" ${st}/>`)+`<path d="M364 416C358 440 360 452 356 466M376 416C382 440 380 452 385 462" ${st}/>`;
      return cloth('bottom',x,d,fold,e); };

    // ---- 상의 ----
    const TUCK = {shirt:1,turtle:1,henley:1,pleat:1,tee:1,polo:1,shirtS:1,poloS:1};
    const top = (x,sleeves) => { const g=Engine.TYPES.top[x.t].g, short=['tee','shirtS','poloS'].includes(g), tk=TUCK[g], by=tk?404:446;
      const body = !sleeves ? [[322,86],[262,108],[252,by],[370,by+5]] : short ? [[322,86],[248,110],[214,132,194,176,176,232],[232,258],[250,222],[252,by],[370,by+5]] : [[322,86],[246,110],[196,130,184,210,166,330],[156,418],[208,430],[222,350,236,290,250,240],[250,by],[370,by+5]];
      const d=sym([370,112],[[350,112,332,104,322,86],...body.slice(1)]);
      const fold=both(`<path d="M262 200C300 230 320 240 366 236" stroke="LO" stroke-width="12" opacity=".34"/><path d="M256 300C290 330 330 340 368 330" stroke="LO" stroke-width="12" opacity=".34"/><path d="M262 260C300 290 330 296 366 288" stroke="HI" stroke-width="12" opacity=".34"/><path d="M252 240C262 300 256 360 256 430" stroke="LO" stroke-width="18" opacity=".5"/>${short?'':`<path d="M200 170C186 240 178 320 172 410" stroke="HI" stroke-width="13" opacity=".4"/>`}`);
      let e= sleeves ? both(`<path d="M262 124C254 160 250 200 ${short?'250 222':'250 240'}" ${st}/>`) : '';
      const rib=(a,b,y1,y2)=>{ let s=''; for (let i=a;i<=b;i+=9) s+=`M${i} ${y1}V${y2}`; return `<path d="${s}" ${st} opacity=".55" stroke-width="1.5"/>`; };
      const cuffs = sleeves&&!short ? both(`<path d="M160 392L212 404" ${st}/>`) : '';
      const hemRib = tk?'':`<path d="M251 420H489" ${st}/>`+rib(258,486,422,446);
      const crew=`<path d="M322 86C334 110 352 121 370 121C388 121 406 110 418 86L409 82C400 100 386 108 370 108C354 108 340 100 331 82Z" fill="FF" stroke="LN" stroke-width="1.6"/>`;
      const placket=(y2,n)=>`<path d="M362 116V${y2}H380V116" ${st}/>`+Array.from({length:n},(_,i)=>`<circle cx="371" cy="${132+i*((y2-138)/Math.max(1,n-1))}" r="3.6" fill="HI" stroke="LO"/>`).join('');
      const shirtCollar=both(`<path d="M334 78C344 92 356 104 369 114L342 142L316 96Z" fill="FF" stroke="LN" stroke-width="1.8" stroke-linejoin="round"/>`);
      if (g==='knit') e+=crew+cuffs+hemRib;
      if (g==='sweat') e+=crew+`<path d="M358 121L370 140L382 121" ${st}/>`+cuffs+hemRib;
      if (g==='tee') e+=crew+(sleeves?both(`<path d="M180 222L234 246" ${dash}/>`):'');
      if (g==='henley') e+=crew+placket(196,3)+cuffs;
      if (g==='pleat') { let q=''; for (let i=264;i<=476;i+=lite?18:22) if (Math.abs(i-371)>12) q+=`M${i} ${i<322||i>418?112+Math.max(0,Math.abs(i-370)-90)*.12:130}V${by-2}`; e+=`<path d="${q}" ${st} opacity=".5" stroke-width="1.6"/>`+(sleeves?both(`<path d="M206 150C192 220 182 300 176 416M226 146C212 220 202 300 194 422" ${st} opacity=".45"/>`):'')+crew+placket(206,4)+cuffs; }
      if (g==='turtle') e+=`<path d="M326 96C322 70 326 52 334 46C356 38 384 38 406 46C414 52 418 70 414 96C400 116 340 116 326 96Z" fill="FF" stroke="LN" stroke-width="1.8"/><path d="M328 74C350 86 390 86 412 74" ${st}/>`+rib(338,404,50,102)+cuffs;
      if (g==='half') e+=`<path d="M322 90C318 70 326 56 336 52L368 74L404 52C414 56 422 70 418 90C404 118 336 118 322 90Z" fill="FF" stroke="LN" stroke-width="1.8"/><path d="M370 74V206" stroke="LO" stroke-width="7"/><path d="M370 74V206" stroke="#b9b9b6" stroke-width="2.4" stroke-dasharray="3 2"/><rect x="366" y="112" width="8" height="18" rx="2" fill="#c9c9c5"/>`+cuffs+hemRib;
      if (g==='shirt'||g==='shirtS') e+=`<path d="M361 116V${by}M379 116V${by}" ${st}/>`+Array.from({length:6},(_,i)=>`<circle cx="370" cy="${140+i*48}" r="3.6" fill="#f4f2ec" stroke="LO"/>`).join('')+shirtCollar+`<path d="M406 188H452V232L429 243L406 232Z" ${st}/>`+cuffs;
      if (g==='polo'||g==='poloS') e+=placket(190,2)+shirtCollar+cuffs;
      if (g==='hood') e=`<path d="M306 104C296 60 326 30 370 30C414 30 444 60 434 104C412 142 328 142 306 104Z" fill="FF" stroke="LN" stroke-width="1.8"/><path d="M330 96C326 66 346 52 370 52C394 52 414 66 410 96C396 122 344 122 330 96Z" fill="LO"/>`+e+`<path d="M352 124C348 160 352 176 348 196M388 124C392 158 387 172 392 190" fill="none" stroke="HI" stroke-width="4" stroke-linecap="round"/><path d="M292 420L310 330H430L448 420" ${st}/>`+cuffs+hemRib;
      return cloth('top',x,d,fold,e); };

    // ---- 아우터 ----
    const outer = x => { const g=Engine.TYPES.outer[x.t].g, t=tone(hexOf(x)), H={long:706,coat:690,dcoat:690,lpuff:712,duffle:610,pea:496,hoodz:462,field:560,blazer:486,chore:470,cardi:470}[g]||440, long=H>600, fb=long?296:H>500?312:322, sb=long?206:230;
      const rib=g==='ma1'||g==='varsi'||g==='hoodz', pf=g==='puffer'||g==='lpuff', hd=['lpuff','duffle','hoodz'].includes(g);
      const d=`M328 84L244 108C${pf?'176 122 144 200 132 320':'186 128 160 210 146 330'}L${pf?'132 414':'136 414'}${pf?'C150 428 180 430 200 424':'L198 428'}C212 360 226 300 238 258${long?`C234 420 220 580 ${sb} ${H}`:`L${sb} ${H}`}L${fb} ${H+8}C${fb+8} ${H-160} 334 300 337 150Z`;
      const vd=`M328 84L262 104C246 122 240 134 240 160C246 196 242 230 238 258L${sb} ${H}L${fb} ${H+8}C${fb+8} ${H-160} 334 300 337 150Z`;
      const fold=`<path d="M196 160C176 240 166 320 160 410" stroke="HI" stroke-width="17" opacity=".42"/><path d="M240 250C226 320 214 370 204 424" stroke="LO" stroke-width="13" opacity=".6"/><path d="M262 160C284 200 300 210 334 212" stroke="LO" stroke-width="13" opacity=".42"/><path d="M250 300C280 320 300 326 330 318" stroke="LO" stroke-width="13" opacity=".4"/><path d="M286 130C280 220 274 320 268 ${H}" stroke="HI" stroke-width="18" opacity=".34"/>${long?`<path d="M250 440C244 540 236 620 232 700" stroke="LO" stroke-width="16" opacity=".5"/><path d="M290 460C284 560 272 640 266 700" stroke="HI" stroke-width="14" opacity=".32"/>`:''}`;
      let e = g==='long'?`<path d="M322 92C290 130 262 190 238 258" ${st}/>`:`<path d="M262 122C246 160 240 210 238 258" ${st}/>`;
      const zip=`<path d="M335 152C332 300 ${fb+6} ${H-120} ${fb-1} ${H+4}" fill="none" stroke="#a9a9a6" stroke-width="3" stroke-dasharray="3 2"/>`;
      const btn=(ys)=>ys.map(y=>`<circle cx="${g==='cardi'?328-(y-200)*.02:316-(long?(y-200)*.05:0)}" cy="${y}" r="5.4" fill="LO" stroke="LN" stroke-width="1.4"/>`).join('');
      const cuff=rib||g==='cardi'?`<path d="M140 388L204 402" ${st}/><path d="M146 392V412M158 394V416M170 397V420M182 400V422M192 402V424" ${st} opacity=".6"/>`:`<path d="M140 392L202 406" ${st}/>`;
      if (g==='blou') e+=zip+cuff+`<path d="M231 414H323" ${st}/><path d="M262 330L286 384" ${st} stroke-width="3"/>`;
      if (g==='ma1') e+=zip+cuff+`<path d="M231 408H323" ${st}/><path d="${[240,252,264,276,288,300,312].map(v=>`M${v} 412V440`).join('')}" ${st} opacity=".6"/><path d="M258 336L290 380" ${st} stroke-width="3"/><path d="M168 226H196V262H164Z" ${st}/>`;
      const ribs=`<path d="M231 ${H-32}H323" ${st}/><path d="${[240,252,264,276,288,300,312].map(v=>`M${v} ${H-28}V${H}`).join('')}" ${st} opacity=".6"/>`;
      const lines=(ys,w,o)=>`<path d="${ys.map(y=>`M${(y>420?236-(y-420)*.09:238)+8} ${y}C268 ${y+w} 302 ${y+w} ${336-Math.max(0,y-160)*.075} ${y+4}`).join('')}" fill="none" stroke="LO" stroke-width="${o}" stroke-linecap="round"/>`;
      if (g==='lpuff') e+=lines([430,496,562,628,690],15,4.5);
      if (g==='light') e+=zip+cuff+lines([140,170,200,230,260,290,320,350,380,410],7,2.6)+`<path d="M188 180L240 200M174 212L234 230M164 244L228 262M156 276L220 294M150 308L214 326M146 340L208 358M141 370L204 388" fill="none" stroke="LO" stroke-width="2.6" stroke-linecap="round"/>`;
      if (g==='vest') e=zip+lines([166,218,270,322,374,420],14,4.2);
      if (g==='hoodz') e+=zip+cuff+ribs+`<path d="M250 420L262 338H318" ${st}/><path d="M318 176C314 210 314 230 316 262" fill="none" stroke="#e8e6e0" stroke-width="4" stroke-linecap="round"/>`;
      if (g==='fleece') e+=zip+`<path d="M140 392L202 406" ${st}/><path d="M252 198H312V204L310 258H254Z" fill="${mix(t.f,'#000000',.32)}" stroke="LN" stroke-width="1.8"/><path d="M250 198H314V212H250Z" fill="${mix(t.f,'#000000',.45)}"/><path d="M262 340L284 392" ${st} stroke-width="3"/>`;
      if (g==='varsi') e=`<path d="M262 96L244 108C186 128 160 210 146 330L136 414L198 428C212 360 226 300 238 258C240 210 246 160 262 122Z" fill="#e9e3d6"/><path d="M196 160C176 240 166 320 160 410" fill="none" stroke="#fff" stroke-width="10" opacity=".5"/><path d="M262 122C246 160 240 210 238 258" ${st}/><path d="M143 386L206 400L198 428L136 414Z" fill="FF" stroke="LN" stroke-width="1.6"/><path d="M141 396L203 410" stroke="#e9e3d6" stroke-width="3.4"/>`+ribs+`<path d="M231 424H321" stroke="#e9e3d6" stroke-width="3.4"/><path d="M262 324L286 376" fill="none" stroke="#e9e3d6" stroke-width="7" stroke-linecap="round"/>`+btn([190,240,290,340,390]).replace(/fill="LO"/g,'fill="#e9e3d6"');
      const two=(ys)=>ys.map(y=>`<circle cx="312" cy="${y}" r="5.8" fill="LO" stroke="LN" stroke-width="1.4"/><circle cx="${268-(y-300)*.03}" cy="${y}" r="5.8" fill="LO" stroke="LN" stroke-width="1.4"/>`).join('');
      if (g==='dcoat') e+=cuff+`<path d="M232 452H286V470H232Z" ${st}/>`+two([318,366,414]);
      if (g==='pea') e+=cuff+`<path d="M250 392L262 440" ${st} stroke-width="3.4"/>`+two([292,340,388,436]);
      if (g==='duffle') e+=cuff+`<path d="M238 430H304V530H234Z" ${st}/><path d="M236 448H305" ${st}/>`+[206,276,346,416].map(y=>`<path d="M282 ${y}H332" stroke="#d9c39a" stroke-width="3.4"/><path d="M302 ${y}H324" stroke="#7a5638" stroke-width="8.5" stroke-linecap="round"/>`).join('');
      if (pf) e+=zip+`<path d="M238 168C270 184 304 184 336 176M238 232C270 248 304 248 335 240M236 298C268 314 302 314 331 306M234 364C266 380 300 380 327 372M182 188C198 200 224 204 246 198M160 250C182 262 208 264 230 260M146 318C170 330 194 332 216 326M136 384C158 394 182 396 204 392" fill="none" stroke="LO" stroke-width="4.5" stroke-linecap="round"/><path d="M240 176C270 192 304 192 334 184M238 240C270 256 304 256 333 248M236 306C268 322 302 322 329 314" fill="none" stroke="HI" stroke-width="3" opacity=".5"/>`;
      const fur=x.c==='black'||x.c==='charcoal'?'#4b4846':'#cbb79d';
      if (g==='must') e+=cuff+`<path d="M337 150C334 300 ${fb+8} ${H-160} ${fb+1} ${H+6}" fill="none" stroke="${fur}" stroke-width="15" stroke-linecap="round"/><path d="M138 408L200 422" stroke="${fur}" stroke-width="15" stroke-linecap="round"/><path d="M262 330L286 384" ${st} stroke-width="3"/><path d="M286 124C284 230 280 330 276 440" ${st}/>`;
      if (g==='field') e+=zip+cuff+`<path d="M254 186H312V200L283 210L254 200Z" ${st}/><path d="M256 204V256H310V204" ${st}/><path d="M240 420H312V438L276 450L240 438Z" ${st}/><path d="M243 442V520H309V442" ${st}/><path d="M234 366H326" ${dash}/>`;
      if (g==='blazer') e+=cuff+`<path d="M244 380H306V396H244Z" ${st}/><path d="M262 214L300 204" ${st} stroke-width="4"/>`+btn([330,376]);
      if (g==='coat') e+=cuff+`<path d="M236 432H296V450H236Z" ${st}/>`+btn([330,392]);
      if (g==='long') e+=cuff+`<path d="M256 390L280 456" ${st} stroke-width="3.4"/><path d="M150 372L196 384" ${st}/>`+btn([176,246,316,386]);
      if (g==='chore') e+=cuff+`<path d="M242 340H308V432H240Z" ${st}/><path d="M242 352H308" ${dash}/><path d="M258 190H310V252H258Z" ${st}/><path d="M258 202H310" ${dash}/>`+btn([176,246,316,386]);
      if (g==='cardi') e+=cuff+`<path d="M230 444H321" ${st}/><path d="${[240,252,264,276,288,300,312].map(v=>`M${v} 448V474`).join('')}" ${st} opacity=".6"/>`+btn([230,290,350,410]);
      const panel=cloth('outer',x,g==='vest'?vd:d,fold,e);
      // 뒷목 안감, 깃
      const hood=hd?`<path d="M292 118C280 48 320 18 370 18C420 18 460 48 448 118C424 150 316 150 292 118Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/><path d="M318 104C310 62 336 40 370 40C404 40 430 62 422 104C400 126 340 126 318 104Z" fill="${t.lo}" stroke="${t.ln}" stroke-width="1.4"/>`:'';
      const back=hood+`<path d="M328 84C340 70 400 70 412 84L404 128C390 140 350 140 336 128Z" fill="${t.lo}"/>`;
      const F=(s)=>s.replace(/LN/g,t.ln).replace(/FF/g,g==='must'?fur:t.f).replace(/LO/g,t.lo);
      const col = {blazer:'M330 80C322 92 318 104 316 118L282 150L300 168L288 184L331 330C338 250 338 190 344 120Z', coat:'M330 78C318 92 312 106 310 122L270 158L292 178L278 198L322 336C334 250 336 190 344 120Z', cardi:'M330 82L320 92C324 140 326 180 330 230L340 232C338 180 340 130 344 104Z', ma1:'M330 78C318 86 312 96 312 108C322 126 332 140 340 156L352 142C344 120 342 104 346 88Z', puffer:'M334 58C312 62 300 84 302 112C314 134 326 146 338 160L352 138C344 112 344 84 352 62Z', must:'M330 66C306 74 288 100 286 130C300 156 316 172 336 182L350 146C342 118 344 90 350 70Z'}[{lpuff:'puffer',light:'ma1',vest:'puffer',varsi:'ma1',dcoat:'coat',pea:'coat',fleece:'puffer'}[g]||g] || (hd ? 'M322 92C304 98 292 108 290 122C304 142 320 152 338 162L350 136C340 120 332 108 334 92Z' : '') || 'M330 74C312 82 300 96 296 114C304 140 312 156 322 172L350 132C342 114 342 94 348 78Z';
      return back+both(panel)+both(F(`<path d="${col}" fill="FF" stroke="LN" stroke-width="1.8" stroke-linejoin="round"/>`)); };

    // ---- 목도리 ----
    const scarf = x => { const p=paint('scarf',x), t=tone(hexOf(x)), fr=(a,b,y)=>{let s='';for(let i=a;i<=b;i+=7)s+=`M${i} ${y}l${(i%3)-1} 26`;return s;};
      const L='M344 128C332 190 330 240 330 306', R='M398 128C410 176 412 220 414 276', loop='M318 92C322 138 418 138 422 92C418 62 322 62 318 92';
      const band=(d,w)=>`<path d="${d}" fill="none" stroke="${t.lo}" stroke-width="${w+3}"/><path d="${d}" fill="none" stroke="${p}" stroke-width="${w}"/>${lite?'':`<path d="${d}" fill="none" stroke="${t.hi}" stroke-width="${w*.25}" opacity=".22" filter="url(#${id}b)"/>`}`;
      return `<path d="${fr(308,352,304)}${fr(392,436,274)}" fill="none" stroke="${t.f}" stroke-width="3.4"/>`+band(R,48)+band(L,48)+`<g stroke-linejoin="round">${band(loop,42)}</g>`; };

    // ---- 신발 (위에서 본 모양, 앞코가 위) ----
    const shoes = x => { const g=Engine.TYPES.shoes[x.t].g, t=tone(hexOf(x)), boot=['chukka','chelsea','work','zip','hike','ugg','wally'].includes(g), sn=['sneak','retro','canvas','gat','runner','high','slip','nb','jordan','court'].includes(g), open=['clog','mule','sandal','slide','uggs','croc'].includes(g), pale=x.c==='white'||x.c==='cream', cork=g==='slide'||g==='croc'?t.lo:g==='uggs'?'#eadfca':g==='mule'?'#8a6a4c':'#b8956a';
      const sole = g==='ugg'||g==='uggs' ? '#8d765a' : g==='croc' ? t.lo : g==='wally' ? '#cdb68e' : open ? mix(cork,'#000000',.28) : g==='boat' ? '#ece9df' : g==='hike' ? '#2b2a28' : sn ? (pale?'#e2e0da':'#efeee9') : x.t==='chukka'||x.t==='work' ? '#b99b72' : mix(C[x.c].h,'#000000',.55);
      const out='M0-84C24-84 33-60 32-32C31-6 26 14 28 42C30 72 18 86 0 86C-18 86-30 72-28 42C-26 14-31-6-32-32C-33-60-24-84 0-84Z';
      const up='M0-77C19-77 26-56 25-32C24-6 20 14 22 42C23 66 14 78 0 78C-14 78-23 66-22 42C-20 14-24-6-25-32C-26-56-19-77 0-77Z';
      const lace=(a,b,n)=>Array.from({length:n},(_,i)=>{const y=a+(b-a)*i/(n-1);return `M-11 ${y}L11 ${y+5}`;}).join('');
      const line=`fill="none" stroke="${t.ln}" stroke-width="2" stroke-linecap="round"`;
      let e='';
      const hole=(y,ry)=>`<ellipse cx="0" cy="${y}" rx="15" ry="${ry}" fill="${mix(t.lo,'#000000',.35)}" stroke="${t.ln}" stroke-width="1.6"/>`;
      if (g==='derby') e=hole(44,26)+`<path d="M-18-6C-10-22 10-22 18-6L15 26H-15Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/><path d="${lace(-8,18,4)}" stroke="${t.lo}" stroke-width="5" stroke-linecap="round"/><path d="${lace(-9,17,4)}" stroke="${t.hi}" stroke-width="1.6" stroke-linecap="round"/><path d="M-21-40C-12-50 12-50 21-40" ${line}/>`;
      const buckle=(a,b)=>`<rect x="${a-6}" y="${b-7}" width="12" height="14" rx="2" fill="none" stroke="#cfccc2" stroke-width="3.2"/>`;
      if (g==='oxf') e=hole(44,26)+`<path d="M-15-4C-8-16 8-16 15-4L12 24H-12Z" ${line}/><path d="M0-10V22" ${line}/><path d="${lace(-4,17,4).replace(/11/g,'7')}" stroke="${t.hi}" stroke-width="2.6" stroke-linecap="round"/><path d="M-24-40H24M-24-35H24" ${line}/>`;
      if (g==='monk') e=hole(44,28)+`<path d="M-23-14L24-20V2L-23 12Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/>${buckle(13,-8)}<path d="M-22-42C-12-50 12-50 22-42" ${line}/>`;
      if (g==='boat') e=hole(40,32)+`<path d="M-18-28C-14-60 14-60 18-28L15 0H-15Z" ${line}/><path d="M-20 4C-24 40-16 70 0 72C16 70 24 40 20 4" fill="none" stroke="#d8c7a4" stroke-width="3.4" stroke-dasharray="9 6"/><path d="M-9-14L9-8M-9-4L9 2" stroke="#d8c7a4" stroke-width="4" stroke-linecap="round"/>`;
      if (g==='loafer'||g==='tassel') e=hole(38,34)+`<path d="M-20-34C-14-58 14-58 20-34L17 6H-17Z" ${line}/><path d="M-24-10H24V10H-24Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/>${g==='tassel'?`<path d="M-3 0L-8 20M3 0L8 20" stroke="${t.hi}" stroke-width="6" stroke-linecap="round"/><path d="M-3 0L-8 20M3 0L8 20" stroke="${t.ln}" stroke-width="1.4"/>`:`<path d="M-8 0H8" stroke="${t.lo}" stroke-width="4"/>`}`;
      const lc=pale?'#cfccc4':'#efeee9';
      // 농구화: 밝은 바탕에 앞코, 옆, 뒤꿈치만 고른 색. 흰색을 고르면 그레이로 배색한다
      const two=g==='jordan'||g==='court', body=two?'#efeee9':g==='nb'?mix(t.f,'#ffffff',pale?0:.24):t.f, pan=pale?(g==='court'?t.f:'#c9c8c4'):t.f;
      if (two) { const w='#efeee9', lac=pale?'#b9b7b0':w, dot='<path d="M0-66h.1M-7-60h.1M7-60h.1M-3-53h.1M4-53h.1" stroke="#a9a7a1" stroke-width="3" stroke-linecap="round"/>';
        e=`<path d="M-25-30C-26-56-19-77 0-77C19-77 26-56 25-30L15-34C16-54 11-68 0-68C-11-68-16-54-15-34Z" fill="${pan}" stroke="${t.ln}" stroke-width="1.4"/>${dot}<path d="M-25-30L-14-28L-15 34L-23 40C-22 20-23-4-25-30ZM25-30L14-28L15 34L23 40C22 20 23-4 25-30Z" fill="${pan}" stroke="${t.ln}" stroke-width="1.4"/>`
         +(g==='jordan'?`<ellipse cx="0" cy="47" rx="27" ry="36" fill="${pan}" stroke="${t.ln}" stroke-width="1.8"/><path d="M-20 26C-26 44-22 66-10 76M20 26C26 44 22 66 10 76" fill="none" stroke="${w}" stroke-width="4"/>`+hole(56,20):`<path d="M-23 44C-22 66-14 78 0 78C14 78 22 66 23 44Z" fill="${pan}" stroke="${t.ln}" stroke-width="1.4"/>`+hole(46,24))
         +`<path d="M-12-32H12L14 ${g==='jordan'?36:28}H-14Z" fill="${mix(pan,'#000000',.12)}"/><path d="${lace(-28,g==='jordan'?30:18,g==='jordan'?7:5)}" stroke="${lac}" stroke-width="4" stroke-linecap="round"/>`; }
      else if (g==='nb') e=`<path d="M-25-24C-27-56-19-77 0-77C19-77 27-56 25-24L18-30C19-50 12-62 0-62C-12-62-19-50-18-30Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.4"/><path d="M-25-24L-13-30L-15 32L-22 40ZM25-24L13-30L15 32L22 40Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.4"/><path d="M-22 42C-23 66-14 78 0 78C14 78 23 66 22 42Z" fill="${mix(t.f,'#000000',.16)}"/><path d="M-22-8V16L-17-6V18M22-8V16L17-6V18" fill="none" stroke="${pale?'#b9b7b0':'#e4e3df'}" stroke-width="2.6" stroke-linejoin="round"/>`+hole(46,24)+`<path d="M-12-30H12L14 28H-14Z" fill="${mix(body,'#000000',.1)}"/><path d="${lace(-26,18,6)}" stroke="${lc}" stroke-width="3.6" stroke-linecap="round"/>`;
      else if (g==='slip') e=hole(34,38)+`<path d="M-24-8L-13-12V8L-24 14ZM24-8L13-12V8L24 14Z" fill="${t.lo}"/><path d="M-14-6C-8-12 8-12 14-6" ${line}/>`;
      else if (g==='high') e=`<ellipse cx="0" cy="46" rx="24" ry="35" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/>`+hole(58,19)+`<path d="M-13-28H13L15 40H-15Z" fill="${t.hi}" opacity=".5"/><path d="${lace(-24,34,8)}" stroke="${lc}" stroke-width="4" stroke-linecap="round"/><path d="M-23-42C-20-76 20-76 23-42C10-36-10-36-23-42Z" fill="#efeee9" stroke="${t.ln}" stroke-width="1.6"/>`;
      else if (sn) e=(g==='gat'?`<path d="M-25-32C-26-56-19-77 0-77C19-77 26-56 25-32C12-42-12-42-25-32ZM-23 26C-22 60-14 78 0 78C14 78 22 60 23 26L15 34H-15Z" fill="${mix(C[x.c].h,'#8d7a62',.38)}"/>`:g==='canvas'?`<path d="M-24-40C-22-77 22-77 24-40C10-33-10-33-24-40Z" fill="#efeee9" stroke="${t.ln}" stroke-width="1.6"/>`:g==='runner'?`<path d="M-26-34L-14-20M-25-16L-14-2M-23 2L-14 14M26-34L14-20M25-16L14-2M23 2L14 14" stroke="${pale?t.lo:t.hi}" stroke-width="5"/><path d="M-20-58C-10-66 10-66 20-58" fill="none" stroke="${t.hi}" stroke-width="6"/>`:'')+hole(46,24)+`<path d="M-13-28H13L15 30H-15Z" fill="${t.hi}" opacity=".6"/><path d="${lace(-24,18,5)}" stroke="${lc}" stroke-width="4" stroke-linecap="round"/>${g==='sneak'||g==='retro'?`<path d="M-22-46C-14-58 14-58 22-46" ${line}/>`:''}${g==='retro'?`<path d="M-24-22L-15 2L-22 26M24-22L15 2L22 26" fill="none" stroke="${x.c==='white'||x.c==='cream'?t.lo:'#efeee9'}" stroke-width="6"/>`:''}`;
      if (boot) e=`<ellipse cx="0" cy="44" rx="23" ry="33" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/>`+hole(46,24)+(g==='chelsea'?`<path d="M-22 34H-15V58H-22ZM22 34H15V58H22Z" fill="${t.lo}"/><path d="M-5 74V90H5V74" ${line}/>`:g==='zip'?`<path d="M16 14C21 32 21 52 14 72" fill="none" stroke="${t.lo}" stroke-width="7"/><path d="M16 14C21 32 21 52 14 72" fill="none" stroke="#c9c9c5" stroke-width="2.6" stroke-dasharray="3 2"/><path d="M-22-34C-12-44 12-44 22-34" ${line} opacity=".6"/>`:`<path d="M-15-20H15L17 16H-17Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/><path d="${lace(-12,10,g==='chukka'?2:4)}" stroke="${g==='work'?'#d9c08f':g==='hike'?'#b8442f':t.lo}" stroke-width="4.4" stroke-linecap="round"/>`)+(g==='work'?`<path d="M-24-40H24" ${line}/>`:g==='hike'?`<path d="M-25-36C-14-46 14-46 25-36C26-58 18-77 0-77C-18-77-26-58-25-36Z" fill="${t.lo}" opacity=".55"/><path d="M-15-10h.1M15-10h.1M-15 0h.1M15 0h.1M-15 10h.1M15 10h.1" stroke="#c6c4bd" stroke-width="5" stroke-linecap="round"/>`:'');
      if (g==='ugg') e=`<ellipse cx="0" cy="40" rx="30" ry="42" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/><ellipse cx="0" cy="44" rx="23" ry="32" fill="#eadfca" stroke="#cbbb9d" stroke-width="4" stroke-dasharray="4 3"/><ellipse cx="0" cy="46" rx="13" ry="21" fill="#a8977a"/><path d="M0-76V-2" ${line}/><path d="M-24-28C-12-40 12-40 24-28" ${line} opacity=".7"/>`;
      if (g==='wally') e=`<ellipse cx="0" cy="46" rx="22" ry="30" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/>`+hole(48,22)+`<path d="M-19-14C-22-68 22-68 19-14" fill="none" stroke="${t.lo}" stroke-width="5"/><path d="M-19-14C-22-68 22-68 19-14" fill="none" stroke="${t.ln}" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M-22-14H22L17 20H-17Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/><path d="${lace(-6,8,2)}" stroke="${t.lo}" stroke-width="5" stroke-linecap="round"/>`;
      const band=(a,b)=>`<path d="M-27 ${a}C-10 ${a-7} 10 ${a-7} 27 ${a}L26 ${b}C10 ${b-6}-10 ${b-6}-26 ${b}Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/>`;
      const vamp=`<path d="M0-79C20-79 28-56 27-32C26-14 24 0 25 8C10 15-10 15-25 8C-24 0-26-14-27-32C-28-56-20-79 0-79Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/>`;
      if (g==='clog') e=vamp+`<path d="M-26-16L26-10V6L-26 0Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/>`+buckle(14,-3);
      if (g==='uggs') e=`<path d="M-24 6C-24 60-14 77 0 77C14 77 24 60 24 6" fill="none" stroke="${t.f}" stroke-width="7"/>`+vamp+`<path d="M-26 4C-10 11 10 11 26 4" fill="none" stroke="#f0e8d8" stroke-width="9"/><path d="M-26-4C-10 3 10 3 26-4" fill="none" stroke="${mix(t.f,'#ffffff',.45)}" stroke-width="6"/><path d="M-26-4C-10 3 10 3 26-4" fill="none" stroke="${t.lo}" stroke-width="6" stroke-dasharray="3 5"/>`;
      if (g==='croc') e=vamp+`<path d="M-12-58h.1M0-62h.1M12-58h.1M-17-44h.1M-6-46h.1M6-46h.1M17-44h.1M-12-31h.1M0-32h.1M12-31h.1M-17-18h.1M17-18h.1" stroke="${mix(t.lo,'#000000',.35)}" stroke-width="6.5" stroke-linecap="round"/><path d="M-26 2C-26 62-14 76 0 76C14 76 26 62 26 2" fill="none" stroke="${t.f}" stroke-width="7"/><path d="M-25 2h.1M25 2h.1" stroke="${t.hi}" stroke-width="9" stroke-linecap="round"/>`;
      if (g==='mule') e=vamp+`<path d="M-20-34C-14-60 14-60 20-34L17-10H-17Z" ${line}/><path d="M-26-20H26V-2H-26Z" fill="${t.f}" stroke="${t.ln}" stroke-width="1.8"/><path d="M-8-11H8" stroke="${t.lo}" stroke-width="4"/>`;
      if (g==='sandal') e=band(-54,-34)+band(-14,6)+`<path d="M-25 34C-22 60-12 74 0 74C12 74 22 60 25 34" fill="none" stroke="${t.f}" stroke-width="8"/>`+buckle(17,-46)+buckle(17,-6);
      if (g==='slide') e=band(-54,-6);
      const one=`<path d="${out}" fill="${sole}"/><path d="${up}" fill="${open?cork:body}"/>${lite||open?'':`<path d="M-12-58C-18-40-16-20-14-6" fill="none" stroke="${t.hi}" stroke-width="9" opacity=".5" stroke-linecap="round" filter="url(#${id}b)"/>`}${e}<path d="${out}" fill="none" stroke="${t.lo}" stroke-width="1.4"/>`;
      return `<g transform="translate(92 726) rotate(28)">${one}</g><g transform="translate(164 800) rotate(28)">${one}</g>`; };

    // ---- 가방 ----
    const bag = x => { const g=Engine.TYPES.bag[x.t].g, t=tone(hexOf(x)), ln=`fill="none" stroke="LN" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`, F=s=>s.replace(/LN/g,t.ln).replace(/LO/g,t.lo).replace(/HI/g,t.hi).replace(/FF/g,t.f);
      const strap=(d,w=10)=>`<path d="${d}" fill="none" stroke="${t.lo}" stroke-width="${w+3}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${t.f}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${t.hi}" stroke-width="1.6" opacity=".6"/>`;
      const fold='<path d="M-70-30C-50 30-30 70-20 110" stroke="HI" stroke-width="16" opacity=".55"/><path d="M20-20C30 30 60 60 80 80" stroke="LO" stroke-width="16" opacity=".6"/><path d="M50-40C64 0 84 20 96 30" stroke="HI" stroke-width="10" opacity=".45"/>';
      let s='',tr='translate(606 556) rotate(-17)';
      if (g==='tote'||g==='eco') { const h=g==='eco'?150:132; s=strap('M-52-40C-54-190 38-190 40-40',g==='eco'?8:10)+cloth('bag',x,`M-104-42C-40-34 50-34 104-42L92 ${h-24}C88 ${h} 70 ${h} 60 ${h}H-60C-76 ${h}-88 ${h}-92 ${h-24}Z`,fold,F(`<path d="M-102-28C-40-20 50-20 102-28" ${ln} opacity=".7"/>`))+strap('M-34-34C-34-150 58-150 58-34',g==='eco'?8:10)+F(`<path d="M-42-34H-26V-6H-42ZM50-34H66V-6H50Z" fill="FF" stroke="LN" stroke-width="1.6"/>`); }
      if (g==='brief') { tr='translate(606 560) rotate(-12)'; s=strap('M-34-54C-34-100 34-100 34-54',11)+cloth('bag',x,'M-108-54C-40-60 40-60 108-54L104 82C60 90-60 90-104 82Z',fold,F(`<path d="M-108-54L-104 6C-50 18 50 18 104 6L108-54" fill="FF" stroke="LN" stroke-width="1.8"/><path d="M-62-4V34H-46V-2M46-2V34H62V-4" ${ln}/>`)); }
      if (g==='pack') { tr='translate(618 552) rotate(9)'; s=strap('M-20-104C-20-134 20-134 20-104',8)+cloth('bag',x,'M-78 96C-88 20-84-50-62-84C-40-108 40-108 62-84C84-50 88 20 78 96C40 106-40 106-78 96Z',fold.replace(/M-70-30/,'M-50-60'),F(`<path d="M-74-34C-40-62 40-62 74-34" ${ln}/><path d="M-60 16C-58 4 58 4 60 16L62 82C30 90-30 90-62 82Z" ${ln}/><path d="M-60 34H60" ${ln} stroke-dasharray="4 3"/>`)); }
      if (g==='cross') { tr='translate(600 588) rotate(-10)'; s=strap('M-66-30C-90-190 100-230 70-30',7)+cloth('bag',x,'M-82-38C-40-44 40-44 82-38L80 54C76 68 60 70 50 70H-50C-62 70-78 68-80 54Z',fold,F(`<path d="M-80-16C-40-8 40-8 80-16" ${ln}/><path d="M-60 6H60V52H-60Z" ${ln} opacity=".8"/>`)); }
      return `<g transform="${tr}">${s}</g>`; };

    // ---- 모자 ----
    const hat = x => { const g=Engine.TYPES.hat[x.t].g, t=tone(hexOf(x)); let s='';
      if (g==='bean') { let r=''; for (let i=-62;i<=62;i+=10) r+=`M${i} 18V54`; let r2=''; for (let i=-50;i<=50;i+=12.5) r2+=`M${i} 16C${i*.9}-20 ${i*.6}-44 ${i*.2}-60`; s=cloth('hat',x,'M-68 24C-70-40-40-66 0-66C40-66 70-40 68 24Z','<path d="M-40-30C-20-50 0-52 20-50" stroke="HI" stroke-width="12" opacity=".5"/>',`<path d="${r2}" ${st} opacity=".45"/><path d="M-72 16C-30 24 30 24 72 16V52C30 62-30 62-72 52Z" fill="FF" stroke="LN" stroke-width="1.8"/><path d="${r}" ${st} opacity=".6"/>`); }
      if (g==='cap') s=cloth('hat',x,'M-64 26C-66-30-40-60 0-60C40-60 66-30 64 26C30 14-30 14-64 26Z','<path d="M-36-30C-20-46 0-48 16-46" stroke="HI" stroke-width="12" opacity=".5"/>',`<path d="M0-60V18M-34-50C-44-20-42 0-40 20M34-50C44-20 42 0 40 20" ${st} opacity=".7"/><path d="M-66 24C-30 10 30 10 66 24C80 46 70 62 54 64C20 50-20 50-54 64C-70 62-80 46-66 24Z" fill="FF" stroke="LN" stroke-width="1.8"/><path d="M-62 40C-24 26 24 26 62 40" ${dash}/><circle cy="-60" r="5" fill="LO"/>`);
      if (g==='buck') s=cloth('hat',x,'M-50 10C-50-40-34-54 0-54C34-54 50-40 50 10L84 48C40 70-40 70-84 48Z','<path d="M-30-30C-14-40 0-42 16-40" stroke="HI" stroke-width="12" opacity=".5"/>',`<path d="M-50 10C-20 22 20 22 50 10" ${st}/><path d="M-62 24C-20 40 20 40 62 24M-73 36C-24 54 24 54 73 36" ${dash}/>`);
      return `<g transform="translate(628 126) rotate(8)">${s}</g>`; };

    // ---- 벨트, 이너 ----
    const beltOn = x => { const t=tone(hexOf(x)); return `<path d="M282 400C330 408 410 408 458 400V421C410 429 330 429 282 421Z" fill="${t.f}" stroke="${t.lo}" stroke-width="1.4"/><path d="M286 404C330 411 410 411 454 404" fill="none" stroke="${t.hi}" stroke-width="1.6" opacity=".7"/><path d="M396 418C428 436 430 468 398 474" fill="none" stroke="${t.lo}" stroke-width="13" stroke-linecap="round"/><path d="M396 418C428 436 430 468 398 474" fill="none" stroke="${t.f}" stroke-width="10" stroke-linecap="round"/><rect x="354" y="399" width="34" height="28" rx="5" fill="none" stroke="#c6c4bd" stroke-width="5"/><path d="M371 402V424" stroke="#c6c4bd" stroke-width="3.6"/>`; };
    const beltRoll = x => { const t=tone(hexOf(x)), s='M0 0C14-6 20 12 4 18C-18 24-26-4-10-18C12-34 40-12 32 14C24 42-20 44-36 20C-50-6-34-40-4-44'; return `<g transform="translate(96 560)"><path d="${s}" fill="none" stroke="${t.lo}" stroke-width="13"/><path d="${s}" fill="none" stroke="${t.f}" stroke-width="9.6"/><path d="${s}" fill="none" stroke="${t.hi}" stroke-width="1.6" opacity=".6"/><rect x="-10" y="-56" width="26" height="24" rx="4" fill="none" stroke="#c6c4bd" stroke-width="4.6"/></g>`; };
    const inner = x => { const ln=`<path d="M-26-58C-18-34 18-34 26-58" fill="none" stroke="LN" stroke-width="5"/><path d="M-70 18C-20 26 30 24 70 16" ${st}/><path d="M-70-10H-52" ${st} opacity=".5"/>`; return `<g transform="translate(622 818) rotate(7)">${cloth('inner',x,'M-72-52C-60-60-40-60-26-58C-16-40 16-40 26-58C40-60 60-60 72-52L74 52C30 62-30 62-74 52Z','<path d="M-50-20C-20-6 20-6 50-20" stroke="LO" stroke-width="10" opacity=".35"/>',ln)}</g>`; };

    const tk=o.top&&TUCK[Engine.TYPES.top[o.top.t].g], parts={};
    if (o.bottom) parts.bottom=bottom(o.bottom);
    if (o.belt&&tk) parts.belt=beltOn(o.belt);
    if (o.top) parts.top=top(o.top,!o.outer||o.outer.t==='vest');
    if (o.outer) parts.outer=outer(o.outer);
    if (o.scarf) parts.scarf=scarf(o.scarf);
    if (o.bag) parts.bag=bag(o.bag);
    if (o.hat) parts.hat=hat(o.hat);
    if (o.shoes) parts.shoes=shoes(o.shoes);
    if (o.belt&&!tk) parts.belt=beltRoll(o.belt);
    if (o.inner) parts.inner=inner(o.inner);
    // 벨트는 상의 밑단 위에 보이도록 상의 다음에 그린다
    const order = tk ? ['bottom','top','belt','outer','scarf','shoes','bag','hat','inner'] : ['bottom','top','outer','scarf','belt','shoes','bag','hat','inner'];
    if (!lite) defs.push(`<filter id="${id}b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter><filter id="${id}s" x="-15%" y="-10%" width="140%" height="130%"><feDropShadow dx="7" dy="9" stdDeviation="8" flood-color="#000" flood-opacity=".36"/></filter><filter id="${id}q" x="-45%" y="-45%" width="200%" height="200%"><feDropShadow dx="6" dy="8" stdDeviation="7" flood-color="#000" flood-opacity=".36"/></filter>`);
    const body=order.filter(k=>parts[k]).map(k=>`<g data-slot="${k}"${lite?'':` filter="url(#${id}${['belt','hat','inner','shoes'].includes(k)?'q':'s'})"`}>${parts[k]}</g>`).join('');
    const vb = opt.box||'0 0 740 960';
    return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" ${opt.attr||'aria-hidden="true"'}><defs>${defs.join('')}</defs>${body}${opt.over||''}</svg>`;
  }
  // 고정 표시(시침핀)를 꽂을 위치
  const PIN = {outer:[196,214],top:[370,214],bottom:[300,660],shoes:[108,690],bag:[600,520],scarf:[334,250],hat:[628,88],belt:[96,540],inner:[622,800]};
  // 종류 고르기 화면에서 한 칸만 잘라 보여 줄 때의 범위
  const BOX = {outer:'110 10 520 722',top:'140 26 460 432',bottom:'212 384 316 512',shoes:'24 620 210 272',bag:'470 376 270 330',scarf:'280 50 200 300',hat:'536 46 184 156',belt:'44 500 104 120',inner:'530 740 184 150'};
  // 긴 아우터가 아니면 윗부분만 크게 보여 준다
  const box = (k,t) => k==='outer' && !['balma','coat','trench','field','dcoat','lpuff','duffle'].includes(t) ? '110 24 520 500' : BOX[k];
  return {svg,PIN,BOX,box,mix};
})();
if (typeof module!=='undefined') module.exports=Draw;
