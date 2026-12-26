import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { UsbHistoryStore } from '../src/store.mjs';
import { csv,csvCell } from '../src/csv.mjs';

const device = {id:'synthetic-1',name:'Synthetic device',manufacturer:'Fixture',vendorId:'1111',productId:'0001',category:'Test',source:'demo'};
async function withStore(fn){
  const root=await mkdtemp(join(tmpdir(),'usb-history-synthetic-'));
  const store=new UsbHistoryStore(join(root,'test.sqlite'));
  try{await fn(store)}finally{store.close();await rm(root,{recursive:true,force:true})}
}
test('failed collection is distinct from successful empty synthetic snapshot',()=>withStore(store=>{
  store.recordCollected({devices:[device],warning:null},'2026-01-01T00:00:00.000Z');
  const result=store.recordCollected({devices:[],warning:'Synthetic failure'},'2026-01-02T00:00:00.000Z');
  assert.equal(result.skipped,true);
  assert.equal(store.detail(device.id).device.connected,1);
  assert.equal(store.timeline(device.id).length,1);
  store.recordCollected({devices:[],warning:null},'2026-01-03T00:00:00.000Z');
  assert.equal(store.detail(device.id).device.connected,0);
}));
test('failed synthetic snapshot rolls back device and history operations',()=>withStore(store=>{
  store.recordSnapshot([device],'2026-01-01T00:00:00.000Z');
  assert.throws(()=>store.recordSnapshot([{...device,id:'synthetic-2'},{...device,id:'synthetic-3',name:null}],'2026-01-02T00:00:00.000Z'));
  assert.equal(store.list().length,1);
  assert.equal(store.timeline().length,1);
  assert.equal(store.detail(device.id).device.connected,1);
}));
test('CSV doubles quote characters and neutralizes formula-like synthetic cells',()=>{
  assert.equal(csvCell('a,"b"'),'"a,""b"""');
  assert.equal(csvCell('=synthetic'),'"\'=synthetic"');
  assert.equal(csvCell('  +synthetic'),'"\'  +synthetic"');
  assert.match(csv([{id:'synthetic',name:'Fixture'}]),/"synthetic","Fixture"/);
});
