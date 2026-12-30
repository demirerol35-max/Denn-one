import {mountProphetBook} from './prophet-book.mjs';
import {NUH_BOOK} from './prophet-nuh.mjs';
import {HUD_BOOK} from './prophet-hud.mjs';
import {SALIH_BOOK} from './prophet-salih.mjs';
import {IBRAHIM_BOOK} from './prophet-ibrahim.mjs';
import {YUSUF_BOOK} from './prophet-yusuf.mjs';
import {SHUAYB_BOOK} from './prophet-shuayb.mjs';
import {MUSA_BOOK} from './prophet-musa.mjs';
import {DAWUD_BOOK} from './prophet-dawud.mjs';
import {SULAYMAN_BOOK} from './prophet-sulayman.mjs';
import {AYYUB_BOOK} from './prophet-ayyub.mjs';
import {ILYAS_BOOK} from './prophet-ilyas.mjs';
import {YUNUS_BOOK} from './prophet-yunus.mjs';
import {ZAKARIYA_BOOK} from './prophet-zakariya.mjs';
import {ISA_BOOK} from './prophet-isa.mjs';
import {MUHAMMAD_BOOK} from './prophet-muhammad.mjs';
// Original short educational summaries of individual Quran verses, not full biographies or translations.
// Independent religious and pedagogical review remains required.
export const PROPHET_STORIES=Object.freeze([
  {
    "id": "adam",
    "ref": "2:37",
    "name": {
      "fr": "Adam, que la paix soit sur lui",
      "en": "Adam, peace be upon him",
      "tr": "Âdem (aleyhisselâm)",
      "de": "Adam, Friede sei mit ihm",
      "ar": "آدم عليه السلام"
    },
    "title": {
      "fr": "Le pardon",
      "en": "Forgiveness",
      "tr": "Bağışlanma",
      "de": "Vergebung",
      "ar": "التوبة"
    },
    "story": {
      "fr": "Adam reçut des paroles de son Seigneur. Allah accepta son repentir.",
      "en": "Adam received words from his Lord, and Allah accepted his repentance.",
      "tr": "Âdem Rabbinden sözler aldı. Allah onun tövbesini kabul etti.",
      "de": "Adam empfing Worte von seinem Herrn. Allah nahm seine Reue an.",
      "ar": "تلقى آدم كلمات من ربه فتاب الله عليه."
    },
    "lesson": {
      "fr": "Quand je fais une erreur, je peux la reconnaître et demander pardon à Allah.",
      "en": "When I make a mistake, I can admit it and ask Allah for forgiveness.",
      "tr": "Hata yaptığımda bunu kabul edip Allah’tan bağışlanma dileyebilirim.",
      "de": "Wenn ich einen Fehler mache, kann ich ihn eingestehen und Allah um Vergebung bitten.",
      "ar": "إذا أخطأت أستطيع الاعتراف بخطئي وطلب المغفرة من الله."
    }
  },
  {
    "id": "nuh",
    "ref": "11:37",
    "name": {
      "fr": "Nuh (Noé), que la paix soit sur lui",
      "en": "Nuh (Noah), peace be upon him",
      "tr": "Nuh (aleyhisselâm)",
      "de": "Nuh (Noah), Friede sei mit ihm",
      "ar": "نوح عليه السلام"
    },
    "title": {
      "fr": "La confiance",
      "en": "Trust",
      "tr": "Tevekkül",
      "de": "Vertrauen",
      "ar": "التوكل"
    },
    "story": {
      "fr": "Allah ordonna à Nuh de construire une arche selon Sa révélation.",
      "en": "Allah instructed Nuh to build an ark according to His revelation.",
      "tr": "Allah Nuh’a vahyi doğrultusunda bir gemi yapmasını emretti.",
      "de": "Allah befahl Nuh, nach Seiner Offenbarung eine Arche zu bauen.",
      "ar": "أمر الله نوحا بصنع السفينة وفق وحيه."
    },
    "lesson": {
      "fr": "Je peux apprendre à faire des efforts tout en plaçant ma confiance en Allah.",
      "en": "I can learn to make an effort while trusting Allah.",
      "tr": "Gayret gösterirken Allah’a tevekkül etmeyi öğrenebilirim.",
      "de": "Ich kann lernen, mich anzustrengen und dabei auf Allah zu vertrauen.",
      "ar": "أتعلم أن أبذل جهدي وأتوكل على الله."
    }
  },
  {
    "id": "hud",
    "ref": "11:56",
    "name": {
      "fr": "Hud, que la paix soit sur lui",
      "en": "Hud, peace be upon him",
      "tr": "Hud (aleyhisselâm)",
      "de": "Hud, Friede sei mit ihm",
      "ar": "هود عليه السلام"
    },
    "title": {
      "fr": "L’humilité",
      "en": "Humility",
      "tr": "Alçak gönüllülük",
      "de": "Demut",
      "ar": "التواضع"
    },
    "story": {
      "fr": "Face au peuple puissant de ‘Ad, Hud resta calme et plaça sa confiance en Allah.",
      "en": "Before the powerful people of ‘Ad, Hud stayed calm and put his trust in Allah.",
      "tr": "Güçlü Âd kavminin karşısında Hud sakin kaldı ve Allah’a güvendi.",
      "de": "Vor dem mächtigen Volk der ‘Ad blieb Hud ruhig und vertraute auf Allah.",
      "ar": "أمام قوم عاد الأقوياء بقي هود هادئا وتوكل على الله."
    },
    "lesson": {
      "fr": "Je reste humble et je place ma confiance en Allah.",
      "en": "I stay humble and put my trust in Allah.",
      "tr": "Alçak gönüllü kalır ve Allah’a güvenirim.",
      "de": "Ich bleibe demütig und vertraue auf Allah.",
      "ar": "أتواضع وأتوكل على الله."
    }
  },
  {
    "id": "salih",
    "ref": "11:61",
    "name": {
      "fr": "Salih, que la paix soit sur lui",
      "en": "Salih, peace be upon him",
      "tr": "Salih (aleyhisselâm)",
      "de": "Salih, Friede sei mit ihm",
      "ar": "صالح عليه السلام"
    },
    "title": {
      "fr": "Le respect",
      "en": "Respect",
      "tr": "Saygı",
      "de": "Respekt",
      "ar": "الاحترام"
    },
    "story": {
      "fr": "Salih appela les Thamud à adorer Allah et à laisser la chamelle boire en paix.",
      "en": "Salih called Thamud to worship Allah and to let the she-camel drink in peace.",
      "tr": "Salih, Semûd kavmini Allah’a kulluk etmeye ve devenin suyunu rahatça içmesine izin vermeye çağırdı.",
      "de": "Salih rief die Thamud auf, Allah zu dienen und die Kamelstute in Ruhe trinken zu lassen.",
      "ar": "دعا صالح قومه ثمود إلى عبادة الله وأن يدعوا الناقة تشرب بسلام."
    },
    "lesson": {
      "fr": "Je partage l’eau et je respecte les animaux.",
      "en": "I share water and respect animals.",
      "tr": "Suyu paylaşırım ve hayvanlara saygı gösteririm.",
      "de": "Ich teile das Wasser und achte die Tiere.",
      "ar": "أتقاسم الماء وأحترم الحيوان."
    }
  },
  {
    "id": "ibrahim-ismail",
    "ref": "2:127",
    "name": {
      "fr": "Ibrahim et Ismail, que la paix soit sur eux",
      "en": "Ibrahim and Ismail, peace be upon them",
      "tr": "İbrahim ve İsmail (aleyhimesselâm)",
      "de": "Ibrahim und Ismail, Friede sei mit ihnen",
      "ar": "إبراهيم وإسماعيل عليهما السلام"
    },
    "title": {
      "fr": "Faire le bien ensemble",
      "en": "Doing good together",
      "tr": "Birlikte iyilik",
      "de": "Gemeinsam Gutes tun",
      "ar": "التعاون على الخير"
    },
    "story": {
      "fr": "Ibrahim et Ismail élevèrent les fondations de la Maison sacrée en demandant à Allah d’accepter leur œuvre.",
      "en": "Ibrahim and Ismail raised the foundations of the Sacred House, asking Allah to accept their work.",
      "tr": "İbrahim ve İsmail Kâbe’nin temellerini yükseltirken Allah’tan yaptıklarını kabul etmesini dilediler.",
      "de": "Ibrahim und Ismail errichteten die Fundamente des heiligen Hauses und baten Allah, ihr Werk anzunehmen.",
      "ar": "رفع إبراهيم وإسماعيل قواعد البيت وسألا الله قبول عملهما."
    },
    "lesson": {
      "fr": "En famille, nous pouvons nous entraider et demander à Allah d’accepter nos bonnes actions.",
      "en": "As a family, we can help one another and ask Allah to accept our good deeds.",
      "tr": "Ailece birbirimize yardım edip Allah’tan iyiliklerimizi kabul etmesini dileyebiliriz.",
      "de": "Als Familie können wir einander helfen und Allah bitten, unsere guten Taten anzunehmen.",
      "ar": "نتعاون في الأسرة ونسأل الله قبول أعمالنا الصالحة."
    }
  },
  {
    "id": "yusuf",
    "ref": "12:90",
    "name": {
      "fr": "Youssouf (Joseph), que la paix soit sur lui",
      "en": "Yusuf (Joseph), peace be upon him",
      "tr": "Yusuf (aleyhisselâm)",
      "de": "Yusuf (Josef), Friede sei mit ihm",
      "ar": "يوسف عليه السلام"
    },
    "title": {
      "fr": "La patience",
      "en": "Patience",
      "tr": "Sabır",
      "de": "Geduld",
      "ar": "الصبر"
    },
    "story": {
      "fr": "Youssouf révéla son identité à ses frères. Il leur rappela les bienfaits d’Allah et la valeur de la piété et de la patience.",
      "en": "Yusuf revealed his identity to his brothers. He reminded them of Allah’s blessings and the value of mindfulness and patience.",
      "tr": "Yusuf kardeşlerine kimliğini açıkladı. Allah’ın nimetlerini, takvanın ve sabrın değerini hatırlattı.",
      "de": "Yusuf gab sich seinen Brüdern zu erkennen. Er erinnerte an Allahs Wohltaten und den Wert von Gottesbewusstsein und Geduld.",
      "ar": "عرّف يوسف إخوته بنفسه وذكّرهم بفضل الله وقيمة التقوى والصبر."
    },
    "lesson": {
      "fr": "Je peux rester patient et choisir de faire le bien même quand c’est difficile.",
      "en": "I can be patient and choose to do good even when it is difficult.",
      "tr": "Zor olsa da sabredip iyilik yapmayı seçebilirim.",
      "de": "Ich kann geduldig bleiben und Gutes tun, auch wenn es schwerfällt.",
      "ar": "أستطيع الصبر واختيار الخير ولو كان الأمر صعبا."
    }
  },
  {
    "id": "shuayb",
    "ref": "11:88",
    "name": {
      "fr": "Chouayb, que la paix soit sur lui",
      "en": "Shuayb, peace be upon him",
      "tr": "Şuayb (aleyhisselâm)",
      "de": "Schuayb, Friede sei mit ihm",
      "ar": "شعيب عليه السلام"
    },
    "title": {
      "fr": "L’honnêteté",
      "en": "Honesty",
      "tr": "Dürüstlük",
      "de": "Ehrlichkeit",
      "ar": "الأمانة"
    },
    "story": {
      "fr": "Chouayb appela les marchands de Madyan à adorer Allah et à peser avec justice.",
      "en": "Shuayb called the traders of Madyan to worship Allah and to weigh fairly.",
      "tr": "Şuayb, Medyen tüccarlarını Allah’a kulluk etmeye ve doğru tartmaya çağırdı.",
      "de": "Schuayb rief die Händler von Madyan auf, Allah zu dienen und gerecht zu wiegen.",
      "ar": "دعا شعيب تجار مدين إلى عبادة الله والوزن بالعدل."
    },
    "lesson": {
      "fr": "Je suis honnête et je ne prends pas ce qui revient aux autres.",
      "en": "I am honest and do not take what belongs to others.",
      "tr": "Dürüst olurum ve başkalarının hakkını almam.",
      "de": "Ich bin ehrlich und nehme anderen nicht, was ihnen zusteht.",
      "ar": "أكون أمينا ولا آخذ حق غيري."
    }
  },
  {
    "id": "musa",
    "ref": "20:25",
    "name": {
      "fr": "Moussa (Moïse), que la paix soit sur lui",
      "en": "Musa (Moses), peace be upon him",
      "tr": "Musa (aleyhisselâm)",
      "de": "Musa (Mose), Friede sei mit ihm",
      "ar": "موسى عليه السلام"
    },
    "title": {
      "fr": "Demander de l’aide",
      "en": "Asking for help",
      "tr": "Yardım istemek",
      "de": "Um Hilfe bitten",
      "ar": "طلب العون"
    },
    "story": {
      "fr": "Moussa demanda à Allah de lui ouvrir le cœur avant sa mission.",
      "en": "Musa asked Allah to open his heart before his mission.",
      "tr": "Musa görevi öncesinde Allah’tan göğsüne ferahlık vermesini diledi.",
      "de": "Musa bat Allah vor seiner Aufgabe darum, sein Herz zu weiten.",
      "ar": "سأل موسى ربه أن يشرح صدره قبل مهمته."
    },
    "lesson": {
      "fr": "Avant une tâche difficile, je peux invoquer Allah et demander de l’aide.",
      "en": "Before a difficult task, I can pray to Allah and ask for help.",
      "tr": "Zor bir görevden önce Allah’a dua edip yardım isteyebilirim.",
      "de": "Vor einer schwierigen Aufgabe kann ich Allah anrufen und um Hilfe bitten.",
      "ar": "قبل مهمة صعبة أستطيع دعاء الله وطلب العون."
    }
  },
  {
    "id": "dawud",
    "ref": "38:18",
    "name": {
      "fr": "Dawud (David), que la paix soit sur lui",
      "en": "Dawud (David), peace be upon him",
      "tr": "Davud (aleyhisselâm)",
      "de": "Dawud (David), Friede sei mit ihm",
      "ar": "داود عليه السلام"
    },
    "title": {
      "fr": "La louange",
      "en": "Praise",
      "tr": "Tesbih",
      "de": "Lobpreis",
      "ar": "التسبيح"
    },
    "story": {
      "fr": "Allah fit que les montagnes proclament Sa gloire avec Dawud, le soir et au lever du soleil.",
      "en": "Allah made the mountains glorify Him along with Dawud, in the evening and at sunrise.",
      "tr": "Allah, dağları akşam ve güneş doğarken Davud’la birlikte kendisini tesbih eder kıldı.",
      "de": "Allah ließ die Berge Ihn zusammen mit Dawud preisen, am Abend und bei Sonnenaufgang.",
      "ar": "سخر الله الجبال مع داود يسبحن بالعشي والإشراق."
    },
    "lesson": {
      "fr": "Je peux glorifier Allah matin et soir.",
      "en": "I can glorify Allah morning and evening.",
      "tr": "Sabah akşam Allah’ı tesbih edebilirim.",
      "de": "Ich kann Allah morgens und abends preisen.",
      "ar": "أستطيع أن أسبح الله صباحا ومساء."
    }
  },
  {
    "id": "sulayman",
    "ref": "27:19",
    "name": {
      "fr": "Soulayman (Salomon), que la paix soit sur lui",
      "en": "Sulayman (Solomon), peace be upon him",
      "tr": "Süleyman (aleyhisselâm)",
      "de": "Sulayman (Salomo), Friede sei mit ihm",
      "ar": "سليمان عليه السلام"
    },
    "title": {
      "fr": "La gratitude",
      "en": "Gratitude",
      "tr": "Şükür",
      "de": "Dankbarkeit",
      "ar": "الشكر"
    },
    "story": {
      "fr": "Soulayman sourit en entendant une fourmi, puis demanda à Allah de l’aider à être reconnaissant.",
      "en": "Sulayman smiled on hearing an ant, then asked Allah to help him be grateful.",
      "tr": "Süleyman bir karıncayı duyunca gülümsedi ve Allah’tan şükretmesine yardım etmesini istedi.",
      "de": "Sulayman lächelte, als er eine Ameise hörte, und bat Allah, ihm zur Dankbarkeit zu verhelfen.",
      "ar": "تبسم سليمان من قول نملة، ثم سأل ربه أن يعينه على الشكر."
    },
    "lesson": {
      "fr": "Plus je reçois, plus je peux remercier Allah.",
      "en": "The more I receive, the more I can thank Allah.",
      "tr": "Bana ne kadar çok nimet verilirse Allah’a o kadar çok şükredebilirim.",
      "de": "Je mehr ich bekomme, desto mehr kann ich Allah danken.",
      "ar": "كلما زادت النعم زاد شكري لله."
    }
  },
  {
    "id": "ayyub",
    "ref": "21:83",
    "name": {
      "fr": "Ayyoub (Job), que la paix soit sur lui",
      "en": "Ayyub (Job), peace be upon him",
      "tr": "Eyyub (aleyhisselâm)",
      "de": "Ayyub (Hiob), Friede sei mit ihm",
      "ar": "أيوب عليه السلام"
    },
    "title": {
      "fr": "La patience",
      "en": "Patience",
      "tr": "Sabır",
      "de": "Geduld",
      "ar": "الصبر"
    },
    "story": {
      "fr": "Touché par le malheur, Ayyoub appela Allah, le plus miséricordieux des miséricordieux.",
      "en": "Touched by hardship, Ayyub called upon Allah, the Most Merciful of the merciful.",
      "tr": "Sıkıntıya uğrayan Eyyub, merhametlilerin en merhametlisi olan Allah’a seslendi.",
      "de": "Als ihn Leid traf, rief Ayyub Allah an, den Barmherzigsten der Barmherzigen.",
      "ar": "لما مس أيوب الضر نادى ربه أرحم الراحمين."
    },
    "lesson": {
      "fr": "Je peux dire ma peine à Allah et demander de l’aide.",
      "en": "I can tell Allah about my pain and ask for help.",
      "tr": "Derdimi Allah’a anlatabilir ve yardım isteyebilirim.",
      "de": "Ich kann Allah mein Leid klagen und um Hilfe bitten.",
      "ar": "أستطيع أن أشكو ألمي إلى الله وأطلب العون."
    }
  },
  {
    "id": "ilyas",
    "ref": "37:126",
    "name": {
      "fr": "Ilyas (Élie), que la paix soit sur lui",
      "en": "Ilyas (Elijah), peace be upon him",
      "tr": "İlyas (aleyhisselâm)",
      "de": "Ilyas (Elija), Friede sei mit ihm",
      "ar": "إلياس عليه السلام"
    },
    "title": {
      "fr": "La sincérité",
      "en": "Sincerity",
      "tr": "İçtenlik",
      "de": "Aufrichtigkeit",
      "ar": "الإخلاص"
    },
    "story": {
      "fr": "Ilyas rappela à son peuple qu’Allah seul est leur Seigneur, le Meilleur des créateurs.",
      "en": "Ilyas reminded his people that Allah alone is their Lord, the Best of creators.",
      "tr": "İlyas kavmine, yaratanların en güzeli olan Allah’ın tek Rableri olduğunu hatırlattı.",
      "de": "Ilyas erinnerte sein Volk daran, dass Allah allein ihr Herr ist, der Beste der Schöpfer.",
      "ar": "ذكر إلياس قومه بأن الله وحده ربهم وهو أحسن الخالقين."
    },
    "lesson": {
      "fr": "Je fais le bien pour Allah, même quand personne ne me voit.",
      "en": "I do good for Allah, even when no one sees me.",
      "tr": "Kimse görmese bile Allah için iyilik yaparım.",
      "de": "Ich tue Gutes für Allah, auch wenn mich niemand sieht.",
      "ar": "أفعل الخير لله حتى حين لا يراني أحد."
    }
  },
  {
    "id": "yunus",
    "ref": "21:87",
    "name": {
      "fr": "Younous (Jonas), que la paix soit sur lui",
      "en": "Yunus (Jonah), peace be upon him",
      "tr": "Yunus (aleyhisselâm)",
      "de": "Yunus (Jona), Friede sei mit ihm",
      "ar": "يونس عليه السلام"
    },
    "title": {
      "fr": "L’invocation",
      "en": "Supplication",
      "tr": "Dua",
      "de": "Bittgebet",
      "ar": "الدعاء"
    },
    "story": {
      "fr": "Dans les ténèbres, Younous invoqua Allah, proclama Son unicité et reconnut son erreur.",
      "en": "In the darkness, Yunus called upon Allah, affirmed His oneness and acknowledged his mistake.",
      "tr": "Yunus karanlıklar içinde Allah’a dua etti, O’nun birliğini dile getirdi ve hatasını kabul etti.",
      "de": "In der Finsternis rief Yunus Allah an, bekannte Seine Einzigkeit und erkannte seinen Fehler an.",
      "ar": "نادى يونس في الظلمات ربه وأقر بتوحيده واعترف بخطئه."
    },
    "lesson": {
      "fr": "Même dans un moment difficile, je peux me tourner vers Allah.",
      "en": "Even in a difficult moment, I can turn to Allah.",
      "tr": "Zor bir anda bile Allah’a yönelebilirim.",
      "de": "Auch in schwierigen Momenten kann ich mich Allah zuwenden.",
      "ar": "حتى في الشدة أستطيع التوجه إلى الله."
    }
  },
  {
    "id": "zakariya",
    "ref": "3:38",
    "name": {
      "fr": "Zakariya (Zacharie) et Yahya (Jean), que la paix soit sur eux",
      "en": "Zakariya (Zechariah) and Yahya (John), peace be upon them",
      "tr": "Zekeriya ve Yahya (aleyhimesselâm)",
      "de": "Zakariya (Zacharias) und Yahya (Johannes), Friede sei mit ihnen",
      "ar": "زكريا ويحيى عليهما السلام"
    },
    "title": {
      "fr": "L’espoir",
      "en": "Hope",
      "tr": "Ümit",
      "de": "Hoffnung",
      "ar": "الأمل"
    },
    "story": {
      "fr": "Zakariya, très âgé, demanda à Allah une bonne descendance. Allah lui donna Yahya.",
      "en": "Zakariya, who was very old, asked Allah for good offspring. Allah gave him Yahya.",
      "tr": "Çok yaşlı olan Zekeriya, Allah’tan hayırlı bir nesil diledi. Allah ona Yahya’yı verdi.",
      "de": "Der sehr alte Zakariya bat Allah um gute Nachkommen. Allah schenkte ihm Yahya.",
      "ar": "سأل زكريا ربه وهو شيخ كبير ذرية طيبة، فوهب الله له يحيى."
    },
    "lesson": {
      "fr": "Je garde espoir en Allah et je suis bon envers mes parents.",
      "en": "I keep hope in Allah and am kind to my parents.",
      "tr": "Allah’tan ümidimi kesmem ve anne babama iyi davranırım.",
      "de": "Ich verliere die Hoffnung auf Allah nicht und bin gut zu meinen Eltern.",
      "ar": "لا أفقد الأمل في الله وأبر والدي."
    }
  },
  {
    "id": "isa",
    "ref": "19:30",
    "name": {
      "fr": "Issa (Jésus), que la paix soit sur lui",
      "en": "Isa (Jesus), peace be upon him",
      "tr": "İsa (aleyhisselâm)",
      "de": "Isa (Jesus), Friede sei mit ihm",
      "ar": "عيسى عليه السلام"
    },
    "title": {
      "fr": "Serviteur d’Allah",
      "en": "Servant of Allah",
      "tr": "Allah’ın kulu",
      "de": "Diener Allahs",
      "ar": "عبد الله"
    },
    "story": {
      "fr": "Au berceau, Issa dit qu’il était le serviteur d’Allah et un prophète.",
      "en": "In the cradle, Isa said that he was the servant of Allah and a prophet.",
      "tr": "İsa beşikteyken Allah’ın kulu ve peygamber olduğunu söyledi.",
      "de": "In der Wiege sagte Isa, dass er der Diener Allahs und ein Prophet sei.",
      "ar": "قال عيسى في المهد إنه عبد الله ونبي."
    },
    "lesson": {
      "fr": "Je peux adorer Allah et être bon envers mes parents.",
      "en": "I can worship Allah and be kind to my parents.",
      "tr": "Allah’a kulluk edebilir ve anne babama iyi davranabilirim.",
      "de": "Ich kann Allah dienen und gütig zu meinen Eltern sein.",
      "ar": "أستطيع أن أعبد الله وأبر والدي."
    }
  },
  {
    "id": "muhammad",
    "ref": "21:107",
    "name": {
      "fr": "Muhammad ﷺ",
      "en": "Muhammad ﷺ",
      "tr": "Muhammed ﷺ",
      "de": "Muhammad ﷺ",
      "ar": "محمد ﷺ"
    },
    "title": {
      "fr": "La miséricorde",
      "en": "Mercy",
      "tr": "Rahmet",
      "de": "Barmherzigkeit",
      "ar": "الرحمة"
    },
    "story": {
      "fr": "Allah envoya Muhammad ﷺ comme une miséricorde pour les mondes.",
      "en": "Allah sent Muhammad ﷺ as a mercy to the worlds.",
      "tr": "Allah, Muhammed’i ﷺ âlemlere rahmet olarak gönderdi.",
      "de": "Allah sandte Muhammad ﷺ als Barmherzigkeit für die Welten.",
      "ar": "أرسل الله محمدا ﷺ رحمة للعالمين."
    },
    "lesson": {
      "fr": "Je peux être doux et miséricordieux avec les autres.",
      "en": "I can be gentle and merciful to others.",
      "tr": "Başkalarına karşı yumuşak ve merhametli olabilirim.",
      "de": "Ich kann sanft und barmherzig zu anderen sein.",
      "ar": "أستطيع أن أكون لطيفا رحيما بالآخرين."
    }
  }
]);
const labels={"title":{"fr":"Histoires des prophètes — premiers récits","en":"Stories of the prophets — first lessons","tr":"Peygamber kıssaları — ilk dersler","de":"Prophetengeschichten — erste Lektionen","ar":"قصص الأنبياء — دروس أولى"},"note":{"fr":"Courts résumés pédagogiques de versets, à découvrir en famille. Ils ne constituent pas des récits intégraux.","en":"Short educational summaries of verses to explore as a family. Not complete narratives.","tr":"Ailece okunabilecek kısa ayet özetleri; kıssaların tamamı değildir.","de":"Kurze pädagogische Verszusammenfassungen für Familien, keine vollständigen Erzählungen.","ar":"ملخصات تعليمية قصيرة للآيات تقرأ مع الأسرة، وليست القصص الكاملة."},"lesson":{"fr":"À retenir","en":"Takeaway","tr":"Hatırlayalım","de":"Merksatz","ar":"ما نتعلمه"},"read":{"fr":"Lire le verset dans Noor Al-Imene","en":"Read the verse in Noor Al-Imene","tr":"Ayeti Noor Al-Imene’da oku","de":"Vers in Noor Al-Imene lesen","ar":"اقرأ الآية في نور الإيمان"},"source":{"fr":"Source coranique","en":"Quran reference","tr":"Kur’an kaynağı","de":"Koranquelle","ar":"المرجع القرآني"},"unavailable":{"fr":"Lecteur indisponible actuellement.","en":"Reader currently unavailable.","tr":"Okuyucu şu anda kullanılamıyor.","de":"Leser derzeit nicht verfügbar.","ar":"القارئ غير متاح حاليا."}};
export function mountProphetStories(doc){
 const host=doc.getElementById('prophets');if(!host||doc.getElementById('deen-prophet-stories'))return;
 const el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n};
 const panel=el('details','deen-allah-names deen-prophet-stories'),title=el('summary'),note=el('p','note'),grid=el('div','deen-prophet-grid'),status=el('p','note');panel.id='deen-prophet-stories';status.setAttribute('role','status');panel.append(title,note,grid,status);
 const anchor=host.querySelector('h2');if(anchor)anchor.after(panel);else host.prepend(panel);panel.open=true;
 function render(){
  const lang=doc.documentElement.lang.split('-')[0],loc=o=>o[lang]||o.fr;
  title.textContent=loc(labels.title);note.textContent=loc(labels.note);grid.replaceChildren();status.textContent='';
  for(const item of PROPHET_STORIES.filter(story=>['adam','nuh','hud','salih','ibrahim-ismail','yusuf','shuayb','musa','dawud','sulayman','ayyub','ilyas','yunus','zakariya','isa','muhammad'].includes(story.id))){const card=el('article','deen-prophet-story'),heading=el('h3'),topic=el('strong'),body=el('p'),lesson=el('p'),read=el('button','outline'),source=el('a');card.dataset.prophetId=item.id;heading.textContent=loc(item.name);topic.textContent=loc(item.title);body.textContent=loc(item.story);lesson.textContent=loc(labels.lesson)+' : '+loc(item.lesson);read.type='button';read.textContent=loc(labels.read);read.dataset.storyRef=item.ref;source.href='https://quran.com/'+item.ref.replace(':','/');source.target='_blank';source.rel='noopener noreferrer';source.textContent=loc(labels.source)+' · '+item.ref;
   read.onclick=()=>{const form=doc.getElementById('quran-reference-search'),input=form?.querySelector('input'),submit=form?.querySelector('button[type=submit]'),tab=doc.querySelector('[data-tab="quran"]');if(!input||!submit||submit.disabled||!tab){status.textContent=loc(labels.unavailable);return}tab.click();for(let p=form.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;input.value=item.ref;form.requestSubmit(submit)};
   card.append(heading,topic,body,lesson,read,source);grid.append(card);
  }
 }
 new MutationObserver(render).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});render();mountProphetBook(doc,grid);mountProphetBook(doc,grid,NUH_BOOK);mountProphetBook(doc,grid,HUD_BOOK);mountProphetBook(doc,grid,SALIH_BOOK);mountProphetBook(doc,grid,IBRAHIM_BOOK);mountProphetBook(doc,grid,YUSUF_BOOK);mountProphetBook(doc,grid,SHUAYB_BOOK);mountProphetBook(doc,grid,MUSA_BOOK);mountProphetBook(doc,grid,DAWUD_BOOK);mountProphetBook(doc,grid,SULAYMAN_BOOK);mountProphetBook(doc,grid,AYYUB_BOOK);mountProphetBook(doc,grid,ILYAS_BOOK);mountProphetBook(doc,grid,YUNUS_BOOK);mountProphetBook(doc,grid,ZAKARIYA_BOOK);mountProphetBook(doc,grid,ISA_BOOK);mountProphetBook(doc,grid,MUHAMMAD_BOOK);
}
