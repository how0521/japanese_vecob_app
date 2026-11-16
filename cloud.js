/* Firebase loads only when configured. Local study remains available if it fails. */
(function(){
  const cloud=window.KotobaCloud={user:null,status:window.FIREBASE_CONFIG&&location.protocol!=='file:'?'restoring':'local',ready:false,configured:!!window.FIREBASE_CONFIG,persistenceWarning:''};
  let api,auth,db,callbacks,unsubscribe,timer,retryTimer,epoch=0,running=false,again=false,serverReady=false;
  const status=s=>{cloud.status=s;callbacks?.status()};
  function errorText(error){return ({'auth/popup-blocked':'請允許登入彈出視窗後再試一次。','auth/popup-closed-by-user':'已取消登入，可以繼續使用本機模式。','auth/unauthorized-domain':'此網站尚未加入登入服務的允許網域。','auth/operation-not-allowed':'Google 登入尚未在雲端專案啟用。','auth/network-request-failed':'目前無法連線，請檢查網路。','permission-denied':'雲端存取被拒絕，請確認資料庫規則已設定。','resource-exhausted':'雲端目前已達使用限制，進度仍保存在本機。'})[error.code]||'暫時無法連接雲端，請稍後重試；本機進度會保留。'}
  cloud.init=async cb=>{
    callbacks=cb;
    if(!cloud.configured){status('unconfigured');return}
    if(location.protocol==='file:'){status('local-file');return}
    status('restoring');
    const restoreTimer=setTimeout(()=>{if(!cloud.ready){cloud.persistenceWarning='登入服務回應逾時。請確認網路後重新整理；本機學習紀錄仍會保留。';status('error')}},15000);
    try{
      const [app,A,F]=await Promise.all([
        import('https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js'),
        import('https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js')
      ]);
      const firebase=app.initializeApp(window.FIREBASE_CONFIG);api={...A,...F};
      // Avoid Safari's background IndexedDB connection and eager OAuth iframe paths.
      auth=A.initializeAuth(firebase,{persistence:A.browserLocalPersistence});db=F.getFirestore(firebase);
      try{const probe='hibi-auth-storage-check';localStorage.setItem(probe,'1');localStorage.removeItem(probe)}catch(error){cloud.persistenceWarning='這個瀏覽器無法保留登入狀態，關閉後可能需要重新登入。請使用一般瀏覽視窗，並允許網站儲存資料。'}
      A.onAuthStateChanged(auth,user=>{
        clearTimeout(restoreTimer);
        ++epoch;unsubscribe?.();clearTimeout(timer);clearTimeout(retryTimer);cloud.user=user;serverReady=false;
        callbacks.account(user);cloud.ready=true;
        if(!user){status('local');return}
        listen();
      },error=>{clearTimeout(restoreTimer);status('error');callbacks.message(errorText(error))});
    }catch(error){clearTimeout(restoreTimer);cloud.ready=false;status('error');callbacks.message(errorText(error))}
  };
  function listen(){
    unsubscribe?.();const current=epoch,uid=cloud.user?.uid;if(!uid)return;
    status(navigator.onLine?'loading':'offline');
    unsubscribe=api.onSnapshot(api.doc(db,'progress',uid),{includeMetadataChanges:true},snapshot=>{
      if(current!==epoch||snapshot.metadata.fromCache||snapshot.metadata.hasPendingWrites)return;
      try{
        const data=snapshot.exists()?snapshot.data():null;
        if(data&&data.version!==1)throw Error('Unsupported cloud data version');
        const remote=callbacks.validate(data?.progress||{});
        serverReady=true;
        callbacks.merge(remote);
        if(SyncCore.signature(data?.progress||{})!==SyncCore.signature(remote)||SyncCore.signature(callbacks.progress())!==SyncCore.signature(remote))cloud.changed();else status('synced');
      }catch(error){serverReady=false;status('error');callbacks.message('雲端資料格式無法讀取；已保留本機資料，尚未覆寫雲端。')}
    },error=>{serverReady=false;status('error');callbacks.message(errorText(error))});
  }
  cloud.changed=()=>{
    if(!cloud.user)return;
    status(navigator.onLine?'pending':'offline');clearTimeout(timer);timer=setTimeout(flush,700);
  };
  async function flush(){
    if(running){again=true;return}
    if(!cloud.user||!serverReady||!navigator.onLine)return;
    running=true;const current=epoch,uid=cloud.user.uid,local=structuredClone(callbacks.progress());status('syncing');
    try{
      const result=await api.runTransaction(db,async transaction=>{
        const ref=api.doc(db,'progress',uid),snapshot=await transaction.get(ref),data=snapshot.exists()?snapshot.data():null;
        if(current!==epoch)throw Error('Account changed');
        if(data&&data.version!==1)throw Error('Unsupported version');
        const remote=callbacks.validate(data?.progress||{}),merged=SyncCore.mergeProgress(remote,local);
        transaction.set(ref,{version:1,progress:merged,updatedAt:api.serverTimestamp()});return merged;
      });
      if(current===epoch){callbacks.merge(result);if(SyncCore.signature(callbacks.progress())===SyncCore.signature(result))status('synced');else again=true}
    }catch(error){if(current===epoch){status(navigator.onLine?'error':'offline');callbacks.message(errorText(error));clearTimeout(retryTimer);retryTimer=setTimeout(()=>cloud.retry(),30000)}}
    finally{running=false;if(again){again=false;cloud.changed()}}
  }
  cloud.login=async()=>{
    if(!cloud.configured){callbacks.message('Google 登入正在設定中，目前請先使用本機模式並匯出備份。');return}
    if(location.protocol==='file:'){callbacks.message('請開啟線上版，才能使用 Google 登入。');return}
    if(!cloud.ready){callbacks.message('登入服務尚未就緒，請確認網路後重新整理。');return}
    if(cloud.signingIn){callbacks.message('Google 登入視窗已開啟，請完成該視窗中的登入。');return}
    cloud.signingIn=true;
    try{const provider=new api.GoogleAuthProvider();await api.signInWithPopup(auth,provider,api.browserPopupRedirectResolver)}catch(error){callbacks.message(errorText(error))}finally{cloud.signingIn=false}
  };
  cloud.logout=async()=>{try{await api.signOut(auth)}catch(error){callbacks.message(errorText(error))}};
  cloud.retry=()=>{if(!cloud.user)return;if(!serverReady)listen();else cloud.changed()};
  addEventListener('online',()=>cloud.retry());addEventListener('offline',()=>{if(cloud.user)status('offline')});
})();
