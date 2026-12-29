'use strict';
// Original Chinese and English teaching labels based on the local evidence collection.
const PitDisplays=(()=>{
  const museum='https://www.bmy.com.cn/';
  const sources={
    site:museum+'pittwo.html',gallery:museum+'news/news/3374.html',
    excavation:'https://bmy.com.cn/news/news/796.html',plan:museum+'jingtai/bmyweb/ticketing.html',
    archer:museum+'impor_collections/438.html',horse:museum+'impor_collections/436.html',
    pair:museum+'news/news/2745.html',
    crossbow:'https://discovery.ucl.ac.uk/id/eprint/1412513/1/ant0880126.pdf',
    arrowheads:'https://discovery.ucl.ac.uk/id/eprint/1361957/',
    plates:museum+'impor_collections/425.html',vehicles:museum+'news/news/1788.html',
    otherPits:museum+'guide/scenic.html?tid=2',
    colour:'https://bmy.com.cn/news/news/993.html',
    figures:'https://www.travelchinaguide.com/attraction/shaanxi/xian/terra_cotta_army/warrior-types.htm',
    bronze:museum+'pithorse.html',driver:museum+'impor_collections/433.html',
    officer:museum+'impor_collections/441.html'
  };
  function entry(zh,en,cn,text,photos,source,art='photo'){
    return {zh,en,cn,text,photos:photos.split(' '),source:sources[source],art};
  }
  // Original catalogue order. A bookmarked number stays with its subject.
  const north=[
    entry('发现二号坑','The discovery of Pit 2',
      '1976年4月，考古人员在一号坑东端以北约20米处发现了二号坑。沿着护栏走一圈，看看坑的边缘在哪里转了个弯。',
      'In April 1976, archaeologists found Pit 2 about 20 metres north of the eastern end of Pit 1. Follow the railing. Where does the outline of the pit turn a corner?',
      'pit5','site'),
    entry('地下的木构建筑','A timber structure underground',
      '土隔墙把坑分成一道道过洞。原来架在上面的棚木已经朽坏，覆土上还留着一排排印痕。对照远景和近景，找出木头铺设的方向。',
      'Earthen partitions divided the pit into passages. Roof timbers have decayed, leaving parallel impressions in the earth. Which way did the timbers run across each passage?',
      'pit7 aug8','excavation'),
    entry('四个方阵','Four formations',
      '二号坑平面呈曲尺形。东北角是弓弩手，南部是战车，中部是混合方阵，西北部是骑兵。哪一组占的地方最宽？',
      'Look for four groups in the L-shaped pit. Archers occupy the northeast, chariots the south, mixed ranks the centre and cavalry the northwest. Which group takes up the widest stretch?',
      'aug23','plan','map'),
    entry('弓弩手的阵列','Ranks of archers',
      '立射俑环绕在外，跪射俑排列在内。比较两种姿势，想一想前后两排的人怎样才能同时看见前方。',
      'Standing archers form an outer ring around rows of kneeling archers. Compare the two poses. How could people in two successive rows both see ahead?',
      'mc41 mc025','pair','archers'),
    entry('战车与马队','Chariots and teams',
      '南部的八条过洞里，战车一辆接一辆。每辆车前有四匹陶马。木车腐朽后，你能从马匹的间距推测车的位置吗？',
      'Chariots followed one another along eight southern passages, each with four horses in front. Where the wooden vehicles have decayed, how might gaps between teams reveal where they stood?',
      'ms722','plan','team'),
    entry('车、步、骑的配合','Mixed ranks',
      '中部的战车、步兵和骑兵编在一起。沿一条过洞观察，哪些人跟在车后？哪些人身边有一匹带鞍的马？',
      'In the centre, chariots share the passages with infantry and cavalry. Trace a single file. Who follows a vehicle, and who stands beside a saddled horse?',
      'pit12','plan','file'),
    entry('骑兵方阵','The cavalry formation',
      '在西北部，骑兵俑站在马旁。看看马背上的鞍，再与战车前成组的陶马相比。你会用什么线索来区分它们？',
      'In the northwest, cavalrymen stand beside their horses. Compare the saddle on a riding horse with the horses grouped in front of a chariot. What clues tell the two groups apart?',
      'ms721','horse'),
    entry('看发髻，辨冠饰','Hair and headgear',
      '有的陶俑头发编成辫子，盘成发髻，有的戴冠。先看头顶，再看衣甲和手势。哪几处细节能帮助你判断身份？',
      'Some figures wear braided hair coiled into a knot. Others wear a cap. Look from the crown of the head to the armour and hands. Which details together suggest a role or rank?',
      'mc07 mc026 mc019','figures','portraits'),
    entry('考古现场','Working at the site',
      '考古人员先记录陶片出土的位置和方向，再研究哪些碎片能够拼在一起。想一想，如果只留下修复好的陶俑，我们会失去哪些线索？',
      'Archaeologists record where fragments lie and which way they face before studying how the pieces fit together. What clues would we lose if we kept only the restored figure?',
      'qin-16 todd164','excavation'),
    entry('陶俑原来的颜色','The colours of the figures',
      '陶俑烧成后，工匠在表面髹漆、施彩。出土后，漆层和颜料容易脱落。对照彩绘照片和其他陶俑，看看眉毛和衣领。',
      'After firing, artisans applied lacquer and pigments. These layers can flake away after excavation. Compare the brows and collar in the painted example with those on other figures.',
      'mc02 mc05','colour','portraits'),
  ];
  const east=[
    entry('铜弩机与木弩','Bronze and wood',
      '展柜里，铜弩机装在复原的木弩上。从弩臂的末端向前看，哪一部分是出土的铜器？复原的木件帮助你看懂了什么？',
      'The display sets a bronze trigger in a reconstructed wooden crossbow. Look along the stock. Which part is the surviving object? What does the replica help you see?',
      'gear-26 gear-27','crossbow'),
    entry('一排铜镞','Comparing arrowheads',
      '沿着扇形排列的铜镞，比较镞头和细长的铤。再看另一组箭。哪些部分的形状最相似？哪些细节会因拍摄角度而改变？',
      'Follow the fan of bronze points. Compare each tip and the narrow stem behind it. Look at the second group. Which shapes recur across both photographs?',
      'gear-29 gear-30','arrowheads'),
    entry('甲片怎样相连','Joining armour plates',
      '先观察武士俑胸前刻出的甲片，再看石甲上的小孔和肩部的层次。两种材料都表现了哪些细节？',
      'Start with the plates modelled on the warrior’s chest. Compare the holes and overlapping shoulder plates on the stone armour. Which details appear in both materials?',
      'mc027 mc56 mc512','plates','plates'),
    entry('从断面看陶俑','Inside a broken figure',
      '看看肩膀的断口和倒地陶俑的袖口。沿着断口找出内壁和外壁。只看完整陶俑的表面，哪些地方看不到？',
      'Look at the broken shoulder and the cuff of the fallen warrior. Trace the inner and outer edges. What can a break reveal about the figure’s construction?',
      'mc010 pit0','excavation')
  ];
  const south=[
    entry('车轮与车舆','Wheel and carriage',
      '这是供比较的铜车马。顺着轮辐从轮心看到轮缘，再找车轮与车舆相接的位置。侧面照片能帮助你看到哪些结构？',
      'These bronze vehicles offer a comparison. Follow a spoke from hub to rim. Where does the wheel meet the carriage? Which details are easiest to see from the side?',
      'ca13 ca15','vehicles'),
    entry('铜马的挽具','Harness in bronze',
      '比较铜马的正面和侧面。先找鼻梁上的带子，再沿马脸两侧往上看。把视线移到相邻的铜马，有哪些相同的装饰？',
      'Find the band across the nose of a bronze horse. Follow the straps up the sides of its face. Which fittings can you also see on the neighbouring horse?',
      'ca8 ca4','vehicles'),
    entry('找到同一匹陶马','Find the same horse',
      '近照里，陶马身侧有一个小洞，旁边有两处断腿。换到远景，沿隔梁下方寻找这些特征。哪两条线索最能说明这是同一匹马？',
      'Look for a small opening in the flank and two broken legs. Now search below the earthen wall in the wide view. Which two clues make the strongest match?',
      'pit1 qin-19','excavation'),
    entry('从砖地到覆土','From paving to roof',
      '从青砖地面开始，依次找出立柱、枋木、棚木和覆土。哪一层搭在两道隔墙之间？把示意图与照片中的柱痕对应起来。',
      'Start at the brick floor. Follow the posts, beams, roof timbers and covering earth. Which layer bridges the two walls? Find the marks left by posts in the photograph.',
      'todd71 aug16','excavation','structure'),
    entry('坡道的尽头','At the end of a ramp',
      '沿着坡道两侧的边缘看向坑底。把远景中的缺口和近照里的碎片对照起来。远景提供了哪些近照里没有的线索？',
      'Follow the edges of the ramp to the pit floor. Match the gap in the distant view to the fragments in the close-up. What does the wider view add?',
      'aug24 aug25','site')
  ];
  const west=[
    entry('比较一号坑与三号坑','Two other pits',
      '左图是一号坑，右图是三号坑。观察人与马之间的空隙，再回望二号坑。仅凭这两张照片，能确定二号坑中每匹马的位置吗？',
      'Pit 1 is on the left and Pit 3 on the right. Compare the spaces between people and horses. How much can these photographs tell us about a horse’s position in Pit 2?',
      'ms715 ms719','otherPits'),
    entry('隔梁边的残片','Fragments beside the wall',
      '沿隔梁往下看，找到散落的甲片和腿部残件。试着在纸上画出碎片朝向。哪些残件可能相连？还需要什么证据？',
      'Trace the wall down to the scattered armour and legs. Sketch the direction each fragment points. Which pieces might join? What further evidence would you need?',
      'aug21 todd79','excavation'),
    entry('从展廊到坑底','A route into the pit',
      '找出蓝色入口旁的楼梯，再找隔梁边的梯子。比较它们和游客所在的展廊。哪些设施是考古人员今天使用的？',
      'Find the stairs beside the blue doorway and the ladder against the earth wall. Compare them with the visitor gallery. Which features help archaeologists reach the pit today?',
      'aug4 aug18','gallery'),
    entry('保护棚与遮布','Shelters and covers',
      '沿保护棚的透明围板看向坑内，再观察白色遮布的边沿。哪些遗迹仍能看到？哪些地方需要另一张照片才能判断？',
      'Look through the panels of the enclosure. Then trace the edge of the white sheet. Which remains can you see? Where would another photograph help?',
      'aug3 aug7','gallery')
  ];
  const specimens=[
    entry('跪射俑','Kneeling archer',
      '右膝着地，左膝抬起。观察胸前交叠的甲片，再看肩膀与膝盖的方向。哪个部位转向一侧？',
      'The right knee rests on the ground and the left knee rises. Look at the overlapping plates on the chest. Are the shoulders turned in the same direction as the knees?',
      'mc41 mc025 mc05','archer'),
    entry('立射俑','Standing archer',
      '两脚分开，身体微转，双臂一前一后。比较立射俑的袍服和跪射俑的铠甲。衣着会怎样影响动作？',
      'The feet are apart, the torso turns and one arm reaches ahead of the other. Compare the robe with the kneeling archer’s armour. How might each affect movement?',
      'mc41','pair'),
    entry('高级军吏俑','Senior officer',
      '先看高冠，再看胸前的装饰。把这些细节与普通武士俑的装束作比较。只凭身高能判断军阶吗？',
      'Start with the tall headdress, then examine the decoration on the chest. Compare these details with an ordinary warrior’s clothing. Could height alone establish rank?',
      'mc03 mc017 mc019','figures'),
    entry('铠甲武士俑','Armoured warrior',
      '观察胸前和肩部的甲片。找出甲片相互连接的地方。手臂抬起时，哪些部位需要活动？',
      'Examine the plates across the chest and shoulders. Look for where they join. Which parts would need to move when the warrior raised an arm?',
      'mc027 mc08 mc026','figures'),
    entry('骑兵俑与鞍马','Cavalryman and saddled horse',
      '骑兵俑立在马旁。顺着马鞍往下看，一条带子绕过马腹，把鞍固定在背上。这个细节怎样说明这匹马的用途？',
      'The cavalryman stands beside his horse. Follow the saddle down to the strap that passes under the belly. What does this detail suggest about how the horse was used?',
      'ms721 ms722','horse'),
    entry('陶车马','Chariot horse',
      '看马头和马背，再看看带鞍的马。这里单独陈列一匹，回到南部方阵数一数，每辆车前并排站着几匹？',
      'Compare the head and back with those of a saddled horse. One horse stands here on its own. In the southern formation, how many stand abreast in front of each vehicle?',
      'ms722 pit1 ms721 ca4','plan'),
    entry('武士俑的姿态','The stance of a warrior',
      '从侧面看武士的双手，再看对面高级军吏俑交叠的双手。手势有何不同？照片能帮助你判断哪些细节？',
      'Look at the hands from the side. Compare them with the folded hands of the senior officer across the pit. What can you tell from the pose alone?',
      'mc08 mc017 mc03','figures'),
    entry('镜中的队列','Ranks in the mirror',
      '这是现代展陈的复原示意。先数一数最前排的陶俑，再比较身后逐渐变小的影像。怎样判断展柜里有几尊立体模型？',
      'This study recreates a modern museum display. Count the figures in front, then look for smaller images behind them. What clues tell you which figures are three-dimensional?',
      'mc017 mc027 mc08','gallery'),
    entry('一号铜车马','Bronze chariot No. 1',
      '数一数伞下的御手和车前的马。铜车马约为实物的一半大小。二号坑中战车的车体原为木制。哪些细节可以借鉴？',
      'Count the horses and find the standing driver. This bronze vehicle was made at about half scale. The war carts in Pit 2 had wooden bodies. Which details could help us picture them?',
      'ca9 ca11 ca12 ca15','bronze'),
    entry('御手与马厩跽坐俑','Driver and attendant',
      '左边的御手双手前伸，右边的马厩俑双手放在腿上。试着模仿他们的手势，哪一种适合握缰绳？',
      'The driver reaches forward. The kneeling stable attendant rests both hands on the thighs. Try the two poses. Which would let you hold the reins?',
      'ms722','driver'),
    entry('冠饰与官职','Caps, armour and duties',
      '从左向右依次为下级军吏俑上半身习作、中级军吏俑和文官俑。比较冠、衣袖与铠甲。照片未拍到下级军吏俑的双脚。',
      'From left to right, compare a junior officer, a middle-ranking officer and a civil official. Look at caps, sleeves and armour. The junior officer study ends where the photograph cuts off.',
      'mc017 mc024 mc019','officer'),
    entry('破口与陶胎','Inside the clay shell',
      '观察肩部的破口和两只断足。找出陶胎的内壁和底板上的裂纹。哪些边缘能从照片里看清？',
      'Look into the opening at the shoulder and trace the crack between the shoes. Which edges can you verify in the photographs? The two fragments are separate studies.',
      'mc010','excavation'),
    entry('倒下的武士与陶马','Fallen warrior and horse',
      '两幅缩景分别取自二号坑的照片。仔细看武士旁的残片和断裂的马身。展柜中的距离不能说明它们出土时的位置。',
      'These two small scenes use different photographs from Pit 2. Examine the fragments beside the warrior and the broken horse. Their spacing here tells us nothing about where they were found.',
      'pit0 pit1','excavation')
  ];
  // Offsets along the named walls of PitTwo, in metres. Long runs share
  // lighting, and short returns carry upright screens or smaller panels.
  const topics=[...north,...east,...south,...west],panels=[];
  function mount(section,group){
    for(const [index,wall,u,w,h=2.09,style='paper'] of group){
      panels.push({index,wall,u,w,h,style});
      topics[index].section=section;
    }
  }
  mount('西廊 / West gallery',[
    [0,'westGate',41.49,4.48,2.85,'discovery'],[19,'west',16.95,10.2],[20,'west',29.75,8.25],
    [21,'west',39.45,9.9],[22,'northwest',12.6,10.35]
  ]);
  mount('北廊 / North gallery',[
    [1,'westReturn',7.7,11.1],[8,'north',7.2,10.9],[5,'north',20,12.6],
    [6,'north',33.45,12.6],[7,'north',47.4,9.45]
  ]);
  mount('弓弩手与东廊 / Archers and east gallery',[
    [2,'archers',6.9,7.7],[3,'archers',17.45,11.9,2.09,'archers'],
    [10,'archers',31.7,13.45],[11,'corner',3.86,4.8,2.55,'study'],
    [12,'eastWall',11.3,10.75],[13,'eastWall',25.9,10.75],
    [16,'southReturn',20.8,10.4],[18,'eastGate',6.7,10.15]
  ]);
  mount('南廊 / South gallery',[
    [4,'eastGate',34.78,12.15,1.05,'team'],[15,'south',16.25,12.8,1.13,'strip'],
    [14,'south',41.5,14.4,1.13,'strip'],[17,'south',70.45,15.55,1.13,'structure'],
    [9,'westGate',10.5,1.32,2.56,'colour']
  ]);
  const caseStart=topics.length;
  const studyStart=caseStart+8;
  specimens.forEach((entry,i)=>topics.push({...entry,section:i<8?'展柜 / Display cases':'东廊教学展柜 / East study cases',caseIndex:i}));
  const route=[...panels.map(p=>p.index),...specimens.map((_,i)=>i+caseStart)];
  // A rail screen links to one relevant exhibit and locates the viewer.
  // Its zone on the plan is independent of the exhibit number.
  const zones={3:[79,7,33,39],4:[14,46,60,52],5:[7,27,71,19],6:[26,7,52,20]};
  const kiosks=[
    {topic:5,zone:5},{topic:4,zone:4},{topic:14,zone:4},{topic:3,zone:3},
    {topic:11,zone:3},{topic:19,zone:5},{topic:6,zone:6}
  ];
  // The existing sculptures stay available while near views stream in.
  // The mirror keeps its matching live silhouettes. Teaching cases have
  // their own lightweight geometry rather than a placeholder from the army.
  const cases=[
    [['warrior-4',1.28,0,-1.2]], [['bowman',1.79,0,-1.83]], [['officer',1.94,0,-Math.PI/2]],
    [['warrior-2',1.82,0,-1.56]], [['horse',1.70,-.44,-1.54,-.13],['rider',1.79,.55,-1.52,.42]],
    [['draught',1.69,0,.03]], [['mint-warrior',1.84,0,-Math.PI/2]],
    [['mint-warrior',1.81,-1.03,-1.54],['warrior-1',1.85,0,-1.57],['warrior-3',1.79,1.03,-1.59]],
    [],[],[],[],[]
  ];
  // Key, installed height (metres), local across, yaw, depth, raised support.
  // The individual figures face local +Z. The complete bronze team faces +X.
  const models=[
    [['kneeling',1.28,0,.08]], [['standing',1.79,0,.32]], [['general',1.94,0,0]],
    [['armored',1.82,0,.05]], [['horse',1.64,-.46,-.45,-.13],['rider',1.79,.59,-.1,.45]],
    [['draft',1.69,0,-1.26]], [['plain',1.84,0,-.13]], [],
    [['chariot',1.52,-.08,-.70,-.08]],
    [['driver',1.8,-.48,.16],['stable',.99,.52,-.22,0,.18]],
    [['junior',1.04,-1.08,.19,0,.59],['middle',1.86,0,0],['civil',1.8,1.08,-.17]],
    [['shoulder',.83,-.39,.14,0,.32],['boots',.19,.43,-.2,.05,.36]],
    [['fallen',.92,-.86,.12,0,.10],['ruin',.29,.81,-.12,.02,.25]]
  ];
  const captions={
    pit5:'二号坑展厅 / Pit 2 gallery', 'qin-16':'二号坑发掘现场 / Excavation in Pit 2',
    'qin-19':'二号坑遗址 / Pit 2 excavation',pit7:'棚木印痕 / Roof timber impressions',
    pit12:'二号坑全景 / Across Pit 2',pit1:'二号坑陶马 / Horses in Pit 2',
    pit0:'二号坑出土的陶俑 / Figure in Pit 2',mc41:'跪射俑侧面 / Kneeling archer in profile',
    mc025:'跪射俑面部 / Face of a kneeling archer',mc05:'跪射俑头部 / Kneeling archer’s head',
    mc02:'彩绘跪射俑 / Painted kneeling archer',ms721:'骑兵俑与鞍马 / Cavalryman with horse',
    ms722:'陶车马 / Terracotta chariot horse',mc03:'将军俑 / General',
    mc07:'发髻 / Hair knot',mc08:'武士俑侧面 / Warrior in profile',mc010:'陶俑残件 / Warrior fragment',
    mc026:'冠饰 / Headgear',mc027:'铠甲 / Armour',
    mc017:'军吏俑 / Officer',mc018:'军吏俑面部 / Officer’s face',mc019:'军吏俑冠饰 / Officer’s cap',
    'gear-26':'铜弩机与复原弩 / Bronze trigger with replica crossbow',
    'gear-27':'铜弩机与复原木件 / Bronze trigger with replica woodwork',
    aug3:'透明保护棚 / Conservation enclosure',aug4:'发掘入口 / Access stairs',
    aug7:'白色遮布旁的残片 / Fragments beside the sheet',aug8:'棚木下的探口 / Openings beneath the roof',
    aug16:'过洞与柱迹 / Passage and traces of posts',aug18:'梯子与通道 / Ladder and walkway',
    aug21:'隔梁旁的碎片 / Fragments beside the dividing wall',aug23:'二号坑全景 / Pit 2 gallery overview',
    aug24:'坡道远景 / Looking down the ramp',aug25:'坡道尽头的残片 / Debris at the foot of the ramp',
    todd71:'成排的柱痕 / Repeated post impressions',todd79:'散落的陶片 / Scattered terracotta',
    todd164:'带标签的残件 / Tagged fragments',mc56:'石甲的孔与连接 / Holes and links in stone armour',
    mc512:'石甲肩部 / Shoulder plates in stone',ca13:'铜车的车轮与车舆 / Bronze wheel and carriage',
    ca15:'铜车的轮辐与车盖 / Spokes and canopy',ca8:'铜马的挽具 / Harness on bronze horses',
    ms715:'对比 · 一号坑 / Pit 1 figures and horses',ms719:'对比 · 三号坑 / Pit 3 horses and surrounding space',
    ca11:'铜御手 / Bronze driver',ca12:'车轴 / Axle from behind',mc024:'文官俑 / Civil official',
    'gear-29':'秦代铜镞 / Qin bronze arrowheads','gear-30':'成组陈列的箭 / Arrows in a group',
    ca9:'对比 · 铜车马 / Comparison with a bronze chariot team',ca4:'对比 · 铜马 / Bronze horse for comparison'
  };
  return {topics,panels,route,kiosks,zones,cases,captions,caseStart,studyStart,models};
})();
if(typeof module!=='undefined')module.exports=PitDisplays;

// Every wall bay has its own label and artwork. Only exit signs share a face.
function buildPitDisplays(T,scene,hall,army,redraw){
  const {topics,cases,caseStart}=PitDisplays, G=PitTwo;
  const gallery=new T.Group(), targets=[],cache=new Map(), destinations=[];
  gallery.name='二号坑 • Pit 2 exhibition';
  scene.add(gallery);
  const photos={},type='"Songti SC","Noto Serif CJK SC",Georgia,serif';
  const loading=Object.entries(window.pitDisplayPhotos).map(([id,p])=>{
    const img=photos[id]=new Image();
    img.src=p.src;
    return img.decode();
  });
  // Render a small catalogue print directly from the same clay meshes as
  // the cases. A depth buffer preserves the hands, topknots and overlapping
  // armour in the three archer views and the coloured lightbox.
  const prints=new Map();
  function print(source,angle,colour=false){
    const key=source+angle+colour;
    if(!prints.has(key))prints.set(key,printPitFigure(army.sculpture(source),angle,colour));
    return prints.get(key);
  }
  function paint(kind,id,c){
    const p=PitDisplays.panels.find(p=>p.index===id);
    const dims={exit:[336,96],direction:[222,78],title:[1640,432],landscape:[1640,432],kiosk:[800,380],label:[322,1164],
      strip:[2496,222],structure:[2880,210],team:[2550,220],colour:[490,952],study:[940,500],discovery:[966,614]};
    const [w,h]=dims[kind]||[Math.round(380*p.w/p.h),380];
    c.width=w;c.height=h;
    const g=c.getContext('2d'),topic=topics[id],ink='#342a23',rust='#93412c',ivory='#fff7e9';
    function rect(x,y,a,b,color){g.fillStyle=color;g.fillRect(x,y,a,b);}
    function text(str,x,y,size,max,color=ink,font=type,align='left'){
      g.textAlign=align;g.fillStyle=color;g.font=size+'px '+font;g.fillText(str,x,y,max);
    }
    function lines(str,x,y,size,max,leading,color=ink,font=type){
      g.font=size+'px '+font;
      let row='';
      for(const word of str.includes(' ')?str.split(/(?<= )/):[...str]){
        if(g.measureText(row+word).width>max){text(row,x,y,size,max,color,font);row='';y+=leading;}
        row+=word;
      }
      text(row,x,y,size,max,color,font);
    }
    function photo(i,x,y,a,b){
      const img=photos[topic.photos[i]];
      if(!img?.naturalWidth)return;
      g.save();
      const scale=Math.max(a/img.width,b/img.height),u=a/scale,v=b/scale;
      g.drawImage(img,(img.width-u)/2,(img.height-v)*.41,u,v,x,y,a,b);
      g.restore();
    }
    const num=String(id+1).padStart(2,'0');
    function polygon(points,fill,stroke){
      g.beginPath();
      for(const [a,b] of points)g.lineTo(a,b);
      g.closePath();
      if(fill){g.fillStyle=fill;g.fill();}
      if(stroke){g.strokeStyle=stroke;g.stroke();}
    }
    function badge(x,y,r,fill='#302d29'){
      const octagon=s=>Array.from({length:8},(_,i)=>{
        const a=(i+.5)*Math.PI/4;
        return [x+s*Math.cos(a),y+s*Math.sin(a)];
      });
      polygon(octagon(r),fill);
      polygon(octagon(r*.93),null,'#d6bb87');
      if(kind==='paper'){
        text('二号坑',x,y-33,22,122,'#f2d395',type,'center');
        text(num,x,y+19,53,141,ivory,'Georgia','center');
        text('P I T   2',x,y+51,16,99,'#e6cfb2','Georgia','center');
        return;
      }
      text('秦  ·  '+num,x,y-19,r*.17,r*1.25,'#f2d395',type,'center');
      text(topic.zh,x,y+9,r*.26,r*1.58,ivory,type,'center');
      text(topic.en,x,y+32,r*.17,r*1.55,'#e6cfb2','Georgia','center');
    }
    function printAt(source,angle,x,base,height,colour=false){
      const fig=print(source,angle,colour);
      const width=fig.width*height/fig.height;
      g.drawImage(fig,x-width/2,base-height,width,height);
    }
    function imageBay(i,x,y,a,b,fit=false){
      const key=topic.photos[i],img=photos[key];
      if(!img?.naturalWidth)return;
      const caption=PitDisplays.captions[key];
      if(fit){
        if(kind==='study')rect(x,y,a,b,'#252221');
        const k=Math.min(a/img.width,b/img.height);
        g.drawImage(img,x+(a-img.width*k)*.5,y+(b-img.height*k)*.5,img.width*k,img.height*k);
      }else photo(i,x,y,a,b);
      text(caption,x+a/2,y+b+24,17,a-8,'#533a2c',type,'center');
    }
    function paper(){
      const grad=g.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#c9bca9');grad.addColorStop(.15,'#f6eee0');
      grad.addColorStop(.55,'#f8f3eb');grad.addColorStop(1,'#e1d5c3');
      rect(0,0,w,h,grad);
      for(let i=0;i<w;i+=244){
        const pool=g.createRadialGradient(i,0,0,i,0,230);
        pool.addColorStop(0,'#fffdf6c9');pool.addColorStop(1,'#ffffff00');
        rect(i-230,0,460,h,pool);
      }
    }
    if(kind==='direction'){
      rect(0,0,w,h,'#15221c');text('←　出口　→',111,54,37,175,'#6ef59f',type,'center');
    }else if(kind==='exit'){
      rect(0,0,w,h,'#185446');text('出口  EXIT',168,67,54,293,'#cdffed','sans-serif','center');
    }else if(kind==='title'){
      rect(0,0,w,h,'#0e0e14');
      g.shadowColor='#d8d8ff99';g.shadowBlur=17;
      text('弩 张　 车 驰　 骑 跃',820,207,158,1385,'#fffaff','"STKaiti","Kaiti SC",serif','center');
      ['FULLY DRAWN CROSSBOWS','CHARGING CHARIOTS','LEAPING CAVALRY'].forEach((s,i)=>
        text(s,820,284+i*40,36,850,'#fffaff','Georgia','center'));
    }else if(kind==='landscape'){
      // Original still for the panoramic screen above the far doors.
      const sky=g.createLinearGradient(0,0,0,h);
      for(const [t,color] of [[0,'#a6b8d9'],[.32,'#fff2dd'],[.56,'#d8a88b'],[1,'#774538']])sky.addColorStop(t,color);
      rect(0,0,w,h,sky);
      for(let j=0;j<5;j++){
        const ridge=[];
        for(let x=0;x<=w;x+=4){
          const y=170+21*j+.14*(370-Math.abs(x-820))+21*Math.sin(x*.011+j*2)+11*Math.sin(x*.022-j)+3*Math.cos(x*.31);
          ridge.push([x,y]);
        }
        polygon([...ridge,[w,h],[0,h]],['#ba9a9699','#b8867777','#ac736877','#a4716088','#894e434d'][j]);
      }
      g.globalAlpha=.58;
      for(let i=0;i<19;i++){
        const x=i*113-75,scale=49+65*(.5+.5*Math.cos(i*1.71));
        printAt('horse',-1.3,x,306+scale*.9,scale);
        printAt('rider',-1.48,x-17,260+scale*.91,scale*.97);
      }
      g.globalAlpha=1;
      for(let i=0;i<36;i++){
        const x=i*51,y=343+38*Math.sin(i*1.5),mist=g.createRadialGradient(x,y,1,x,y,122);
        mist.addColorStop(0,'#ffdbc465');mist.addColorStop(1,'#f7d9c100');
        rect(x-122,y-122,244,244,mist);
      }
    }else if(kind==='colour'){
      const glow=g.createRadialGradient(w/2,h/2,66,w/2,h/2,539);
      glow.addColorStop(0,'#faf8ea');glow.addColorStop(.69,'#acbed0');glow.addColorStop(1,'#34455c');
      rect(0,0,w,h,glow);
      printAt('officer',-1.45,w/2,830,769,true);
      text(topic.zh,w/2,872,32,421,ink,type,'center');
      text('配色示意 / Colour study',w/2,912,22,421,ink,type,'center');
    }else if(kind==='discovery'){
      // The introductory wall beside the doors has a group of brightly
      // coloured hard hats. Keep the actual excavation view in the label.
      paper();
      polygon([[466,143],[966,0],[966,273]],'#c7ac77');
      text(topic.zh,910,127,50,326,ivory,type,'right');
      text(topic.en,910,177,28,321,ivory,'Georgia','right');
      for(const [x,y,col] of [[126,204,'#dca82f'],[313,153,'#b44231'],[474,256,'#345378']]){
        g.save();g.translate(x,y);
        g.fillStyle='#ebbf97';g.beginPath();g.arc(0,22,54,0,Math.PI*2);g.fill();
        g.fillStyle=col;g.beginPath();g.arc(0,0,69,Math.PI,Math.PI*2);g.fill();
        rect(-78,-6,169,13,col);rect(-8,-76,16,60,col);
        for(const a of [-14,23])rect(a,22,5,7,ink);
        g.lineWidth=3;g.strokeStyle=ink;g.beginPath();g.arc(6,36,16,.34,2.55);g.stroke();
        g.restore();
      }
      imageBay(0,560,291,369,252);
      text('1976',55,386,63,206,rust,'Georgia');
      lines(topic.cn,55,425,21,460,29);
      lines(topic.text,55,520,19,460,24,'#594532','Georgia');
    }else if(kind==='study'){
      paper();
      text(topic.zh,w/2,64,40,850,ink,type,'center');text(topic.en,w/2,99,24,850,rust,type,'center');
      imageBay(0,36,128,423,300,true);imageBay(1,481,128,423,300,true);
    }else if(kind==='strip'||kind==='structure'||kind==='team'){
      rect(0,0,w,h,'#fff4da');
      badge(135,h/2,96);
      if(kind==='structure'){
        const src=document.createElement('canvas');
        drawPitStructure(src,id);
        for(let i=0;i<4;i++){
          const x=276+i*644;
          polygon([[x,0],[x+268,0],[x+544,h],[x+276,h]],i%2?'#ecd2a0':'#f5e2b9');
          g.drawImage(src,i*400+12,74,376,285,x+32,0,283,210);
          g.drawImage(src,i*400,358,400,109,x+288,59,295,81);
        }
      }else if(kind==='team'){
        // The chariot strip uses a side view followed by the actual file
        // in plan. The placement of wheels and traces is schematic.
        for(let i=0;i<4;i++){
          const x=307+i*397;
          rect(x,123,222,4,'#66472a');
          rect(x-26,69,85,41,'#967044');
          printAt('warrior-1',-.15,x+8,113,99);
          const u=x+20;
          g.lineWidth=4;g.strokeStyle='#73472b';g.beginPath();g.arc(u,130,38,0,Math.PI*2);g.stroke();
          g.lineWidth=1.5;
          for(let j=0;j<18;j++){
            const a=j*Math.PI/9;
            g.beginPath();g.moveTo(u,130);g.lineTo(u+37*Math.cos(a),130+37*Math.sin(a));g.stroke();
          }
          printAt('draught',-.1,x+202,171,133);
        }
        imageBay(0,1870,14,217,146);
        g.save();g.translate(2112,70);g.scale(.52,.59);drawPitFile(g,army.items,'team',0,0);g.restore();
      }else{
        for(let i=0;i<2;i++){
          const x=293+i*628;
          polygon([[x,0],[x+571,0],[x+640,h],[x+70,h]],'#ead3a6');
          imageBay(i,x+61,13,490,167);
        }
        lines(topic.cn,1617,72,29,804,37);
        lines(topic.text,1617,146,24,809,28,'#513c2a','Georgia');
      }
    }else if(kind==='archers'){
      paper();
      polygon([[0,0],[421,0],[793,190],[421,380],[0,380]],'#e4d7c7');
      imageBay(0,43,29,229,289,true);imageBay(1,281,29,285,289);
      text(topic.zh,658,89,42,423);text(topic.en,659,125,26,421,rust);
      lines(topic.cn,659,171,22,407,30);
      lines(topic.text,659,268,20,416,24,'#534333','Georgia');
      for(const [i,source,angle,label] of [[0,'bowman',-1.57,'正面 / Front'],[1,'bowman',-.23,'侧面 / Side'],[2,'warrior-4',-.37,'跪姿 / Kneeling']]){
        const x=1294+i*317;
        polygon([[x-149,80],[x,12],[x+149,80],[x+149,307],[x,375],[x-149,307]],'#e8ddce');
        printAt(source,angle,x,306,i===2?172:252);
        text(label,x,340,18,197,ink,type,'center');
      }
    }else if(kind==='paper'){
      paper();
      const {art,photos:ids}=topic;
      const first=art==='map'||[5,6,19].includes(id);
      if(first)badge(128,188,113);
      else{
        polygon([[62,87],[93,111],[93,265],[62,290],[31,265],[31,111]],'#854232');
        text('秦',62,171,31,41,ivory,type,'center');text(num,62,218,21,41,ivory,'Georgia','center');
      }
      const x=first?288:136;
      const span=art==='map'?387:Math.min(571,w*.34);
      const edge=x+span+61,room=w-edge-42;
      text(topic.zh,x,91,44,span);
      text(topic.en,x,131,28,span,rust,'Georgia');
      rect(x,150,span,1,'#b2956d');
      lines(topic.cn,x,186,20,span,28);
      lines(topic.text,x,278,18,span,21,'#554336','Georgia');
      if(art==='map'){
        drawPitPlan(g,edge,40,room,296);
      }else if(id===6){
        imageBay(0,edge,24,room*.47,310,true);
        printAt('horse',.04,edge+.71*room,319,244);
        printAt('rider',-1.57,edge+.92*room,319,260);
        text('复原示意 / Reconstruction',edge+.76*room,352,18,338,ink,type,'center');
      }else if(art==='file'){
        imageBay(0,edge,26,room-727,298);
        g.save();g.translate(w-722,130);g.scale(.85,.85);
        drawPitFile(g,army.items,art,0,0);g.restore();
      }else{
        const ratios=ids.map(k=>photos[k]?.naturalWidth/photos[k]?.naturalHeight||1);
        const sum=ratios.reduce((a,b)=>a+b,0);
        const inset=[7,10,12,13,18,20,22].includes(id);
        let next=edge;
        for(let i=0;i<ids.length;i++){
          const a=(room-16*(ids.length-1))*(.3/ids.length+.7*ratios[i]/sum);
          if(inset){
            const b=Math.min(179,a*.46),cx=next+a/2;
            polygon([[cx,14],[cx+b,93],[cx+b,281],[cx,368],[cx-b,281],[cx-b,93]],i%2?'#eddec8':'#dfc599');
          }
          const pad=inset?24:0;
          imageBay(i,next+pad,30+pad,a-pad*2,289-2*pad,art==='portraits'||id===10);
          next+=a+16;
        }
      }
    }else if(kind==='kiosk'){
      rect(0,0,w,h,'#e6dcc8');rect(0,0,14,h,rust);
      text('二号坑   /   PIT 2     ·     '+num,51,67,26,290,rust);
      text(topic.zh,49,159,46,315);text(topic.en,50,209,30,303);
      rect(51,254,270,2,'#baa389');
      text('轻触查看',51,300,23,290,rust);
      text('Tap to explore  ↗',51,337,24,275,rust);
      g.save();g.translate(394,44);g.scale(2.98,2.98);
      for(const r of [...G.ramps,...G.cuts])rect(...r.slice(0,4),'#96836f');
      const site=PitDisplays.kiosks.findIndex(k=>k.topic===id);
      const {zone}=PitDisplays.kiosks[site];
      rect(...PitDisplays.zones[zone],rust);
      for(const r of G.banks)rect(...r.slice(0,4),'#eadfc7');
      const [a,b,width,depth]=G.props[site];
      g.beginPath();g.arc(a+width/2,b+depth/2,3,0,Math.PI*2);
      g.fillStyle='#1d665d';g.fill();g.strokeStyle=ivory;g.lineWidth=1;g.stroke();
      g.restore();text('↑ N',703,331,26,60);
    }else{
      rect(0,0,w,h,'#ebe3d0');
      text('秦　 /　 QIN',27,75,24,234,rust);
      rect(29,104,264,2,'#a48760');
      text(topic.zh,26,189,44,269);text(topic.en,28,238,29,266);
      lines(topic.cn,29,337,23,264,33);
      lines(topic.text,29,636,23,264,31,'#46392b','Georgia');
      text(id>=PitDisplays.studyStart?'教学    /    STUDY':'二号坑    /    PIT 2',28,1103,21,184,rust);
      text(num,295,1103,22,52,rust,'Georgia','right');
    }
  }
  function material(kind,id){
    const key=kind+id;
    if(!cache.has(key)){
      const canvas=document.createElement('canvas');
      paint(kind,id,canvas);
      const map=new T.CanvasTexture(canvas);
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      cache.set(key,{kind,id,mat:new T.MeshBasicMaterial({map,fog:false})});
    }
    return cache.get(key).mat;
  }
  const plane=new T.PlaneGeometry(),cube=new T.BoxGeometry();
  function add(geo,mat,x,y,z,w,h,d=1){
    const o=new T.Mesh(geo,mat);
    o.position.set(x,y,z);o.scale.set(w,h,d);gallery.add(o);return o;
  }
  function target(o,index){
    o.userData.topic=index;targets.push(o);
  }
  const wash=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){
      float pool=(1.-smoothstep(.43,1.,abs(p.x)))*(1.-smoothstep(0.,1.,abs(p.y)));
      gl_FragColor=vec4(1.,.81,.56,.095*pool);
    }`});
  for(const site of hall.sites){
    const {kind,index,x,y,z,turn,pitch=0,w,h}=site;
    const o=add(plane,material(kind,index),x,y,z,w,h);
    o.rotation.set(pitch,turn,0,'YXZ');
    if(kind==='kiosk')o.translateZ(.046);
    if(index!==null)target(o,index);
    if(kind==='kiosk'||kind==='exit'||kind==='direction')continue;
    const glow=add(plane,wash,x+1.1*Math.sin(turn),5.008,z+1.1*Math.cos(turn),w+1.35,5.25);
    glow.rotation.set(-Math.PI/2,turn,0,'YXZ');
    if(index!==null)destinations[index]=()=>G.panelView(site,innerWidth/innerHeight);
  }
  Promise.allSettled(loading).then(()=>{
    for(const {mat,kind,id} of cache.values())if(['paper','archers','team','strip','study','discovery'].includes(kind)){
      paint(kind,id,mat.map.image);mat.map.needsUpdate=true;
    }
    prints.clear();
    redraw();
  });
  const clay=new T.ShaderMaterial({
    uniforms:{sand:{value:hall.noise}},
    vertexShader:`
      attribute float ao;
      varying float shade;
      varying vec3 N,P;
      void main(){
        shade=ao;
        N=normalize(mat3(modelMatrix)*normal);
        P=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      uniform sampler2D sand;
      varying float shade;
      varying vec3 N,P;
      void main(){
        vec3 n=normalize(N),eye=normalize(cameraPosition-P);
        vec2 uv=P.xy+P.z*vec2(.54,-.67);
        vec3 grain=texture2D(sand,uv*.76).xyz+texture2D(sand,uv*3.9).xyz-1.;
        float light=.43+.17*n.y+.79*max(dot(n,normalize(vec3(-.63,1.,.54))),0.)
                    +.4*max(dot(n,normalize(vec3(.5,.4,-1.))),0.)+.1*max(0.,dot(n,eye));
        vec3 c=mix(vec3(.74,.56,.43),vec3(.59,.55,.50),.43+grain.x*.9);
        c*=light*(.21+.79*shade)*(1.+dot(grain,vec3(.18,.18,.16)));
        gl_FragColor=vec4(c+.11*pow(1.-abs(dot(eye,n)),3.),1.);
      }`
  });
  // Thin low-iron glazing. Approximate room reflections by intersecting the
  // reflected ray with the actual pendant grid and portal screens. This avoids
  // a second rendering of the entire formation for each face of each case.
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec3 P,N;
      void main(){
        P=(modelMatrix*vec4(position,1.)).xyz;N=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      varying vec3 P,N;
      float rect(vec2 p,vec2 extent,float blur){
        vec2 c=1.-smoothstep(extent-blur,extent+blur,abs(p));
        return c.x*c.y;
      }
      void main(){
        vec3 v=normalize(P-cameraPosition),n=normalize(N),r=reflect(v,n);
        float edge=pow(1.-abs(dot(v,n)),3.);
        vec2 roof=P.xz+r.xz*(11.85-P.y)/max(.01,r.y);
        float lamp=length(mod(roof+vec2(10.,9.),12.)-6.);
        float glint=(1.-smoothstep(.09,.43,lamp))*smoothstep(.04,.35,r.y);
        vec2 grid=abs(fract((roof+vec2(4.,3.))*.25)-.5);
        float truss=(1.-smoothstep(.008,.025,min(grid.x,grid.y)))*smoothstep(.06,.29,r.y);
        float t=(r.x>0.?95.-P.x:P.x+2.)/max(abs(r.x),.001);
        vec2 wall=P.zy+t*r.zy;
        float screen=rect(wall-vec2(73.,9.87),vec2(6.93,1.85),.2)*step(52.,P.z);
        float panels=rect(vec2(mod(wall.x,13.)-6.5,wall.y-6.7),vec2(4.6,.95),.21);
        float band=.14*smoothstep(.56,.97,sin(7.*r.x+4.*r.z));
        vec3 col=mix(vec3(.3,.56,.62),vec3(.95,.83,.68),glint+panels*.61);
        col=mix(col,vec3(.82,.85,1.),screen);
        gl_FragColor=vec4(col,.021+.19*edge+.4*glint+.043*truss+.09*screen+.059*panels+.15*band);
      }`
  });
  const shadow=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){gl_FragColor=vec4(.035,.029,.033,.89*exp(-4.*dot(p,p)));}`});
  // In the south alcove only, the back of the case shows receding images
  // of the three foreground figures. Move the images with the sightline
  // through the pane, so they are occluded by the jambs as the visitor walks.
  function mirroredBack(models,w,h){
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=680;
    const ctx=canvas.getContext('2d');
    for(const [source,size,u,yaw] of models){
      const img=print(source,-yaw),height=size/h*680,width=height*img.width/img.height;
      ctx.drawImage(img,(.5+u/w)*1024-width/2,680-height,width,height);
    }
    return new T.ShaderMaterial({
      uniforms:{figures:{value:new T.CanvasTexture(canvas)},span:{value:new T.Vector2(w,h)}},
      vertexShader:`varying vec2 p;varying vec3 dir;
        void main(){
          p=uv;
          vec4 v=modelMatrix*vec4(position,1.);
          dir=v.xyz-cameraPosition;
          gl_Position=projectionMatrix*viewMatrix*v;
        }`,
      fragmentShader:`varying vec2 p;varying vec3 dir;
        uniform sampler2D figures;uniform vec2 span;
        void main(){
          vec2 slope=vec2(-dir.x,dir.y)/(max(.01,dir.z)*span);
          vec3 c=vec3(.029,.039,.046);
          for(int k=6;k>0;k--){
            float j=float(k);
            vec2 uv=p+slope*j*1.24;
            if(uv.y<0.||uv.y>1.)continue;
            vec4 layer=texture2D(figures,vec2(fract(uv.x),uv.y));
            c=mix(c,layer.rgb*vec3(1.18,1.45,1.66),layer.a*exp(-j*.23));
          }
          gl_FragColor=vec4(c,1.);
        }`
    });
  }
  const pale=new T.MeshLambertMaterial({color:0xc1bfb2,emissive:0x5c6164});
  const specimens=PitCaseModels.create(T,gallery,shadow,redraw);
  const blocks=[],block=new T.Object3D();
  G.displays.forEach(({x,z,w,d,turn,at,labelU,labelV,mirror},i)=>{
    const id=i+caseStart;
    function box(color,y,width,height,depth,u=0,v=0){
      const [a,b]=at(u,v);
      block.position.set(a,y,b);block.rotation.y=turn;block.scale.set(width,height,depth);
      block.updateMatrix();blocks.push([block.matrix.clone(),color]);
    }
    const black=0x0c0c10,edge=0x25242a,rim=0x4b433d;
    const top=mirror?7.52:({0:7.64,8:7.49,11:6.97,12:6.80})[i]||8.01,base=mirror?5.115:5.449;
    add(plane,shadow,x,5.009,z,w+2.6,d+2.6).rotation.set(-Math.PI/2,turn,0,'YXZ');
    box(black,5.039,w-.108,.078,d-.108);
    if(mirror){
      box(black,5.09,w,.05,d);
      const [a,b]=at(0,-d/2+.01);
      add(plane,mirroredBack(cases[i],w,top-base),a,(top+base)/2,b,w,top-base).rotation.y=turn;
      for(const sign of [-1,1])box(0x241e1b,(base+top)/2,.038,top-base,d,sign*w/2);
      for(let j=0;j<9;j++){
        const v=d/2-.1-j*.135;
        box(0xffd69b,top-.061,w-.035,.021,.018,0,v);
        for(const sign of [-1,1])box(0xffcf91,(top+base)/2,.015,top-base,.018,sign*(w/2-.03),v);
      }
      box(0x332823,(top+8.05)/2,w+.05,8.05-top,d);
    }else{
      box(0x17161c,5.21,w,.28,d);
      box(black,5.185,w+.003,.012,d+.003);
      box(black,5.36,w+.022,.034,d+.022);
      box(edge,5.382,w,.012,d);
      box(0x332f31,5.409,w-.19,.054,d-.19);
      box(0x504842,5.441,w-.19,.014,d-.19);
      if(id>=PitDisplays.studyStart){
        const canvas=document.createElement('canvas');
        canvas.width=1280;canvas.height=104;
        const g=canvas.getContext('2d');
        g.fillStyle='#18171c';g.fillRect(0,0,1280,104);
        g.fillStyle='#e0b373';g.font='bold 40px system-ui';g.fillText((id+1)+'   教学 / STUDY',22,66);
        g.fillRect(375,22,2,60);
        g.fillStyle='#fff0d8';g.font='46px '+type;
        g.fillText(topics[id].zh+'   /   '+topics[id].en,417,67,838);
        const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
        const [a,b]=at(0,d/2+.004),width=Math.min(w-.15,2.70);
        const title=add(plane,new T.MeshBasicMaterial({map}),a,5.214,b,width,width*104/1280);
        title.rotation.y=turn;target(title,id);
      }
    }
    box(0x0a0a0d,top,w+.017,.038,d+.017);
    box(0x745f48,top-.026,w-.082,.019,d-.082);
    box(id>=PitDisplays.studyStart?0x28262a:0xad8664,top-.04,w-.146,.014,d-.146);
    const pane=add(cube,glass,x,(base+top)/2,z,w,top-base,d);
    pane.rotation.y=turn;pane.renderOrder=2;target(pane,id);
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=a*(w/2-.009),v=b*(d/2-.009);
      if(mirror)continue;
      box(black,(5.38+top)/2,.014,top-5.38,.014,u,v);
      box(0x50615e,(5.38+top)/2,.004,top-5.38,.004,u+a*.007,v+b*.007);
      box(rim,5.407,.064,.056,.047,u-a*.038,v-b*.039);
      for(let k=0;k<3;k++){
        box(0xffebbf,top-.052,.037,.014,.032,u*(.7-k*.21),v*.76);
      }
    }
    const fallback=[];
    for(const [source,size,dx=0,yaw=-1.35,dz=0] of cases[i]){
      const equine=source==='horse'||source==='draught';
      const [a,b]=at(dx,dz);
      const figure=add(army.sculpture(source),mirror?pale:clay,a,base,b,size*(equine?1.12:1),size,size);
      figure.rotation.y=turn+yaw;
      const contact=add(plane,shadow,a,base+.002,b,equine?2.63:1.06,1.1);
      contact.rotation.set(-Math.PI/2,turn+yaw,0,'YXZ');
      fallback.push(figure,contact);
    }
    specimens.register(i,G.displays[i],base,fallback);
    // Free-standing narrow caption on a foot, outside the glass. Keep the
    // printed face and its collision footprint on the same side after turns.
    const [u,v]=at(labelU,labelV);
    box(black,5.017,.315,.034,.268,labelU,labelV);
    box(edge,5.44,.029,.84,.026,labelU,labelV);
    box(0xab9f89,6.179,.284,1.023,.027,labelU,labelV);
    const label=add(plane,material('label',id),u,6.179,v,.282,1.02);
    label.rotation.y=turn;label.translateZ(.015);
    target(label,id);
    destinations[id]=()=>G.caseView(i,innerWidth/innerHeight);
  });
  const plinths=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),blocks.length);
  blocks.forEach(([matrix,col],i)=>{plinths.setMatrixAt(i,matrix);plinths.setColorAt(i,new T.Color(col));});
  gallery.add(plinths);
  const ray=new T.Raycaster();
  ray.far=18;
  function pick(camera,x,y){
    ray.setFromCamera({x,y},camera);
    return ray.intersectObjects(targets,false)[0]?.object.userData.topic;
  }
  return {pick,destinations,update:specimens.update};
}

// Section sequence for the long construction lightbox. The cutaway is schematic.
function drawPitStructure(canvas,id){
  canvas.width=1600;canvas.height=500;
  const g=canvas.getContext('2d');
  g.fillStyle='#fff3df';g.fillRect(0,0,1600,500);
  g.fillStyle='#813d24';g.font='22px Georgia,serif';
  g.fillText('秦 '+String(id+1).padStart(2,'0'),28,48);
  const wood=['#a96d3c','#73421f','#57301b'],soil=['#e1b57a','#be8551','#945c34'];
  const slab=['#aaa198','#80746a','#695d52'];
  const stages=[['青砖铺地','Brick floor'],['立柱与枋木','Posts and beams'],['棚木','Roof timbers'],['泥层与覆土','Clay and earth']];
  for(const [i,[zh,en]] of stages.entries()){
    g.save();g.translate(200+400*i,0);
    g.textAlign='center';
    g.fillStyle='#813d24';g.font='34px Georgia,serif';g.fillText('0'+(i+1),0,57);
    g.font='38px "Songti SC",serif';g.fillText(zh,0,409);
    g.fillStyle='#523824';g.font='29px Georgia';g.fillText(en,0,452);
    const pt=(x,z,y)=>[(x-z)*17,264+(x+z-10)*8-y*19];
    function block(x,z,y,w,d,h,palette){
      function face(color,...points){
        g.fillStyle=color;g.beginPath();
        for(const p of points)g.lineTo(...p);
        g.closePath();g.fill();g.strokeStyle='#623b252e';g.stroke();
      }
      const a=pt(x,z,y+h),b=pt(x+w,z,y+h),c=pt(x+w,z+d,y+h),e=pt(x,z+d,y+h);
      const f=pt(x+w,z+d,y);
      face(palette[2],pt(x+w,z,y),b,c,f);
      face(palette[1],pt(x,z+d,y),e,c,f);
      face(palette[0],a,b,c,e);
    }
    block(0,0,-1,10,10,1,soil);
    for(let a=0;a<10;a+=2)for(let b=1;b<9;b++)block(a,b,0,1.96,.97,.1,slab);
    for(const z of [0,9]){
      block(0,z,0,10,1,5,soil);
      if(i>0){
        const t=z===0?1:8.5;
        block(0,t,0,10,.5,.36,wood);
        for(const x of [.3,4.8,9.2])block(x,t,.36,.45,.5,4.16,wood);
        block(0,t,4.52,10,.5,.48,wood);
      }
    }
    if(i>1)for(let x=0;x<10;x+=.625)block(x,0,5,.59,10,.52,wood);
    if(i>2){block(0,0,5.52,10,10,.28,slab);block(0,0,5.8,10,10,1.2,soil);}
    g.restore();
  }
  return canvas;
}

// The plan uses the same metres, orientation and aisle banks as the walk.
function drawPitPlan(g,x,y,w,h){
  g.save();g.translate(x,y);g.scale(w/800,h/430);
  g.fillStyle='#262827';g.fillRect(0,0,800,430);
  const groups=[
    [3,'弓弩手','Archers','#b84e32'],[4,'战车','Chariots','#a57a32'],
    [5,'混合方阵','Mixed ranks','#527978'],[6,'骑兵','Cavalry','#675476']
  ];
  g.save();g.translate(18,24);g.scale(3.85,3.85);
  g.fillStyle='#94836b';
  for(const r of [...PitTwo.cuts,...PitTwo.ramps])g.fillRect(...r.slice(0,4));
  for(const [k,,,color] of groups){
    g.fillStyle=color;g.fillRect(...PitDisplays.zones[k]);
  }
  g.fillStyle='#fff3d88a';
  for(const r of PitTwo.banks)g.fillRect(...r.slice(0,4));
  g.restore();g.textAlign='left';
  groups.forEach(([,zh,en,color],i)=>{
    const top=53+84*i;
    g.fillStyle=color;g.fillRect(532,top,26,48);
    g.fillStyle='#fff7e5';g.font='28px "Songti SC",serif';g.fillText(zh,577,top+17);
    g.fillStyle='#eacda2';g.font='24px Georgia,serif';g.fillText(en,577,top+48);
  });
  g.fillStyle='#fff2db';g.font='24px Georgia,serif';
  g.fillText('↑ 北 / N',362,281);
  g.font='22px Georgia,serif';g.fillText('复原示意 / Reconstruction',528,396,246);
  g.restore();
}

// Excerpts from the intact roster distinguish a chariot team from a mixed file.
function drawPitFile(g,items,art,x,y){
  const team=art==='team',zone=team?'chariots':'mixed';
  const lane=items.filter(p=>p.zone===zone&&p.lane===1);
  const first=lane.find(p=>p.role==='chariot');
  g.save();g.translate(x,y);
  g.fillStyle='#302a26';g.fillRect(0,0,798,134);
  g.textAlign='left';g.fillStyle='#f3d1a0';g.font='24px "Songti SC",serif';
  g.fillText(team?'四马并列':'车与步兵',23,46);
  g.font='22px Georgia';g.fillText(team?'Four abreast':'Chariots and foot soldiers',23,75);
  g.font='17px Georgia';g.fillStyle='#f5e7d7';g.fillText('复原示意 / Reconstruction',23,110);
  for(const p of lane){
    const dx=p.x-first.x;
    if(dx>(team?10:4)||dx< -9)continue;
    const u=(team?347:613)+dx*(team?36:31),v=67+(p.z-first.z)*26;
    if(p.role==='chariot'){
      g.fillStyle='#d18755';g.fillRect(u-11,v-21,24,42);
      g.fillRect(u-18,v-28,37,4);g.fillRect(u-18,v+24,37,4);
      g.fillRect(u,v-1,74,2);
    }else{
      g.beginPath();
      if(p.role==='team'){
        g.fillStyle='#f2ce88';g.ellipse(u-6,v,23,8,0,0,2*Math.PI);g.fill();
        g.beginPath();g.arc(u+17,v,5,0,2*Math.PI);
      }else{
        g.fillStyle=p.role==='crew'?'#da844f':'#b0d4ca';g.arc(u,v,7,0,2*Math.PI);
      }
      g.fill();
    }
  }
  g.restore();
}

// Orthographic prints for the teaching graphics. The model is normalized
// to unit height, with its feet at zero and its face pointing along +X.
function printPitFigure(geo,angle,colour){
  const {position:p,normal:n,ao}=geo.attributes,idx=geo.index;
  const c=Math.cos(angle),s=Math.sin(angle),height=colour?790:304;
  const vertices=[];
  let left=Infinity,right=-Infinity;
  for(let i=0;i<p.count;i++){
    const x=(p.getX(i)*c+p.getZ(i)*s)*height;
    const z=p.getZ(i)*c-p.getX(i)*s;
    const light=.55+.23*n.getY(i)+.19*(n.getZ(i)*c-n.getX(i)*s)-.27*(n.getX(i)*c+n.getZ(i)*s);
    vertices.push([x,(1-p.getY(i))*(height-1),z,light*(.31+.69*ao.getX(i))]);
    left=Math.min(left,x);right=Math.max(right,x);
  }
  const canvas=document.createElement('canvas'),width=Math.ceil(right-left)+2;
  canvas.width=width;canvas.height=height;
  for(const v of vertices)v[0]+=1-left;
  const ctx=canvas.getContext('2d'),im=ctx.createImageData(width,height);
  const depth=new Float32Array(width*height).fill(-Infinity);
  // Illustrative bands only, with no claim of a surviving pigment pattern.
  const palette=[[0,[61,46,50]],[.115,[251,189,152]],[.211,[143,66,82]],[.24,[61,76,87]],
    [.52,[164,62,59]],[.565,[105,142,153]],[.73,[84,76,101]],[.8,[56,55,61]],[.94,[120,110,99]]];
  const rows=Array.from({length:height},(_,y)=>colour?
    palette.filter(([start])=>start<=y/height).pop()[1]:[141,120,100]);
  for(let i=0;i<idx.count;i+=3){
    const a=vertices[idx.getX(i)],b=vertices[idx.getX(i+1)],d=vertices[idx.getX(i+2)];
    const bx=b[0]-a[0],by=b[1]-a[1],dx=d[0]-a[0],dy=d[1]-a[1],det=bx*dy-dx*by;
    if(Math.abs(det)<1e-6)continue;
    const maxY=Math.min(height-1,Math.max(a[1],b[1],d[1])),maxX=Math.max(a[0],b[0],d[0]);
    const minX=Math.ceil(Math.min(a[0],b[0],d[0]));
    for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1])));y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const u=((x-a[0])*dy-(y-a[1])*dx)/det,v=((y-a[1])*bx-(x-a[0])*by)/det,r=1-u-v;
      if(Math.min(u,v,r)<-.00001)continue;
      const z=a[2]*r+b[2]*u+d[2]*v,k=x+y*width;
      if(z<depth[k])continue;
      depth[k]=z;
      const light=a[3]*r+b[3]*u+d[3]*v;
      for(let j=0;j<3;j++)im.data[4*k+j]=rows[y][j]*light*(colour?1.48:1.09);
      im.data[4*k+3]=255;
    }
  }
  ctx.putImageData(im,0,0);
  return canvas;
}
