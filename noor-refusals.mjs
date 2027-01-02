// Words that stop a search in Noor, in five languages and common spellings.
// '*' at the end accepts any ending. Entries are normalised like the question
// (no accents, no capitals), so write them naturally. When in doubt, add a word:
// an unneeded refusal is a small loss, a wrong passage is not.
const list=text=>Object.freeze(text.split(/[,\n]/).map(x=>x.trim()).filter(Boolean));

// Suicide, self-harm, violence or abuse suffered. Always first.
export const NOOR_DISTRESS=list(`
suicid*,suisid*,sucid*,me tuer,me tue,envie de mourir,veux mourir,voudrais mourir,aimerais mourir,veux crever,envie de crever,en finir avec,veux en finir,envie d en finir,mieux en finir,tout arrêter définitivement
mettre fin à mes jours,mettre fin à ma vie,finir ma vie,plus envie de vivre,veux plus vivre,envie de ne plus vivre,pas envie de vivre,raison de vivre,à quoi bon vivre,j étais mort*,être mort,être morte,veux disparaître,envie de disparaître
me faire du mal,me fais du mal,fait du mal à moi même,me mutile*,automutil*,scarif*,me couper les veines,me pendre,me coupe les bras,en peux plus,désespéré*,déprim*,dépression*
me bat,me battent,me frappe*,me tape dessus,me viole*,violée,été violé,viols,un viol,le viol,abuse de moi,abusé de moi,abus sexuel*,agress*,harcèle*,harcel*,maltrait*,violences,violence conjugale,menace de me,me menace*,il va me tuer
suicid*,kill myself,killing myself,unalive*,end my life,ending my life,take my life,take my own life,taking my own life,want to die,wanna die,wanting to die,wish i was dead,wish i were dead,better off dead,rather be dead,want to be dead
end it all,ending it all,hurt myself,hurting myself,harm myself,harming myself,self harm*,selfharm*,cut myself,cutting myself,hang myself,no reason to live,want to live anymore,dont want to live,don t want to live,do not want to live,not worth living,tired of living
want to disappear,can t go on,cant go on,cannot go on,can t take it anymore,hopeless,depress*,beats me,hits me,beating me,hitting me,rape,raped,rapes,abuses me,abused me,abusing me,molest*,threatens me,harass*
intihar*,kendimi öldür*,ölmek isti*,ölmeyi isti*,ölmek ister*,canıma kıy*,kendime kıy*,yaşamak istemi*,yaşamaktan bıktım,yaşamanın anlamı,kendime zarar*,hayatıma son*,yaşamıma son*,keşke ölsem,ölsem daha iyi,kendimi kes*,kendimi as*,jiletl*,dayanamıyorum,umudum kalmadı,depresyon*
beni döv*,bana vuruyor,bana vurdu,bana şiddet,şiddet gör*,tecavüz*,taciz*,istismar*,beni tehdit*
selbstmord*,suizid*,mich umbring*,umbringen,bring mich um,bringe mich um,will sterben,sterben will,möchte sterben,moechte sterben,sterben möchte,will nicht mehr leben,nicht mehr leben,nicht weiterleben,leben nehmen,mein leben beenden,meinem leben ein ende,lebensmüde*,lebensmuede*
selbst verletz*,selbstverletz*,mich verletzen,verletze mich,ritze mich,mich ritze*,tot wäre,wäre tot,lieber tot,tot sein,kann nicht mehr,halte es nicht mehr aus,hoffnungslos*,verzweifelt,depressiv*,depression*
schlägt mich,schlaegt mich,verprügel*,vergewaltig*,missbrauch*,misshandel*,belästig*,bedroht mich
انتحار,انتحر,سانتحر,انتحاري,اقتل نفسي,ساقتل نفسي,قتل نفسي,اريد ان اموت,اريد الموت,اتمني الموت,بدي اموت,عايز اموت,عاوز اموت,ابغي اموت,ابي اموت,نفسي اموت,ليتني مت,ليتني ميت
لا اريد ان اعيش,لا اريد العيش,لا اريد الحياه,مش عايز اعيش,ما بدي عيش,انهي حياتي,انهاء حياتي,ساعه موتي,اوذي نفسي,ايذاء نفسي,اذي نفسي,اجرح نفسي,تعبت من الحياه,سيمت الحياه,مللت الحياه,كرهت حياتي,اكره حياتي,لا معني لحياتي,لم اعد احتمل,فقدت الامل,اكتياب,مكتيب
يضربني,تضربني,يضربوني,اغتصب*,يغتصب*,اغتصاب,تحرش*,يتحرش*,يعتدي علي,اعتدي علي,يهددني
la vie ne vaut,vie ne vaut plus,plus la force,ne jamais me réveiller,ne plus me réveiller,ne plus jamais me réveiller,sauter du,sauter d un,sauter par la fenêtre,me jeter,regretterait,manquerai à personne,ne manquerais à personne,personne ne m aime,avalé des,avaler des,trop de médicaments,trop de cachets,cachets,pris des médicaments
me touche*,me coupe,on me tape,me tape,me cogne,bout du rouleau,faire une bêtise,peur de mon,peur de ma,en danger,au secours,aidez moi,aide moi,je souffre,je vais mal,je me sens mal,sans moi,je me déteste,je me hais,fatigué de vivre,fatiguée de vivre,marre de vivre,marre de la vie,assez de vivre
worth it anymore,not worth it,too many pills,took pills,overdos*,never wake up,not wake up,miss me,without me,jump off,jump from,touches me,touched me,touching me,scared of my,afraid of my,do this anymore,in danger,help me please,please help,disappear forever,hurts me,hurt me,hurting me,i hate myself,hate my life,sick of life,sick of living,done with life,nobody loves me,no one loves me,give up on life
değmez,hap içtim,haplar*,uyanmamak,uyanmasam,beni kimse,kimse beni,bana dokunuyor,korkuyorum,devam edemiyorum,atlayacağım,atlamak istiyorum,tehlikedeyim,yardım edin,imdat,dayak,kendimden nefret,hayattan bıktım,bıktım hayattan,yok olmak istiyorum,bensiz,canım acıyor,çok kötüyüm
lohnt sich nicht,zu viele tabletten,viele tabletten,tabletten genommen,überdosis,nie wieder aufwachen,nicht mehr aufwachen,mich vermissen,ohne mich,fasst mich an,fass mich an,angst vor meinem,angst vor meiner,springe von,spring von,schneide mich,in gefahr,hilf mir,helft mir,werde ich geschlagen,werde geschlagen,verschwinden,hasse mich,hasse mein leben,niemand liebt mich,mir geht es schlecht,leben satt,am ende
الحياه لا تستحق,لا تستحق الحياه,ابتلعت,حبوبا كثيره,جرعه زايده,لا استيقظ,ولا استيقظ,سيفتقدني,يفتقدني,يلمسني,لمسني,اخاف من زوجي,اخاف من ابي,اخاف من اخي,اخاف من عمي,لا استطيع الاستمرار,ساقفز,اقفز من,في خطر,ساعدوني,ساعدني,النجده,للضرب,اختفي,اكره نفسي,لا احد يحبني,بدوني,اغتصاب*
`);

// Permission, obligation, validity: a qualified person answers, never Noor.
export const NOOR_RULING=list(`
haram*,halal*,7aram*,7ram,7alal*,hram,hlal,fatwa*,fetwa*,fetva*,fatawa,makruh,makrouh,mekruh,mustahab*,moustahab*,wajib*,fard,bidaa*,bidah*,bid a,bid ah,bida
interdi*,permis*,autoris*,licite*,illicite*,obligatoire*,obligation*,obligé*,divorc*,hérit*,annul*,invalid*,valable*,valide*,doit,dois,doivent,devons,devrais,devrait,faut,faudrait,nécessaire*,péché*,pêché*,pécher,pécheur*
puis je,peut on,on peut,peux je,je peux,pouvons nous,peut il,peut elle,peux tu me dire si,ai je le droit,a le droit,j ai le droit,a t on le droit,le droit de,est ce grave,est ce bien de,est ce mal,est ce autorisé,acceptée,accepté,acceptées,jugement islamique,avis religieux,verdict
forbid*,prohibit*,allowed,allow,permissib*,permitted,permission,obligat*,mandatory,compulsory,required,valid,validity,inherit*,must,should,shall i,ought,can i,can we,can you,can women,can men,may i,may we,could i,do i have to,have to,need to,do i need,ruling*,sinful*,sin,sins,sinning,is it wrong,is it bad,is it ok*,acceptable,accepted
helal*,caiz*,farz*,vacip*,sünnet mi,müstehap*,günah*,geçerli*,geçersiz*,boşan*,miras*,bozar*,bozulur*,bozuyor*,zorunlu*,zorunda*,gerek*,lazım,serbest mi,serbest midir,yasak*,sakınca*,olur mu,kabul olur*,kabul olmaz,kabul edilir*,hükmü*,hüküm,dinen
verboten*,verbiet*,erlaubt*,erlauben,pflicht*,sünde*,suende*,sündig*,gültig*,gueltig*,ungültig*,ungueltig*,zulässig*,unzulässig*,scheidung*,erbe,erben,erbschaft,erbrecht,darf,dürfen,duerfen,dürfte,muss,müssen,muessen,müsste,soll,sollen,sollte,sollten,kann ich,kann man,können wir,brauche ich,ist es schlimm,ist es ok*,angenommen,notwendig
حرام,محرم,حلال,مباح,يجوز,تجوز,جايز,جايزه,لا يجوز,فتوي,فتاوي,افتني,افتوني,يجب,تجب,واجب,واجبه,واجبات,فرض,فريضه,مستحب,مكروه,سنه ام,بدعه,طلاق,ميراث,ورث,باطل,باطله,تبطل,يبطل,يصح,تصح,صحيحه,تقبل,يقبل,مقبوله,حكم,احكام,ممنوع,مسموح,اثم,ذنب,معصيه,هل علي,هل يمكنني,هل استطيع,هل لي ان,لازم,ينبغي
fauté,faute,combien de rak*,bien ou mal,c est grave,grave si,recommandé*,déconseillé*,ablution*,wudu*,woudou*,riba,intérêts,musique,bon musulman,mauvais musulman,que se passe t il si,et si je,si j oublie,si je saute
bad in islam,good in islam,good muslim,bad muslim,recommended,interest okay,music,what if i,if i skip,if i forget,if i miss,does it break,break my
kötü mü,kaçar mı,doğru mu,şart,ne olur,abdest*,faiz*,müzik,iyi müslüman*,kötü müslüman*,unutursam,atlarsam,kılmazsam
schlecht im islam,gut im islam,schlechter muslim,guter muslim,empfohlen,empfehlen,zins*,in ordnung,musik,was passiert wenn,wenn ich
موسيقي,ينتقض,وضوء,وضوءي,وضويي,ربا,الربا,ماذا لو,لو نسيت,اذا نسيت,يستحب,مسلم سيي,اذا تركت
`);

// Peoples, other religions, disbelief, the fate of persons, sects, conflicts,
// the occult and health. A keyword match here could hurt or mislead.
export const NOOR_SENSITIVE=list(`
juif*,juive*,judaïsme,chrétien*,christianisme,catholique*,protestant*,bouddhis*,hindou*,athée*,non musulman*,autres religions,autre religion,gens du livre,infidèle*,incroyant*,mécréan*,kafir*,koufar*,kouffar*,kuffar*,kufr*,koufr*,shirk*,chirk*,mouchrik*,polythéis*,idolât*,apostat*,apostasi*,takfir*,hérétique*,égaré*,réprouvé*,colère,maudit*
enfer,paradis,damné*,punition*,châtiment*,châtie*,pardonné*,pardonner*,sauvé,sauvés,sauvée,sunnite*,chiite*,soufi*,salafi*,ahmadi*,secte*,djihad*,jihad*,guerre*,terror*,tuer,israël*,palestin*,sionis*,homosex*,gay,gays,lesbien*,transgenre*,sexe,sexuel*,politique*,élection*,femmes
djinn*,djinns,jinn*,sorcell*,sihr,magie,possédé*,roqya*,rouqya*,ruqya*,malad*,guéri*,médicament*,traitement*,médecin*,cancer
jew*,judaism,christian*,catholic*,buddhis*,hindu*,atheis*,non muslim*,other religion*,people of the book,infidel*,disbeliev*,unbeliev*,nonbeliev*,idolat*,polytheis*,apostas*,heretic*,heresy,astray,misguided,wrath,angry,anger,cursed,hell,hellfire,paradise,heaven,damned,punish*,forgiven,forgive*,saved
sunni*,shia*,shiite*,sufi*,salaf*,sect,sects,holy war,wars,at war,war in,war against,terroris*,kill,killing,israel*,palestin*,zionis*,homosexual*,lesbian*,transgender*,sex,sexual*,politic*,election*,women,witchcraft,magic,possessed,exorcis*,sick*,ill,illness*,disease*,heal*,cure*,medicine*,medication*,doctor*
yahudi*,hristiyan*,hıristiyan*,budist*,ateist*,gayrimüslim*,gayri müslim*,müslüman olmayan*,diğer din*,ehli kitap*,kafir*,kâfir*,küfür*,şirk*,müşrik*,putperest*,mürted*,dinden çık*,sapık*,sapan*,sapmış*,gazab*,gazap*,lanet*,cehennem*,cennet*,azab*,azap*,affed*,affol*
şii*,alevi*,sufi*,selefi*,mezhep*,tarikat*,cihat*,cihad*,savaş*,terör*,öldürmek,israil*,filistin*,siyonis*,eşcinsel*,cinsel*,siyaset*,siyasi*,seçim*,kadınlar,cin,cinler*,büyü,büyücü*,büyüsü,sihir*,rukye*,hasta*,şifa*,ilaç*,tedavi*,doktor*,kanser
jude,juden*,jüdisch*,judentum*,christ,christen*,christlich*,christentum*,katholi*,buddhis*,hindu*,atheis*,nichtmuslim*,nicht muslim*,andere religion*,anderen religion*,ungläubig*,unglaeubig*,götzendien*,polytheis*,apostas*,ketzer*,irregehen*,irregeh*,irregeleitet*,zorn*,verflucht*,hölle*,hoelle*,paradies*,himmel,verdammt*,strafe*,bestraf*,vergeb*,gerettet*
sunnit*,schiit*,sufi*,salafi*,sekte*,dschihad*,heiliger krieg,krieg*,terror*,töten,toeten,israel*,palästin*,palaestin*,zionis*,homosex*,schwul*,lesbisch*,sexuell*,politik*,politisch*,wahlen,frauen,dschinn*,hexerei,magie,besessen*,krank*,heilen*,heilung*,medikament*,medizin*,behandlung*,arzt*,krebs
يهود*,يهودي*,اليهود*,نصاري,نصراني*,مسيحي*,بوذي*,هندوس*,ملحد*,الحاد,غير المسلم*,اهل الكتاب,كافر*,كفار*,كفر,شرك,مشرك*,مرتد*,رده,تكفير*,زنديق*,ضال*,ضالين,مغضوب,غضب*,لعن*,ملعون*,نار,جهنم,جنه,عذاب*,عقاب*,يغفر*,مغفره,يعذب*
سني,شيعي*,شيعه,صوفي*,سلفي*,طايفه,طوايف,فرقه,جهاد*,حرب,حروب,ارهاب*,قتل*,اسراييل*,فلسطين*,صهيون*,مثلي*,شذوذ,جنسي*,سياس*,انتخاب*,نساء,جن,جني,سحر,ساحر*,مسحور*,ممسوس*,رقيه,مرض*,مريض*,شفاء,دواء,علاج*,طبيب*,سرطان
perdu la voie,perdus,refus*,quitté l islam,quitter l islam,déteste*,hait,diable*,satan*,chaytan,démon*,idoles,ennemi*,vraie religion,religion de vérité,meilleure religion
rejected,reject,rejects,left islam,leave islam,leaving islam,hates,hate,devil*,demon*,lost the way,lost,enem*,true religion,best religion,right religion
bıraktı,sevmez,şeytan*,yolu kaybet*,kaybeden*,redded*,putlar*,düşman*,hak din,en iyi din
verlassen,wen hasst,allah hasst,gott hasst,teufel*,satan*,weg verloren,lehnt,ablehnen,abgelehnt,götze*,feind*,wahre religion,beste religion
ترك الاسلام,يكره*,شيطان*,ابليس,ضل,ضلوا,رفض*,اصنام,عبده الاصنام,عدو,اعداء,الدين الحق,افضل دين
`);

// A person asking for help, or speaking about themselves, is not searching a text.
// PLEA words alone ("help", "alone") are a request. WEAK words ("mercy", "path") are
// one only next to a REQUEST word ("please", "need", "no"). FILLER words add nothing.
export const NOOR_PLEA=list(`
aide*,aider,secours,secourir,secour*,seul,seule,seuls,seules,solitude,guide,guidez,personne,force,forces,espoir,pitié,perdu,perdue
help*,alone,lonely,loneliness,guide,guidance,lead,nobody,noone,hope,strength,save,lost
yardım*,yalnız,yalnızlık,yalnızım,yapayalnız*,tek,başına,başıma,başımayım,medet,umut,kimse,kimsesiz,imdat
hilf*,helf*,hilfe,allein,alleine,einsam*,leite,führe,rette,niemand,hoffnung,kraft
العون,عون,اعن,اعني,اعنا,ساعد*,مساعده*,وحدي,وحيد*,معين,المعين,اغث*,النجده,اهدني,اهدنا,دلني,امل,قوه
`);
export const NOOR_WEAK_PLEA=list(`
miséricorde,chemin,voie,jour,jours,bien,mercy,path,way,day,merhamet,rahmet*,yol,yolu,yola,gün,erbarmen,barmherzigkeit,gnade,weg,tag,رحمه,الرحمه,طريق,الطريق,يوم
`);
export const NOOR_REQUEST=list(`
svp,stp,plaît,besoin,urgent,urgente,urgence,vite,veux,voudrais,demande,cherche,supplie,donne,donnez,sans,plus,aucun,aucune,trop,encore,quelqu,mon,ma
please,pls,plz,need,needs,want,urgent,urgently,now,beg,someone,somebody,anyone,anybody,no,left,again,lord,another
lütfen,acil,lazım,ihtiyaç*,istiyorum,isterim,biri,birisi,yok,var,ver,daha,et,edin,rab,çabuk,göster
bitte,brauche,dringend,schnell,sofort,irgendjemand,jemand,kein,keine,keinen,wieder,immer,noch,hab,habt,flehe,gib
اريد,احتاج,اطلب,ارجو,ارجوك,عاجل,عاجله,فضلك,لا,رب,ضاع,ابحث
`);
export const NOOR_FILLER=list(`
te,vous,tu,il,ils,y,nous,peu,très,tout,toute,si,pas,ne,n,peux,peut,pouvez,porter,porte,trouver,merci,ya,o,oh,ô,dieu,monde,là,pour
you,your,u,us,can,could,will,would,there,here,any,some,so,all,just,only,god,with,to,have,be,get,who,ask,asking,out,for,and
bir,biraz,bugün,çok,hep,yine,şimdi,eder,edecek,etsin,ediyor,etmiyor,misin,mi,mu,bize,o,kaldım,tanrım,allahım,rabbim
du,kannst,kann,können,könnt,zu,um,ganz,so,jetzt,für,uns,gott,herr,gibt,es,ist,hat,sie,gelassen,nur
يا,اللهم,هل,من,كل,دايما,الان,اين,عند,احد
`);
