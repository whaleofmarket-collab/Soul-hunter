import {create,retry} from './world.mjs';
import {equip} from './forge.mjs';

export const modes={
  story:{name:'Story',hint:'Two extra health points and a longer reflection window.',health:2,guard:.5},
  hunter:{name:'Hunter',hint:'Standard health and reflection timing.',health:0,guard:.34},
  eclipse:{name:'Eclipse',hint:'Two fewer health points and a shorter reflection window.',health:-2,guard:.24}
};
export const areas=['Sunken Court','Ember Grove','Bell Keeper','Glass Shoal','Tide Crown'];
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const blank=()=>({area:0,ward:false,deaths:0,wins:0,best:null});

// Reconstruct known encounters, never deserialize an entire combat state.
export function campaign(profile){
  const saved=profile.campaign;
  const slots={};
  for(const key of Object.keys(modes)){
    const row=saved?.slots?.[key];
    slots[key]=row && valid(row.area) && row.area<areas.length && typeof row.ward==='boolean'
      && valid(row.deaths) && valid(row.wins) && (row.best===null||valid(row.best))
      ?{...row}:blank();
  }
  return {mode:Object.hasOwn(modes,saved?.mode)?saved.mode:'hunter',slots};
}
export function restore(profile,mode){
  const {area,ward}=profile.campaign.slots[mode];
  const checkpoint=area>=3?{tide:true,duel:area===4,ward}:{grove:area===1,ward};
  const s=area?retry({checkpoint}):create();
  s.healthBonus=modes[mode].health;
  s.guardWindow=modes[mode].guard;
  equip(s,profile);
  return s;
}
export function record(row,s){
  if(s.stage==='won'){
    row.best=Math.min(row.best??Infinity,row.deaths);
    row.wins++;
    row.area=0;row.ward=false;row.deaths=0;
  }else if(s.stage==='lost'){
    row.deaths++;
  }else if(s.stage==='passage'){
    row.area=3;row.ward=s.ward;
  }else if(s.checkpoint){
    const cp=s.checkpoint;
    row.area=cp.tide?(cp.duel?4:3):(cp.grove?1:2);
    row.ward=cp.ward;
  }
}
