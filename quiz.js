(function(root){
  function normalize(reading){return reading.normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).trim()}
  function shuffle(items,random){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
  function distance(a,b){let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next}return row[b.length]}
  function pool(words){
    const readings=new Map();for(const w of words){const set=readings.get(w.word)||new Set();set.add(normalize(w.reading));readings.set(w.word,set)}
    // Exclude ambiguous headwords and annotations rather than presenting multiple valid answers.
    const seen=new Set();return words.filter(w=>{const r=normalize(w.reading);if(!/[\u3400-\u9fff]/u.test(w.word)||! /^[ぁ-ゖー]+$/u.test(r)||readings.get(w.word).size!==1||seen.has(w.word))return false;seen.add(w.word);return true});
  }
  function create(words,random=Math.random,alternates={}){
    const eligible=pool(words),readings=[...new Set(eligible.map(w=>normalize(w.reading)))];
    if(readings.length<4)throw Error('題庫至少需要四種不同讀音，才能開始測驗。');
    const questions=shuffle(eligible,random).slice(0,20).map(w=>{const answer=normalize(w.reading);const valid=new Set([answer,...(alternates[w.id]||[]).map(normalize)]);const distractors=shuffle(readings.filter(r=>!valid.has(r)),random).sort((a,b)=>distance(answer,a)-distance(answer,b)).slice(0,3);if(distractors.length<3)throw Error('題庫的不同讀音不足，無法提供四個選項。');return {id:w.id,options:shuffle([answer,...distractors],random),selected:null}});
    return {questions,index:0};
  }
  function validate(quiz,words){
    if(quiz==null)return null;
    const eligible=new Map(pool(words).map(w=>[w.id,w]));
    if(!Array.isArray(quiz.questions)||quiz.questions.length<1||quiz.questions.length>20||!Number.isInteger(quiz.index)||quiz.index<0||quiz.index>quiz.questions.length)throw Error('測驗紀錄格式不正確');
    const seen=new Set();quiz.questions.forEach((q,i)=>{if(!q||!eligible.has(q.id)||seen.has(q.id)||!Array.isArray(q.options)||q.options.length!==4||q.options.some(o=>typeof o!=='string'||! /^[ぁ-ゖー]+$/u.test(o))||new Set(q.options).size!==4||!q.options.includes(normalize(eligible.get(q.id).reading))||!(q.selected===null||Number.isInteger(q.selected)&&q.selected>=0&&q.selected<4)||i<quiz.index&&q.selected===null||i>quiz.index&&q.selected!==null)throw Error('測驗紀錄格式不正確');seen.add(q.id)});
    return quiz;
  }
  function select(quiz,index){const q=quiz?.questions[quiz.index];if(!q||q.selected!==null||!Number.isInteger(index)||index<0||index>3)return false;q.selected=index;return true}
  const api={normalize,distance,pool,create,validate,select};if(typeof module!=='undefined')module.exports=api;else root.Quiz=api;
})(globalThis);
