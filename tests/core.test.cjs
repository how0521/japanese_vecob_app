const {test}=require('node:test'),assert=require('node:assert/strict');
const L=require('../core.js'),Q=require('../quiz.js'),S=require('../sync-core.js'),words=require('../data/vocab_combined.json');
const now=Date.parse('2026-11-16T12:00:00+08:00'),ids=new Set(words.map(w=>w.id));
function old(box){return {word_id:words[0].id,box,next_review_date:'2027-01-15T04:00:00.000Z',first_seen_date:'2026-01-01T04:00:00.000Z',last_result:'remember',review_count:8}}
test('five-box schedule, graduation cap and forgetting',()=>{let p;for(let box=1;box<=5;box++){p=L.answer(p,'a',true,now);assert.equal(p.box,box);if(box===5)assert.equal(p.next_review_date,null);else assert.equal(Date.parse(p.next_review_date),now+L.intervals[box]*L.DAY)}assert.equal(L.answer(p,'a',true,now).box,5);const f=L.answer(p,'a',false,now);assert.equal(f.box,0);assert.equal(Date.parse(f.next_review_date),now+60000);assert.equal(f.review_count,6)});
test('legacy schedules migrate once without delaying due words or losing counts',()=>{for(let box=0;box<=6;box++){const p=old(box),input={[p.word_id]:p};L.validate(input,ids);const out=L.migrate(input),m=out[p.word_id];assert.equal(m.box,Math.min(5,box));assert.equal(m.review_count,p.review_count);if(m.box>=5)assert.equal(m.next_review_date,null);else assert.ok(Date.parse(m.next_review_date)<=Date.parse(p.next_review_date));assert.deepEqual(L.migrate(out),out);assert.equal(p.box,box)}const p=old(6);assert.equal(L.migrate({[p.word_id]:p})[p.word_id].next_review_date,null);assert.throws(()=>L.validate({[p.word_id]:{...p,schedule_version:2}},ids))});
test('queue keeps due priority, 20 cap, N5 gate and empty behavior',()=>{const list=[{id:'a',level:'N4'},{id:'b',level:'N5'},{id:'c',level:'N4'}];assert.deepEqual(L.queue(list,{},now,()=>0),['b']);assert.deepEqual(L.queue(list,{a:{next_review_date:new Date(now-1).toISOString()}},now),['a','b']);assert.deepEqual(L.queue([],{}),[]);assert.equal(L.queue(words,{},now).length,20)});
test('random quizzes have unique prompts, four distinct readings including a close confusion and exactly one answer',()=>{for(let run=0;run<8;run++){const s=Q.create(words);assert.equal(s.questions.length,20);assert.equal(new Set(s.questions.map(q=>q.id)).size,20);Q.validate(s,words);for(const q of s.questions){const w=words.find(w=>w.id===q.id),answer=Q.normalize(w.reading);assert.equal(q.options.filter(o=>o===answer).length,1);assert.equal(new Set(q.options).size,4);const variants=Q.confusions(answer);assert.ok(q.options.some(o=>[...variants.primary,...variants.secondary,...variants.longVowels,...variants.yoonRemoved,...variants.yoonAdded].includes(o)));}}assert.notDeepEqual(Q.create(words),Q.create(words))});
test('quiz excludes ambiguous words and rejects insufficient pools / invalid saved answers',()=>{assert.equal(Q.pool([{id:'a',word:'生',reading:'せい'},{id:'b',word:'生',reading:'なま'}]).length,0);assert.throws(()=>Q.create([]));const s=Q.create(words);assert.equal(Q.select(s,2),true);assert.equal(Q.select(s,1),false);assert.equal(s.questions[0].selected,2);s.index=2;assert.throws(()=>Q.validate(s,words))});
test('old-device merge cannot resurrect box6 after input normalization',()=>{const p=old(6),local=L.migrate({[p.word_id]:p}),remote=L.migrate({[p.word_id]:{...p,review_count:9}});const merged=S.mergeProgress(local,remote);assert.equal(merged[p.word_id].box,5);assert.equal(merged[p.word_id].review_count,9)});
test('dictionary alternate readings never appear as incorrect choices',()=>{const alt=require('../data/alternate-readings.json');for(let run=0;run<30;run++){const quiz=Q.create(words,Math.random,alt);for(const q of quiz.questions){const answer=Q.normalize(words.find(w=>w.id===q.id).reading);for(const option of q.options)if(option!==answer)assert.ok(!(alt[q.id]||[]).map(Q.normalize).includes(option))}}});
test('vocabulary corrections preserve IDs, contain no blank/kanji readings and retain audit trail',()=>{assert.equal(words.length,1686);assert.equal(ids.size,1686);for(const w of words){assert.ok(w.word&&w.reading&&w.meaning);assert.ok(!/[\u3400-\u9fff]/u.test(w.reading),w.id)}const changes=require('../data/vocab-corrections.json');assert.equal(changes.length,50);for(const change of changes){const w=words.find(w=>w.id===change.id);for(const [field,diff] of Object.entries(change.changes)){assert.equal(w[field],diff.after);assert.equal(w[field+'_original'],diff.before)}}});

test('voicing and sokuon traps change only the targeted kana',()=>{
 assert.ok(Q.confusions('ぶんか').primary.includes('ぷんか'));
 assert.ok(Q.confusions('いっぱい').primary.includes('いっばい'));
 assert.ok(Q.confusions('がっこう').primary.includes('がこう'));
 assert.ok(Q.confusions('きって').primary.includes('きて'));
 assert.ok(!Q.confusions('っ').primary.includes(''));
});
test('every eligible vocabulary item has four unique options and a safe close trap',()=>{
 const alt=require('../data/alternate-readings.json'),eligible=Q.pool(words),readings=[...new Set(eligible.map(w=>Q.normalize(w.reading)))];
 for(const w of eligible){
  const answer=Q.normalize(w.reading),valid=new Set([answer,...(alt[w.id]||[]).map(Q.normalize)]),opts=Q.options(w,readings,()=>0.5,alt);
  assert.equal(opts.length,4,w.id);assert.equal(new Set(opts).size,4,w.id);assert.equal(opts.filter(o=>valid.has(o)).length,1,w.id);
  const {primary,secondary}=Q.confusions(answer),preferred=primary.filter(r=>!valid.has(r));
  assert.ok(opts.some(o=>(preferred.length?preferred:secondary).includes(o)&&!valid.has(o)),w.id);
 }
});
test('legitimate alternate readings are excluded even when mechanically generated',()=>{
 const word={id:'test',word:'学校',reading:'がっこう'},opts=Q.options(word,['がっこう','ねこ','いぬ','とり'],()=>0.5,{test:['がこう','かっこう','がっごう']});
 assert.ok(opts.includes('がっこう'));assert.ok(!opts.includes('がこう'));assert.ok(!opts.includes('かっこう'));assert.ok(!opts.includes('がっごう'));
});
test('yoon removal and insertion preserve every other kana and use valid attachment points',()=>{
 assert.deepEqual(Q.confusions('きょう').yoonRemoved,['きう']);
 assert.deepEqual(Q.confusions('しゃしん').yoonRemoved,['ししん']);
 assert.deepEqual(Q.confusions('りゅう').yoonRemoved,['りう']);
 assert.ok(Q.confusions('きく').yoonAdded.includes('きゃく'));
 assert.ok(Q.confusions('きく').yoonAdded.includes('きゅく'));
 assert.ok(Q.confusions('きく').yoonAdded.includes('きょく'));
 assert.deepEqual(Q.confusions('あお').yoonAdded,[]);
 assert.deepEqual(Q.confusions('きょう').yoonAdded,[]);
});
test('eligible yoon variants appear when selected, while answers remain unique at all rates',()=>{
 const alt=require('../data/alternate-readings.json'),eligible=Q.pool(words),readings=eligible.map(w=>Q.normalize(w.reading));
 for(const w of eligible){
  const valid=new Set([Q.normalize(w.reading),...(alt[w.id]||[]).map(Q.normalize)]),v=Q.confusions(Q.normalize(w.reading));
  const removed=v.yoonRemoved.filter(r=>!valid.has(r)),added=v.yoonAdded.filter(r=>!valid.has(r)),expected=removed.length?removed:added;
  for(const random of [()=>0,()=>0.5,()=>0.999]){const opts=Q.options(w,readings,random,alt);if(expected.length&&random()<0.3)assert.ok(opts.some(o=>expected.includes(o)),w.id);assert.equal(new Set(opts).size,4);assert.equal(opts.filter(o=>valid.has(o)).length,1)}
 }
});
test('yoon traps never override known valid alternate readings',()=>{
 const w={id:'test',reading:'きく'},alt={test:['きゃく','きゅく','きょく']};
 const opts=Q.options(w,['きく','ねこ','いぬ','とり'],()=>0.5,alt);
 assert.ok(opts.includes('きく'));assert.ok(opts.every(o=>!alt.test.includes(o)));
});

test('long-vowel traps cover ordinary kana, contracted sounds and the long mark',()=>{
 for(const [reading,trap] of [['こうこう','ここう'],['せんせい','せんせ'],['きょう','きょ'],['おおきい','おきい'],['こーひー','こひー']])assert.ok(Q.confusions(reading).longVowels.includes(trap),reading);
 assert.deepEqual(Q.confusions('かい').longVowels,[]);
});
test('long vowels are selected more often than yoon with reproducible sampling',()=>{
 let seed=12345;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296),word={id:'sample',reading:'きょう'},v=Q.confusions(word.reading);let yoon=0,long=0;
 for(let i=0;i<2000;i++){const opts=Q.options(word,['きょう','ねこ','いぬ','とり'],random);if(opts.some(o=>v.yoonRemoved.includes(o)))yoon++;if(opts.some(o=>v.longVowels.includes(o)))long++}
 assert.ok(yoon>500&&yoon<700,yoon);assert.ok(long>1500&&long<1700,long);
 const opts=Q.options(word,['きょう','ねこ','いぬ','とり'],()=>0,{sample:['きょ']});assert.ok(!opts.includes('きょ'));
});

test('graduated words never become due, even with legacy dates or manual level selection',()=>{
 const list=[{id:'a',level:'N3'},{id:'b',level:'N3'}],progress={a:{box:5,next_review_date:'2000-01-01T00:00:00Z'},b:{box:4,next_review_date:'2000-01-01T00:00:00Z'}};
 assert.equal(L.isDue(progress.a,now),false);assert.deepEqual(L.queue(list,progress,now),['b']);assert.deepEqual(L.queue(list,progress,now,()=>0,'N3'),['b']);
 const p=L.answer({box:4,review_count:4},'a',true,now);assert.equal(p.next_review_date,null);L.validate({a:p},new Set(['a']));assert.equal(L.isDue(p,now+1000*L.DAY),false);
 assert.throws(()=>L.validate({a:{...p,box:4}},new Set(['a'])));
});
test('N3 unlocks after N4 and manual N3 works without changing existing progress',()=>{
 const list=[{id:'a',level:'N5'},{id:'b',level:'N4'},{id:'c',level:'N3'}],p={a:{box:5,next_review_date:null}};
 assert.deepEqual(L.queue(list,{},now),['a']);assert.deepEqual(L.queue(list,p,now),['b']);p.b={box:5,next_review_date:null};assert.deepEqual(L.queue(list,p,now),['c']);assert.deepEqual(L.queue(list,{},now,()=>0,'N3'),['c']);
});
test('pruning removes only unanswered graduated IDs and preserves counts',()=>{
 const s={ids:['a','b','c'],index:1,remember:1,forget:0};assert.deepEqual(L.pruneSession(s,{a:{box:5},b:{box:5}}),{...s,ids:['a','c']});assert.equal(L.pruneSession({ids:['a'],index:0,remember:0,forget:0},{a:{box:5}}),null);assert.deepEqual(s.ids,['a','b','c']);
});
test('quiz scopes respect N3 opt-in and preserve all-level ambiguity checks',()=>{
 const alt=require('../data/alternate-readings.json');for(const scope of ['N5N4','N5','N4','N3','all']){const q=Q.create(words,()=>0.37,alt,scope);assert.equal(q.questions.length,20);Q.validate(q,words);if(scope!=='all')assert.ok(q.questions.every(q=>scope==='N5N4'?['N5','N4'].includes(words.find(w=>w.id===q.id).level):words.find(w=>w.id===q.id).level===scope))}
 assert.ok(Q.create(words).questions.every(q=>!q.id.startsWith('n3-')));
});
test('N3 batch has 300 unique sourced words with translations and stable IDs',()=>{
 const n3=words.filter(w=>w.level==='N3'),old=words.filter(w=>w.level!=='N3');assert.equal(n3.length,300);assert.equal(new Set(n3.map(w=>w.word)).size,300);
 for(const w of n3){assert.ok(w.source.revision&&w.source.jmdict_ids.length&&w.source.row);assert.ok(w.meaning&&w.reading&&w.meaning_en);assert.ok(!old.some(o=>o.word===w.word));assert.match(w.id,/^n3-\d{4}$/)}
 assert.deepEqual(n3,require('../data/n3-first-batch.json'));
});
