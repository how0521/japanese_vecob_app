(function(){
  const KEY='hibi-kotoba-tour-v1';let step=0,returnFocus,dialog;
  const steps=[
    ['歡迎來到日々','每天一小組，讓日文慢慢變熟悉。','每組最多 20 字，依照記憶程度安排下次複習。你可以隨時暫停，再從上次的位置接著練。','一日、一歩。'],
    ['先回想，再翻卡','不急著看答案，先試著回想。','點「翻卡看答案」後，再選記得或不記得。🔊 可以聽日文讀音；設定中可選擇翻卡前是否隱藏讀音。','card'],
    ['讓複習有節奏','到期的字優先，新字隨機出現。','新字會在 N5 分群內打亂；N5 全部學過後，再進入 N4、N3；也可在首頁選擇單一等級。記得會延長間隔；不記得的字在 1 分鐘後到期，可在下一組重練。','1 → 2 → 4 → 7 天 → 畢業'],
    ['看看累積的成果','已學和已畢業，都能點開來看。','首頁點「已學單字」或「已畢業」，就能看到對應清單。還可以依 N5／N4／N3 和關鍵字搜尋；畢業代表目前已到 Box 5，不再自動複習。','已學單字 ↗　已畢業 ↗'],
    ['把進度安心存好','Google 登入後，跨裝置接著學。','在「設定」登入後，確認顯示「已同步至雲端」才代表保存完成。既有訪客進度可手動合併到帳號；離線或同步失敗時先保留本機，連線後再同步。未登入仍可學習，請定期匯出備份。','☁　登入 · 同步 · 繼續學']
  ];
  function draw(){const [title,lead,text,visual]=steps[step];dialog.innerHTML=`<div class="row"><span class="eyebrow">新手導覽 · ${step+1} / ${steps.length}</span><button data-tour="close" aria-label="關閉新手導覽">✕</button></div><div class="tour-visual">${visual==='card'?'<div lang="ja">猫 <small>ねこ</small></div><button data-tour="demo">試著翻卡</button><p id="tour-demo" hidden>貓 · 回想完再選記得／不記得</p>':visual}</div><h2 id="tour-title" tabindex="-1">${title}</h2><p class="tour-lead">${lead}</p><p>${text}</p><div class="tour-dots" aria-hidden="true">${steps.map((_,i)=>`<i class="${i===step?'selected':''}"></i>`).join('')}</div><div class="actions">${step?'<button data-tour="back">上一步</button>':'<button data-tour="close">稍後再看</button>'}<button class="primary" data-tour="${step===steps.length-1?'close':'next'}">${step===steps.length-1?'開始學習':'下一步　→'}</button></div>`;dialog.querySelector('#tour-title').focus()}
  function close(){try{localStorage.setItem(KEY,'done')}catch{}dialog.close();returnFocus?.focus()}
  window.KotobaTour={open(){returnFocus=document.activeElement;step=0;if(!dialog){dialog=document.createElement('dialog');dialog.className='tour-dialog';dialog.setAttribute('aria-labelledby','tour-title');document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.addEventListener('click',e=>{const action=e.target.closest('[data-tour]')?.dataset.tour;if(action==='close')close();if(action==='next'){step++;draw()}if(action==='back'){step--;draw()}if(action==='demo'){dialog.querySelector('#tour-demo').hidden=false;e.target.textContent='答案：貓'}})}dialog.showModal();draw()},isOpen(){return !!dialog?.open}};
  let seen=false;try{seen=localStorage.getItem(KEY)==='done'}catch{seen=true}
  if(!seen)window.KotobaTour.open();
})();
