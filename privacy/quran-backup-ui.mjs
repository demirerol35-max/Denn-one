import {savePrivateFile} from '../private-files.mjs';
import {encryptProgress,decryptProgress} from './progress-backup.mjs';
import {collectQuranProgress,restoreQuranProgress} from './quran-progress.mjs';
const words={
fr:['Sauvegarde privée','Mot de passe (12 caractères minimum)','Exporter','Importer','Choisir un fichier','Remplacer les progrès présents dans ce fichier et recharger ?','Sauvegarde créée','Restauration réussie. Rechargement…','Échec : vérifiez le fichier et le mot de passe.','La sauvegarde chiffrée inclut les progrès du Coran, les favoris d’invocations, la page et la taille du texte du livre d’Adam, les bilans de récitation (dont les notes) et la consigne conservée, mais pas les clés d’échange. Conservez votre mot de passe : il ne peut pas être récupéré.'],
en:['Private backup','Password (12 characters minimum)','Export','Import','Choose a file','Replace progress entries included in this file and reload?','Backup created','Restored. Reload the page.','Failed: check file and password.','The encrypted backup includes Quran progress, supplication favorites, Adam’s book page and text size, recitation results (including notes) and the saved assignment, but not exchange keys. Keep your password: it cannot be recovered.'],
de:['Private Sicherung','Passwort (mindestens 12 Zeichen)','Exportieren','Importieren','Datei auswählen','Fortschritte aus dieser Datei ersetzen?','Sicherung erstellt','Wiederhergestellt. Seite neu laden.','Fehler: Datei und Passwort prüfen.','Die verschlüsselte Sicherung enthält Koranfortschritte, Bittgebet-Favoriten, Leseposition und Schriftgröße im Adam-Buch, Rezitationsergebnisse (mit Notizen) und die gespeicherte Aufgabe, aber keine Austauschschlüssel. Passwort aufbewahren: es kann nicht wiederhergestellt werden.'],
tr:['Özel yedekleme','Parola (en az 12 karakter)','Dışa aktar','İçe aktar','Dosya seç','Dosyadaki ilerleme kayıtları değiştirilsin mi?','Yedek oluşturuldu','Geri yüklendi. Sayfayı yenileyin.','Hata: dosyayı ve parolayı kontrol edin.','Şifreli yedek Kur’an ilerlemesini, dua favorilerini, Âdem kitabının sayfasını ve yazı boyutunu, tilavet sonuçlarını (notlar dahil) ve saklanan görevi içerir, paylaşım anahtarlarını içermez. Parolanızı saklayın: kurtarılamaz.'],
ar:['نسخة احتياطية خاصة','كلمة المرور (12 حرفًا على الأقل)','تصدير','استيراد','اختر ملفًا','استبدال بيانات التقدم الموجودة في الملف؟','تم إنشاء النسخة','تمت الاستعادة. أعد تحميل الصفحة.','فشل: تحقق من الملف وكلمة المرور.','تتضمن النسخة المشفرة تقدم القرآن والأدعية المفضلة وصفحة كتاب آدم وحجم خطه ونتائج التلاوة (بما فيها الملاحظات) والمهمة المحفوظة، ولا تتضمن مفاتيح التبادل. احتفظ بكلمة المرور فلا يمكن استعادتها.']};
export function initQuranBackup(root,language,beforeRestore=async()=>{}){
 const make=(tag)=>document.createElement(tag),panel=make('details'),summary=make('summary'),label=make('label'),hint=make('p'),password=make('input'),file=make('input'),exportButton=make('button'),importButton=make('button'),status=make('p'),fileLabel=make('label'),fileText=make('span');
 panel.className='quran-options';panel.id='quran-private-backup';
 password.type='password';password.autocomplete='new-password';password.minLength=12;
 file.type='file';file.accept='.json,application/json';fileLabel.append(fileText,file);
 exportButton.type=importButton.type='button';exportButton.className=importButton.className='outline';status.setAttribute('role','status');
 const labelText=make('span');label.append(labelText,password);
 const w=()=>words[language()]||words.fr;
 const translate=()=>{const t=w();summary.textContent=t[0];labelText.textContent=t[1];exportButton.textContent=t[2];importButton.textContent=t[3];fileText.textContent=t[4];hint.textContent=t[9]};
 let busy=false;
 async function run(action){if(busy)return;busy=true;exportButton.disabled=importButton.disabled=true;status.textContent='';try{await action()}catch{status.textContent=w()[8]}finally{password.value='';busy=false;exportButton.disabled=importButton.disabled=false}}
 exportButton.onclick=()=>void run(async()=>{const data=await encryptProgress(collectQuranProgress(localStorage),password.value);await savePrivateFile(data,'backup');status.textContent=w()[6]});
 importButton.onclick=()=>void run(async()=>{const selected=file.files?.[0];if(!selected||selected.size>1000000)throw Error('Invalid file');const progress=await decryptProgress(await selected.text(),password.value);if(!window.confirm(w()[5]))return;await beforeRestore();restoreQuranProgress(localStorage,progress);file.value='';status.textContent=w()[7];location.reload()});
 panel.append(summary,hint,label,exportButton,fileLabel,importButton,status);root.append(panel);translate();return {translate};
}
