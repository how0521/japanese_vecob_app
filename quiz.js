(function(root){
  function normalize(reading){return reading.normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).trim()}
  function shuffle(items,random){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
  function distance(a,b){let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next}return row[b.length]}
  function pool(words){
    const readings=new Map();for(const w of words){const set=readings.get(w.word)||new Set();set.add(normalize(w.reading));readings.set(w.word,set)}
    // Exclude ambiguous headwords and annotations rather than presenting multiple valid answers.
    const seen=new Set();return words.filter(w=>{const r=normalize(w.reading);if(!/[\u3400-\u9fff]/u.test(w.word)||! /^[ぁ-ゖー]+$/u.test(r)||readings.get(w.word).size!==1||seen.has(w.word))return false;seen.add(w.word);return true});
  }
  function confusions(reading){
    const primary=[],secondary=[],yoonRemoved=[],yoonAdded=[],longVowels=[],add=(list,value)=>{if(value&&value!==reading&&!list.includes(value))list.push(value)};
    const groups=['かが','きぎ','くぐ','けげ','こご','さざ','しじ','すず','せぜ','そぞ','ただ','ちぢ','つづ','てで','とど','はばぱ','ひびぴ','ふぶぷ','へべぺ','ほぼぽ'];
    for(let i=0;i<reading.length;i++){
      const c=reading[i],replace=value=>reading.slice(0,i)+value+reading.slice(i+1);
      if(c==='っ')add(primary,replace(''));
      const yoonBases='きぎしじちぢにひびぴみり';
      if('ゃゅょ'.includes(c)&&i>0&&yoonBases.includes(reading[i-1]))add(yoonRemoved,replace(''));
      if(yoonBases.includes(c)&&!/[ゃゅょぁぃぅぇぉ]/.test(reading[i+1]||'')){
        for(const small of 'ゃゅょ')add(yoonAdded,replace(c+small));
      }
      const group=groups.find(g=>g.includes(c));
      if(group)for(const other of group)if(other!==c)add(primary,replace(other));
      const small='ゃゅょぁぃぅぇぉ',large='やゆよあいうえお';
      if(small.includes(c))add(secondary,replace(large[small.indexOf(c)]));
      // Recognize kana vowel rows, including contracted sounds: こう / せい / きょう.
      const vowelOf=k=>['あかがさざただなはばぱまやゃらわぁ','いきぎしじちぢにひびぴみりぃ','うくぐすずつづぬふぶぷむゆゅるゔぅ','えけげせぜてでねへべぺめれぇ','おこごそぞとのどほぼぽもよょろをぉ'].findIndex(row=>row.includes(k));
      const previous=i>0?vowelOf(reading[i-1]):-1;
      if(c==='ー'||i>0&&previous>=0&&(c==='あいうえお'[previous]||previous===4&&c==='う'||previous===3&&c==='い'))add(longVowels,replace(''));

      const similar={あ:'お',い:'え',う:'お',え:'い',お:'う',な:'ま',に:'み',ぬ:'む',ね:'め',の:'も',ま:'な',み:'に',む:'ぬ',め:'ね',も:'の',や:'ゆ',ゆ:'よ',よ:'や',ら:'な',り:'に',る:'ぬ',れ:'ね',ろ:'の',わ:'や',を:'お',ん:'む',ゔ:'ぶ'};
      if(similar[c])add(secondary,replace(similar[c]));
      const row=['あいうえお','かきくけこ','がぎぐげご','さしすせそ','ざじずぜぞ','たちつてと','だぢづでど','なにぬねの','はひふへほ','ばびぶべぼ','ぱぴぷぺぽ','まみむめも','らりるれろ'].find(r=>r.includes(c));
      if(row)for(const other of row)if(other!==c)add(secondary,replace(other));
    }
    return {primary,secondary,yoonRemoved,yoonAdded,longVowels};
  }
  function options(word,readings,random=Math.random,alternates={}){
    const answer=normalize(word.reading),valid=new Set([answer,...(alternates[word.id]||[]).map(normalize)]);
    const {primary,secondary,yoonRemoved,yoonAdded,longVowels}=confusions(answer);
    const removed=yoonRemoved.filter(r=>!valid.has(r)),added=yoonAdded.filter(r=>!valid.has(r));
    // Independently reserve category slots; remaining slots keep voicing/sokuon variety.
    const useYoon=random()<0.30,useLong=random()<0.80;
    const yoon=useYoon?shuffle(removed.length?removed:added,random).slice(0,1):[];
    const long=useLong?shuffle(longVowels.filter(r=>!valid.has(r)),random).slice(0,1):[];
    const special=new Set([...yoonRemoved,...yoonAdded,...longVowels]);
    const close=shuffle(primary.filter(r=>!valid.has(r)&&!special.has(r)),random).concat(shuffle(secondary.filter(r=>!valid.has(r)&&!special.has(r)),random));
    const distractors=[...new Set([...long,...yoon,...close])].slice(0,3);
    if(!distractors.length)throw Error('此單字沒有可用的易混淆選項。');
    if(distractors.length<3){
      const others=shuffle(readings.filter(r=>!valid.has(r)&&!special.has(r)&&!distractors.includes(r)),random).sort((a,b)=>distance(answer,a)-distance(answer,b));
      distractors.push(...others.slice(0,3-distractors.length));
    }
    if(distractors.length<3)throw Error('題庫的不同讀音不足，無法提供四個選項。');
    return shuffle([answer,...distractors],random);
  }
  function create(words,random=Math.random,alternates={},scope='N5N4'){
    const allowed=scope==='N5N4'?['N5','N4']:scope==='all'?['N5','N4','N3']:[scope];
    const eligible=pool(words).filter(w=>allowed.includes(w.level)),readings=[...new Set(eligible.map(w=>normalize(w.reading)))];
    if(readings.length<4)throw Error('題庫至少需要四種不同讀音，才能開始測驗。');
    const questions=shuffle(eligible,random).slice(0,20).map(w=>({id:w.id,options:options(w,readings,random,alternates),selected:null}));
    return {questions,index:0,scope};
  }
  function validate(quiz,words){
    if(quiz==null)return null;
    const eligible=new Map(pool(words).map(w=>[w.id,w]));
    if(!Array.isArray(quiz.questions)||quiz.questions.length<1||quiz.questions.length>20||!Number.isInteger(quiz.index)||quiz.index<0||quiz.index>quiz.questions.length)throw Error('測驗紀錄格式不正確');
    const seen=new Set();quiz.questions.forEach((q,i)=>{if(!q||!eligible.has(q.id)||seen.has(q.id)||!Array.isArray(q.options)||q.options.length!==4||q.options.some(o=>typeof o!=='string'||! /^[ぁ-ゖー]+$/u.test(o))||new Set(q.options).size!==4||!q.options.includes(normalize(eligible.get(q.id).reading))||!(q.selected===null||Number.isInteger(q.selected)&&q.selected>=0&&q.selected<4)||i<quiz.index&&q.selected===null||i>quiz.index&&q.selected!==null)throw Error('測驗紀錄格式不正確');seen.add(q.id)});
    return quiz;
  }
  function select(quiz,index){const q=quiz?.questions[quiz.index];if(!q||q.selected!==null||!Number.isInteger(index)||index<0||index>3)return false;q.selected=index;return true}
  const api={normalize,distance,pool,confusions,options,create,validate,select};if(typeof module!=='undefined')module.exports=api;else root.Quiz=api;
})(globalThis);
