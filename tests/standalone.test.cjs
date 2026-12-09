const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM,VirtualConsole}=require('jsdom');
test('built offline HTML loads N3 controls without external assets or script errors',()=>{
 const errors=[],console=new VirtualConsole();console.on('jsdomError',e=>errors.push(e.message));
 const html=fs.readFileSync('日々單字複習.html','utf8'),dom=new JSDOM(html,{url:'file:///kotoba.html',runScripts:'dangerously',virtualConsole:console,beforeParse(w){w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false}}});
 try{assert.equal(dom.window.VOCAB.length,1686);assert.ok(dom.window.document.querySelector('#study-level option[value="N3"]'));dom.window.document.querySelector('[data-view="quiz"]').click();assert.ok(dom.window.document.querySelector('#quiz-scope option[value="N3"]'));assert.equal(dom.window.document.querySelectorAll('script[src],link[rel="stylesheet"]').length,0);assert.deepEqual(errors,[])}finally{dom.window.close()}
});
