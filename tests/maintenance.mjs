import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {maintenanceNext} from '../src/model.js';
const today='2026-12-20';
const data={maintenance:[
 {id:'maint_0',title:'Weeding',category:'Garden',interval:1,unit:'weeks',lastDone:'2026-12-12',nextDue:'2026-12-19',enabled:true,notes:'Garden'},
 {id:'maint_1',title:'Rinse pool filter cartridge',category:'Pool',interval:2,unit:'weeks',lastDone:'2026-12-16',nextDue:'2026-12-30',enabled:true,notes:'Rinse'},
 {id:'custom1',title:'Check outdoor light',category:'Home',interval:1,unit:'months',lastDone:'',nextDue:'',enabled:false,notes:'Custom'}
],settings:{},tasks:[]};
let saves=0,displayed='';
const context=vm.createContext({data,day:()=>today,esc:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),maintenanceNext,render:()=>{},window:{addEventListener(){}},document:{querySelector:()=>null},showModal:html=>{displayed=html},save(){saves++},showToast:()=>{},undoBoard:()=>{},id:()=> 'custom2',closeModal:()=>{}});
vm.runInContext(fs.readFileSync('maintenance.js','utf8'),context);
const run=s=>vm.runInContext(s,context);
const before=run("maintenanceLayout(maintenanceItems(),'scheduled')");
assert.ok(before.includes('1 due')&&before.includes('2 scheduled')&&before.includes('Weekly')&&before.includes('Fortnightly'));
assert.ok(before.includes('1 day overdue')&&before.includes('Due 30 Dec'));
assert.equal((before.match(/class="maint-rhythm-title">Weeding</g)||[]).length,1);
assert.ok(!before.includes('Check outdoor light'));
const all=run("maintenanceLayout(maintenanceItems(),'all')");
assert.ok(all.includes('Check outdoor light')&&all.includes('Not scheduled')&&all.includes('maint-rhythm-title'));
assert.equal((all.match(/class="maint-rhythm-title">Weeding</g)||[]).length,1);
assert.equal(run("maintenanceItems().length"),30);
run("maintenanceHome('scheduled');maintenanceDone('maint_0')");
assert.equal(data.maintenance[0].lastDone,today);
assert.equal(data.maintenance[0].nextDue,'2026-12-27');
assert.equal(data.maintenance[0].notes,'Garden');
assert.ok(displayed.includes('Done today')&&displayed.includes('0 due'));
run("maintenanceDone('maint_0')");
assert.equal(saves,1);
run("maintenanceEdit('maint_0')");
assert.ok(displayed.includes('More options')&&displayed.includes('Add follow-up task')&&displayed.includes('2026-12-27'));
assert.ok(displayed.includes('Schedule enabled')&&displayed.includes('Notes'));
assert.ok(run("maintenanceLayout([],'scheduled')").includes('Choose from existing jobs'));
assert.ok(fs.existsSync('../dist/grind-dashboard-coast.webp'));
assert.ok(fs.readFileSync('../dist/app.js','utf8').includes('jay-tile-editorial'));
console.log('PASS: compact schedule list, no duplicate jobs, completion advances existing interval, repeat completion prevented, options/notes retained, starter jobs remain available, dashboard artwork bundled');
