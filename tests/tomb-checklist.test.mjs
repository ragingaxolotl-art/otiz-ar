import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createChecklist} from '../chrome/tomb-checklist.mjs';

// Exercise the actual checklist controls without a browser dependency.
function setup(narrow=false) {
  const nodes=[], events=[];
  let focus, resizes=0;
  const media={matches:narrow,addEventListener(type,listener){this[type]=listener;}};
  const doc={
    defaultView:{matchMedia:()=>media},
    createElement(){
      const attributes=new Map();
      const node={
        ownerDocument:doc, style:{}, scrollTop:0,
        append(child){child.parent=this;},
        remove(){this.parent=null;},
        setAttribute(name,value){attributes.set(name,value);},
        getAttribute:name=>attributes.get(name),
        removeAttribute(name){attributes.delete(name);},
        toggleAttribute(name,value){if(value)attributes.set(name,'');else attributes.delete(name);},
        addEventListener(type,fn){this[type]=fn;},
        getBoundingClientRect:()=>({top:0,bottom:100}),
        focus(){focus=this;}
      };
      nodes.push(node);
      return node;
    }
  };
  const host=doc.createElement('aside');
  const api=createChecklist({
    host, onChange:event=>events.push(event), onResize:()=>resizes++, focusGame:()=>{focus='game';}
  });
  const get=id=>nodes.find(n=>n.getAttribute('id')===id);
  const buttons=nodes.filter(n=>n.getAttribute('class')==='route-title');
  const selected=()=>buttons.filter(n=>n.parent.getAttribute('aria-current')==='step');
  const click=(id,detail=1)=>get(id).onclick({detail});
  return {host,api,buttons,selected,click,get,events,media,resizes:()=>resizes,focus:()=>focus};
}

test('a new session starts with a complete ordered route and independent report snapshots',()=>{
  const {api,selected,get,buttons,events}=setup(),rows=api.rows();
  assert.equal(rows.length,31);
  assert.deepEqual(rows.slice(-5).map(row=>row.title),[
    'Throwing sticks','Throwing-stick practice','Mummy crowd','Pot speed run','Stop the mummy'
  ]);
  assert.equal(new Set(rows.map(row=>row.title)).size,rows.length);
  assert.ok(rows.every(row=>row.detail&&row.status==='Unchecked'));
  assert.equal(api.current(),rows[0].title);
  assert.deepEqual(selected(),[buttons[0]]);
  assert.equal(get('route-detail').textContent,rows[0].detail);
  assert.equal(get('route-count').textContent,'0 of 31 checked');
  const instructions=rows.map(r=>r.detail).join(' ');
  assert.match(instructions,/Carter 21.*sandals/);
  assert.match(instructions,/four headrests.*four shrines.*Carter 253.*Carter 254/);
  assert.match(instructions,/four heads as one entry.*chest, wooden shrine and canopy/);
  rows[0].status='Issue';
  assert.equal(api.rows()[0].status,'Unchecked');
  assert.deepEqual(events,[]);
});

test('marking and flagging advance, reopening a task allows clearing or correcting it',()=>{
  const {api,buttons,click,events,get,focus}=setup();
  const [first,second,third]=api.rows();
  click('route-done');
  assert.equal(api.current(),second.title);
  assert.equal(focus(),'game');
  click('route-issue',0);
  assert.equal(api.current(),third.title);
  assert.equal(focus(),buttons[2]);
  assert.equal(get('route-issues').textContent,'1 issue');
  assert.equal(get('route-count').textContent,'2 of 31 checked');
  buttons[1].onclick();
  assert.equal(get('route-issue').getAttribute('aria-pressed'),'true');
  click('route-issue');
  assert.equal(api.current(),second.title);
  assert.equal(get('route-issues').textContent,'0 issues');
  click('route-done');
  buttons[0].onclick();
  click('route-done');
  assert.equal(api.rows()[0].status,'Unchecked');
  assert.deepEqual(events,[
    {title:first.title,status:'Done'},{title:second.title,status:'Issue'},
    {title:second.title,status:'Unchecked'},{title:second.title,status:'Done'},
    {title:first.title,status:'Unchecked'}
  ]);
});

test('jumping ahead wraps to unchecked tasks, including after a completed review',()=>{
  const {api,buttons,click,get,selected}=setup();
  buttons.at(-1).onclick();
  click('route-issue');
  assert.equal(api.current(),api.rows()[0].title);
  for(let i=1;i<buttons.length;i++)click('route-done');
  assert.equal(api.current(),'Checklist complete');
  assert.equal(selected().length,0);
  assert.equal(get('route-count').textContent,'31 of 31 checked');
  assert.equal(get('route-complete').hidden,false);
  buttons.at(-1).onclick();
  click('route-done');
  assert.equal(get('route-issues').textContent,'0 issues');
  buttons[4].onclick();
  click('route-done');
  assert.equal(get('route-complete').hidden,true);
  assert.equal(api.current(),api.rows()[4].title);
});

test('narrow layouts start collapsed and toggling preserves the selected step and every result',()=>{
  const {api,get,click,resizes,focus,host,media}=setup(true);
  assert.equal(get('route-panel').hidden,true);
  assert.equal(get('route-toggle').getAttribute('aria-expanded'),'false');
  click('route-toggle');
  assert.equal(get('route-panel').hidden,false);
  click('route-done');
  const before=api.rows(),title=api.current();
  click('route-toggle');click('route-toggle');
  assert.equal(resizes(),4);
  assert.equal(api.current(),title);
  assert.deepEqual(api.rows(),before);
  click('route-done',0);
  host.keydown({key:'Escape',preventDefault(){}});
  assert.equal(focus(),'game');
  media.change({matches:true});
  assert.equal(get('route-panel').hidden,true);
  assert.equal(resizes(),5);
});
