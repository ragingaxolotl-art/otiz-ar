import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFlight} from '../chrome/tomb-flight.mjs';

function fixture() {
  function events() {
    const listeners=new Map();
    return {
      addEventListener(type,fn) {
        if (!listeners.has(type)) listeners.set(type,new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type,fn) {listeners.get(type)?.delete(fn);},
      fire(type,event={}) {for(const fn of listeners.get(type)||[]) fn({type,target:this,...event});}
    };
  }
  const element=(tagName,textContent='',id='')=>({
    tagName,textContent,id,hidden:false,open:false,hasAttribute:()=>false,
    closest(selector) {
      if (tagName==='CANVAS' && selector.includes('#viewport')) return this;
      return selector.split(', ').includes(tagName.toLowerCase())?this:null;
    }
  });
  const fields={
    'position-readout':element('P','Position 2.30, -7.15 · floor 0.60 · height 0.00 · standing · landscape'),
    'target-status':element('DIV','Carter 266 · E to inspect'),
    'asset-status':element('DIV','Treasury'),
    'inspect-title':element('H2','Calcite chest'),
    'room-destination':element('H2','Burial chamber'),
    'room-step':element('SPAN','Loading the nested coffins and mask…'),
    'room-transition':element('DIALOG'),inspector:element('DIALOG'),
    'book-observation':element('TEXTAREA','Private note'),
    'teacher-code':element('INPUT','Private code')
  };
  const observers=new Map();
  class Observer {
    static supportedEntryTypes=['resource','event','longtask','long-animation-frame'];
    constructor(callback){this.callback=callback;}
    observe(options){this.opts=options;observers.set(options.type,this);}
    deliver(...entries){this.callback({getEntries:()=>entries});}
    disconnect(){observers.delete(this.opts.type);}
  }
  class XHR {
    constructor(){Object.assign(this,events());}
    open(method,url){this.url=url;}
    send(){this.didSend=true;}
  }
  const original=async url=>{
    if (url==='failed.glb') throw Error('Private details');
    return {status:200};
  };
  const win={...events(),performance:{now:()=>150},PerformanceObserver:Observer,XMLHttpRequest:XHR,fetch:original};
  const doc={...events(),URL:'https://example.org/class/tomb.html?secret=yes',defaultView:win,getElementById:id=>fields[id],
    querySelector:()=>fields.inspector.open?fields.inspector:null};
  const records=[];
  let elapsed=550;
  const flight=createFlight({now:()=>elapsed,emit:e=>records.push(e)});
  const advance=ms=>elapsed+=ms;
  flight.attach(doc);
  return {win,doc,fields,element,flight,records,advance,observers,original};
}

test('the context and action log use only game controls, held actions and game display fields',()=>{
  const {flight,win,doc,records,fields,element,advance}=fixture();
  assert.match(flight.context(),/Treasury · Target Carter 266 · Position 2.30, -7.15/);
  for (const target of [fields['book-observation'],fields['teacher-code'],element('A','Private link'),{isContentEditable:true}]) {
    win.fire('keydown',{target,key:'w'});
    doc.fire('click',{target});
  }
  win.fire('keydown',{key:'s',ctrlKey:true});
  win.fire('keydown',{key:'b'});
  doc.fire('click',{target:element('BUTTON','Private button','private-id')});
  assert.equal(records.filter(e=>e.kind==='action').length,0);
  win.fire('keydown',{key:'w'});
  win.fire('keydown',{key:'w',repeat:true});
  win.fire('keydown',{key:'ArrowRight'});
  assert.match(flight.context(),/Held Forward \+ Turn right/);
  advance(120);
  win.fire('keyup',{key:'W'});
  win.fire('blur');
  assert.doesNotMatch(flight.context(),/Held/);
  assert.equal(records.filter(e=>e.detail==='Forward pressed').length,1);
  assert.ok(records.some(e=>e.detail==='Forward released after 120 ms'));
  fields.inspector.open=true;
  assert.match(flight.context(),/Study · Calcite chest/);
  doc.fire('click',{target:element('BUTTON','Private contents','study-collect')});
  assert.ok(records.some(e=>e.detail==='Button · study collect'));
  fields['room-transition'].open=true;
  assert.match(flight.context(),/Loading · Burial chamber · Loading the nested coffins and mask/);
  win.fire('error',{filename:'https://example.org/class/tomb.js?private',message:'Private text',lineno:42});
  win.fire('unhandledrejection',{reason:'Private text'});
  assert.ok(records.some(e=>e.detail==='Script error · tomb.js line 42'));
  assert.doesNotMatch(JSON.stringify(records),/private|secret|https?:|code/i);
});

test('capture canvas clicks, pan, touch controls and throttled wheel input without recording unrelated targets',()=>{
  const {flight,doc,fields,advance,records,element}=fixture();
  fields.inspector.open=true;
  const point={target:element('CANVAS'),pointerId:8,clientX:120,clientY:60,button:2,offsetX:100,offsetY:40};
  doc.fire('pointerdown',point);
  for (let i=0;i<25;i++) doc.fire('pointermove',{...point,clientY:70+i});
  for (let i=0;i<120;i++) doc.fire('wheel',{...point,deltaY:-1});
  advance(305);
  doc.fire('pointerup',point);
  doc.fire('pointerdown',{...point,button:0});
  doc.fire('pointerup',{...point,button:0});
  const dir={target:{closest:()=>({dataset:{move:'forward'}})},pointerId:9};
  doc.fire('pointerdown',dir);
  assert.match(flight.context(),/Held Move forward/);
  doc.fire('pointercancel',dir);
  assert.doesNotMatch(flight.context(),/Held/);
  assert.equal(records.filter(r=>r.detail.startsWith('Wheel')).length,1);
  assert.ok(records.some(r=>r.detail.includes('Right button drag · pan vertically (0, 34 px)')));
  assert.ok(records.some(r=>r.detail.includes('Left button click')));
});

test('buffered entries use the session clock and track fetch and XHR starts exactly once across reattachment',async()=>{
  const {win,doc,records,flight,advance,observers,original}=fixture();
  const wrapped=win.fetch;
  flight.attach(doc);
  assert.equal(win.fetch,wrapped);
  const resource=observers.get('resource');
  assert.ok(resource.opts.buffered);
  const url='https://example.org/class/assets/egypt/stone.glb?private=1';
  await win.fetch(url);
  assert.equal(records.filter(r=>r.kind==='request').length,1);
  assert.equal(flight.pending()[0].file,'stone.glb');
  resource.deliver({name:url,startTime:35,duration:25,responseStatus:200,transferSize:1024});
  assert.equal(flight.pending().length,1,'earlier buffered completion cannot consume a later request');
  const item=records.find(r=>r.kind==='asset');
  assert.equal(item.at,435);
  assert.equal(item.end,460);
  assert.equal(item.bytes,1024);
  resource.deliver({name:url,startTime:151,duration:35,responseStatus:200,transferSize:512});
  assert.equal(flight.pending().length,0);
  advance(100);
  const xhr=new win.XMLHttpRequest();
  xhr.open('GET','assets/egypt/second.glb');
  assert.equal(flight.pending().length,0);
  xhr.send();
  assert.equal(flight.pending()[0].at,650);
  resource.deliver({name:'assets/egypt/second.glb',startTime:250,duration:130,responseStatus:404});
  assert.equal(flight.pending().length,0);
  assert.equal(records.at(-1).status,404);
  await assert.rejects(win.fetch('failed.glb'));
  assert.equal(flight.pending().length,0);
  await win.fetch('https://private.example.org/class/private.glb');
  await win.fetch('private.html');
  await win.fetch('data:image/jpeg,private');
  assert.equal(flight.pending().length,0);
  assert.doesNotMatch(JSON.stringify(records),/private|https?:|secret/i);
  const other=fixture();
  other.flight.stop();
  flight.attach(other.doc);
  assert.equal(win.fetch,original);
  assert.equal(observers.size,0);
  assert.notEqual(other.win.fetch,other.original);
  flight.stop();
  assert.equal(other.win.fetch,other.original);
  const count=records.length;
  resource.deliver({name:url,startTime:155,duration:42});
  win.fire('error');
  other.win.fire('error');
  assert.equal(records.length,count);
});

test('long tasks and input times align with buffered downloads without exposing element values',()=>{
  const {observers,records,fields}=fixture();
  observers.get('longtask').deliver({startTime:70,duration:150});
  assert.deepEqual(records.at(-1),{kind:'task',at:470,end:620,ms:150,detail:'Main thread busy · 150 ms'});
  const input={startTime:80,processingStart:220,duration:160,name:'keydown'};
  observers.get('event').deliver({...input,target:fields['teacher-code']},{...input,name:'Private data'});
  assert.equal(records.at(-1).kind,'task');
  observers.get('event').deliver(input);
  assert.deepEqual(records.at(-1),{kind:'input',at:480,end:640,ms:160,delay:140,detail:'keydown · 140 ms wait · 160 ms to paint'});
});

test('slow animation frames include only the three longest local scripts with safe identifiers',()=>{
  const {observers,records}=fixture();
  const observer=observers.get('long-animation-frame');
  assert.equal(observer.opts.buffered,true);
  observer.deliver({startTime:50,duration:99.9});
  assert.equal(records.filter(r=>r.kind==='animation').length,0);
  const script={sourceURL:'https://example.org/class/tomb.js?v=private',startTime:80,duration:18,
    sourceFunctionName:'drawStudy',sourceCharPosition:1234,invoker:'Private note',source:'private code'};
  observer.deliver({startTime:70,duration:244,blockingDuration:136,scripts:[
    script,
    {...script,duration:12,sourceFunctionName:'smaller'},
    {...script,duration:60,sourceURL:'https://private.example.org/class/tomb.js'},
    {...script,duration:41,sourceFunctionName:'Private contents',sourceCharPosition:-1},
    {...script,duration:55,sourceURL:'assets/private.glb'},
    {...script,duration:50,sourceURL:'chrome/tomb-inspector.js?named=private',sourceFunctionName:'$render2',sourceCharPosition:0,forcedStyleAndLayoutDuration:8}
  ]});
  const frame=records.at(-1);
  assert.deepEqual([frame.kind,frame.at,frame.end,frame.ms,frame.blockingMs],['animation',470,714,244,136]);
  assert.deepEqual(frame.scripts.map(s=>s.ms),[50,41,18]);
  assert.deepEqual(frame.scripts[0],{file:'tomb-inspector.js',at:480,end:530,ms:50,fn:'$render2',position:0,layoutMs:8});
  assert.deepEqual(frame.scripts[1],{file:'tomb.js',at:480,end:521,ms:41});
  assert.match(frame.detail,/drawStudy @1234 18 ms/);
  assert.doesNotMatch(JSON.stringify(frame),/private|https?:|invoker|smaller/i);
  observer.deliver({startTime:400,duration:100,blockingDuration:0});
  assert.equal(records.at(-1).detail,'Frame 100 ms · 0 ms blocking');
  assert.deepEqual(records.at(-1).scripts,[]);
});

test('animation timing uses the parent clock, ignoring old frames and unrelated scripts',()=>{
  const game=fixture(),tester=fixture();
  game.flight.stop();
  tester.flight.stop();
  tester.win.performance.now=()=>1450;
  game.win.parent=tester.win;
  game.flight.attach(game.doc);
  const observer=tester.observers.get('long-animation-frame');
  assert.ok(observer);
  observer.deliver({startTime:100,duration:105});
  assert.ok(!game.records.some(r=>r.kind==='animation'));
  const script={sourceURL:'tomb.js',startTime:1360,duration:102};
  observer.deliver({startTime:1350,duration:150,blockingDuration:60,scripts:[
    {...script,window:tester.win,sourceURL:'tomb-playtest.js'},
    {...script,window:game.win}
  ]});
  const frame=game.records.at(-1);
  assert.equal(frame.at,450);
  assert.equal(frame.end,600);
  assert.deepEqual(frame.scripts,[{file:'tomb.js',at:460,end:562,ms:102}]);
  game.flight.stop();
  assert.equal(tester.observers.size,0);
});

test('queued controls retain the event time and recognize the exact nested study command',()=>{
  const {flight,doc,win,fields,element,advance,records}=fixture();
  fields.inspector.open=true;
  fields['study-collect']=element('BUTTON','Open wooden shrine','study-collect');
  advance(450);
  win.fire('keydown',{timeStamp:160,key:'e'});
  assert.deepEqual(records.at(-1),{kind:'action',at:560,detail:'Open wooden shrine pressed'});
  win.fire('keyup',{timeStamp:350,key:'e'});
  assert.equal(records.at(-1).detail,'Open wooden shrine released after 190 ms');
  doc.fire('click',{target:fields['study-collect']});
  assert.equal(records.at(-1).detail,'Button · Open wooden shrine');
  fields.inspector.open=false;
  fields['target-status'].textContent='Carter 21 · 2/3 · left-click / E / A to inspect';
  assert.match(flight.context(),/Target Carter 21 · 2\/3 · Position/);
});

test('browsers without timing observers still log starts and clear completed and failed requests',async()=>{
  const {flight,doc,win,records}=fixture();
  flight.stop();
  delete win.PerformanceObserver;
  flight.attach(doc);
  const response=await win.fetch('tomb.js');
  assert.equal(response.status,200);
  assert.equal(records.at(-1).kind,'asset');
  assert.equal(flight.pending().length,0);
  const xhr=new win.XMLHttpRequest();
  xhr.open('GET','assets/egypt/test.bin.gz');
  xhr.send();
  assert.equal(records.at(-1).kind,'request');
  xhr.status=404;
  xhr.fire('loadend');
  assert.match(records.at(-1).detail,/HTTP 404/);
  assert.equal(flight.pending().length,0);
  await assert.rejects(win.fetch('failed.glb'));
  assert.equal(records.at(-1).kind,'error');
  assert.equal(flight.pending().length,0);
  assert.doesNotMatch(JSON.stringify(records),/private/i);
});
