// 조합 엔진: 색, 옷 종류, 레퍼런스, 점수식, 추천 생성. 화면 코드는 index.html, 그림은 draw.js
const Engine = (() => {
  // ---------- 색 ----------
  // fam: 색 계열, acc: 포인트로 취급하는 색, p: 추천에 등장하는 기본 빈도
  const COLORS = {
    black:   {n:'블랙',        h:'#1c1c20', fam:'mono',  p:1},
    charcoal:{n:'차콜',        h:'#4a4c53', fam:'mono',  p:1},
    grey:    {n:'그레이',      h:'#8b8d92', fam:'mono',  p:.9},
    lgrey:   {n:'라이트그레이',h:'#c6c7ca', fam:'mono',  p:.6},
    white:   {n:'화이트',      h:'#f5f5f2', fam:'mono',  p:.8},
    cream:   {n:'크림',        h:'#ece4d6', fam:'mono',  p:.9},
    oat:     {n:'오트밀',      h:'#b9ac9c', fam:'brown', p:.8},
    beige:   {n:'베이지',      h:'#d1bc9d', fam:'brown', p:.9},
    camel:   {n:'카멜',        h:'#b08350', fam:'brown', p:.5},
    brown:   {n:'브라운',      h:'#6a4c3b', fam:'brown', p:.8},
    dbrown:  {n:'다크브라운',  h:'#3d2c27', fam:'brown', p:.9},
    khaki:   {n:'카키',        h:'#5d5f45', fam:'green', p:.9},
    navy:    {n:'네이비',      h:'#222c41', fam:'blue',  p:1},
    blue:    {n:'블루',        h:'#41689f', fam:'blue',  p:.35, acc:1},
    sky:     {n:'스카이블루',  h:'#b4cbe0', fam:'blue',  p:.6},
    ldenim:  {n:'연청',        h:'#9fb8cb', fam:'blue',  p:.8, denim:1},
    mdenim:  {n:'중청',        h:'#5b748f', fam:'blue',  p:.9, denim:1},
    ddenim:  {n:'진청',        h:'#2f3d56', fam:'blue',  p:.7, denim:1},
    burgundy:{n:'버건디',      h:'#5e2331', fam:'red',   p:.5, acc:1},
    green:   {n:'딥그린',      h:'#2b4636', fam:'green', p:.4, acc:1},
    mustard: {n:'머스터드',    h:'#c49436', fam:'yellow',p:.22,acc:1},
    rust:    {n:'러스트',      h:'#9a5230', fam:'orange',p:.25,acc:1},
    red:     {n:'레드',        h:'#ad2c30', fam:'red',   p:.18,acc:1},
    pink:    {n:'더스티핑크',  h:'#dcb9b9', fam:'pink',  p:.3, acc:1},
    lilac:   {n:'라일락',      h:'#c8bbdc', fam:'purple',p:.35,acc:1},
    sage:    {n:'세이지',      h:'#a9b49d', fam:'green', p:.25},
    butter:  {n:'버터옐로',    h:'#eddfae', fam:'yellow',p:.25},
    plum:    {n:'플럼',        h:'#54394f', fam:'purple',p:.2, acc:1},
    bstripe: {n:'블루 스트라이프', h:'#cbd8e6', fam:'blue', p:.5, pat:'v'},
    mstripe: {n:'블랙 화이트 스트라이프', h:'#8a8a8b', fam:'mono', p:.6, pat:'h'},
    mcheck:  {n:'블랙 그레이 체크', h:'#4c4c50', fam:'mono', p:.6, pat:'c'},
  };
  const lin = v => (v/=255) <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
  const lab = hex => {
    const [r,g,b] = [1,3,5].map(i => lin(parseInt(hex.slice(i,i+2),16)));
    const f = t => t > .008856 ? Math.cbrt(t) : 7.787*t + 16/116;
    const x = f((.4124*r+.3576*g+.1805*b)/.95047), y = f(.2126*r+.7152*g+.0722*b), z = f((.0193*r+.1192*g+.9505*b)/1.08883);
    return [116*y-16, 500*(x-y), 200*(y-z)];
  };
  const CID = Object.keys(COLORS);
  CID.forEach(k => { const c = COLORS[k], l = lab(c.h); c.id=k; c.L=l[0]; c.lab=l; c.C=Math.hypot(l[1],l[2]); c.H=Math.atan2(l[2],l[1])*180/Math.PI; });
  const dE = (a,b) => Math.hypot(...[0,1,2].map(i => COLORS[a].lab[i]-COLORS[b].lab[i]));
  const hueGap = (a,b) => { const d = Math.abs(COLORS[a].H-COLORS[b].H)%360; return d>180 ? 360-d : d; };

  // ---------- 옷 종류 ----------
  // f 격식 1~5, r 권장 기온, s 스타일(min 미니멀, biz 비즈니스 캐주얼, ame 아메카지, st 스트릿), c 가능한 색, m 소재, w 기본 빈도, g 그림
  const MONO = ['black','charcoal','grey','lgrey','white','cream'];
  const T = (n,f,r,s,c,m,g,w=1) => ({n,f,r,s:s.split(' '),c:c.split(' '),m:m.split(m.includes('|')?'|':' '),g,w});
  const TYPES = {
    inner: {
      heat:  T('히트텍',2,[-30,9],'min biz ame st','black oat grey white','기능성','fold'),
      tee:   T('이너 티셔츠',2,[8,24],'min biz ame st','white black grey','면','fold'),
      vneck: T('브이넥 이너',2,[5,28],'min biz','grey white oat black','면 기능성','foldv',.5),
      slv:   T('민소매 이너',2,[12,32],'min biz ame st','white grey black','면 기능성','folds',.4),
    },
    outer: {
      balma: T('발마칸 코트',4,[-6,12],'min biz','navy charcoal grey black dbrown camel beige khaki','울 캐시미어','long',1.2),
      coat:  T('싱글 코트',4.6,[-6,11],'min biz','black charcoal navy grey camel dbrown','울 캐시미어','coat'),
      dcoat: T('더블 코트',4.7,[-6,11],'min biz','navy charcoal black camel grey dbrown','울 캐시미어','dcoat',.7),
      pea:   T('피코트',3.6,[-2,11],'min ame','navy black charcoal','울','pea',.6),
      duffle:T('더플 코트',2.9,[-8,8],'ame min','navy camel charcoal black grey khaki','울','duffle',.5),
      lpuff: T('롱패딩',1.9,[-30,1],'st min','black charcoal navy khaki cream grey beige','나일론','lpuff',1.1),
      light: T('경량 패딩',2.2,[3,13],'min ame','black navy charcoal khaki grey beige cream','나일론','light',.7),
      vest:  T('패딩 조끼',2.3,[6,16],'ame min biz','navy black charcoal khaki beige grey','나일론','vest',.5),
      puffer:T('숏 패딩',2,[-30,4],'min st ame','black charcoal dbrown khaki navy cream grey','나일론 코듀로이','puffer',1.2),
      ma1:   T('항공 점퍼',2,[0,13],'st ame min','khaki black navy charcoal dbrown burgundy','나일론','ma1'),
      must:  T('무스탕',2.6,[-10,7],'ame min','brown dbrown black charcoal','스웨이드 가죽','must'),
      blou:  T('블루종',3,[2,15],'min biz','charcoal black navy khaki dbrown beige grey','울 면 나일론','blou',1.2),
      field: T('야상',2,[2,15],'ame st','khaki beige black dbrown navy camel','면 나일론','field'),
      suede: T('스웨이드 자켓',3.2,[8,18],'ame min biz','dbrown brown camel khaki','스웨이드','blou'),
      lea:   T('레더 자켓',2.6,[4,16],'st min','black dbrown charcoal burgundy','가죽','blou',.8),
      blazer:T('블레이저',4.6,[7,20],'biz min','navy charcoal grey dbrown khaki beige black','울 트위드 코듀로이','blazer',1.2),
      trench:T('맥 코트',4.2,[7,17],'biz min','beige navy khaki black grey','면','long'),
      chore: T('워크 자켓',2.2,[9,19],'ame','navy khaki brown dbrown beige charcoal','면 코듀로이','chore'),
      djack: T('데님 자켓',2,[9,20],'ame st','mdenim ldenim ddenim black charcoal grey','데님|워싱 데님|강한 워싱 데님','chore',.8),
      fleece:T('플리스 자켓',1.8,[4,14],'ame st','cream oat beige grey charcoal navy black khaki','플리스','fleece',.6),
      varsi: T('바시티 자켓',1.7,[4,15],'st ame','navy black green burgundy charcoal','울','varsi',.4),
      hoodz: T('후드 집업',1.4,[9,20],'st','grey charcoal black navy cream khaki lgrey','면','hoodz',.6),
      cardi: T('가디건',3,[11,21],'min biz','navy grey charcoal cream oat dbrown khaki black burgundy green','울 면','cardi'),
      wind:  T('바람막이',1.6,[9,20],'st','black grey khaki navy charcoal cream blue','나일론','ma1'),
    },
    top: {
      knit:  T('라운드 니트',3.6,[-30,18],'min biz ame','black charcoal grey lgrey cream oat beige camel brown dbrown khaki navy sky blue burgundy green mustard rust red pink lilac sage butter plum','울 캐시미어 면','knit',1.4),
      cable: T('케이블 니트',3,[-30,11],'ame min','cream oat navy grey charcoal khaki green beige','울 캐시미어','cable',.6),
      kvest: T('니트 조끼',3.6,[8,20],'biz min ame','navy grey charcoal cream beige dbrown khaki burgundy green','울 면','kvest',.4),
      turtle:T('터틀넥',3.8,[-30,10],'min biz','black charcoal grey cream oat dbrown navy khaki burgundy camel','울 캐시미어','turtle'),
      half:  T('하프집 니트',3,[-30,14],'min ame biz','oat grey charcoal navy cream dbrown khaki black','울 면','half'),
      henley:T('헨리넥',2.4,[-5,20],'ame min','black dbrown cream grey khaki navy oat white','면','henley'),
      pleat: T('플리츠 헨리넥',2.8,[4,27],'min st','black charcoal grey cream white navy khaki dbrown beige lilac sage','폴리에스터','pleat',.9),
      ox:    T('옥스퍼드 셔츠',4.2,[3,24],'biz min','white sky bstripe pink lilac butter sage cream lgrey navy black','면','shirt',1.2),
      dress: T('드레스 셔츠',4.8,[3,27],'biz min','white sky bstripe pink lilac cream','면','dress',.8),
      lshirt:T('린넨 셔츠',3,[18,33],'min ame biz','white sky cream beige navy khaki lilac sage black','린넨','shirt',.8),
      dshirt:T('데님 셔츠',2.6,[3,22],'ame','mdenim ldenim ddenim black charcoal grey','데님|워싱 데님|강한 워싱 데님','shirt',.8),
      flan:  T('플란넬 셔츠',2.4,[0,18],'ame','khaki navy burgundy grey dbrown green charcoal','플란넬','shirt',.7),
      sweat: T('맨투맨',1.8,[-10,20],'st ame min','grey lgrey charcoal black cream navy khaki burgundy green dbrown oat','면 나일론','sweat'),
      halfs: T('하프집 맨투맨',1.8,[-8,18],'st ame min','grey navy charcoal black cream green dbrown','면','halfs',.5),
      rugby: T('럭비 셔츠',2.1,[5,21],'ame st','navy green burgundy black dbrown','면','rugby',.4),
      hood:  T('후디',1.4,[-10,19],'st','grey lgrey charcoal black cream navy khaki dbrown green burgundy','면','hood'),
      polo:  T('카라 니트',3.6,[10,25],'min biz','navy black cream dbrown khaki grey sky burgundy oat sage butter','면 울','polo'),
      ltee:  T('긴팔 티셔츠',1.8,[12,24],'st ame min','white black grey cream navy khaki charcoal','면','sweat'),
      mock:  T('모크넥 티셔츠',2.6,[3,20],'min st biz','black white grey charcoal navy cream dbrown khaki','면','mock',.6),
      breton:T('스트라이프 티셔츠',2.2,[11,25],'min ame','white cream navy black grey','면','breton',.5),
      tank:  T('민소매',1.2,[27,45],'st','white black grey khaki navy','면','tank',.2),
      tee:   T('반팔 티셔츠',1.6,[21,45],'st ame min','white black grey cream navy khaki charcoal sky','면','tee',1.3),
      pique: T('피케 셔츠',3,[21,45],'min biz','navy white black cream khaki sky pink lilac sage butter grey','면','poloS'),
      sshirt:T('반팔 셔츠',3,[22,45],'min biz ame','white sky cream bstripe lilac butter sage pink navy khaki black','린넨 면','shirtS'),
    },
    bottom: {
      slacks:T('울 슬랙스',4.5,[-30,20],'min biz','charcoal grey black navy beige cream dbrown khaki lgrey','울 플란넬','slacks',1.4),
      band:  T('밴딩 슬랙스',3.2,[3,27],'min st biz','black charcoal grey navy beige khaki dbrown','폴리에스터 울','band',.8),
      chino: T('치노 팬츠',3.2,[2,28],'min biz ame','beige khaki navy cream dbrown black charcoal grey oat brown','면','chino',1.2),
      denim: T('데님 팬츠',2.2,[-10,25],'min ame st','ldenim mdenim ddenim black charcoal grey cream white','데님|워싱 데님|강한 워싱 데님|찢어진 데님','denim',1.4),
      cord:  T('코듀로이 팬츠',3,[-30,14],'ame min biz','dbrown brown beige khaki navy cream charcoal black burgundy','코듀로이','cord',.9),
      fatig: T('퍼티그 팬츠',2,[-2,26],'ame st','khaki black beige navy charcoal','면','fatig',.9),
      cargo: T('카고 팬츠',1.7,[-3,28],'st ame','khaki black beige grey charcoal navy','면 나일론','cargo',.8),
      carp:  T('카펜터 팬츠',1.9,[-5,25],'ame st','brown beige black khaki navy charcoal','면 캔버스','carp',.5),
      jogger:T('조거 팬츠',1.2,[-10,23],'st','grey charcoal black navy cream lgrey khaki','면','jogger',.6),
      para:  T('나일론 팬츠',1.5,[4,31],'st','black grey khaki beige navy charcoal','나일론','para',.5),
      track: T('트랙 팬츠',1.3,[-5,24],'st','black grey navy charcoal khaki','나일론 면','track',.6),
      summer:T('썸머 울 슬랙스',4.3,[20,45],'biz min','grey navy charcoal black beige khaki cream','썸머울','slacks',1.3),
      linen: T('린넨 팬츠',2.8,[22,45],'min ame','cream beige navy khaki white black','린넨','chino'),
      shorts:T('반바지',1.6,[25,45],'st ame min','beige khaki navy black grey cream','면 나일론','shorts'),
      sshort:T('슬랙스 반바지',2.9,[24,45],'min biz','charcoal black navy beige grey khaki','썸머울 린넨','sshort',.7),
      dshort:T('데님 반바지',1.5,[25,45],'st ame','mdenim ldenim ddenim black charcoal grey','데님|워싱 데님|강한 워싱 데님|찢어진 데님','shorts',.6),
    },
    shoes: {
      sneak: T('레더 스니커즈',2.4,[-5,45],'min st biz','white black cream grey brown','가죽','sneak',1.1),
      retro: T('레트로 스니커즈',1.8,[-5,45],'st min ame','black white grey navy dbrown burgundy cream green khaki','스웨이드 나일론','retro',1.2),
      canvas:T('캔버스화',1.6,[8,45],'st ame','black white cream navy khaki','캔버스','canvas',.8),
      gat:   T('독일군 스니커즈',2.4,[-2,45],'min ame biz','white cream grey black beige','가죽 스웨이드','gat',.9),
      runner:T('러닝화',1.5,[-5,45],'st min','grey white black navy cream','메시 나일론','runner',.6),
      high:  T('하이탑 스니커즈',1.6,[-5,28],'st ame','black white cream navy','캔버스 가죽','high',.5),
      nb:    T('클래식 러닝화',1.7,[-5,45],'min st ame','grey lgrey navy cream black white beige khaki green burgundy','스웨이드 메시','nb',1.1),
      jordan:T('농구화 하이탑',1.4,[-5,28],'st','black white red navy blue grey green brown','가죽 스웨이드','jordan',.6),
      court: T('농구화 로우',1.5,[-5,45],'st min','black white grey navy green red brown','가죽 스웨이드','court',.7),
      slip:  T('슬립온',2,[10,45],'min st','black white navy grey khaki','캔버스 스웨이드','slip',.4),
      derby: T('더비 슈즈',4,[-15,27],'min biz ame','black dbrown burgundy brown','가죽','derby',1.4),
      oxf:   T('옥스퍼드 슈즈',4.7,[-15,30],'biz min','black dbrown brown burgundy','가죽','oxf',.7),
      loafer:T('페니 로퍼',4,[4,45],'biz min','black dbrown brown burgundy','가죽 스웨이드','loafer',1.2),
      tassel:T('태슬 로퍼',4.1,[4,45],'biz min','black dbrown brown burgundy','가죽 스웨이드','tassel',.6),
      monk:  T('몽크 스트랩',4.3,[-5,30],'biz','black dbrown brown burgundy','가죽 스웨이드','monk',.4),
      boat:  T('보트 슈즈',2.6,[14,45],'ame min','brown dbrown navy black beige','가죽 스웨이드','boat',.5),
      chukka:T('처카 부츠',3.2,[-5,20],'ame biz min','dbrown camel brown beige khaki','스웨이드','chukka'),
      chel:  T('첼시 부츠',3.6,[-15,14],'min biz st','black dbrown','가죽 스웨이드','chelsea'),
      work:  T('워크 부츠',2,[-20,13],'ame st','brown black dbrown camel','가죽','work',.8),
      zip:   T('사이드집 부츠',3.4,[-15,14],'min st','black dbrown charcoal','가죽 스웨이드','zip',.5),
      hike:  T('하이킹 부츠',1.8,[-20,12],'ame st','brown black khaki dbrown grey','스웨이드 가죽','hike',.4),
      wally: T('왈라비',2.4,[-3,24],'ame min st','camel dbrown black beige khaki','스웨이드 가죽','wally',.6),
      ugg:   T('어그 부츠',1.3,[-20,9],'st min','camel dbrown black grey beige','스웨이드','ugg',.4),
      uggs:  T('어그 슬리퍼',1.2,[-5,16],'st min','camel dbrown black grey beige navy','스웨이드','uggs',.4),
      croc:  T('고무 클로그',1.1,[18,45],'st','black white khaki grey navy beige','고무','croc',.2),
      clog:  T('클로그',2.2,[8,30],'min ame','dbrown beige black brown khaki','스웨이드 가죽','clog',.6),
      mule:  T('뮬(블로퍼)',3.2,[16,45],'min biz','black dbrown brown','가죽 스웨이드','mule',.4),
      sandal:T('스트랩 샌들',1.8,[23,45],'min ame st','black dbrown brown khaki','가죽 나일론','sandal',.7),
      slide: T('슬라이드',1.2,[25,45],'st min','black grey navy white','고무','slide',.2),
    },
    bag: {
      tote:  T('토트백',3.4,[-30,45],'min biz ame','black dbrown brown charcoal navy','가죽 나일론','tote',1.6),
      brief: T('브리프케이스',4.4,[-30,45],'biz','black dbrown navy charcoal','가죽 나일론','brief',.8),
      pack:  T('백팩',2.2,[-30,45],'st biz ame','black navy khaki charcoal grey','나일론 가죽','pack'),
      cross: T('크로스백',2.2,[-30,45],'st ame min','black khaki charcoal dbrown navy beige','나일론 가죽','cross'),
      eco:   T('캔버스 백',1.8,[-30,45],'ame min','cream black navy khaki','캔버스','eco',.7),
      mess:  T('메신저백',2.7,[-30,45],'ame biz st','black dbrown khaki navy charcoal brown','나일론 가죽 캔버스','mess',.6),
      hobo:  T('숄더백',2.7,[-30,45],'min st','black dbrown charcoal khaki brown','가죽 나일론 스웨이드','hobo',.6),
      sling: T('슬링백',1.6,[-30,45],'st ame','black khaki charcoal navy grey','나일론 가죽','sling',.5),
      boston:T('보스턴백',2.8,[-30,45],'ame min biz','black dbrown navy khaki brown','가죽 나일론 캔버스','boston',.4),
      clutch:T('클러치',3.8,[-30,45],'biz min','black dbrown navy charcoal','가죽','clutch',.3),
    },
    scarf: {
      muff:  T('머플러',3.4,[-30,9],'min biz ame st','black charcoal grey lgrey cream oat beige camel navy dbrown khaki burgundy green mustard red rust mstripe mcheck','울 캐시미어','scarf'),
      thin:  T('얇은 스카프',3.2,[3,18],'min biz ame','navy charcoal grey beige cream burgundy khaki black dbrown','면 린넨 실크','thin',.5),
      neck:  T('넥워머',1.7,[-30,4],'st ame','black charcoal grey navy cream khaki','울 플리스','neck',.3),
      bandn: T('반다나',1.7,[6,30],'ame st','navy burgundy black red khaki cream','면','bandn',.3),
    },
    hat: {
      bean:  T('비니',1.8,[-30,11],'ame st min','black charcoal grey navy cream dbrown khaki burgundy red mustard','울','bean'),
      cap:   T('볼캡',1.6,[3,45],'st ame min','black navy khaki cream charcoal beige green burgundy','면','cap'),
      buck:  T('버킷햇',1.5,[8,45],'st ame','black khaki beige navy cream','면','buck',.6),
      short: T('숏비니',1.7,[-10,17],'st ame','black charcoal navy grey cream khaki burgundy','울 면','short',.6),
      camp:  T('캠프캡',1.5,[3,45],'st ame','black khaki navy beige cream charcoal','나일론 면','camp',.5),
      flat:  T('헌팅캡',3,[-10,22],'ame biz min','charcoal grey black navy dbrown beige khaki','울 트위드 면','flat',.4),
      beret: T('베레모',2.8,[-10,17],'min ame','black charcoal navy dbrown grey','울','beret',.12),
      fedora:T('페도라',3.8,[-5,24],'biz min','charcoal black dbrown navy grey beige','울','fedora',.05),
      trap:  T('귀달이 모자',1.5,[-30,0],'st ame','black khaki dbrown charcoal grey navy','나일론 울','trap',.5),
    },
    belt: {
      lea:   T('가죽 벨트',3.4,[-30,45],'min biz ame st','black dbrown brown','가죽','belt'),
      sue:   T('스웨이드 벨트',3,[-30,45],'ame biz','dbrown brown black','스웨이드','belt',.3),
      mesh:  T('메쉬 벨트',2.8,[10,45],'min ame biz','black dbrown brown navy','가죽 캔버스','mesh',.3),
      web:   T('웨빙 벨트',1.6,[-30,45],'st ame','black khaki navy beige','나일론 캔버스','web',.2),
    },
  };
  // 하위 카테고리. 여기 없는 칸은 종류를 나누지 않고 보여 준다
  const GROUPS = {
    outer: {코트:'balma coat dcoat pea duffle trench', 자켓:'blazer suede lea chore djack', 점퍼:'blou ma1 field wind fleece varsi hoodz', '패딩, 무스탕':'puffer lpuff light vest must', 가디건:'cardi'},
    top:   {니트:'knit turtle half cable polo kvest', 셔츠:'ox dress dshirt flan lshirt sshirt', 티셔츠:'henley pleat ltee mock breton rugby tee pique tank', '맨투맨, 후디':'sweat halfs hood'},
    bottom:{슬랙스:'slacks band summer', 면바지:'chino cord fatig cargo carp linen', 데님:'denim', '편한 바지':'jogger track para', 반바지:'shorts sshort dshort'},
    shoes: {스니커즈:'sneak nb runner retro gat court jordan canvas high slip', 구두:'derby oxf loafer tassel monk boat', 부츠:'chukka wally chel zip work hike ugg', '슬리퍼, 샌들':'uggs clog croc mule sandal slide'},
    bag:   {'손에 드는 가방':'tote brief eco boston clutch', '메는 가방':'pack cross mess hobo sling'},
  };
  for (const [k,G] of Object.entries(GROUPS)) { for (const [n,s] of Object.entries(G)) { G[n]=s.split(' '); G[n].forEach(t => TYPES[k][t].grp=n); } for (const t in TYPES[k]) if (!TYPES[k][t].grp) throw Error('묶음 없음 '+t); }
  // 고를 때 알아보기 쉽게 함께 보여 주는 대표 제품
  const EX = {top:{kvest:'셔츠 위에 입기', breton:'세인트 제임스', pique:'라코스테', halfs:'하프집 스웨트셔츠'}, bottom:{fatig:'군용 작업 바지', carp:'칼하트 더블 니', jogger:'스웨트 팬츠', para:'파라슈트 팬츠', sshort:'버뮤다 팬츠', denim:'리바이스 501'}, bag:{eco:'에코백', sling:'한쪽으로 메는 작은 가방', hobo:'호보백', boston:'더플백'}, hat:{short:'워치캡', camp:'5패널 캡', flat:'플랫캡', trap:'트래퍼 햇'}, belt:{web:'천 벨트', mesh:'꼬임 벨트'}, outer:{puffer:'노스페이스 눕시', lpuff:'벤치 파카', light:'유니클로 울트라 라이트 다운', ma1:'MA-1', field:'M-65', fleece:'파타고니아 레트로 X', varsi:'과잠', djack:'리바이스 트러커', trench:'매킨토시', dcoat:'단추 두 줄 롱 코트', duffle:'떡볶이 코트'}, shoes:{sneak:'커먼 프로젝트, 스탠 스미스', nb:'뉴발란스 990, 574', runner:'나이키 페가수스', retro:'오니츠카 타이거', gat:'아디다스 BW 아미', court:'에어 포스 1, 덩크 로우', jordan:'에어 조던 1 하이', canvas:'컨버스 로우', high:'컨버스 하이', slip:'반스 슬립온', derby:'닥터마틴 1461', chukka:'클락스 데저트 부츠', wally:'클락스 왈라비', work:'레드윙', ugg:'어그 클래식', uggs:'어그 타스만', croc:'크록스', clog:'버켄스탁 보스턴', sandal:'테바', slide:'아디다스 아딜렛'}};
  for (const k in EX) for (const t in EX[k]) TYPES[k][t].ex=EX[k][t];
  // ---------- 핏 ----------
  // 아우터와 상의는 같은 기준, 하의는 통의 모양으로 나눈다. FITW는 종류마다 고를 수 있는 핏과 나오는 비중(정핏 오버핏 크롭핏 / 스트레이트 와이드 벌룬). 0이면 고를 수 없다
  const FITS = {outer:{reg:'정핏',over:'오버핏',crop:'크롭핏'}, top:{reg:'정핏',over:'오버핏',crop:'크롭핏'}, bottom:{str:'스트레이트 핏',wide:'와이드 핏',ball:'벌룬 핏'}};
  const FITW = {
    outer:'balma=.8/1/0 coat=1/.8/0 dcoat=1/.7/0 pea=1/.5/0 duffle=1/.8/0 trench=.9/1/0 field=1/.8/0 lpuff=1/.6/0 light=1/.5/.5 vest=1/.4/.6 puffer=.8/.8/1 ma1=.8/.8/1 must=1/.7/.8 blou=1/.6/1 suede=1/.5/.8 lea=1/.5/.8 blazer=1/.6/.2 chore=1/.7/.6 djack=.8/.7/1 fleece=1/.8/.4 varsi=1/.8/.8 hoodz=.9/1/.6 cardi=1/.6/.6 wind=1/.8/.7',
    top:'knit=1/.8/.6 cable=1/.8/.5 kvest=1/.5/.7 turtle=1/.5/.3 half=1/.7/.5 henley=1/.5/.5 pleat=1/.7/.5 ox=1/.7/.3 dress=1/.3/0 lshirt=1/.9/.3 dshirt=1/.7/.4 flan=.9/1/.4 sweat=.9/1/.7 halfs=.9/1/.6 rugby=1/1/.4 hood=.8/1/.7 polo=1/.6/.6 ltee=1/.9/.5 mock=1/.5/.5 breton=1/.8/.5 tank=1/.3/.5 tee=1/1/.7 pique=1/.5/.5 sshirt=1/1/.7',
    bottom:'slacks=1/.9/.25 band=.9/1/.4 chino=1/.9/.45 denim=1/.9/.5 cord=1/.9/.4 fatig=1/.9/.4 cargo=1/1/.5 carp=1/1/.35 jogger=1/.8/.6 para=.6/1/.9 track=1/1/.5 summer=1/.9/.25 linen=1/1/.4 shorts=1/1/0 sshort=1/.9/0 dshort=1/1/0',
  };
  for (const k in FITW) { const ids=Object.keys(FITS[k]); for (const s of FITW[k].split(' ')) { const [t,w]=s.split('='); TYPES[k][t].fit=Object.fromEntries(w.split('/').map((v,i)=>[ids[i],+v]).filter(x=>x[1])); } for (const t in TYPES[k]) if (!TYPES[k][t].fit) throw Error('핏 없음 '+t); }
  const hasFit = (k,t,f) => typeof f==='string' && !!FITS[k] && Object.prototype.hasOwnProperty.call(TYPES[k][t]?.fit||{},f);
  const SLOTS = {inner:'이너', outer:'아우터', top:'상의', bottom:'하의', shoes:'신발', bag:'가방', scarf:'목도리', hat:'모자', belt:'벨트'};
  const OPTIONAL = ['inner','outer','bag','scarf','hat','belt'];
  const SID = Object.keys(SLOTS);
  const OCC = {work:{n:'출근',f:3.9}, week:{n:'주말',f:2.3}, date:{n:'데이트',f:3.3}};
  const STYLE = {all:'전체', min:'미니멀', biz:'비즈니스 캐주얼', ame:'아메카지', st:'스트릿'};

  // ---------- 출처 ----------
  const PS = 'https://www.permanentstyle.com/';
  const SRC = {
    look:{t:'선호 LOOK 1~7 (11/14 겨울 컬러조합 TOP 7)', k:'look', use:'아우터 1색, 하의 1색에 검정 가방과 어두운 신발로 묶는 구조'},
    gray:{t:'The Science of Style: In Fashion, Colors Should Match Only Moderately', by:'Gray 외, PLOS ONE, 2014', u:'https://doi.org/10.1371/journal.pone.0102772', k:'paper', use:'남성복은 완전히 맞춘 조합도, 완전히 다른 조합도 아닌 중간 매칭에서 평가가 가장 높음 (R2 = .28, p < .001)'},
    schl:{t:'Aesthetic response to color combinations', by:'Schloss, Palmer, Attention Perception & Psychophysics, 2011', u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3037488', k:'paper', use:'색 쌍 선호는 조화도가 62.3%를 설명. 조화도는 색상이 비슷하고 채도가 낮을수록 높음. 명도 차이가 클수록 선호'},
    cold:{t:'The cold-colour capsule', by:'Permanent Style, 2020', u:PS+'2020/12/the-cold-colour-capsule.html', k:'media', use:'다크브라운, 그레이, 크림, 블랙은 서로 자유롭게 바꿔 입을 수 있음'},
    casu:{t:'Colour combinations, from casual to formal', by:'Permanent Style, 2016', u:PS+'2016/05/colour-combinations-from-casual-to-formal.html', k:'media', use:'카키, 네이비, 크림 조합. 색은 유지하고 종류만 바꿔 격식 조절'},
    grej:{t:'Trousers to wear with grey jackets', by:'Permanent Style, 2016', u:PS+'2016/05/trousers-to-wear-with-grey-jackets-reader-question.html', k:'media', use:'네이비와 그레이 자켓의 하의 색. 상하의 명도 차이가 먼저'},
    tona:{t:'A Connolly tonal outfit: cream, grey and brown', by:'Permanent Style, 2019', u:PS+'2019/04/a-connolly-tonal-outfit-cream-grey-and-brown.html', k:'media', use:'그레이 코트, 크림 니트, 다크브라운 바지'},
    blac:{t:'Wearing black', by:'Permanent Style, 2020', u:PS+'2020/01/wearing-black.html', k:'media', use:'블랙은 채도가 낮은 색과 맞음. 검정 바지에는 검정 또는 다크브라운 신발'},
    theo:{t:'What colour theory can teach you about clothing', by:'Permanent Style, 2024', u:PS+'2024/01/what-colour-theory-can-teach-you-about-clothing.html', k:'media', use:'밝기가 다르거나 채도가 낮으면 색이 부딪히지 않음. 강한 색은 작은 면적에'},
    brgr:{t:'Suede, knit shirts and combining brown and green', by:'Permanent Style, 2026', u:PS+'2026/12/suede-knit-shirts-and-combining-brown-and-green.html', k:'media', use:'다크브라운 하의와 진한 초록 상의는 피함. 소재를 섞으면 해결'},
    caps:{t:'A complete capsule wardrobe', by:'Permanent Style, 2020', u:PS+'2020/06/a-complete-capsule-wardrobe.html', k:'media', use:'어두운 자켓에 밝은 바지. 목도리는 머스터드나 버건디로 포인트'},
    jack:{t:'If you only had five jackets', by:'Permanent Style, 2020', u:PS+'2020/09/if-you-only-had-five-jackets-a-capsule-collection.html', k:'media', use:'진한 초록은 다른 초록만 피하면 대부분과 맞음'},
    shoe:{t:'If you only had five shoes', by:'Permanent Style, 2019', u:PS+'2019/09/if-you-only-had-five-shoes-a-capsule-collection.html', k:'media', use:'브라운 스웨이드 로퍼와 처카의 범용성, 검정 로퍼'},
    wknd:{t:'The weekend capsule wardrobe', by:'Permanent Style, 2019', u:PS+'2019/11/the-weekend-capsule-wardrobe.html', k:'media', use:'블루 셔츠와 중청을 바탕으로 신발, 니트, 아우터만 교체'},
    warm:{t:'Wearing warm and cold colours', by:'Permanent Style, 2018', u:PS+'2018/04/wearing-warm-and-cold-colours.html', k:'media', use:'차가운 색일수록 격식 있어 보임'},
    musi:{t:'Learning to Use Color and Contrast', by:'Menswear Musings, 2019', u:'https://www.menswearmusings.com/learning-to-use-color-and-contrast/', k:'media', use:'명도가 비슷한 회색끼리는 탁해 보임. 네이비와 베이지, 브라운과 스카이블루, 카키와 버건디'},
    rmrs:{t:'How to Match Clothes Using the Color Wheel', by:'Real Men Real Style, 2026', u:'https://www.realmenrealstyle.com/color-wheel-menswear/', k:'media', use:'무채색 60, 보조색 30, 포인트 10. 가장 강한 색을 가장 작은 곳에. 2~3색에 무채색 추가'},
    dww: {t:'How to Color Outside of the Lines', by:'Die, Workwear, 2018', u:'https://dieworkwear.com/2018/06/01/how-to-color-outside-of-the-lines/', k:'media', use:'카키, 브라운, 네이비 자켓은 청바지와 베이지 치노에 서로 바꿔 입을 수 있음'},
    vg24:{t:'올겨울 기억해야 할 색 조합 5', by:'보그 코리아, 2024', u:'https://www.vogue.co.kr/2024/11/04/%EC%98%AC%EA%B2%A8%EC%9A%B8-%EA%B8%B0%EC%96%B5%ED%95%B4%EC%95%BC-%ED%95%A0-%EC%83%89-%EC%A1%B0%ED%95%A9-5/', k:'media', use:'카키와 브라운, 베이지와 버건디, 그레이와 브라운, 블랙과 네이비'},
    vgnv:{t:'겨울이라고 블랙과 네이비만 돌려 입을 이유는 없으니까요', by:'보그 코리아, 2026', u:'https://www.vogue.co.kr/2026/11/03/%EA%B2%A8%EC%9A%B8%EC%9D%B4%EB%9D%BC%EA%B3%A0-%EB%B8%94%EB%9E%99%EA%B3%BC-%EB%84%A4%EC%9D%B4%EB%B9%84%EB%A7%8C-%EB%8F%8C%EB%A0%A4-%EC%9E%85%EC%9D%84-%EC%9D%B4%EC%9C%A0%EB%8A%94-%EC%97%86%EC%9C%BC', k:'media', use:'네이비와 초콜릿, 그레이와 그린, 카키와 연청, 크림과 버건디'},
    vgto:{t:'올겨울에는 닮은 색끼리 입습니다', by:'보그 코리아, 2026', u:'https://www.vogue.co.kr/2026/12/09/%EC%98%AC%EA%B2%A8%EC%9A%B8%EC%97%90%EB%8A%94-%EB%8B%AE%EC%9D%80-%EC%83%89%EB%81%BC%EB%A6%AC-%EC%9E%85%EC%8A%B5%EB%8B%88%EB%8B%A4', k:'media', use:'베이지에서 브라운, 연회색에서 차콜로 잇는 톤온톤. 그레이에 레드 포인트'},
    vggr:{t:'다들 브라운을 떠나 그레이를 익히고 있습니다', by:'보그 코리아, 2026', u:'https://www.vogue.co.kr/2026/01/23/%EB%88%88%EC%B9%98%EC%B1%84%EC%85%A8%EB%82%98%EC%9A%94-%EB%8B%A4%EB%93%A4-%EB%B8%8C%EB%9D%BC%EC%9A%B4%EC%9D%84-%EB%96%A0%EB%82%98-%EA%B7%B8%EB%A0%88%EC%9D%B4%EB%A5%BC-%EC%9D%B5%ED%9E%88', k:'media', use:'2026 가을겨울 남성복의 그레이. 농도가 다른 그레이 겹치기'},
    gqpk:{t:'남자 옷장의 숨은 공식, 핑크', by:'GQ 코리아, 2026', u:'https://www.gqkorea.co.kr/2026/03/03/%EB%82%A8%EC%9E%90-%EC%98%B7%EC%9E%A5%EC%9D%98-%EC%88%A8%EC%9D%80-%EA%B3%B5%EC%8B%9D-%ED%95%91%ED%81%AC/', k:'media', use:'더스티핑크와 블랙, 차콜, 네이비, 연청, 브라운, 크림'},
    lila:{t:'The seven shirts I ordered last year', by:'Permanent Style, 2026', u:PS+'2026/04/the-seven-shirts-i-ordered-last-year.html', k:'abs', use:'라일락 셔츠는 그레이 전체, 특히 중간과 밝은 그레이에 맞음. 자켓은 네이비가 먼저, 다음이 그레이와 올리브'},
    lilg:{t:'Grey and lilac: Ralph Lauren style, in Cifonelli', by:'Permanent Style, 2020', u:PS+'2020/02/grey-and-lilac-ralph-lauren-style-in-cifonelli.html', k:'abs', use:'그레이와 라일락 조합'},
    ggbl:{t:'The Blazer Guide', by:"Gentleman's Gazette", u:'https://www.gentlemansgazette.com/navy-blazer-striped-club-guide/', k:'abs', use:'네이비 블레이저에 라벤더, 핑크 같은 옅은 셔츠 색'},
    gqbr:{t:'옷 잘입는 남자들의 옷장에는 이 6가지가 있다', by:'GQ 코리아, 2026', u:'https://www.gqkorea.co.kr/2026/01/14/%EC%98%B7-%EC%9E%98%EC%9E%85%EB%8A%94-%EB%82%A8%EC%9E%90%EB%93%A4%EC%9D%98-%EC%98%B7%EC%9E%A5%EC%97%90%EB%8A%94-%EC%9D%B4-6%EA%B0%80%EC%A7%80%EA%B0%80-%EC%9E%88%EB%8B%A4-%EA%B2%A8%EC%9A%B8-%ED%95%84', k:'media', use:'브라운 치노와 코듀로이 바지, 데님과 블랙 부츠'},
    mstr:{t:'2026 컬러 트렌드, 니트 한 장이면 충분', by:'무신사, 2026', u:'https://www.musinsa.com/content/1460825320132924732', k:'media', use:'블루 니트와 무채색, 그레이, 브라운. 크림과 블랙'},
    msco:{t:'58만 조회수가 알려주는 올봄 인기 코디', by:'무신사, 2026', u:'https://www.musinsa.com/content/1475353204361786440', k:'media', use:'베이지와 브라운으로 바지와 신발까지 톤 맞추기'},
    skin:{t:'Eye color is more important than skin color for clothing color aesthetics', by:'Perrett 외, St Andrews, 2023', u:'https://research-portal.st-andrews.ac.uk/en/publications/eye-color-is-more-important-than-skin-color-for-clothing-color-ae/', k:'abs', use:'옷 색 선택에서 피부색의 영향은 작음. 그래서 피부 톤 배점은 3점만 부여'},
    temp:{t:'기온별 옷차림 (MTN 뉴스)', by:'머니투데이방송, 2020', u:'https://news.mtn.co.kr/news-detail/2020092108575288112', k:'abs', use:'4도 이하 패딩과 두꺼운 코트, 5~8도 코트와 히트텍, 9~11도 자켓과 야상, 23도부터 반팔'},
    jean:{t:'Which Color Jeans Go With Everything?', by:'Real Men Real Style, 2026', u:'https://www.realmenrealstyle.com/match-jeans/', k:'media', use:'일부러 물을 뺀 청바지는 훨씬 캐주얼하고, 찢어진 스타일은 피하라는 안내. 데님 워싱의 격식에 반영'},
    pin: {t:'핀터레스트 남자 코디 핀 118개', by:'Pinterest', k:'pin', use:'서로 다른 핀 2개 이상에서 겹친 색 쌍과, 색이 부위별로 적힌 착장. 핀의 제목과 검색 요약으로 확인. 근거 비중은 매체 원문의 절반'},
    pn26:{t:'The intentional man: 2026 Men\u2019s Trend Report', by:'Pinterest Newsroom, 2026', u:'https://newsroom.pinterest.com/en-gb/news/men-trend-report-2026/', k:'media', use:'리포트에 실린 사진의 착장. 카키 니트 조끼와 크림 셔츠, 캐멀 자켓과 크림, 다크브라운 가죽 자켓과 블랙 터틀넥'},
    pn25:{t:'Pinterest Men\u2019s Trend Report', by:'Pinterest Newsroom, 2025', u:'https://newsroom.pinterest.com/news/the-pinterest-mens-trend-report', k:'media', use:'리포트에 실린 사진의 착장. 러스트 상의와 블랙 바지, 그린 후디와 버터옐로 볼캡'},
    esqd:{t:'감각 좋은 남성들의 데님 팬츠 활용법 4', by:'에스콰이어 코리아, 2026', u:'https://www.esquirekorea.co.kr/article/1899688', k:'media', use:'핏: 와이드에는 크롭 기장이나 타이트한 상의, 또는 박시한 셔츠. 벨트로 허리를 잡으면 실루엣이 또렷해짐. 스트레이트는 어디에나 맞는 기본'},
    gqfa:{t:'한국 남자들이 올가을 입어야 할 바지, 딱 정해드림', by:'GQ 코리아, 2026', u:'https://www.gqkorea.co.kr/?p=399285', k:'media', use:'핏: 여유 있는 스트레이트가 겉옷 여러 겹을 받쳐 줌. 오버사이즈 블레이저에는 더 넓은 바지. 바지가 너무 붙으면 상체 부피 때문에 다리가 가늘어 보임'},
    gqba:{t:'2026년 봄, 절대 입지 말아야 할 남자 바지와 입어야 할 바지 추천 10', by:'GQ 코리아, 2026', u:'https://www.gqkorea.co.kr/?p=367057', k:'media', use:'핏: 스트레이트로 돌아가는 흐름. 배럴 팬츠는 쉽게 입기 어려운 과감한 선택이라 벌룬 핏은 덜 추천'},
    vgbl:{t:'바람 잔뜩 들어간 팬츠! 올봄 거리를 점령한 이 실루엣의 정체', by:'보그 코리아, 2026', u:'https://www.vogue.co.kr/2026/03/09/%EB%B0%94%EB%9E%8C-%EC%9E%94%EB%9C%A9-%EB%93%A4%EC%96%B4%EA%B0%84-%ED%8C%AC%EC%B8%A0-%EC%98%AC%EB%B4%84-%EA%B1%B0%EB%A6%AC%EB%A5%BC-%EC%A0%90%EB%A0%B9%ED%95%9C-%EC%9D%B4-%EC%8B%A4%EB%A3%A8%EC%97%A3/', k:'media', use:'핏: 벌룬 팬츠에는 상의를 넣어 입거나 크롭. 위에서 볼륨을 잡아야 비율이 안정됨. 남성만을 위한 기사는 아님'},
    vgwd:{t:'와이드 팬츠 새롭게 입는 7가지 방법', by:'보그 코리아, 2025', u:'https://www.vogue.co.kr/2025/10/15/%EC%99%80%EC%9D%B4%EB%93%9C-%ED%8C%AC%EC%B8%A0-%EC%83%88%EB%A1%AD%EA%B2%8C-%EC%9E%85%EB%8A%94-7%EA%B0%80%EC%A7%80-%EB%B0%A9%EB%B2%95', k:'media', use:'핏: 하이웨이스트 와이드 팬츠와 크롭 가죽 봄버, 와이드 팬츠와 롱 코트. 남성만을 위한 기사는 아님'},
    mrpw:{t:'How To Get Wide-Leg Trousers Right', by:'MR PORTER', u:'https://www.mrporter.com/journal/fashion/wide-leg-pants-men-guide-25329258', k:'abs', use:'핏: 넓은 바지는 작은 상의로 균형을 잡음. 길고 늘어지는 옷보다 허리 바로 위에서 끝나는 박시한 니트'},
    rmrl:{t:'How To Dress Well With A Long Torso And Short Legs', by:'Real Men Real Style, 2026', u:'https://www.realmenrealstyle.com/long-torso-short-legs/', k:'media', use:'핏: 다리가 길어 보이려면 골반 바로 위에서 끝나는 짧은 자켓, 밑위가 긴 바지에 상의를 넣어 입기'},
    legb:{t:'The influence of leg-to-body ratio, arm-to-body ratio and intra-limb ratio on male human attractiveness', by:'Versluys 외, Royal Society Open Science, 2018', u:'https://doi.org/10.1098/rsos.171790', k:'paper', use:'핏: 키에서 다리가 차지하는 비율은 평균(0.491)보다 0.3~0.5 표준편차 긴 쪽을 선호. 옷이 아니라 몸 그림으로 한 실험이라, 허리선을 올리는 핏에 참고로만 사용'},
    unde:{t:'Should Your Undershirt Show?', by:'Real Men Real Style, 2026', u:'https://www.realmenrealstyle.com/should-undershirt-show/', k:'media', use:'흰 셔츠 안에는 피부색에 가까운 이너가 1순위, 회색이 2순위'},
  };

  // 색 쌍 근거: '출처: a+b a+b'
  const PAIR_TXT = `
cold: dbrown+black black+grey dbrown+grey charcoal+grey charcoal+dbrown grey+white white+charcoal cream+black cream+dbrown charcoal+cream black+charcoal black+lgrey dbrown+lgrey cream+grey beige+dbrown beige+black beige+charcoal navy+grey navy+cream khaki+dbrown khaki+cream khaki+black khaki+grey red+grey red+black red+dbrown
casu: khaki+navy khaki+cream navy+cream cream+dbrown navy+dbrown cream+white navy+white khaki+white
grej: navy+grey navy+lgrey navy+beige navy+brown navy+khaki navy+cream navy+dbrown grey+charcoal grey+cream grey+beige grey+brown grey+khaki cream+charcoal cream+brown cream+khaki
tona: grey+cream cream+dbrown grey+dbrown sky+cream sky+dbrown
blac: black+grey black+charcoal black+dbrown black+cream black+white black+lgrey black+ddenim black+khaki black+green grey+green
brgr: khaki+dbrown khaki+charcoal dbrown+charcoal
caps: navy+grey navy+beige navy+mdenim dbrown+grey dbrown+beige dbrown+mdenim sky+grey sky+beige sky+mdenim sky+navy sky+dbrown white+navy bstripe+navy bstripe+grey bstripe+mdenim bstripe+dbrown mustard+navy mustard+dbrown burgundy+navy burgundy+dbrown burgundy+grey green+beige green+grey green+mdenim cream+mdenim cream+beige
jack: green+navy green+grey green+beige green+cream green+dbrown green+mdenim green+sky green+black camel+navy camel+grey oat+navy oat+grey oat+mdenim
wknd: sky+mdenim oat+mdenim oat+sky charcoal+mdenim charcoal+oat dbrown+mdenim grey+mdenim white+mdenim brown+mdenim sky+charcoal khaki+mdenim
shoe: dbrown+navy dbrown+grey dbrown+beige dbrown+ddenim dbrown+mdenim black+navy black+grey black+charcoal
musi: navy+beige brown+sky burgundy+green khaki+burgundy khaki+navy grey+charcoal lgrey+charcoal beige+khaki
rmrs: navy+brown navy+dbrown navy+rust navy+mustard grey+burgundy khaki+beige khaki+cream cream+beige dbrown+cream dbrown+beige navy+sky charcoal+lgrey rust+ddenim camel+beige camel+khaki khaki+navy white+navy navy+burgundy camel+navy grey+rust sky+grey
dww: khaki+mdenim khaki+beige brown+mdenim brown+beige navy+mdenim navy+beige brown+grey navy+grey burgundy+brown burgundy+beige burgundy+khaki mustard+khaki mustard+navy cream+khaki cream+navy rust+khaki rust+navy beige+navy beige+charcoal beige+brown beige+mdenim cream+beige
vg24: khaki+brown khaki+dbrown beige+burgundy red+khaki grey+brown grey+dbrown charcoal+brown charcoal+dbrown black+navy
vgnv: navy+dbrown navy+brown grey+khaki grey+green khaki+ldenim mustard+plum cream+burgundy plum+black red+black
vgto: beige+brown beige+dbrown camel+dbrown camel+beige oat+brown oat+dbrown lgrey+charcoal lgrey+grey grey+charcoal black+grey black+charcoal grey+red brown+burgundy dbrown+burgundy brown+khaki
vggr: grey+charcoal lgrey+charcoal lgrey+grey grey+mdenim grey+ldenim grey+ddenim charcoal+ldenim
gqpk: pink+navy pink+ldenim pink+black pink+charcoal pink+brown pink+dbrown pink+cream pink+white
gqbr: brown+black brown+grey brown+navy dbrown+black dbrown+grey dbrown+navy mdenim+black ddenim+black ldenim+black
mstr: blue+black blue+grey blue+charcoal blue+brown blue+white blue+dbrown cream+black cream+white cream+beige
msco: beige+brown beige+dbrown camel+brown camel+beige oat+brown oat+beige
lila: lilac+grey lilac+lgrey lilac+charcoal lilac+navy lilac+khaki
lilg: lilac+grey
ggbl: lilac+navy pink+navy`;
  const EV = {}; const key = (a,b) => a<b ? a+'|'+b : b+'|'+a;
  const addEv = (a,b,s,w) => { const e = EV[key(a,b)] ||= {w:0,s:[]}; if (!e.s.includes(s)) e.s.push(s); e.w += w; };
  PAIR_TXT.trim().split('\n').forEach(l => { const [s,r] = l.split(': '); r.split(' ').forEach(p => { const [a,b]=p.split('+'); if(!COLORS[a]||!COLORS[b]) throw Error(p); addEv(a,b,s,1); }); });

  // 핀터레스트: 서로 다른 핀 2개 이상에서 확인한 색 쌍과 대표 핀 번호. 근거 비중은 매체 원문의 절반
  const PIN_W = .5, PIN = {}, pinUrl = id => 'https://www.pinterest.com/pin/'+id+'/';
  const PIN_TXT = `
navy+white=843580573994323059 grey+navy=843580573994323059 grey+white=843580573994323059 brown+grey=843580573994323059
charcoal+navy=843580573994553984 beige+sky=595319644498029365 beige+navy=595319644498029365 navy+sky=595319644498029365
brown+navy=595319644498029365 brown+dbrown=830914200006127667 black+navy=167970261086061166 burgundy+navy=167970261086061166
black+brown=485403666108858365 mdenim+navy=34551122137860712 mdenim+white=34551122137860712 ddenim+navy=404901822730851114
ddenim+white=404901822730851114 burgundy+ddenim=404901822730851114 dbrown+ddenim=474496510713013408 khaki+navy=828240187757287937
khaki+white=828240187757287937 brown+khaki=10203536650683142 camel+khaki=10203536650683142 brown+cream=325736985573018891
beige+brown=828521662745485417 beige+dbrown=608971180833080142 ldenim+white=127226758217861333 burgundy+grey=303570831157361239
beige+grey=28217935149576815 beige+white=28217935149576815 charcoal+grey=735846026622855158 black+khaki=392728030013329260
dbrown+khaki=392728030013329260 charcoal+khaki=52424783159380355 black+grey=390405861432132743 cream+navy=122793527344789406
black+charcoal=787285578658243349 black+white=351140102220802039 ddenim+grey=390405861422987981 black+camel=671599363178716220
grey+khaki=323062973249696647 khaki+mdenim=77053843609072597 brown+white=10766486603545658 brown+ddenim=10766486603545658
cream+white=240661173833226868 cream+dbrown=622693086022048741 black+cream=1003739835735889855 beige+black=390405861425585861
beige+camel=843580573995857835`;
  PIN_TXT.trim().split(/\s+/).forEach(l => { const [p,id]=l.split('='), [a,b]=p.split('+'); if(!COLORS[a]||!COLORS[b]) throw Error(l); PIN[key(a,b)]=id; addEv(a,b,'pin',PIN_W); });
  // 핀터레스트 공식 리포트 사진에서 확인한 색 쌍
  const REPORT_TXT = `
pn26: dbrown+black khaki+cream cream+dbrown khaki+dbrown camel+cream camel+dbrown sage+ddenim
pn25: rust+black black+beige green+butter green+beige khaki+white`;
  REPORT_TXT.trim().split('\n').forEach(l => { const [s,r]=l.split(': '); r.split(' ').forEach(p => { const [a,b]=p.split('+'); addEv(a,b,s,PIN_W); }); });

  // ---------- 레퍼런스 착장 (원문에 부위가 명시된 것만) ----------
  const g = (t,c,m) => ({t,c,m});
  const LOOKS = [
    {id:'L1',n:'LOOK 1',o:{outer:g('blou','charcoal','면'),top:g('turtle','black','울'),bottom:g('chino','beige','면'),shoes:g('retro','black','나일론'),bag:g('tote','black','가죽'),scarf:g('muff','mcheck','울'),belt:g('lea','black','가죽')}},
    {id:'L2',n:'LOOK 2',o:{outer:g('field','khaki','면'),top:g('henley','dbrown','면'),bottom:{...g('fatig','black','면'),f:'wide'},shoes:g('derby','black','가죽'),bag:g('tote','black','가죽'),scarf:g('muff','mstripe','울'),belt:g('lea','black','가죽')}},
    {id:'L3',n:'LOOK 3',o:{outer:g('blou','charcoal','울'),top:g('henley','black','면'),bottom:g('denim','cream','데님'),shoes:g('derby','black','가죽'),bag:g('tote','black','가죽'),belt:g('lea','black','가죽')}},
    {id:'L4',n:'LOOK 4',o:{outer:g('puffer','dbrown','코듀로이'),top:g('half','oat','울'),bottom:g('slacks','charcoal','울'),shoes:g('retro','black','나일론'),bag:g('tote','black','가죽'),scarf:g('muff','black','울')}},
    {id:'L5',n:'LOOK 5',o:{outer:g('balma','navy','울'),top:g('henley','dbrown','면'),bottom:g('denim','ldenim','데님'),shoes:g('derby','black','가죽'),bag:g('tote','black','가죽'),belt:g('lea','black','가죽')}},
    {id:'L6',n:'LOOK 6',o:{outer:g('must','brown','스웨이드'),top:g('knit','black','울'),bottom:g('fatig','black','면'),shoes:g('derby','black','가죽'),bag:g('tote','black','가죽'),scarf:g('muff','mstripe','울'),belt:g('lea','black','가죽')}},
    {id:'L7',n:'LOOK 7',o:{outer:g('ma1','khaki','나일론'),top:g('knit','black','울'),bottom:g('denim','mdenim','데님'),shoes:g('derby','dbrown','가죽'),bag:g('tote','black','가죽'),scarf:g('muff','black','울'),belt:g('lea','black','가죽')}},
  ];
  const m = (id,s,n,o) => ({id,s,n,o:Object.fromEntries(Object.entries(o).map(([k,v]) => { const [t,c]=v.split('/'); return [k,g(t,c,TYPES[k][t].m[0])]; }))});
  const MEDIA = [
    m('M1','casu','카키 야상, 네이비 니트, 크림 데님, 흰 스니커즈',{outer:'field/khaki',top:'knit/navy',bottom:'denim/cream',shoes:'sneak/white'}),
    m('M2','casu','카키 야상, 네이비 니트, 크림 바지, 브라운 스웨이드 로퍼',{outer:'field/khaki',top:'knit/navy',bottom:'slacks/cream',shoes:'loafer/dbrown'}),
    m('M3','tona','그레이 코트, 크림 니트, 다크브라운 바지와 로퍼',{outer:'balma/grey',top:'knit/cream',bottom:'slacks/dbrown',shoes:'loafer/dbrown',scarf:'muff/grey'}),
    m('M4','blac','차콜 코트, 블랙 터틀넥, 그레이 바지, 블랙 구두',{outer:'coat/charcoal',top:'turtle/black',bottom:'slacks/grey',shoes:'derby/black'}),
    m('M5','blac','그레이 자켓, 블랙 터틀넥, 진청, 블랙 부츠',{outer:'blazer/grey',top:'turtle/black',bottom:'denim/ddenim',shoes:'chel/black'}),
    m('M6','wknd','차콜 코트, 오트밀 니트, 중청, 브라운 처카',{outer:'balma/charcoal',top:'knit/oat',bottom:'denim/mdenim',shoes:'chukka/dbrown'}),
    m('M7','rmrs','네이비 블레이저, 스카이블루 셔츠, 그레이 바지, 브라운 스웨이드',{outer:'blazer/navy',top:'ox/sky',bottom:'slacks/grey',shoes:'loafer/brown'}),
    m('M8','rmrs','카키 야상, 크림 헨리넥, 베이지 치노, 탄 스웨이드 부츠',{outer:'field/khaki',top:'henley/cream',bottom:'chino/beige',shoes:'chukka/camel'}),
    m('M9','rmrs','다크브라운 스웨이드, 크림 터틀넥, 베이지 바지, 다크브라운 로퍼',{outer:'suede/dbrown',top:'turtle/cream',bottom:'slacks/beige',shoes:'loafer/dbrown'}),
    m('M10','caps','네이비 자켓, 블루 셔츠, 그레이 플란넬, 브라운 스웨이드 로퍼',{outer:'blazer/navy',top:'ox/sky',bottom:'slacks/grey',shoes:'loafer/dbrown'}),
    m('M11','caps','다크브라운 자켓, 블루 셔츠, 중청, 다크브라운 부츠',{outer:'blazer/dbrown',top:'ox/sky',bottom:'denim/mdenim',shoes:'chukka/dbrown'}),
    m('M12','brgr','초콜릿 스웨이드 자켓, 카키 니트 셔츠, 워싱 블랙 치노',{outer:'suede/dbrown',top:'polo/khaki',bottom:'chino/charcoal'}),
    m('M13','dww','브라운 스웨이드 블루종, 버건디 상의, 베이지 치노',{outer:'suede/brown',top:'knit/burgundy',bottom:'chino/beige'}),
    m('M14','gqpk','더스티핑크 셔츠, 네이비 슬랙스',{top:'ox/pink',bottom:'slacks/navy'}),
    m('M15','gqpk','더스티핑크 셔츠, 연청 데님',{top:'ox/pink',bottom:'denim/ldenim'}),
  ];
  // 핀터레스트 착장: 상의, 하의, 신발 색이 모두 적힌 핀에서 계절과 스타일이 겹치지 않게 고름
  const pn = (id,pid,n,o) => ({...m(id,'pin',n,o),u:pinUrl(pid)});
  const PINS = [
    pn('P1','843580573994553984','네이비 블레이저, 흰 셔츠, 차콜 바지, 브라운 로퍼',{outer:'blazer/navy',top:'dress/white',bottom:'slacks/charcoal',shoes:'loafer/brown'}),
    pn('P2','830914200006127667','네이비 블레이저, 스카이블루 셔츠, 브라운 치노, 다크브라운 로퍼',{outer:'blazer/navy',top:'ox/sky',bottom:'chino/brown',shoes:'loafer/dbrown'}),
    pn('P3','34551122137860712','네이비 블레이저, 흰 헨리넥, 중청, 버건디 태슬 로퍼',{outer:'blazer/navy',top:'henley/white',bottom:'denim/mdenim',shoes:'tassel/burgundy'}),
    pn('P4','608971180833080142','연청 셔츠, 베이지 치노, 다크브라운 로퍼와 벨트',{top:'dshirt/ldenim',bottom:'chino/beige',shoes:'loafer/dbrown',belt:'lea/dbrown'}),
    pn('P5','127226758217861333','스카이블루 셔츠, 연청, 흰 스니커즈',{top:'ox/sky',bottom:'denim/ldenim',shoes:'sneak/white'}),
    pn('P6','285345326387820435','네이비 하프집업, 차콜 바지, 다크브라운 로퍼',{top:'half/navy',bottom:'slacks/charcoal',shoes:'loafer/dbrown'}),
    pn('P7','374009944031922122','차콜 니트, 네이비 치노, 다크브라운 구두',{top:'knit/charcoal',bottom:'chino/navy',shoes:'oxf/dbrown'}),
    pn('P8','392728030013329260','블랙 니트, 카키 치노, 다크브라운 처카',{top:'knit/black',bottom:'chino/khaki',shoes:'chukka/dbrown'}),
    pn('P9','476255729325110312','블랙 피코트, 그레이 터틀넥, 블랙 바지, 블랙 첼시부츠',{outer:'pea/black',top:'turtle/grey',bottom:'slacks/black',shoes:'chel/black'}),
    pn('P10','363525001150539995','네이비 피코트, 흰 바탕 줄무늬 티, 브라운 치노, 다크브라운 부츠',{outer:'pea/navy',top:'breton/white',bottom:'chino/brown',shoes:'chel/dbrown'}),
    pn('P11','417708934165663122','네이비 필드 자켓, 데님 셔츠, 베이지 치노, 흰 스니커즈',{outer:'field/navy',top:'dshirt/mdenim',bottom:'chino/beige',shoes:'sneak/white'}),
    pn('P12','351140102220802039','카키 야상, 흰 티셔츠, 흑청, 블랙 첼시부츠',{outer:'field/khaki',top:'tee/white',bottom:'denim/black',shoes:'chel/black'}),
    pn('P13','240661173833226868','브라운 셔츠 자켓, 흰 티셔츠, 크림 바지, 흰 스니커즈',{outer:'chore/brown',top:'tee/white',bottom:'chino/cream',shoes:'sneak/white'}),
    pn('P14','390405861425585861','블랙 라이더 자켓, 그레이 터틀넥, 베이지 치노, 흰 하이탑',{outer:'lea/black',top:'turtle/grey',bottom:'chino/beige',shoes:'high/white'}),
    pn('P15','431712314264807516','네이비 니트, 진청, 브라운 스웨이드 처카',{top:'knit/navy',bottom:'denim/ddenim',shoes:'chukka/brown'}),
    pn('P16','924786104711578682','흰 폴로 셔츠, 카키 바지, 브라운 스니커즈',{top:'pique/white',bottom:'chino/khaki',shoes:'sneak/brown'}),
    pn('P17','585819864076672868','네이비 폴로 셔츠, 베이지 바지, 흰 스니커즈',{top:'pique/navy',bottom:'slacks/beige',shoes:'sneak/white'}),
    pn('P18','646196246540171562','그레이 폴로 셔츠, 네이비 반바지, 흰 캔버스화',{top:'pique/grey',bottom:'shorts/navy',shoes:'canvas/white'}),
    pn('P19','1120270476051703102','흰 린넨 셔츠, 크림 반바지, 크림 스니커즈',{top:'lshirt/white',bottom:'shorts/cream',shoes:'sneak/cream'}),
    m('P20','pn26','카키 니트 조끼, 크림 셔츠, 다크브라운 바지, 네이비 볼캡',{top:'kvest/khaki',bottom:'chino/dbrown',hat:'cap/navy'}),
    m('P21','pn26','캐멀 자켓, 크림 셔츠와 바지, 다크브라운 가죽 가방',{outer:'field/camel',top:'ox/cream',bottom:'chino/cream',bag:'boston/dbrown'}),
  ];
  const PINF = {pin:.92,pn26:.92,pn25:.92}; // 매체 원문(.95)보다 조금 낮게 계산
  const REFS = [...LOOKS.map(l => ({...l,s:'look'})), ...MEDIA, ...PINS];
  // 선호 LOOK의 색 쌍은 출처 2.2건으로 계산
  const flat = c => c==='mstripe'||c==='mcheck' ? null : c;
  LOOKS.forEach(l => { const ks = ['outer','top','bottom','shoes','bag','scarf']; ks.forEach((a,i) => ks.slice(i+1).forEach(b => { const x=l.o[a],y=l.o[b]; if(x&&y&&flat(x.c)&&flat(y.c)&&x.c!==y.c) addEv(x.c,y.c,'look',2.2); })); });

  // 피해야 할 쌍: 부위와 이유
  const AVOID = [
    {a:['top',['green']], b:['bottom',['dbrown','brown']], s:'brgr', x:'진한 초록 상의와 짙은 브라운 하의는 나무처럼 보이기 쉽습니다.'},
    {a:['outer',['green','khaki']], b:['bottom',['green','khaki']], s:'jack', x:'초록 계열은 다른 초록과 겹치지 않는 편이 낫습니다.'},
    {a:['top',['green','khaki','sage']], b:['bottom',['khaki']], s:'jack', x:'초록 계열은 다른 초록과 겹치지 않는 편이 낫습니다.'},
    {a:['outer',['navy']], b:['bottom',['navy']], s:'grej', x:'네이비 상하의는 짝이 안 맞는 정장처럼 보이기 쉽습니다.'},
    {a:['outer',['grey']], b:['bottom',['grey']], s:'grej', x:'같은 그레이 상하의는 명도 차이가 없어 탁해 보입니다.'},
    {a:['bottom',['black']], b:['shoes',['camel','brown','beige']], s:'blac', x:'검정 바지에는 검정이나 다크브라운 신발이 맞습니다.'},
  ];
  const avoidOf = o => AVOID.filter(r => o[r.a[0]]&&o[r.b[0]]&&r.a[1].includes(o[r.a[0]].c)&&r.b[1].includes(o[r.b[0]].c));

  // ---------- 점수식 ----------
  const W = {ref:38, mid:10, hue:14, light:12, point:10, leather:5, skin:3, fit:8};
  const WN = {ref:'레퍼런스 일치', mid:'중간 매칭', hue:'색상 조화', light:'명도 대비', point:'포인트 비율', leather:'가죽 색 통일', skin:'피부 톤', fit:'상황과 기온'};
  const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
  const memo = {};
  const theory = (a,b) => { // Schloss, Palmer 2011: 색상이 비슷하고 채도가 낮을수록 조화
    const A=COLORS[a],B=COLORS[b], sat=clamp(Math.min(A.C,B.C)/34), h=1-sat*(hueGap(a,b)/180), c=1-clamp((A.C+B.C-34)/110);
    return clamp(.72*h+.28*c);
  };
  const pair = (a,b) => {
    const k=key(a,b); if (memo[k]) return memo[k];
    const fa=flat(a)||'black', fb=flat(b)||'black', e = a===b ? null : EV[key(fa,fb)];
    const E=dE(a,b), th=theory(a,b);
    const r = a===b ? .74 : e ? .74+.26*(1-Math.exp(-e.w/1.7)) : .58*th;
    return memo[k]={r,th,E,e,sim:Math.exp(-E/25),dl:Math.abs(COLORS[a].L-COLORS[b].L)};
  };
  const area = o => o.outer ? {outer:.34,top:.13,bottom:.32,shoes:.07,bag:.07,scarf:.05,hat:.02} : {top:.43,bottom:.35,shoes:.08,bag:.08,scarf:.04,hat:.02};
  const PW = {outer_bottom:.26,outer_top:.2,top_bottom:.18,bottom_shoes:.17,outer_scarf:.08,top_scarf:.05,outer_hat:.03,top_hat:.02,bag_bottom:.03};
  const PWK = Object.entries(PW).map(([k,w]) => [...k.split('_'),w]);
  const simTo = (o,r) => { let s=0,w=0; for (const [k,x] of [['outer',.3],['top',.22],['bottom',.32],['shoes',.16]]) { const a=o[k],b=r.o[k]; if (!b) { if (a&&k==='outer') w+=x*.6; continue; } w+=x; if (a) s+=x*Math.exp(-dE(a.c,b.c)/20); } return s/w; };
  const nearest = (o,skip) => { let best=null; for (const r of REFS) { if (r.id===skip) continue; const s=simTo(o,r)*(r.s==='look'?1:PINF[r.s]||.95); if (!best||s>best.s) best={r,s}; } return best; };
  const midIndex = o => { const A=area(o), ks=Object.keys(A).filter(k=>o[k]); let s=0,w=0; for (let i=0;i<ks.length;i++) for (let j=i+1;j<ks.length;j++) { const x=A[ks[i]]*A[ks[j]]; w+=x; s+=x*pair(o[ks[i]].c,o[ks[j]].c).sim; } return w?s/w:0; };
  const cal = (() => { const v=REFS.map(r=>midIndex(r.o)), mu=v.reduce((a,b)=>a+b)/v.length, sd=Math.sqrt(v.reduce((a,b)=>a+(b-mu)**2,0)/v.length); return {mu,sd}; })();
  const BLK=['black','charcoal','navy'], BRN=['dbrown','brown','camel','burgundy'];
  const WARM={cream:1,oat:1,beige:1,camel:1,brown:1,dbrown:1,khaki:1,rust:1,mustard:1,burgundy:.6,green:.6,white:.3,black:.4,navy:.5,charcoal:.4,grey:.3,sky:.2,pink:.3,lilac:.2,sage:.8,butter:.9};
  const COOL={white:1,black:1,charcoal:1,grey:1,lgrey:1,navy:1,sky:1,blue:1,pink:.9,plum:1,burgundy:.8,bstripe:1,mstripe:1,mcheck:1,green:.6,cream:.5,dbrown:.4,khaki:.3,oat:.4,beige:.2,camel:.1,brown:.2,rust:.1,mustard:.1,lilac:1,sage:.5,butter:.3};
  // 워싱: 이름, 격식에서 빼는 값, 추천에 나오는 비중. 색은 전체 밝기로 따로 고른다
  const WASH={'데님':{n:'워싱 없음',f:0,w:1},'워싱 데님':{n:'은은한 워싱',f:.1,w:.6},'강한 워싱 데님':{n:'강한 워싱',f:.5,w:.12},'찢어진 데님':{n:'찢어짐',f:.9,w:.06}};
  // 한 종류 안에서 드문 소재의 비중
  const MW={sweat:{'나일론':.35}}, mw=(t,q)=>WASH[q]?.w??MW[t]?.[q]??1;
  const isDenim=(k,t)=>!!TYPES[k]?.[t]?.m.includes('데님'), fOf=(k,x)=>TYPES[k][x.t].f-(WASH[x.m]?.f||0), cloth1=x=>WASH[x.m]?'데님':x.m;
  // 크림, 화이트 데님은 워싱을 나누지 않는다
  const mats=(k,t,c)=>isDenim(k,t)&&['cream','white'].includes(c)?['데님']:TYPES[k][t].m;
  // 데님에서는 검정 계열을 흑청 이름으로 부른다
  const cname=(c,k,t)=>(isDenim(k,t)&&{black:'흑청',charcoal:'중흑청',grey:'연흑청'}[c])||COLORS[c].n;
  const TEX={울:'w',캐시미어:'w',플란넬:'fl',트위드:'tw',코듀로이:'co',데님:'d','워싱 데님':'d','강한 워싱 데님':'d','찢어진 데님':'d',면:'c',나일론:'n',가죽:'l',스웨이드:'s',린넨:'li',캔버스:'cv',썸머울:'sw',기능성:'t',폴리에스터:'p',플리스:'fe',실크:'si'};
  const SHEER=['ox','dress','lshirt','sshirt']; // 밝은 색이면 이너가 비치는 셔츠
  const inRange = (t,x) => t.r[0]<=x && x<=t.r[1];
  const tempOff = (t,x) => x<t.r[0] ? t.r[0]-x : x>t.r[1] ? x-t.r[1] : 0;

  function parts(o, cx, skip) {
    const A=area(o), ks=Object.keys(A).filter(k=>o[k]), P={};
    // 1 레퍼런스 일치
    let s=0,w=0; for (const [a,b,x] of PWK) if (o[a]&&o[b]) { w+=x; s+=x*pair(o[a].c,o[b].c).r; }
    const av=avoidOf(o), nr=nearest(o,skip);
    P.ref = clamp((.62*(w?s/w:0) + .38*nr.s) - .22*av.length);
    // 2 중간 매칭: 레퍼런스 착장 평균을 정점으로 하는 2차 곡선
    P.mid = clamp(1-((midIndex(o)-cal.mu)/(3*cal.sd))**2);
    // 3 색상 조화
    s=w=0; for (let i=0;i<ks.length;i++) for (let j=i+1;j<ks.length;j++) { const x=A[ks[i]]*A[ks[j]]; w+=x; s+=x*pair(o[ks[i]].c,o[ks[j]].c).th; } P.hue=clamp((s/w-.45)/.5);
    // 4 명도 대비
    const lc=(a,b) => { const q=pair(o[a].c,o[b].c); if (o[a].c===o[b].c) return cloth1(o[a])!==cloth1(o[b]) ? .72 : .5; const base=.45+.55*clamp(q.dl/45); return q.E<14 && !q.e ? Math.min(base,.35) : base; };
    P.light = o.outer ? .5*lc('outer','bottom')+.25*lc('outer','top')+.25*lc('top','bottom') : lc('top','bottom');
    // 5 포인트 비율
    const acc=new Set(), fam=new Set(); let aa=0; ks.forEach(k => { const c=COLORS[o[k].c]; if (c.fam!=='mono') fam.add(c.fam); if (c.acc) { acc.add(c.id); aa+=A[k]*clamp(c.C/40,.4,1.2); } });
    P.point = clamp((acc.size===0 ? .9 : acc.size===1 ? 1-clamp((aa-.1)*1.7,0,.7) : acc.size===2 ? .5-aa*.6 : .1) - Math.max(0,fam.size-3)*.35);
    // 6 가죽 색 통일
    const lea=['shoes','bag','belt'].filter(k=>o[k]&&['가죽','스웨이드'].includes(o[k].m)&&!(k==='shoes'&&(TYPES.shoes[o[k].t].grp==='스니커즈'||['ugg','uggs'].includes(o[k].t)))).map(k=>BLK.includes(o[k].c)?'k':BRN.includes(o[k].c)?'b':'x');
    P.leather = lea.length<2 ? .9 : new Set(lea).size===1 ? 1 : .5;
    // 7 피부 톤
    if (cx.skin==='warm'||cx.skin==='cool') { const M=cx.skin==='warm'?WARM:COOL, f=['top','scarf'].filter(k=>o[k]).map(k=>M[o[k].c]??.5); P.skin=f.reduce((a,b)=>a+b)/f.length; }
    // 8 상황, 기온, 소재, 스타일
    let ff=0,fw=0,tt=0,tn=0,st=0,sn=0; const tx=new Set();
    for (const k of SID) { const x=o[k]; if (!x||k==='belt'||k==='inner') continue; const t=TYPES[k][x.t], q=k==='hat'||k==='scarf'?.3:k==='bag'?.5:1; ff+=fOf(k,x)*q; fw+=q; tt+=clamp(tempOff(t,cx.temp)/6); tn++; if (cx.style!=='all') { st+=t.s.includes(cx.style)?1:0; sn++; } if (k==='outer'||k==='top'||k==='bottom') tx.add(TEX[x.m]); }
    const far=['outer','top','bottom','shoes'].reduce((n,k)=>n+(o[k]?Math.max(0,Math.abs(fOf(k,o[k])-OCC[cx.occ].f)-1.7):0),0), form=clamp(1.12-Math.abs(ff/fw-OCC[cx.occ].f)/1.9-far*.5), tmp=clamp(1-1.6*tt/tn), tex=tx.size>=2?1:.4;
    P.fit = sn ? .35*form+.3*tmp+.15*tex+.2*st/sn : .42*form+.38*tmp+.2*tex;
    if (o.outer?.t==='hoodz'&&o.top?.t==='hood') P.fit*=.4; // 후드가 두 겹
    return {P,av,nr};
  }
  function score(o, cx, skip) { const {P,av,nr}=parts(o,cx,skip); let s=0,w=0; for (const k in P) { s+=W[k]*P[k]; w+=W[k]; } return {v:100*s/w,P,av,nr}; }

  // ---------- 핏 짝 ----------
  // 위(아우터나 상의)와 아래(하의)의 어울림 0~1. 순서와 이유는 출처에서, 숫자는 이 프로그램에서 정했다
  const PAIRF = {
    'crop|str': {v:.9,  s:['rmrl','esqd'], x:'짧은 겉옷이나 상의가 허리선을 올려 다리가 길어 보입니다. 곧은 바지라 단정합니다.'},
    'crop|wide':{v:1,   s:['esqd','vgwd','mrpw'], x:'위가 짧을수록 넓은 바지와 길이 차이가 뚜렷합니다. 확인한 기사 3건이 함께 권하는 짝입니다.'},
    'crop|ball':{v:1,   s:['vgbl'], x:'아래로 부푼 부피를 짧은 상의가 위에서 잡아 줍니다.'},
    'reg|str':  {v:.96, s:['esqd','gqba'], x:'가장 기본인 짝입니다. 어떤 옷이든 크게 어긋나지 않습니다.'},
    'reg|wide': {v:.93, s:['esqd','mrpw'], x:'몸에 맞는 상의가 넓은 바지의 균형을 잡습니다. 상의를 넣고 벨트로 허리를 잡으면 더 또렷합니다.'},
    'reg|ball': {v:.9,  s:['vgbl'], x:'부푼 바지에는 몸에 맞는 상의를 넣어 입는 편이 안정적입니다.'},
    'over|str': {v:.92, s:['gqfa'], x:'큰 상의를 곧은 바지가 받쳐 줍니다. 바지가 몸에 붙으면 다리가 가늘어 보이니 스트레이트가 알맞습니다.'},
    'over|wide':{v:.8,  s:['gqfa','esqd'], x:'위아래를 모두 크게 입는 짝입니다. 오버사이즈 블레이저나 박시한 셔츠에 권하는 방식입니다. 위아래 부피 차이가 없어 이 프로그램은 조금 낮게 봅니다.'},
    'over|ball':{v:.5,  s:['vgbl'], x:'위아래 부피가 겹칩니다. 상의를 정핏이나 크롭핏으로 바꾸는 편이 낫습니다.'},
  };
  // 사용자가 고르는 핏 비율
  const SIL = {auto:{n:'알아서'}, up:{n:'짧게 & 넓게',u:['crop'],b:['wide','ball']}, easy:{n:'맞게 & 넓게',u:['reg'],b:['wide','ball']}, tidy:{n:'맞게 & 곧게',u:['reg'],b:['str']}, big:{n:'크게 & 곧게',u:['over'],b:['str']}, loose:{n:'크게 & 넓게',u:['over'],b:['wide']}};
  const LONG = ['balma','coat','dcoat','duffle','trench','lpuff','field','pea'], TUCKS = ['dress','mock','breton','rugby','tank','ox','lshirt','dshirt','flan','turtle','henley','pleat','tee','polo','sshirt','pique'];
  const f0 = (k,x) => x.f||Object.keys(FITS[k])[0];
  // 긴 겉옷은 열었을 때 보이는 상의가 비율을 정한다
  const upper = o => o.outer&&!LONG.includes(o.outer.t) ? 'outer' : 'top';
  function silOf(o, cx={}) {
    const b=f0('bottom',o.bottom), u=upper(o), uf=f0(u,o[u]), tf=f0('top',o.top), P=PAIRF[uf+'|'+b]; let v=P.v; const note=[];
    if (o.outer) { const of=f0('outer',o.outer);
      if (u==='top') v=.6*v+.4*PAIRF[of+'|'+b].v;
      else if (tf==='over'&&of!=='over') { v-=of==='crop'?.24:.12; note.push('상의가 겉옷 밖으로 길게 나옵니다. 상의를 정핏이나 크롭핏으로 바꾸면 정리됩니다.'); }
      else if (tf==='over') v-=.05; }
    if (cx.occ==='work') { if (b==='ball') { v-=.12; note.push('벌룬 핏은 출근 차림으로는 개성이 강합니다.'); } if (tf==='crop') v-=.05; }
    if (cx.style==='st'&&uf==='over'&&b==='wide') v+=.12;
    return {u,uf,b,known:!!(o[u].f&&o.bottom.f),...P,v0:P.v,note,v:clamp(v)};
  }
  // 어깨선부터 발끝까지에서 위에 보이는 옷이 차지하는 몫. 평균 체형으로 어림한 값
  function silRatio(o) { const u=upper(o), f=f0(u,o[u]); return u==='outer' ? {crop:.28,reg:.37,over:.41}[f] : {crop:.27,reg:TUCKS.includes(o.top.t)?.27:.36,over:.42}[f]; }
  // 정해지지 않은 핏을 채운다. 색과 종류는 바꾸지 않는다. 옷장에서 온 옷(id)은 핏을 모르면 그대로 둔다
  function dress(o, {cx={}, lock={}, seed=1, old=[]}={}) {
    const ks=['outer','top','bottom'].filter(k=>o[k]), R=rng(seed^0x51F17), pref=SIL[cx.sil]?.u?SIL[cx.sil]:null;
    const opts=ks.map(k => { const x=o[k], l=lock[k]?.f; if (x.f&&hasFit(k,x.t,x.f)) return [x.f]; if (hasFit(k,x.t,l)) return [l]; if (x.id) return [undefined]; return Object.keys(TYPES[k][x.t].fit); });
    let L=[{}]; ks.forEach((k,i) => { L=L.flatMap(q=>opts[i].map(f=>({...q,[k]:f}))); });
    const list=L.map(q => { const c={...o}; for (const k of ks) { const {f,...x}=o[k]; c[k]=q[k]?{...x,f:q[k]}:x; }
      const s=silOf(c,cx); let e=(s.v-1)/.07; for (const k of ks) if (q[k]) e+=Math.log(TYPES[k][o[k].t].fit[q[k]]);
      if (pref) { const can=['outer','top'].filter(k=>o[k]&&(q[k]||'reg')===pref.u[0]); if (!can.includes(s.u)) e-=can.length?4:12; if (!pref.b.includes(s.b)) e-=12; }
      old.slice(0,6).forEach((h,i) => { if (!h?.bottom?.f) return; const p=silOf(h,cx); if (p.uf===s.uf&&p.b===s.b) e-=1.3*Math.exp(-i/2); else if (p.b===s.b) e-=.35*Math.exp(-i/2); });
      return {c,w:Math.exp(e)}; });
    return draw(list,R).c;
  }

  // ---------- 생성 ----------
  const rng = seed => () => { seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const hash = s => { let h=2166136261; for (const c of s) h=Math.imul(h^c.charCodeAt(0),16777619); return h>>>0; };
  // 한 부위의 후보. lk: 사용자가 고정한 속성 {c,t,m}
  function candidates(slot, cx, lk={}, closet) {
    let own = cx.scope==='closet' ? (closet||[]).filter(i=>i.slot===slot) : null;
    if (own && own.length) {
      let L=own.map(i=>({c:i.c,t:i.t,m:i.m,f:i.f,id:i.id,w:1}));
      let f=L.filter(x=>(!lk.c||x.c===lk.c)&&(!lk.t||x.t===lk.t)&&(!lk.m||x.m===lk.m)); if (f.length) L=f; else if (lk.c||lk.t||lk.m) L=null;
      if (L&&lk.f) { const q=L.filter(x=>x.f===lk.f), r=L.filter(x=>!x.f&&hasFit(slot,x.t,lk.f)); L=q.length?q:r.length?r:lk.t?L:null; }
      if (L) { const ok=L.filter(x=>tempOff(TYPES[slot][x.t],cx.temp)<=3); return ok.length?ok:L; }
    }
    // 엄격한 조건부터 시도하고 후보가 없으면 상황, 스타일, 기온 순서로 조건을 푼다
    const core=['outer','top','bottom','shoes'].includes(slot), known=lk.c&&Object.values(TYPES[slot]).some(d=>d.c.includes(lk.c));
    const build = lv => { const L=[]; for (const [t,d] of Object.entries(TYPES[slot])) {
      if (lk.f&&!lk.t&&!hasFit(slot,t,lk.f)) continue;
      if (lk.t ? lk.t!==t : (lv<3&&!inRange(d,cx.temp)) || (lv<2&&cx.style!=='all'&&!d.s.includes(cx.style)&&slot!=='belt'&&slot!=='inner') || (lv<2&&cx.occ==='work'&&d.grp==='반바지') || (lv<1&&core&&Math.abs(d.f-OCC[cx.occ].f)>2.2)) continue;
      let tw=d.w*Math.exp(-(((d.f-OCC[cx.occ].f)/1.25)**2)/2); if (['inner','scarf','hat','belt'].includes(slot)) tw=d.w;
      for (const c of lk.c ? (d.c.includes(lk.c)||lk.t||!known?[lk.c]:[]) : d.c) { const M=lk.m?d.m.filter(q=>q===lk.m):mats(slot,t,c).filter(q=>lv>1||cx.occ!=='work'||!WASH[q]||WASH[q].f<.3), ws=M.reduce((s,q)=>s+mw(t,q),0); for (const mm of M) L.push({c,t,m:mm,w:tw*COLORS[c].p*(slot==='shoes'&&COLORS[c].acc?.4:1)*mw(t,mm)/(lk.m&&!WASH[mm]?d.m.length:ws)}); } } return L; };
    let L=[]; for (let lv=0;lv<3&&!L.length;lv++) L=build(lv); if (!L.length) L=build(3).sort((a,b)=>tempOff(TYPES[slot][a.t],cx.temp)-tempOff(TYPES[slot][b.t],cx.temp)); if (!L.length&&lk.m) return candidates(slot,cx,{...lk,m:undefined},closet);
    return L;
  }
  const draw = (L,R) => { let t=0; for (const x of L) t+=x.w; let r=R()*t; for (const x of L) if ((r-=x.w)<=0) return x; return L[L.length-1]; };
  const strip = x => x && {c:x.c,t:x.t,m:x.m,...(x.f?{f:x.f}:{}),...(x.id?{id:x.id}:{})};
  // 사용 여부 결정
  function presence(cx, lock, R) {
    const p={top:1,bottom:1,shoes:1,bag:1,belt:1}, x=cx.temp;
    p.outer = cx.outer==='on' ? 1 : cx.outer==='off' ? 0 : x<=16 ? 1 : 0;
    p.inner = cx.inner==='on' ? 1 : cx.inner==='off' ? 0 : x<=8 ? 1 : 0;
    p.scarf = x<=4 ? R()<.85 : x<=8 ? R()<.6 : 0;
    p.hat = cx.occ==='work' ? 0 : R()<(cx.occ==='week'?.35:.12) && x<=30;
    for (const k of SID) if (lock[k]) { if (lock[k].x===0) p[k]=0; else if (lock[k].x===1||lock[k].c||lock[k].t||lock[k].m||lock[k].f) p[k]=1; }
    return p;
  }
  // 최근 착용과 겹치는 정도
  function repeat(o, wear, today) {
    let pen=0; for (const h of wear||[]) { const d=Math.round((Date.parse(today)-Date.parse(h.d))/864e5); if (d<1||d>14) continue; let s=0,w=0;
      for (const [k,q] of [['outer',.3],['top',.4],['bottom',.3]]) { const a=o[k],b=h.o[k]; if (!a&&!b) continue; w+=q; if (a&&b) s+=q*(a.c===b.c?1:Math.exp(-dE(a.c,b.c)/9))*(a.t===b.t?1:.8); }
      const v=w?s/w:0, k=h.k??1; pen+=20*k*v*v*v*Math.exp(-(d-1)/4); if (['outer','top','bottom'].every(q=>(o[q]||{}).c===(h.o[q]||{}).c)) pen+=16; if (k===1&&d<=2&&o.top&&h.o.top&&o.top.c===h.o.top.c&&o.top.t===h.o.top.t) pen+=5; }
    return pen;
  }
  // 점수가 FLAT을 넘으면 거의 같은 값으로 본다. 최고점만 좇으면 늘 같은 색이 나오기 때문
  const FLAT=86, flatten=v=>v<=FLAT?v:FLAT+.12*(v-FLAT);
  // 최근에 보여 준 색과 겹치는 정도. seen은 최근 것부터
  function stale(o, seen) {
    if (!seen.length) return 0; let near=0, pen=0; const Z=seen.reduce((a,_,i)=>a+Math.exp(-i/6),0), S=[['outer',.33],['top',.33],['bottom',.27],['shoes',.07]];
    const f=[0,0,0,0]; seen.forEach((h,i) => { let s=0,w=0; S.forEach(([k,x],j) => { const a=o[k],b=h[k]; if (!a&&!b) return; w+=x; const q=a&&b?Math.exp(-dE(a.c,b.c)/9):0; s+=x*q; f[j]+=q*Math.exp(-i/6)/Z; }); near=Math.max(near,(w?s/w:0)*Math.exp(-i/10)); });
    S.forEach(([,x],j)=>pen+=x*f[j]); return 24*pen+9*near*near;
  }
  function beltFor(o,cands) { const br=[o.shoes,o.bag].filter(x=>x&&['가죽','스웨이드'].includes(x.m)&&BRN.includes(x.c)).length, bk=[o.shoes,o.bag].filter(x=>x&&BLK.includes(x.c)).length; const want = o.shoes&&['가죽','스웨이드'].includes(o.shoes.m)&&BRN.includes(o.shoes.c)&&br>=bk ? ['dbrown','brown'] : ['black']; return cands.find(x=>want.includes(x.c)&&x.t==='lea')||cands.find(x=>want.includes(x.c))||cands[0]; }
  function innerFor(o,cands,cx) { const lightShirt=o.top&&SHEER.includes(o.top.t)&&COLORS[o.top.c].L>78; const want=lightShirt?['oat','grey','white']:o.top&&COLORS[o.top.c].L<45?['black','grey','oat']:['white','grey','oat','black']; for (const c of want) { const f=cands.find(x=>x.c===c); if (f) return f; } return cands[0]; }

  function generate({cx, lock={}, seed=1, wear=[], seen=[], today, closet=[], n=150, climb=8}) {
    const R=rng(seed), C={}; for (const k of SID) C[k]=candidates(k,cx,lock[k]&&lock[k].x!==0?lock[k]:{},closet);
    const finish = o => { if (o._p.belt) o.belt=strip(beltFor(o,C.belt)); if (o._p.inner) o.inner=strip(innerFor(o,C.inner,cx)); return o; };
    const main=['outer','top','bottom','shoes','bag','scarf','hat'];
    const old=[...seen, ...wear.filter(h=>h.d<today).sort((a,b)=>a.d<b.d?1:-1).map(h=>h.o)].slice(0,12);
    // 옷장 옷처럼 핏이 이미 정해진 짝이 안 어울리면 뒤로 미룬다
    const misfit = o => { if (!o.top||!o.bottom?.f||!o[upper(o)].f) return 0; const u=upper(o), g=SIL[cx.sil]; return 26*Math.max(0,.9-silOf(o,cx).v) + (g?.u ? (g.u.includes(o[u].f)?0:9)+(g.b.includes(o.bottom.f)?0:9) : 0); };
    const val = o => { const s=score(o,cx); return flatten(s.v) - 12*s.av.length - repeat(o,wear,today) - stale(o,old) - misfit(o); };
    const pool=[];
    for (let i=0;i<n;i++) { const p=presence(cx,lock,R), o={_p:p}; for (const k of main) if (p[k]&&C[k].length) o[k]=strip(draw(C[k],R)); finish(o); pool.push({o,v:val(o)}); }
    pool.sort((a,b)=>b.v-a.v);
    const top=pool.slice(0,climb);
    for (const it of top) for (let pass=0;pass<2;pass++) for (const k of main) { if (!it.o[k]||C[k].length<2) continue; for (let j=0;j<12;j++) { const c=draw(C[k],R), o={...it.o,[k]:strip(c)}; finish(o); const v=val(o)+(R()-.5)*3; if (v>it.v) { it.o=o; it.v=v; } } }
    // 점수가 비슷한 후보 가운데 무작위로 골라 매일 달라지게 함
    top.forEach(t=>t.v=val(t.o)); top.sort((a,b)=>b.v-a.v); const best=top[0].v, cand=top.filter(t=>t.v>best-5); let tot=0; cand.forEach(t=>tot+=t.e=Math.exp((t.v-best)/2.2)); let r=R()*tot, pick=cand[0]; for (const t of cand) if ((r-=t.e)<=0) { pick=t; break; }
    const {_p,...o}=pick.o; const out={}; for (const k of SID) if (o[k]) out[k]=o[k]; return dress(out,{cx,lock,seed,old});
  }
  // 색을 하나씩 바꿨을 때의 점수. 색 고르는 화면에서 사용
  function colorScores(slot, o, cx, closet) {
    const own=new Set(Object.values(TYPES[slot]).flatMap(t=>t.c)), all=CID.filter(c=>own.has(c)||(!COLORS[c].pat&&!COLORS[c].denim)); const cur=o[slot];
    return all.map(c => { let x; if (cur&&(TYPES[slot][cur.t].c.includes(c)||!own.has(c))) x={...cur,c}; else { const L=candidates(slot,{...cx,scope:'all'},{c},closet).sort((a,b)=>b.w-a.w); x=strip(L[0]); } return {c,v:score({...o,[slot]:x},cx).v}; }).sort((a,b)=>b.v-a.v);
  }
  // 더 있으면 좋을 옷: 옷장에 한 벌 더했을 때 점수가 GOOD 이상인 새 조합이 몇 개 생기는지 어림한다.
  // 화면이 멈추지 않게 조금씩 계산하도록 작업 목록(jobs)과 정리 함수(pick)를 나눠 돌려준다
  const GOOD=88;
  function wish(cx, closet, seed=1, n=48) {
    const all={...cx,scope:'all'}, R=rng(seed), core=['outer','top','bottom','shoes'].filter(k=>k!=='outer'||(cx.outer!=='off'&&(cx.temp<=16||cx.outer==='on')));
    const pool={}, count={}, need={};
    for (const k of core) { const L=(closet||[]).filter(i=>i.slot===k&&tempOff(TYPES[k][i.t],cx.temp)<=2); need[k]=!L.length; count[k]=L.length||1; const C=need[k]?candidates(k,all):null; pool[k]=need[k]?Array.from({length:16},()=>strip(draw(C,R))):L.map(strip); }
    const out=[], jobs=[];
    for (const k of core) {
      const rest=core.filter(q=>q!==k), size=rest.reduce((a,q)=>a*count[q],1), mates=Array.from({length:n},()=>Object.fromEntries(rest.map(q=>[q,pool[q][R()*pool[q].length|0]])));
      const seen=new Map(); for (const x of candidates(k,all)) { const id=x.t+'|'+x.c, y=seen.get(id); if (!y||x.w>y.w) seen.set(id,x); }
      const mw=Math.max(...[...seen.values()].map(x=>x.w)), own=(closet||[]).filter(i=>i.slot===k);
      for (const x of seen.values()) {
        if (own.some(i=>i.t===x.t&&i.c===x.c)) continue;
        // 가진 옷과 색이나 종류가 겹칠수록 순위를 낮춘다
        const same=own.reduce((m,i)=>Math.min(m, dE(i.c,x.c)<12 ? (i.t===x.t||TYPES[k][i.t].grp===TYPES[k][x.t].grp ? .3 : .55) : i.t===x.t ? .75 : 1),1);
        jobs.push(() => { const it=strip(x); let g=0,b=-1,best=null; for (const m of mates) { const v=score({...m,[k]:it},cx).v; if (v>=GOOD) g++; if (v>b) { b=v; best=m; } }
          out.push({slot:k,...it,gain:size*g/n,share:g/n,need:need[k],mates:best,rank:(size*g/n+.02*b/100)*same*(x.w/mw)**.2*(need[k]?4:1)}); });
      }
    }
    // 한 칸에서 두 벌까지, 종류와 색이 겹치지 않게 고른다
    const pick = (lim=6) => { const L=[]; for (const x of out.sort((a,b)=>b.rank-a.rank)) { const s=L.filter(y=>y.slot===x.slot); if (s.length<2&&!s.some(y=>y.t===x.t||dE(y.c,x.c)<12)&&L.filter(y=>y.c===x.c).length<2) L.push(x); if (L.length===lim) break; } return L.sort((a,b)=>b.need-a.need||b.gain-a.gain); };
    return {jobs,pick};
  }
  const title = o => { const ak=o.outer?'outer':'top', a=o[ak], b=o.bottom, A=cname(a.c,ak,a.t); return a.c===b.c&&o.outer ? [A,cname(o.top.c,'top',o.top.t)] : [A,cname(b.c,'bottom',b.t)]; };

  return {FITS,hasFit,PAIRF,SIL,silOf,silRatio,upper,dress,WASH,isDenim,mats,cname,wish,GOOD,SHEER,COLORS,CID,TYPES,GROUPS,SLOTS,SID,OPTIONAL,OCC,STYLE,SRC,EV,LOOKS,MEDIA,PINS,PIN,pinUrl,REFS,AVOID,W,WN,cal,pair,key,score,generate,candidates,colorScores,title,repeat,hash,rng,simTo,midIndex,tempOff,dE,flat};
})();
if (typeof module!=='undefined') module.exports=Engine;
