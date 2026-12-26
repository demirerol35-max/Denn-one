/* Optional Supabase cloud accounts. Leave empty until project is configured. */
(()=>{
 const SUPABASE_URL='https://kyvgbbmngslofnkzkzru.supabase.co';
 const SUPABASE_PUBLISHABLE_KEY='sb_publishable_8droMULcwy5ZX32TqcY7kw_Bz5FCqnE';
 const root=document.getElementById('deen-account');if(!root)return;
 const email=root.querySelector('#deen-account-email'), password=root.querySelector('#deen-account-password');
 const status=root.querySelector('#deen-account-status');
 const shortcut=document.getElementById('deen-account-shortcut');
 const shortcutLabel=document.getElementById('deen-account-shortcut-label');
 const accountLabel=(...labels)=>labels[({fr:0,en:1,tr:2,de:3,ar:4})[document.documentElement.lang.split('-')[0]]??0];
 const indicatorWords={fr:['Connecté','Compte','Se connecter','Compte connecté','Non connecté : ouvrir les paramètres'],en:['Signed in','Account','Sign in','Signed-in account','Not signed in: open settings'],tr:['Giriş yapıldı','Hesap','Giriş yap','Bağlı hesap','Giriş yapılmadı: ayarları aç'],de:['Angemeldet','Konto','Anmelden','Angemeldetes Konto','Nicht angemeldet: Einstellungen öffnen'],ar:['متصل','الحساب','تسجيل الدخول','الحساب المتصل','غير متصل: افتح الإعدادات']};
 const setIndicator=(u)=>{if(!shortcut)return;const connected=!!u,w=indicatorWords[document.documentElement.lang.split('-')[0]]||indicatorWords.fr;const name=(u?.user_metadata?.full_name||u?.user_metadata?.name||u?.email?.split('@')[0]||'').trim().split(/\s+/)[0];shortcutLabel.textContent=connected?('✓ '+w[0]+' · '+(name||w[1])):w[2];shortcut.dataset.connected=String(connected);shortcut.setAttribute('aria-label',connected?w[3]+' : '+(u.email||name):w[4]);shortcut.title=connected?w[3]:w[4];};
 // The header profile dropdown owns navigation; do not override its click handler.
 setIndicator(null);
 shortcutLabel.textContent=accountLabel("Vérification…","Checking…","Kontrol ediliyor…","Wird geprüft…","جارٍ التحقق…");
 const google=root.querySelector('#deen-account-google');
 const signIn=root.querySelector('#deen-account-signin'),signUp=root.querySelector('#deen-account-signup'),signOut=root.querySelector('#deen-account-signout');
 const reset=root.querySelector('#deen-account-reset');
 const toggle=root.querySelector('#deen-account-password-toggle');
 if(toggle)toggle.addEventListener('click',()=>{const visible=password.type==='password';password.type=visible?'text':'password';toggle.textContent=visible?accountLabel("Masquer le mot de passe","Hide password","Şifreyi gizle","Passwort verbergen","إخفاء كلمة المرور"):accountLabel("Afficher le mot de passe","Show password","Şifreyi göster","Passwort anzeigen","إظهار كلمة المرور");toggle.setAttribute('aria-pressed',String(visible));});
 let recovering=false;
 const cloudConfigured=!!(SUPABASE_URL&&SUPABASE_PUBLISHABLE_KEY);
 const profileOwnerKey='deen-one-profile-owner-v1';
 let syncInFlight=null,authRevision=0,profileRevision=0,cloudEpoch=0;
 let client=null,user=null;
 new MutationObserver(()=>{setIndicator(user);if(toggle)toggle.textContent=password.type==='password'?accountLabel("Afficher le mot de passe","Show password","Şifreyi göster","Passwort anzeigen","إظهار كلمة المرور"):accountLabel("Masquer le mot de passe","Hide password","Şifreyi gizle","Passwort verbergen","إخفاء كلمة المرور");if(reset&&recovering)reset.textContent=accountLabel("Confirmer le nouveau mot de passe","Confirm new password","Yeni şifreyi onayla","Neues Passwort bestätigen","تأكيد كلمة المرور الجديدة");}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const accountMessages={"Connexion en cours…":["Connexion en cours…","Signing in…","Giriş yapılıyor…","Anmeldung läuft…","جارٍ تسجيل الدخول…"],"Ouverture de la connexion Google…":["Ouverture de la connexion Google…","Opening Google sign-in…","Google girişi açılıyor…","Google-Anmeldung wird geöffnet…","جارٍ فتح تسجيل الدخول عبر Google…"],"Vérifie ton e-mail pour confirmer la création du compte.":["Vérifie ton e-mail pour confirmer la création du compte.","Check your email to confirm account creation.","Hesabını onaylamak için e-postanı kontrol et.","Prüfe deine E-Mail, um dein Konto zu bestätigen.","تحقق من بريدك لتأكيد إنشاء الحساب."],"Indique un e-mail valide et un mot de passe de 8 caractères minimum.":["Indique un e-mail valide et un mot de passe de 8 caractères minimum.","Enter a valid email and a password of at least 8 characters.","Geçerli bir e-posta ve en az 8 karakterli şifre gir.","Gib eine gültige E-Mail und ein Passwort mit mindestens 8 Zeichen ein.","أدخل بريدًا صالحًا وكلمة مرور من 8 أحرف على الأقل."],"Ton mot de passe a été modifié.":["Ton mot de passe a été modifié.","Your password has been changed.","Şifren değiştirildi.","Dein Passwort wurde geändert.","تم تغيير كلمة المرور."],"Le nouveau mot de passe doit contenir au moins 8 caractères.":["Le nouveau mot de passe doit contenir au moins 8 caractères.","The new password must contain at least 8 characters.","Yeni şifre en az 8 karakter içermeli.","Das neue Passwort muss mindestens 8 Zeichen enthalten.","يجب أن تحتوي كلمة المرور الجديدة على 8 أحرف على الأقل."],"Indique ton adresse e-mail pour recevoir un lien de réinitialisation.":["Indique ton adresse e-mail pour recevoir un lien de réinitialisation.","Enter your email to receive a reset link.","Sıfırlama bağlantısı almak için e-posta adresini gir.","Gib deine E-Mail ein, um einen Link zum Zurücksetzen zu erhalten.","أدخل بريدك لتلقي رابط إعادة التعيين."]};
 Object.assign(accountMessages,{"Préparation du compte sécurisé…":["Préparation du compte sécurisé…","Preparing secure account…","Güvenli hesap hazırlanıyor…","Sicheres Konto wird vorbereitet…","جارٍ إعداد الحساب الآمن…"],"Compte synchronisé en préparation. Ton prénom reste enregistré sur cet appareil.":["Compte synchronisé en préparation. Ton prénom reste enregistré sur cet appareil.","Cloud account is being prepared. Your first name stays on this device.","Bulut hesabı hazırlanıyor. Adın bu cihazda saklanır.","Cloud-Konto wird vorbereitet. Dein Vorname bleibt auf diesem Gerät.","الحساب المتزامن قيد الإعداد. يبقى اسمك محفوظًا على هذا الجهاز."],"Choisis un nouveau mot de passe (8 caractères minimum), puis confirme.":["Choisis un nouveau mot de passe (8 caractères minimum), puis confirme.","Choose a new password (at least 8 characters), then confirm.","Yeni bir parola seç (en az 8 karakter) ve onayla.","Wähle ein neues Passwort (mindestens 8 Zeichen) und bestätige es.","اختر كلمة مرور جديدة (8 أحرف على الأقل)، ثم أكدها."],"Session détectée, mais vérification Google indisponible : reconnecte-toi si nécessaire.":["Session détectée, mais vérification Google indisponible : reconnecte-toi si nécessaire.","Session detected, but verification is unavailable. Sign in again if needed.","Oturum bulundu ancak doğrulama kullanılamıyor. Gerekirse yeniden giriş yap.","Sitzung erkannt, aber Überprüfung nicht verfügbar. Melde dich bei Bedarf erneut an.","تم العثور على جلسة، لكن التحقق غير متاح. سجّل الدخول مجددًا عند الحاجة."],"Impossible de demander la réinitialisation pour le moment.":["Impossible de demander la réinitialisation pour le moment.","Unable to request a password reset right now.","Şu anda parola sıfırlama isteği gönderilemiyor.","Passwortzurücksetzung derzeit nicht möglich.","تعذر طلب إعادة تعيين كلمة المرور حاليًا."],"Si cette adresse est enregistrée, un e-mail de réinitialisation sera envoyé.":["Si cette adresse est enregistrée, un e-mail de réinitialisation sera envoyé.","If this email is registered, a reset email will be sent.","Bu adres kayıtlıysa parola sıfırlama e-postası gönderilir.","Falls diese Adresse registriert ist, wird eine E-Mail zum Zurücksetzen gesendet.","إذا كان البريد مسجلاً، فسيتم إرسال رسالة لإعادة التعيين."],"Connexion impossible. Vérifie tes identifiants ou réessaie.":["Connexion impossible. Vérifie tes identifiants ou réessaie.","Unable to sign in. Check your credentials or try again.","Giriş yapılamadı. Bilgilerini kontrol et veya tekrar dene.","Anmeldung fehlgeschlagen. Prüfe deine Zugangsdaten oder versuche es erneut.","تعذر تسجيل الدخول. تحقق من بياناتك أو حاول مرة أخرى."],"Connexion Google indisponible. Réessaie plus tard.":["Connexion Google indisponible. Réessaie plus tard.","Google sign-in unavailable. Try again later.","Google ile giriş kullanılamıyor. Daha sonra tekrar dene.","Google-Anmeldung nicht verfügbar. Versuche es später erneut.","تسجيل الدخول عبر Google غير متاح. حاول لاحقًا."],"Modification impossible. Réessaie plus tard.":["Modification impossible. Réessaie plus tard.","Unable to update password. Try again later.","Parola değiştirilemedi. Daha sonra tekrar dene.","Passwort konnte nicht geändert werden. Versuche es später erneut.","تعذر تغيير كلمة المرور. حاول لاحقًا."],"Impossible de vérifier la session. Vérifie ta connexion.":["Impossible de vérifier la session. Vérifie ta connexion.","Unable to verify the session. Check your connection.","Oturum doğrulanamadı. Bağlantını kontrol et.","Sitzung konnte nicht überprüft werden. Prüfe deine Verbindung.","تعذر التحقق من الجلسة. تحقق من اتصالك."],"Déconnexion impossible. Réessaie.":["Déconnexion impossible. Réessaie.","Unable to sign out. Try again.","Çıkış yapılamadı. Tekrar dene.","Abmeldung fehlgeschlagen. Versuche es erneut.","تعذر تسجيل الخروج. حاول مجددًا."],"🟢 COMPTE CONNECTÉ":["🟢 COMPTE CONNECTÉ","🟢 SIGNED IN","🟢 GİRİŞ YAPILDI","🟢 ANGEMELDET","🟢 تم تسجيل الدخول"]});
 let lastMessage='Préparation du compte sécurisé…';
 const show=(msg)=>{lastMessage=msg;const i=({fr:0,en:1,tr:2,de:3,ar:4})[document.documentElement.lang.split('-')[0]]??0;const extra=[["Connexion impossible : ","Sign-in failed: ","Giriş başarısız: ","Anmeldung fehlgeschlagen: ","تعذر تسجيل الدخول: "],["Connexion Google indisponible : ","Google sign-in unavailable: ","Google girişi kullanılamıyor: ","Google-Anmeldung nicht verfügbar: ","تسجيل الدخول عبر Google غير متاح: "],["Modification impossible : ","Update failed: ","Değişiklik başarısız: ","Änderung fehlgeschlagen: ","تعذر التعديل: "],["Impossible de vérifier la session : ","Unable to verify session: ","Oturum doğrulanamadı: ","Sitzung konnte nicht überprüft werden: ","تعذر التحقق من الجلسة: "],["⚪ NON CONNECTÉ — Connecte-toi pour synchroniser ton profil.","⚪ NOT SIGNED IN — Sign in to sync your profile.","⚪ GİRİŞ YAPILMADI — Profilini eşitlemek için giriş yap.","⚪ NICHT ANGEMELDET — Melde dich an, um dein Profil zu synchronisieren.","⚪ لم تسجل الدخول — سجل الدخول لمزامنة ملفك."],["🟢 COMPTE CONNECTÉ — ","🟢 SIGNED IN — ","🟢 GİRİŞ YAPILDI — ","🟢 ANGEMELDET — ","🟢 تم تسجيل الدخول — "],["Le service de connexion ne répond pas. Vérifie Internet ou réessaie plus tard.","Sign-in service is not responding. Check your connection or try again later.","Giriş hizmeti yanıt vermiyor. Bağlantını kontrol et veya daha sonra tekrar dene.","Anmeldedienst antwortet nicht. Prüfe die Verbindung oder versuche es später.","خدمة تسجيل الدخول لا تستجيب. تحقق من الاتصال أو حاول لاحقًا."]];const row=extra.find(a=>msg===a[0]||(a[0].endsWith(' ')&&msg.startsWith(a[0])));status.textContent=accountMessages[msg]?.[i]||(row?row[i]+msg.slice(row[0].length):msg);};
 const staticLabels=[["#account > h2, #deen-account > strong",["👤 Mon compte Noor Al-Imene","👤 My Noor Al-Imene account","👤 Noor Al-Imene hesabım","👤 Mein Noor Al-Imene-Konto","👤 حسابي في Noor Al-Imene"]],["#deen-account-google",["Continuer avec Google","Continue with Google","Google ile devam et","Mit Google fortfahren","المتابعة باستخدام Google"]],["#deen-account-signin",["Se connecter","Sign in","Giriş yap","Anmelden","تسجيل الدخول"]],["#deen-account-signup",["Créer mon compte","Create my account","Hesap oluştur","Konto erstellen","إنشاء حساب"]],["#deen-account-signout",["Se déconnecter","Sign out","Çıkış yap","Abmelden","تسجيل الخروج"]],["#deen-account > p.note:not(#deen-account-status)",["L’application reste gratuite et utilisable sans compte.","The app remains free and can be used without an account.","Uygulama ücretsizdir ve hesap olmadan kullanılabilir.","Die App bleibt kostenlos und ohne Konto nutzbar.","يبقى التطبيق مجانيًا ويمكن استخدامه دون حساب."]],["#deen-profile-menu-settings",["⚙️ Paramètres","⚙️ Settings","⚙️ Ayarlar","⚙️ Einstellungen","⚙️ الإعدادات"]],["#deen-profile-menu a[role='menuitem']",["✉️ Contact","✉️ Contact","✉️ İletişim","✉️ Kontakt","✉️ اتصل بنا"]],["#deen-profile-menu-logout",["↪ Se déconnecter","↪ Sign out","↪ Çıkış yap","↪ Abmelden","↪ تسجيل الخروج"]]];
 function translateAccount(){
  for(const [selector,labels] of staticLabels)document.querySelectorAll(selector).forEach(n=>n.textContent=accountLabel(...labels));
  for(const [node,labels] of [[email,['Adresse e-mail','Email address','E-posta adresi','E-Mail-Adresse','البريد الإلكتروني']],[password,recovering?['Nouveau mot de passe','New password','Yeni parola','Neues Passwort','كلمة المرور الجديدة']:['Mot de passe','Password','Parola','Passwort','كلمة المرور']]]){
   const label=accountLabel(...labels);node.placeholder=label;node.setAttribute('aria-label',label);
  }
  email.dir='ltr';password.dir='ltr';password.autocomplete=recovering?'new-password':'current-password';
  if(!recovering)resetRecoveryLabel();
  show(lastMessage);
 }
 new MutationObserver(translateAccount).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('deen-language-changed',()=>queueMicrotask(translateAccount));
 translateAccount();
 const notifyAuth=()=>window.dispatchEvent(new CustomEvent('deen-auth-state',{detail:{user:user&&!recovering?{id:user.id,email:user.email}:null}}));
 const pendingTimeout=setTimeout(()=>{if(!client){shortcutLabel.textContent=accountLabel("⚠ Connexion indisponible","⚠ Sign-in unavailable","⚠ Giriş kullanılamıyor","⚠ Anmeldung nicht verfügbar","⚠ تسجيل الدخول غير متاح");shortcut.dataset.connected='unknown';show('Le service de connexion ne répond pas. Vérifie Internet ou réessaie plus tard.');}},12000);
 if(!cloudConfigured){show('Compte synchronisé en préparation. Ton prénom reste enregistré sur cet appareil.');signIn.disabled=true;signUp.disabled=true;if(google)google.disabled=true;if(reset)reset.disabled=true;email.disabled=true;password.disabled=true;signOut.hidden=true;return;}
 async function init(){
  try{
   const sdk=await import('./vendor/supabase/supabase.mjs');
   client=sdk.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{
    auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}
   });
   clearTimeout(pendingTimeout);
   // Register before reading the session so OAuth redirects and token refreshes are observed.
   client.auth.onAuthStateChange((event,session)=>{
    authRevision++;
    const previous=user?.id;
    user=session?.user||null;
    if(previous!==user?.id)switchProfile(previous,user?.id);
    if(event==='PASSWORD_RECOVERY'&&user){setRecovering(true);password.disabled=false;password.value='';}
    else if(!user||previous!==user?.id){setRecovering(false);clearPassword();resetRecoveryLabel();}
    render();
    if(event==='PASSWORD_RECOVERY')show('Choisis un nouveau mot de passe (8 caractères minimum), puis confirme.');
   });
   const sessionRevision=authRevision;
   const {data,error}=await client.auth.getSession().catch(error=>({error}));
   // An auth event received while reading the initial session is authoritative.
   if(authRevision===sessionRevision){
    if(error)throw error;
    const previous=user?.id;
    user=data.session?.user||null;
    if(previous!==user?.id)switchProfile(previous,user?.id);
    render();
   }
   // Verify the server-side identity without blocking initial UI or OAuth callback processing.
   const verifyingOwner=cloudContext();
   if(verifyingOwner){
    const verified=await client.auth.getUser().catch(error=>({error}));
    if(!currentCloudContext(verifyingOwner))return;
    if(verified.error){show('Session détectée, mais vérification Google indisponible : reconnecte-toi si nécessaire.');}
    else if(verified.data.user?.id===verifyingOwner.owner){user=verified.data.user;render();}
   }
  }catch(err){
   clearTimeout(pendingTimeout);
   const previous=user?.id;user=null;setRecovering(false);
   if(previous)switchProfile(previous,undefined);else invalidateCloudRequests();
   notifyAuth();
   shortcutLabel.textContent=accountLabel("⚠ Connexion à vérifier","⚠ Check sign-in","⚠ Girişi kontrol et","⚠ Anmeldung prüfen","⚠ تحقق من تسجيل الدخول");shortcut.dataset.connected='unknown';
   show('Impossible de vérifier la session. Vérifie ta connexion.');
  }
 }
 function clearPassword(){password.value='';password.type='password';if(toggle){toggle.setAttribute('aria-pressed','false');toggle.textContent=accountLabel('Afficher le mot de passe','Show password','Şifreyi göster','Passwort anzeigen','إظهار كلمة المرور')}}
 function resetRecoveryLabel(){if(reset)reset.textContent=accountLabel('Mot de passe oublié ?','Forgot password?','Şifreni mi unuttun?','Passwort vergessen?','هل نسيت كلمة المرور؟')}
 // The same account ID can appear again after logout/login. Epochs invalidate
 // requests across identity/recovery boundaries, not ordinary token refresh.
 function invalidateCloudRequests(){cloudEpoch++;profileRevision++;syncInFlight=null;}
 function setRecovering(value){if(recovering!==value){recovering=value;invalidateCloudRequests();}}
 function cloudContext(){return client&&user&&!recovering?{owner:user.id,epoch:cloudEpoch}:null;}
 function currentCloudContext(context){return !!context&&!recovering&&user?.id===context.owner&&cloudEpoch===context.epoch;}
 function switchProfile(previous,next){
  invalidateCloudRequests();
  try{const storedOwner=localStorage.getItem(profileOwnerKey);
   if(storedOwner!==next||(previous && previous!==next))localStorage.removeItem('deen-one-local-profile-v1');
   if(next)localStorage.setItem(profileOwnerKey,next);else localStorage.removeItem(profileOwnerKey);
  }catch(_){}window.dispatchEvent(new Event('deen-profile-updated'));
 }
 function render(){setIndicator(user);translateAccount();notifyAuth();if(recovering){signOut.hidden=false;signIn.hidden=true;signUp.hidden=true;email.hidden=true;password.hidden=false;if(toggle)toggle.hidden=false;if(google)google.hidden=true;if(reset){reset.hidden=false;reset.textContent=accountLabel("Confirmer le nouveau mot de passe","Confirm new password","Yeni şifreyi onayla","Neues Passwort bestätigen","تأكيد كلمة المرور الجديدة");}return;}signOut.hidden=!user;signIn.hidden=!!user;signUp.hidden=!!user;email.hidden=!!user;password.hidden=!!user;if(toggle)toggle.hidden=!!user;if(reset)reset.hidden=!!user;if(google)google.hidden=!!user;
  show(user?(user.email?'🟢 COMPTE CONNECTÉ — '+user.email:'🟢 COMPTE CONNECTÉ'):'⚪ NON CONNECTÉ — Connecte-toi pour synchroniser ton profil.');
  // Defer Supabase queries until after its synchronous auth callback has returned.
  if(user){const owner=user.id,revision=profileRevision;setTimeout(()=>{if(user?.id===owner&&profileRevision===revision)void syncName().catch(()=>{});},0)}
 }
 async function syncName(){
  if(!user||!client||recovering||syncInFlight?.owner===user.id)return;
  const owner=user.id,revision=profileRevision,operation={owner};
  syncInFlight=operation;
  try{
   const readLocal=()=>{try{return JSON.parse(localStorage.getItem('deen-one-local-profile-v1')||'{}').name||''}catch{return ''}};
   const local=readLocal();
   const {data,error}=await client.from('profiles').select('display_name').eq('id',owner).maybeSingle();
   if(error||recovering||user?.id!==owner||profileRevision!==revision||readLocal()!==local)return;
   if(typeof data?.display_name==='string'&&data.display_name.trim()){
    localStorage.setItem('deen-one-local-profile-v1',JSON.stringify({name:data.display_name.trim().slice(0,40)}));window.dispatchEvent(new Event('deen-profile-updated'));
   }else if(local)await client.from('profiles').upsert({id:owner,display_name:local,updated_at:new Date().toISOString()});
  }finally{if(syncInFlight===operation)syncInFlight=null;}
 }
 window.deenCloud={
  async saveName(name){const context=cloudContext();if(!context||typeof name!=='string'||!name.trim()||name.length>40)return false;const owner=context.owner;profileRevision++;try{const {error}=await client.from('profiles').upsert({id:owner,display_name:name,updated_at:new Date().toISOString()});return !error&&currentCloudContext(context);}catch(_){return false;}},
  async saveProgress(key,value){const context=cloudContext();if(!context)return false;const owner=context.owner;try{const encoder=new TextEncoder();if(typeof key!=='string'||encoder.encode(key).length<1||encoder.encode(key).length>256)return false;const serialized=JSON.stringify(value);if(typeof serialized!=='string'||encoder.encode(serialized).length>262144||!currentCloudContext(context))return false;const {error}=await client.from('user_progress').upsert({user_id:owner,progress_key:key,progress_value:JSON.parse(serialized),updated_at:new Date().toISOString()});return !error&&currentCloudContext(context);}catch(_){return false;}},
  async loadProgress(key){const context=cloudContext();if(!context)return null;const owner=context.owner;try{const {data,error}=await client.from('user_progress').select('progress_value').eq('user_id',owner).eq('progress_key',key).maybeSingle();if(error||!currentCloudContext(context))return null;return data?.progress_value??null;}catch(_){return null;}},
  async suggest(name,location,address){const context=cloudContext();if(!context)return {ok:false,error:'Connecte-toi pour envoyer la proposition.'};const owner=context.owner;try{const {error}=await client.from('mosque_suggestions').insert({user_id:owner,name,location_input:location,address});return {ok:!error&&currentCloudContext(context),error:error?'Envoi impossible. Réessaie.':undefined};}catch(_){return {ok:false,error:'Envoi impossible. Réessaie.'};}}
 };
 async function authenticate(register){
  if(!client)return;const e=email.value.trim(),p=password.value;
  if(!e.includes('@')||p.length<8){show('Indique un e-mail valide et un mot de passe de 8 caractères minimum.');return;}
  show('Connexion en cours…');
  const {error}=await (register?client.auth.signUp({email:e,password:p}):client.auth.signInWithPassword({email:e,password:p})).catch(error=>({error}));
  if(error)show('Connexion impossible. Vérifie tes identifiants ou réessaie.');
  else{clearPassword();if(register)show('Vérifie ton e-mail pour confirmer la création du compte.');}
 }
 if(google)google.addEventListener('click',async()=>{
  if(!client)return;
  show('Ouverture de la connexion Google…');
  const inAndroidApp=navigator.userAgent.includes('DeenOneAndroid/1');
  const redirectTo=inAndroidApp?'deenone://auth/callback':window.location.origin+window.location.pathname;
  const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo,skipBrowserRedirect:false}}).catch(error=>({error}));
  if(error)show('Connexion Google indisponible. Réessaie plus tard.');
 });
 if(reset)reset.addEventListener('click',async()=>{
  if(!client)return;
  if(recovering){if(password.value.length<8){show('Le nouveau mot de passe doit contenir au moins 8 caractères.');return;}
    const resetOwner=user?.id,resetEpoch=cloudEpoch;
    const {error}=await client.auth.updateUser({password:password.value}).catch(error=>({error}));
    if(!recovering||user?.id!==resetOwner||cloudEpoch!==resetEpoch)return;
    if(error){show('Modification impossible. Réessaie plus tard.');return;}
    clearPassword();setRecovering(false);resetRecoveryLabel();render();show('Ton mot de passe a été modifié.');return;
  }const e=email.value.trim();if(!e.includes('@')){show('Indique ton adresse e-mail pour recevoir un lien de réinitialisation.');return;}
  const {error}=await client.auth.resetPasswordForEmail(e,{redirectTo:window.location.origin+window.location.pathname}).catch(error=>({error}));
  show(error?'Impossible de demander la réinitialisation pour le moment.':'Si cette adresse est enregistrée, un e-mail de réinitialisation sera envoyé.');
 });
 signIn.addEventListener('click',()=>authenticate(false));
 signUp.addEventListener('click',()=>authenticate(true));
 signOut.addEventListener('click',async()=>{clearPassword();if(client){const {error}=await client.auth.signOut().catch(error=>({error}));if(error)show('Déconnexion impossible. Réessaie.');}});
 // This module is inactive in ordinary builds. Reuse the existing authenticated
 // client, never expose its token, schema or arbitrary RPC to the window.
 void import('./community/feed-view.mjs').then(({mountCommunityFeed,createCommunityVideoServices})=>{
  const sessionKey=()=>user&&!recovering?user.id+':'+authRevision:null;
  const getAccessToken=async owner=>{
   if(!client||!owner||sessionKey()!==owner)return null;
   const {data,error}=await client.auth.getSession();
   const session=data?.session;
   if(error||sessionKey()!==owner||session?.user?.id!==user?.id||!Number.isFinite(session?.expires_at)||session.expires_at<=Date.now()/1000)return null;
   return session.access_token;
  };
  return mountCommunityFeed({
  doc:document,
  sessionKey,
  ...createCommunityVideoServices({appOrigin:location.origin,sessionKey,getAccessToken}),
  rpc:async(name,args,signal)=>{
   if(!client||!user||recovering)throw Error('community session');
   let query=client.schema('noor_community_api').rpc(name,args);
   if(signal)query=query.abortSignal(signal);
   return await query;
  }
 });}).catch(()=>{});
 init();
})();
