(function(root){
  // A stale device must not erase words learned elsewhere or undo newer reviews.
  function mergeProgress(left,right){
    const out={...left};
    for(const [id,p] of Object.entries(right)){
      const old=out[id];
      if(!old || p.review_count>old.review_count || p.review_count===old.review_count && rank(p)>rank(old))out[id]={...p};
    }
    return out;
  }
  function rank(p){return `${p.updated_at||p.first_seen_date}|${JSON.stringify(p)}`}
  function signature(progress){return JSON.stringify(Object.keys(progress).sort().map(id=>[id,progress[id]]))}
  const api={mergeProgress,signature};if(typeof module!=='undefined')module.exports=api;else root.SyncCore=api;
})(globalThis);
