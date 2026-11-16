(function(root){
  const DAY=86400000, intervals=[0,1,2,4,7,14], legacyIntervals=[0,2,4,7,14,30,60];
  function queue(words, progress, now=Date.now(), random=Math.random) {
    const due=words.filter(w=>progress[w.id] && Date.parse(progress[w.id].next_review_date)<=now)
      .sort((a,b)=>Date.parse(progress[a.id].next_review_date)-Date.parse(progress[b.id].next_review_date));
    const unseen=words.filter(w=>!progress[w.id]);
    const fresh=unseen.some(w=>w.level==='N5')?unseen.filter(w=>w.level==='N5'):unseen.filter(w=>w.level==='N4');
    // Shuffle only the eligible new-word pool; due reviews keep their schedule order.
    for(let i=fresh.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[fresh[i],fresh[j]]=[fresh[j],fresh[i]];}
    return [...due,...fresh].slice(0,20).map(w=>w.id);
  }
  function answer(old,id,remember,now=Date.now()) {
    const box=remember?Math.min(5,(old?.box||0)+1):0;
    const date=new Date(now); if(remember) date.setDate(date.getDate()+intervals[box]); else date.setTime(now+60000);
    return {schedule_version:2,word_id:id,box,next_review_date:date.toISOString(),last_result:remember?'remember':'forget',review_count:(old?.review_count||0)+1,first_seen_date:old?.first_seen_date||new Date(now).toISOString()};
  }
  function validate(p,ids){
    if(!p||typeof p!=='object'||Array.isArray(p)) throw Error('進度格式不正確');
    for(const [id,v] of Object.entries(p)) if(!ids.has(id)||!v||v.word_id!==id||!Number.isInteger(v.box)||v.box<0||v.box>6||v.schedule_version!==undefined&&v.schedule_version!==2||v.schedule_version===2&&v.box>5||!Number.isInteger(v.review_count)||v.review_count<1||!Number.isFinite(Date.parse(v.next_review_date))||!Number.isFinite(Date.parse(v.first_seen_date))||!['remember','forget'].includes(v.last_result)) throw Error('進度包含無效資料');
    return p;
  }
  function migrate(progress){
    const out={};
    for(const [id,p] of Object.entries(progress)){
      const box=Math.min(5,p.box), date=new Date(p.next_review_date);
      if(p.schedule_version!==2 && p.box>0)date.setDate(date.getDate()-(legacyIntervals[p.box]-intervals[box]));
      out[id]={...p,box,next_review_date:date.toISOString(),schedule_version:2};
    }
    return out;
  }
  const api={queue,answer,validate,migrate,intervals,DAY}; if(typeof module!=='undefined')module.exports=api; else root.Leitner=api;
})(globalThis);
