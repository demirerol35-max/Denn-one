// Fixed, technically checked text-to-recording mapping; independent listening review pending. Never infer IDs for other duas.
// The publisher permits streaming and redistribution under CC BY 4.0.
const credit='Recitation by Muhammad Jumah for OpenDua.',license='https://opendua.org/licence/audio';
const recording=(file,slug,arabic)=>Object.freeze({url:'https://audio.opendua.org/hisn/v0.0.3/'+file+'.mp3',source:'https://opendua.org/dua/'+slug,credit,license,arabic});
export const DUA_RECORDINGS=Object.freeze({
 'bukhari:6325-wake':recording('OD-001','when-you-wake-up-1','الْحَمْدُ للَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا، وَإِلَيْهِ النُّشُورُ'),
 'muslim:2708a-stay':recording('OD-216','a-layover-stopping-along-the-way-on-the-journey','أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ'),
 '2:201':recording('OD-235','between-the-yemenite-corner-and-the-black-stone','﴿رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ﴾'),
 'muslim:2691-praise':recording('OD-254','excellence-of-remembering-allah-1','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ'),
 'bukhari:6115-anger':recording('OD-193','anger','أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ'),
 '21:87':recording('OD-124','anguish-3','لاَ إِلَهَ إِلاَّ أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظّالِمِينَ'),
 'muslim:2726a-morning':recording('OD-094','morning-and-evening-20','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ: عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ'),
 'bukhari:834-pardon':recording('OD-057','after-the-final-tash-ahhud-and-before-ending-the-prayer-3',"اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْماً كَثِيراً، وَلاَ يَغْفِرُ الذُّنوبَ إِلاَّ أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي، إِنَّكَ أَنْتَ الغَفورُ الرَّحيمُ"),
 "muslim:770-nightprayer":recording("OD-030","beginning-of-the-prayer-4","اللَّهُمَّ رَبَّ جِبْرَائِيلَ، وَمِيْكَائِيلَ، وَإِسْرَافِيلَ، فَاطِرَ السَّمَوَاتِ وَالأَرْضِ، عَالِمَ الغَيْبِ وَالشَّهَادَةِ أَنْتَ تَحْكُمُ بَيْنَ عِبَادِكَ فِيمَا كَانُوا فِيهِ يَخْتَلِفُونَ. اهْدِنِي لِمَا اخْتُلِفَ فِيهِ مِنَ الْحَقِّ بِإِذْنِكَ إِنَّكَ تَهْدِي مَنْ تَشَاءُ إِلَى صِرَاطٍ مُسْتَقيمٍ"),
 "muslim:484a-bowing":recording("OD-034","during-ruki-bowing-in-prayer-2","سُبْحَانَكَ اللَّهُمَّ رَبَّنَا وَبِحَمْدِكَ، اللَّهُمَّ اغْفِرْ لِي"),
 "muslim:487a-holiness":recording("OD-035","during-ruki-bowing-in-prayer-3","سُبُّوُحٌ، قُدُّوسٌ، رَبُّ المَلاَئِكَةِ وَالرُّوحِ"),
 "muslim:483-allpardon":recording("OD-046","during-sujood-6","اللَّهُمَّ اغْفِرْ لِي ذَنْبِي كُلَّهُ: دِقَّهُ وَجِلَّهُ، وَأَوَّلَهُ وَآخِرَهُ، وَعَلاَنِيَّتَهُ وَسِرَّهُ"),
 "muslim:2715-gratitude":recording("OD-108","before-sleeping-10","الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا، وَكَفَانَا، وَآوَانَا، فَكَمْ مِمَّنْ لاَ كَافِيَ لَهُ وَلاَ مُؤْوِيَ"),
 "muslim:918a-trial":recording("OD-154","when-tragedy-strikes","إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ، اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي، وَأَخْلِفْ لِي خَيْرَاً مِنْهَا"),
 "muslim:2042a-host":recording("OD-182","a-dinner-guests-invocation-for-his-host","اللَّهُمَّ بَارِكْ لَهُمْ فِيمَا رَزَقْتَهُم، وَاغْفِرْ لَهُمْ وَارْحَمْهُمْ"),
 "muslim:1373a-fruit":recording("OD-187","when-you-see-the-first-dates-of-the-season","اللَّهُمَّ بَارِكْ لَنَا فِي ثَمَرِنَا، وَبَارِكْ لَنَا فِي مَدِينَتِنَا، وَبَارِكْ لَنَا فِي صَاعِنَا، وَبَارِكْ لَنَا فِي مُدِّنَا"),
 "bukhari:141-spouses":recording("OD-192","before-intercourse","بِسْمِ اللَّهِ، اللَّهُمَّ جَنِّبْنَا الشَّيْطَانَ، وَجَنِّبِ الشَّيْطَانَ مَا رَزَقْتَنَا"),
 "muslim:2718-dawntravel":recording("OD-215","travelers-invocation-at-dawn","سَمَّعَ سَامِعٌ بِحَمْدِ اللَّهِ، وَحُسْنِ بَلاَئِهِ عَلَيْنَا، رَبَّنَا صاحِبْنَا، وَأَفْضِلْ عَلَيْنَا، عَائِذاً بِاللَّهِ مِنَ النَّارِ"),
 "bukhari:6384-strength":recording("OD-260","excellence-of-remembering-allah-7","لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ"),
 "muslim:2697b-provision":recording("OD-263","excellence-of-remembering-allah-10","اللَّهُمَّ اغْفِرِ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَعَافِنِي وَارْزُقْنِي"),
 "bukhari:6224-mercy":recording("OD-188-2","sneezing","يَرْحَمُكَ اللَّهُ"),
 "muslim:899b-wind":recording("OD-167","when-the-wind-blows-2","اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا، وَخَيْرَ مَا فِيهَا، وَخَيْرَ مَا أُرْسِلَتْ بِهِ، وَأَعُوذُ بِكَ مِنْ شَرِّهَا، وَشَرِّ مَا فِيهَا، وَشَرِّ مَا أُرْسِلَتْ بِهِ"),
 "muslim:2696-glorification":recording("OD-262-1","excellence-of-remembering-allah-9","لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ، اللَّهُ أَكْبَرُ كَبِيراً، وَالْحَمْدُ لِلَّهِ كَثِيراً، سُبْحَانَ اللَّهِ رَبِّ العَالَمِينَ، لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ الْعَزِيزِ الْحَكِيمِ"),
 "muslim:771a-sujud":recording("OD-044","during-sujood-4","اللَّهُمَّ لَكَ سَجَدْتُ وَبِكَ آمَنْتُ، وَلَكَ أَسْلَمْتُ، سَجَدَ وَجْهِيَ لِلَّذِي خَلَقَهُ، وَصَوَّرَهُ، وَشَقَّ سَمْعَهُ وَبَصَرَهُ، تَبَارَكَ اللَّهُ أَحْسنُ الْخَالِقينَ"),
 "muslim:771a-beforetaslim":recording("OD-058","after-the-final-tash-ahhud-and-before-ending-the-prayer-4","اللَّهُمَّ اغْفِرْ لِي مَا قَدَّمْتُ، وَمَا أَخَّرْتُ، وَمَا أَسْرَرْتُ، وَمَا أَعْلَنْتُ، وَمَا أَسْرَفْتُ، وَمَا أَنْتَ أَعْلَمُ بِهِ مِنِّي. أَنْتَ الْمُقَدِّمُ، وَأَنْتَ الْمُؤَخِّرُ لاَ إِلَهَ إِلاَّ أَنْتَ"),
 "muslim:1184a-talbiyah":recording("OD-233","pilgrims-announcement-of-his-arrival-for-hajj-or-umrah","لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لاَ شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ، وَالنِّعْمَةَ، لَكَ وَالْمُلْكَ، لاَ شَرِيكَ لَكَ"),
 "bukhari:5656-sickvisit":recording("OD-147","visiting-the-sick-1","لاَ بأْسَ طَهُورٌ إِنْ شَاءَ اللَّهُ"),
 "abudawud:1522-worship":recording("OD-059","after-the-final-tash-ahhud-and-before-ending-the-prayer-5","اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبادَتِكَ"),
 "abudawud:5068-morning":recording("OD-078-1","morning-and-evening-4","اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ"),
 "abudawud:2130-marriage":recording("OD-190","groom","بَارَكَ اللَّهُ لَكَ، وَبَارَكَ عَلَيْكَ، وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ"),
 "abudawud:2357-iftar":recording("OD-176","breaking-the-fast-1","ذَهَبَ الظَّمَأُ وَابْتَلَّتِ العُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ"),
 "abudawud:4020-newclothes":recording("OD-006","when-putting-on-new-clothes","اللَّهُمَّ لَكَ الْحَمْدُ أَنْتَ كَسَوْتَنِيهِ، أَسْأَلُكَ مِنْ خَيْرِهِ وَخَيْرِ مَا صُنِعَ لَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّهِ وَشَرِّ مَا صُنِعَ لَهُ"),
 "abudawud:5045-resurrection":recording("OD-104","before-sleeping-6","اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ"),
 "tirmidhi:3443-farewell":recording("OD-212","residents-invocations-for-the-traveler-1","أَسْتَوْدِعُ اللَّهَ دِينَكَ، وَأَمَانَتَكَ، وَخَوَاتِيمَ عَمَلِكَ"),
 "tirmidhi:3563-lawful":recording("OD-136","settling-of-a-debt-1","اللَّهُمَّ اكْفِنِي بِحَلاَلِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكِ عَمَّنْ سِوَاكَ"),
 "tirmidhi:3475-oneness":recording("OD-065","after-the-final-tash-ahhud-and-before-ending-the-prayer-11","((اللَّهُمَّ إِنِّي أَسْأَلُكَ بِأَنَّي أَشْهَدُ أَنَّكَ أَنْتَ اللَّهُ لاَ إِلَهَ إِلاَّ أَنْتَ الْأَحَدُ الصَّمَدُ الَّذِي لَمْ يَلِدْ وَلَمْ يُولَدْ وَلَمْ يَكُنْ لَهُ كُفُواً أَحَدٌ))"),
 "abudawud:1537-danger":recording("OD-126","when-you-meet-an-adversary-or-a-powerful-ruler-1","اللَّهُمَّ إِنَّا نَجْعَلُكَ فِي نُحُورِهِم، وَنَعُوذُ بِكَ مِنْ شُرُورِهِمْ"),
 "tirmidhi:2035-thanks":recording("OD-198","someone-who-does-good-to-you","جَزَاكَ اللَّهُ خَيْراً"),
 "muslim:402a-tashahhud":recording("OD-052","at-tashahhud-sitting-in-prayer","التَّحِيَّاتُ لِلَّهِ، وَالصَّلَواتُ، وَالطَّيِّباتُ، السَّلاَمُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلاَمُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ. أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّداً عَبْدُهُ وَرَسولُهُ"),
 "abudawud:1525-distress":recording("OD-125","anguish-4","اللَّهُ اللَّهُ رَبِّي لاَ أُشْرِكُ بِهِ شَيْئاً"),
 "abudawud:5090-distress":recording("OD-123","anguish-2","اللَّهُمَّ رَحْمَتَكَ أَرْجُو، فَلاَ تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لاَ إِلَهَ إِلاَّ أَنْتَ"),
 "bukhari:5376-meal":recording("OD-178-1","before-eating-1","بِسْمِ اللَّهِ"),
 "muslim:2734a-meal":recording("OD-264-1","excellence-of-remembering-allah-11","الْحَمْدُ لِلَّهِ"),
 "bukhari:6224-sneeze":recording("OD-188-1","sneezing","الْحَمْدُ لِلَّهِ"),
 "bukhari:6224-reply":recording("OD-188-3","sneezing","يَهْدِيكُمُ اللَّهُ وَيُصْلِحُ بَالَكُمْ"),
 "abudawud:4859-gathering":recording("OD-196","expiation-of-assembly-kaffaratul-majlis","سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ"),
 "muslim:2695-fourwords":recording("OD-257","excellence-of-remembering-allah-4","سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلاَ إِلَهَ إِلاَّ اللَّهُ، وَاللَّهُ أَكْبَرُ"),
 "abudawud:30-exittoilet":recording("OD-011","leaving-the-restroom","غُفْرَانَكَ"),
 "bukhari:799-hears":recording("OD-038","rising-from-the-ruki-1","سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ"),
 "bukhari:799-blessedpraise":recording("OD-039","rising-from-the-ruki-2","رَبَّنَا وَلَكَ الْحَمْدُ، حَمْداً كَثيراً طَيِّباً مُبارَكاً فِيهِ"),
 "tirmidhi:3424-recitation":recording("OD-051","prostrating-due-to-recitation-of-the-quran-2","اللَّهُمَّ اكْتُبْ لِي بِهَا عِنْدَكَ أَجْراً، وَضَعْ عَنِّي بِهَا وِزْراً، وَاجْعَلْهَا لِي عِنْدَكَ ذُخْراً، وَتَقَبَّلْهَا مِنِّي كَمَا تَقَبَّلْتَهَا مِنْ عَبْدِكَ دَاوُدَ"),
 "abudawud:873-majesty":recording("OD-037","during-ruki-bowing-in-prayer-5","سُبْحَانَ ذِي الْجَبَرُوتِ، وَالْمَلَكُوتِ، وَالْكِبْرِيَاءِ، وَالْعَظَمَةِ"),
 "tirmidhi:3401-wake":recording("OD-003","when-you-wake-up-3","الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لي بِذِكْرِهِ"),
 "abudawud:775-opening":recording("OD-028","beginning-of-the-prayer-2","سُبْحانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلاَ إِلَهَ غَيْرُكَ"),
 "abudawud:874-between":recording("OD-048","sitting-between-two-prostrations-1","رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي"),
 "abudawud:792-paradise":recording("OD-061","after-the-final-tash-ahhud-and-before-ending-the-prayer-7","اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ"),
 "muslim:234b-testimony":recording("OD-013","completing-ablution-1","أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّداً عَبْدُهُ وَرَسُولُهُ.."),
 "bukhari:3370-ibrahim":recording("OD-053","recite-blessings-on-the-prophet-after-the-tashahhud-1","اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيتَ عَلَى إِبْرَاهِيمَ، وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ"),
 "abudawud:4020-wearwell":recording("OD-007","someone-who-has-put-on-new-clothes-1","تُبْلِي وَيُخْلِفُ اللَّهُ تَعَالَى"),
 "bukhari:6324-sleep":recording("OD-105","before-sleeping-7","بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا"),
 "bukhari:4563-reliance":recording("OD-128","when-you-meet-an-adversary-or-a-powerful-ruler-3","حَسْبُنا اللَّهُ وَنِعْمَ الْوَكِيلُ"),
 "muslim:3005-protection":recording("OD-132","if-you-fear-people-may-harm-you","اللَّهُمَّ اكْفِنِيهِمْ بِمَا شِئْتَ"),
 "muslim:2664-decree":recording("OD-144","when-something-you-dislike-happens-or-for-when-you-fail-to-achieve","قَدَرُ اللَّهُ وَمَا شَاءَ فَعَلَ"),
 "bukhari:5674-mercy":recording("OD-150","terminally-ill-1","اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَأَلْحِقْنِي بِالرَّفِيقِ الْأَعْلَى"),
 "muslim:2730a-distress":recording("OD-122","anguish-1","لاَ إِلَهَ إِلاَّ اللَّهُ الْعَظِيمُ الْحَلِيمُ، لاَ إِلَهَ إِلاَّ اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لاَ إِلَهَ إِلاَّ اللَّهُ رَبُّ السَّمَوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ"),
 "abudawud:1427-refuge":recording("OD-117","qunut-in-the-witr-prayer-2","اللَّهُمَّ إِنِّي أَعُوذُ بِرِضَاكَ مِنْ سَخَطِكَ، وَبِمُعَافَاتِكَ مِنْ عُقُوبَتِكَ، وَأَعُوذُ بِكَ مِنْكَ، لاَ أُحْصِي ثَنَاءً عَلَيْكَ، أَنْتَ كَمَا أَثْنَيْتَ عَلَى نَفْسِكَ"),
 "bukhari:846-rainthanks":recording("OD-173","after-it-rains","مُطِرْنَا بِفَضْلِ اللَّهِ وَرَحْمَتِهِ"),
 "bukhari:1014-rain":recording("OD-170","rain-2","اللَّهُمَّ أَغِثْنَا، اللَّهُمَّ أَغِثْنَا، اللَّهُمَّ أَغِثْنَا"),
 "bukhari:1014-heavy":recording("OD-174","withholding-of-the-rain","اللَّهُمَّ حَوَالَيْنَا وَلاَ عَلَيْنَا، اللَّهُمَّ عَلَى الآكَامِ وَالظِّرَابِ، وَبُطُونِ الْأَوْدِيَةِ، وَمَنَابِتِ الشَّجَرِ"),
 "muslim:1151a-fasting":recording("OD-186","when-you-are-fasting-and-someone-is-rude-to-you","إِنِّي صَائِمٌ، إِنِّي صَائِمٌ"),
 "abudawud:5125-love":recording("OD-200","someone-who-tells-you-i-love-you-for-the-sake-of-allah","أَحَبَّكَ الَّذِي أَحْبَبْتَنِي لَهُ"),
 "abudawud:3854-hospitality":recording("OD-184","a-family-who-invites-you-to-break-your-fast-with-them","أَفْطَرَ عِنْدَكُمُ الصَّائِمُونَ، وَأَكَلَ طَعَامَكُمُ الْأَبْرَارُ، وَصَلَّتْ عَلَيْكُمُ الْمَلاَئِكَةُ"),
 "abudawud:3213-burial":recording("OD-163","when-placing-the-dead-in-his-grave","بِسْمِ اللَّهِ وَعَلَى سُنَّةِ رَسُولِ اللَّهِ"),
 "bukhari:3780-generosity":recording("OD-201","someone-who-offers-you-a-share-of-his-wealth","بَارَكَ اللَّهُ لَكَ فِي أَهْلِكَ وَمَالِكَ"),
 "abudawud:1169-beneficialrain":recording("OD-169","rain-1","اللَّهُمَّ اسْقِنَا غَيْثاً مُغِيثاً مَرِيئاً مَرِيعاً، نَافِعاً غَيْرَ ضَارٍّ، عَاجِلاً غَيْرَ آجِلٍ"),
 "tirmidhi:3444-fulltravel":recording("OD-213","residents-invocations-for-the-traveler-2","زَوَّدَكَ اللَّهُ التَّقْوَى، وَغَفَرَ ذَنْبَكَ، وَيَسَّرَ لَكَ الخَيْرَ حَيْثُ ما كُنْتَ"),
 "muslim:407-familyblessings":recording("OD-054","recite-blessings-on-the-prophet-after-the-tashahhud-2","اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى أَزْوَاجِهِ وَذُرِّيَّتِهِ، كَمَا صَلَّيْتَ عَلَى آلِ إِبْرَاهِيمَ. وَبَارِكْ عَلَى مُحَمَّدٍ وَعَلَى أَزْواجِهِ وَذُرِّيَّتِهِ، كَمَا بَارَكْتَ عَلَى آلِ إِبْرَاهِيمَ. إِنَّكَ حَمِيدٌ مَجِيدٌ"),
 "tirmidhi:3458-foodthanks":recording("OD-180","after-eating-1","الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا، وَرَزَقَنِيهِ، مِنْ غَيْرِ حَوْلٍ مِنِّي وَلاَ قُوَّةٍ"),
 "nasai:4683-loanthanks":recording("OD-202","receipt-of-the-loan-for-someone-who-lends-you-money","بارَكَ اللَّهُ لَكَ فِي أَهْلِكَ وَمَالِكَ، إِنَّمَا جَزَاءُ السَّلَفِ الْحَمْدُ وَالأَدَاءُ"),
 "ibnmajah:1498-funeral":recording("OD-157","dead-in-the-funeral-prayer-2","اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا، وَشَاهِدِنَا وَغَائِبِنَا، وَصَغِيرِنَا وَكَبيرِنَا، وَذَكَرِنَا وَأُنْثَانَا. اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الْإِسْلاَمِ، وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الإِيمَانِ، اللَّهُمَّ لاَ تَحْرِمْنَا أَجْرَهُ، وَلاَ تُضِلَّنَا بَعْدَهُ"),
 "ibnmajah:1499-funeral":recording("OD-158","dead-in-the-funeral-prayer-3","اللَّهُمَّ إِنَّ فُلاَنَ بْنَ فُلاَنٍ فِي ذِمَّتِكَ، وَحَبْلِ جِوَارِكَ، فَقِهِ مِنْ فِتْنَةِ الْقَبْرِ، وَعَذَابِ النَّارِ، وَأَنْتَ أَهْلُ الْوَفَاءِ وَالْحَقِّ، فَاغْفِرْ لَهُ وَارْحَمْهُ إِنَّكَ أَنْتَ الغَفُورُ الرَّحيمُ"),
 "bukhari:6363-worry":recording("OD-121","times-of-worry-and-grief-2","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ"),
 "nasai:1309-refuge":recording("OD-056","after-the-final-tash-ahhud-and-before-ending-the-prayer-2","اللَّهُمَّ إِنِّي أَعوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، وَأَعوذُ بِكَ مِنْ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ، وَأَعوذُ بِكَ مِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ. اللَّهُمَّ إِنِّي أَعوذُ بِكَ مِنَ الْمَأْثَمِ وَالْمَغْرَمِ"),
 "nasai:5479-refuge":recording("OD-060","after-the-final-tash-ahhud-and-before-ending-the-prayer-6","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْبُخْلِ، وَأَعوذُ بِكَ مِنَ الْجُبْنِ، وَأَعُوذُ بِكَ مِنْ أَنْ أُرَدَّ إِلَى أَرْذَلِ الْعُمُرِ، وَأَعُوذُ بِكَ مِنْ فِتْنَةِ الدُّنْيَا وَعَذَابِ الْقَبْرِ"),
 "bukhari:115-subhanallah":recording("OD-240","when-surprised-or-startled-1","سُبْحَانَ اللَّهِ!"),
 "bukhari:6218-takbir":recording("OD-241","when-surprised-or-startled-2","اللَّهُ أَكْبَرُ!"),
 "bukhari:3346-tawhid":recording("OD-245","when-you-feel-frightened","لاَ إِلَهَ إِلاَّ اللَّهُ!"),
 "hisn:16-leavehome":recording("OD-016","when-leaving-the-home-1","بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَاَ حَوْلَ وَلَا قُوَّةَ إِلاَّ بِاللَّهِ"),
 "hisn:27-opening":recording("OD-027","beginning-of-the-prayer-1","اللَّهُمَّ بَاعِدْ بَيْنِي وَبَيْنَ خَطَايَايَ كَمَا بَاعَدْتَ بَيْنَ الْمَشْرِقِ وَالْمَغْرِبِ، اللَّهُمَّ نَقِّنِي مِنْ خَطَايَايَ كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ، اللَّهُمَّ اغْسِلْني مِنْ خَطَايَايَ، بِالثَّلْجِ وَالْماءِ وَالْبَرَدِ"),
 "hisn:49-between":recording("OD-049","sitting-between-two-prostrations-2","اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَاجْبُرْنِي، وَعَافِنِي، وَارْزُقْنِي، وَارْفَعْنِي"),
 "hisn:50-recitationsujud":recording("OD-050","prostrating-due-to-recitation-of-the-quran-1","سَجَدَ وَجْهِيَ لِلَّذِي خَلَقَهُ، وَشَقَّ سَمْعَهُ وَبَصَرَهُ بِحَوْلِهِ وَقُوَّتِهِ، ﴿فَتَبارَكَ اللَّهُ أَحْسَنُ الْخَالِقِينَ﴾"),
 "hisn:55-finalrefuge":recording("OD-055","after-the-final-tash-ahhud-and-before-ending-the-prayer-1","اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، وَمِنْ عَذَابِ جَهَنَّمَ، وَمِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ، وَمِنْ شَرِّ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ"),
 "hisn:64-paradise":recording("OD-064","after-the-final-tash-ahhud-and-before-ending-the-prayer-10","اللَّهُمَّ إِنِّي أَسْأَلُكَ بِأَنَّ لَكَ الْحَمْدَ لَا إِلَهَ إِلاَّ أَنْتَ وَحْدَكَ لاَ شَرِيكَ لَكَ، الْمَنَّانُ، يَا بَدِيعَ السَّمَوَاتِ وَالْأَرْضِ يَا ذَا الْجَلاَلِ وَالْإِكْرَامِ، يَا حَيُّ يَا قَيُّومُ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ"),
 "hisn:78-evening":recording("OD-078-2","morning-and-evening-4","اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ"),
 "hisn:79-repentance":recording("OD-079","morning-and-evening-5","اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لاَ يَغْفِرُ الذُّنوبَ إِلاَّ أَنْتَ"),
 "hisn:88-helpmorning":recording("OD-088","morning-and-evening-14","يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغيثُ أَصْلِحْ لِي شَأْنِيَ كُلَّهُ وَلاَ تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ"),
 "hisn:89-daygood":recording("OD-089-1","morning-and-evening-15","أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ رَبِّ الْعَالَمِينَ، اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذَا الْيَوْمِ: فَتْحَهُ، وَنَصْرَهُ، وَنُورَهُ، وَبَرَكَتَهُ، وَهُدَاهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِيهِ وَشَرِّ مَا بَعْدَهُ"),
 "hisn:89-nightgood":recording("OD-089-2","morning-and-evening-15","أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ رَبِّ الْعَالَمِينَ، اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذِهِ اللَّيْلَةِ: فَتْحَهَا، وَنَصْرَهَا، وَنُورَهَا، وَبَرَكَتَهَا، وَهُدَاهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِيهَا وَشَرِّ مَا بَعْدَهَا"),
 "hisn:100-kursi":recording("OD-100","before-sleeping-2","﴿اللَّهُ لاَ إِلَهَ إِلاَّ هُوَ الْحَيُّ الْقَيُّومُ لاَ تَأْخُذُهُ سِنَةٌ وَلاَ نَوْمٌ لَّهُ مَا فِي السَّمَوَاتِ وَمَا فِي الأَرْضِ مَن ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلاَّ بِإِذْنِهِ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلاَ يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلاَّ بِمَا شَاء وَسِعَ كُرْسِيُّهُ السَّمَوَاتِ وَالأَرْضَ وَلاَ يَؤُودُهُ حِفْظُهُمَا وَهُوَ الْعَلِيُّ الْعَظِيمُ﴾"),
 "hisn:102-bedmercy":recording("OD-102","before-sleeping-4","بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِن أَمْسَكْتَ نَفْسِي فارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا، بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ"),
 "hisn:103-soulhealth":recording("OD-103","before-sleeping-5","اللَّهُمَّ إِنَّكَ خَلَقْتَ نَفْسِي وَأَنْتَ تَوَفَّاهَا، لَكَ مَمَاتُهَا وَمَحْياهَا، إِنْ أَحْيَيْتَهَا فَاحْفَظْهَا، وَإِنْ أَمَتَّهَا فَاغْفِرْ لَهَا. اللَّهُمَّ إِنِّي أَسْأَلُكَ العَافِيَةَ"),
 "hisn:112-nightwake":recording("OD-112","if-you-stir-in-the-night","لاَ إِلَهَ إِلاَّ اللَّهُ الْوَاحِدُ الْقَهّارُ، رَبُّ السَّمَوَاتِ وَالْأَرْضِ وَمَا بَيْنَهُمَا الْعَزيزُ الْغَفَّارُ"),
 "hisn:113-sleepfear":recording("OD-113","if-you-are-afraid-to-go-to-sleep-or-feel-lonely-and-depressed","أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ غَضَبِهِ وَعِقَابِهِ، وَشَرِّ عِبَادِهِ، وَمِنْ هَمَزَاتِ الشَّياطِينِ وَأَنْ يَحْضُرُونِ"),
 "hisn:139-difficulty":recording("OD-139","when-you-find-something-becoming-difficult-for-you","اللَّهُمَّ لاَ سَهْلَ إِلاَّ مَا جَعَلْتَهُ سَهْلاً، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلاً"),
 "hisn:152-lastwords":recording("OD-152","terminally-ill-3","لاَ إِلَهَ إِلاَّ اللَّهُ وَاللَّهُ أَكْبَرُ، لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ، لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ، لاَ إِلَهَ إِلاَّ اللَّهُ لَهُ المُلْكُ وَلَهُ الْحَمْدُ، لاَ إِلَهَ إِلاَّ اللَّهُ وَلاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ"),
 "hisn:159-funeralmercy":recording("OD-159","dead-in-the-funeral-prayer-4","اللَّهُمَّ عَبْدُكَ وَابْنُ أَمَتِكَ احْتَاجَ إِلَى رَحْمَتِكَ، وَأَنْتَ غَنِيٌّ عَنْ عَذَابِهِ، إِنْ كَانَ مُحْسِناً فَزِدْ فِي حَسَنَاتِهِ، وَإِنْ كَانَ مُسِيئاً فَتَجَاوَزْ عَنْهُ"),
 "hisn:166-wind":recording("OD-166","when-the-wind-blows-1","اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّهَا"),
 "hisn:168-thunder":recording("OD-168","when-it-thunders","سُبْحَانَ الَّذِي يُسَبِّحُ الرَّعْدُ بِحَمْدِهِ وَالْمَلاَئِكةُ مِنْ خِيفَتِهِ"),
 "hisn:171-rain":recording("OD-171","rain-3","اللَّهُمَّ اسْقِ عِبَادَكَ، وَبَهَائِمَكَ، وَانْشُرْ رَحْمَتَكَ، وَأَحْيِي بَلَدَكَ الْمَيِّتَ"),
 "hisn:175-newmoon":recording("OD-175","sighting-the-new-moon","اللَّهُ أَكْبَرُ، اللَّهُمَّ أَهِلَّهُ عَلَيْنَا بِالْأَمْنِ وَالْإِيمَانِ، وَالسَّلاَمَةِ وَالْإِسْلاَمِ، وَالتَّوْفِيقِ لِمَا تُحِبُّ رَبَّنَا وَتَرْضَى، رَبُّنَا وَرَبُّكَ اللَّهُ"),
 "hisn:183-hostfood":recording("OD-183","someone-who-gives-you-drink-or-offers-it-to-you","اللَّهُمَّ أَطْعِمْ مَنْ أَطْعَمَنِي، وَاسْقِ مَنْ سَقَانِي"),
 "hisn:211-farewell":recording("OD-211","travelers-invocation-for-the-one-he-leaves-behind","أَسْتَوْدِعُكُمُ اللَّهَ الَّذِي لاَ تَضِيعُ وَدَائِعُهُ"),
 "hisn:40-rising":recording("OD-040","rising-from-the-ruki-3","مِلْءَ السَّمَوَاتِ وَمِلْءَ الأَرْضِ، وَمَا بَيْنَهُمَا، وَمِلْءَ مَا شِئْتَ مِنْ شَيءٍ بَعْدُ. أَهلَ الثَّناءِ وَالْمَجْدِ، أَحَقُّ مَا قَالَ الْعَبْدُ، وَكُلُّنَا لَكَ عَبْدٌ. اللَّهُمَّ لاَ مَانِعَ لِمَا أَعْطَيْتَ، وَلاَ مُعْطِيَ لِمَا مَنَعْتَ، وَلاَ يَنْفَعُ ذَا الجَدِّ مِنْكَ الجَدُّ"),
 "hisn:77-morningpraise":recording("OD-077-1","morning-and-evening-3","أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ"),
 "hisn:84-safety":recording("OD-084","morning-and-evening-10","اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ: فِي دِينِي وَدُنْيَايَ وَأَهْلِي، وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي، وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَينِ يَدَيَّ، وَمِنْ خَلْفِي، وَعَنْ يَمِينِي، وَعَنْ شِمَالِي، وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي"),
 "hisn:207-journey":recording("OD-207-1","traveling","اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، ﴿سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ * وَإِنَّا إِلَى رَبِّنَا لَمُنقَلِبُونَ﴾ اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا البِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ، اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ، وَالْخَلِيفَةُ فِي الْأَهْلِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ وَعْثَاءِ السَّفَرِ، وَكَآبَةِ الْمَنْظَرِ، وَسُوءِ الْمُنْقَلَبِ فِي الْمَالِ وَالْأَهْلِ"),
 "hisn:247-protection":recording("OD-247","foil-the-devils-plots","أَعُوذُ بكَلِمَاتِ اللَّهِ التَّامَّاتِ الَّتِي لاَ يُجَاوِزُهُنَّ بَرٌّ وَلاَ فَاجِرٌ: مِنْ شَرِّ مَا خَلَقَ، وَبَرَأَ وَذَرَأَ، وَمِنْ شَرِّ مَا يَنْزِلُ مِنَ السَّمَاءِ، وَمِنْ شَرِّ مَا يَعْرُجُ فيهَا، وَمِنْ شَرِّ مَا ذَرَأَ فِي الْأَرْضِ، وَمِنْ شَرِّ مَا يَخْرُجُ مِنْهَا، وَمِنْ شَرِّ فِتَنِ اللَّيْلِ وَالنَّهَارِ، وَمِنْ شَرِّ كُلِّ طَارِقٍ إِلاَّ طَارِقاً يَطْرُقُ بِخَيْرٍ يَا رَحْمَنُ")
});
export function duaRecording(ref){return Object.hasOwn(DUA_RECORDINGS,ref)?DUA_RECORDINGS[ref]:null}
// Ignore only vowel marks, tatweel, whitespace and punctuation. Preserve word order.
export function normalizeRecordingText(text){return String(text??'').normalize('NFC').replace(/[\p{M}\p{P}\s\u0640]/gu,'')}
export function matchedRecording(ref,arabic){
 const item=duaRecording(ref);return item&&normalizeRecordingText(arabic)===normalizeRecordingText(item.arabic)?item:null;
}
// Explicit, separate download cache. Only reviewed recordings; never cache account data.
export const DUA_AUDIO_CACHE='deen-dua-audio-v1';
export const MAX_DUA_AUDIO_BYTES=2*1024*1024;
const validMime=value=>['audio/mpeg','audio/mp3','application/octet-stream'].includes((value||'').split(';')[0].trim().toLowerCase());
function requireRecording(ref){const item=duaRecording(ref);if(!item)throw Error('Unknown recording');return item}
function abortIfNeeded(signal){if(signal?.aborted)throw new DOMException('Cancelled','AbortError')}
function mp3Header(bytes){return bytes.length>=3&&((bytes[0]===73&&bytes[1]===68&&bytes[2]===51)||(bytes[0]===255&&(bytes[1]&224)===224))}
async function checkedAudio(response,signal){
 if(!response?.ok||response.type==='opaque'||!validMime(response.headers.get('content-type'))||!response.body)throw Error('Audio unavailable');
 const length=Number(response.headers.get('content-length')||0);
 if(!Number.isFinite(length)||length<0||length>MAX_DUA_AUDIO_BYTES)throw Error('Audio too large');
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{while(true){abortIfNeeded(signal);const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_DUA_AUDIO_BYTES)throw Error('Audio too large');chunks.push(value)}abortIfNeeded(signal)}
 catch(error){try{await reader.cancel()}catch{}throw error}
 const blob=new Blob(chunks,{type:'audio/mpeg'});
 if(!mp3Header(new Uint8Array(await blob.slice(0,3).arrayBuffer())))throw Error('Invalid MP3 header');
 return blob;
}
// Inspect only the dedicated public recording cache, without fetching or opening audio.
export async function cachedDuaRecordingUrls(cacheStorage=globalThis.caches){
 if(!cacheStorage)throw Error('Storage unavailable');
 if(!(await cacheStorage.has(DUA_AUDIO_CACHE)))return new Set();
 const cache=await cacheStorage.open(DUA_AUDIO_CACHE),allowed=new Set(Object.values(DUA_RECORDINGS).map(item=>item.url));
 return new Set((await cache.keys()).map(request=>request.url).filter(url=>allowed.has(url)));
}
function notifyDuaCache(){globalThis.dispatchEvent?.(new Event('deen-dua-audio-cache-changed'));}
export async function savedDuaAudio(ref,cacheStorage=globalThis.caches){
 const recording=requireRecording(ref);
 try{const cache=await cacheStorage?.open(DUA_AUDIO_CACHE),response=await cache?.match(recording.url);return response?await checkedAudio(response):null}catch{return null}
}
export async function downloadDuaAudio(ref,{cacheStorage=globalThis.caches,fetcher=globalThis.fetch,signal}={}){
 const recording=requireRecording(ref);abortIfNeeded(signal);
 if(!cacheStorage)throw Error('Storage unavailable');
 const cache=await cacheStorage.open(DUA_AUDIO_CACHE);
 const response=await fetcher(recording.url,{mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal});
 const blob=await checkedAudio(response,signal);abortIfNeeded(signal);
 await cache.put(recording.url,new Response(blob,{headers:{'content-type':'audio/mpeg','content-length':String(blob.size)}}));
 notifyDuaCache();return blob;
}
export async function removeDuaAudio(ref,cacheStorage=globalThis.caches){
 const recording=requireRecording(ref);if(!cacheStorage)throw Error('Storage unavailable');
 const cache=await cacheStorage.open(DUA_AUDIO_CACHE);const removed=await cache.delete(recording.url);notifyDuaCache();return removed;
}
const words={
 fr:['Écouter l’invocation','Fermer l’audio','Lecture en ligne : connexion au fournisseur OpenDua.','Audio indisponible. Réessayez en ligne.','Licence CC BY 4.0','Enregistrement source'],
 en:['Listen to supplication','Close audio','Online playback connects to OpenDua.','Audio unavailable. Try again online.','CC BY 4.0 licence','Source recording'],
 tr:['Duayı dinle','Sesi kapat','Çevrimiçi dinleme OpenDua’ya bağlanır.','Ses kullanılamıyor. Çevrimiçi tekrar deneyin.','CC BY 4.0 lisansı','Kaynak kayıt'],
 de:['Bittgebet anhören','Audio schließen','Online-Wiedergabe verbindet sich mit OpenDua.','Audio nicht verfügbar. Online erneut versuchen.','CC BY 4.0 Lizenz','Originalaufnahme'],
 ar:['استمع إلى الدعاء','إغلاق الصوت','التشغيل عبر الإنترنت يتصل بمزود OpenDua.','الصوت غير متاح. حاول مجددًا عبر الإنترنت.','ترخيص CC BY 4.0','التسجيل الأصلي']
};
const offlineWords={
 fr:['Télécharger pour écouter hors connexion','Supprimer le téléchargement','Disponible hors connexion sur cet appareil.','Téléchargement en cours…','Téléchargement enregistré.','Téléchargement supprimé.','Téléchargement ou stockage indisponible. Réessayez en ligne.'],
 en:['Download for offline listening','Remove download','Available offline on this device.','Downloading…','Download saved.','Download removed.','Download or storage unavailable. Try again online.'],
 tr:['Çevrimdışı dinlemek için indir','İndirmeyi sil','Bu cihazda çevrimdışı kullanılabilir.','İndiriliyor…','İndirme kaydedildi.','İndirme silindi.','İndirme veya depolama kullanılamıyor. Çevrimiçi tekrar deneyin.'],
 de:['Zum Offline-Hören herunterladen','Download löschen','Auf diesem Gerät offline verfügbar.','Wird heruntergeladen…','Download gespeichert.','Download gelöscht.','Download oder Speicher nicht verfügbar. Online erneut versuchen.'],
 ar:['تنزيل للاستماع دون اتصال','حذف التنزيل','متاح دون اتصال على هذا الجهاز.','جارٍ التنزيل…','تم حفظ التنزيل.','تم حذف التنزيل.','التنزيل أو التخزين غير متاح. حاول مجددًا عبر الإنترنت.']
};

const practiceWords={
 fr:['Vitesse d’écoute','Répéter l’enregistrement','Entraînement uniquement : aucune répétition religieuse imposée.'],
 en:['Playback speed','Repeat recording','Practice only: no prescribed religious repetition.'],
 tr:['Dinleme hızı','Kaydı tekrarla','Yalnızca alıştırma içindir; dinî tekrar sayısı belirlemez.'],
 de:['Wiedergabegeschwindigkeit','Aufnahme wiederholen','Nur zum Üben, keine religiöse Wiederholungszahl vorgeschrieben.'],
 ar:['سرعة الاستماع','تكرار التسجيل','للتدريب فقط، دون تحديد عدد تعبدي للتكرار.']
};
// Local, temporary controls, intentionally reset when the recording is closed.
export function audioPracticeControls(audio){
 const doc=audio.ownerDocument,lang=doc.documentElement.lang.split('-')[0],labels=practiceWords[lang]||practiceWords.fr;
 const group=doc.createElement('div'),speedLabel=doc.createElement('label'),speed=doc.createElement('select'),repeatLabel=doc.createElement('label'),repeat=doc.createElement('input'),note=doc.createElement('small');
 group.className='deen-audio-practice';speed.className='deen-audio-speed';repeat.className='deen-audio-repeat';note.className='note';repeat.type='checkbox';
 for(const rate of [0.75,1,1.25]){const opt=doc.createElement('option');opt.value=String(rate);opt.textContent=String(rate)+'×';speed.append(opt)}speed.value='1';repeat.checked=false;
 const apply=()=>{const rate=Number(speed.value);audio.defaultPlaybackRate=rate;audio.playbackRate=rate;audio.loop=repeat.checked;};
 speed.onchange=repeat.onchange=apply;audio.addEventListener('loadedmetadata',apply);
 speedLabel.append(doc.createTextNode(labels[0]),speed);repeatLabel.append(repeat,doc.createTextNode(labels[1]));note.textContent=labels[2];group.append(speedLabel,repeatLabel,note);apply();return group;
}

export function mountDuaAudio(section){
 const doc=section.ownerDocument;let active=null;const panels=[];
 const el=(tag,cls)=>{const node=doc.createElement(tag);if(cls)node.className=cls;return node};
 const lang=()=>doc.documentElement.lang.split('-')[0];
 const labels=()=>words[lang()]||words.fr,offline=()=>offlineWords[lang()]||offlineWords.fr;
 function detachSource(record){record.audio.pause();record.audio.removeAttribute('src');record.audio.load();if(record.objectUrl){URL.revokeObjectURL(record.objectUrl);record.objectUrl=null}}
 function stop(){if(!active)return;const record=active;active=null;record.controller?.abort();detachSource(record);record.audio.remove();record.practice.remove();record.panel.hidden=true;record.button.setAttribute('aria-expanded','false');record.button.textContent=labels()[0]}
 function setSource(record,blob){
  if(active!==record)return;
  detachSource(record);record.saved=!!blob;
  if(blob){record.objectUrl=URL.createObjectURL(blob);record.audio.src=record.objectUrl}else record.audio.src=record.recording.url;
  record.notice.textContent=blob?offline()[2]:labels()[2];
  record.download.textContent=offline()[blob?1:0];
  record.download.disabled=false;
 }
 for(const card of section.querySelectorAll('.deen-dua-entry')){
  const ref=card.dataset.duaRef,recording=matchedRecording(ref,card.querySelector('.arabic')?.textContent);if(!recording)continue;
  const button=el('button','outline deen-dua-listen'),panel=el('div','deen-dua-audio-panel'),notice=el('p','note'),status=el('p','note'),download=el('button','outline deen-dua-download'),credit=el('small','deen-dua-audio-credit'),lic=el('a'),source=el('a');
  button.type=download.type='button';button.setAttribute('aria-expanded','false');panel.hidden=true;status.setAttribute('aria-live','polite');
  lic.href=recording.license;source.href=recording.source;for(const link of [lic,source]){link.target='_blank';link.rel='noopener noreferrer'}
  credit.append(doc.createTextNode(recording.credit+' · '),lic,doc.createTextNode(' · '),source);
  panel.append(notice,download,status,credit);card.append(button,panel);panels.push({button,notice,lic,source});
  button.onclick=async()=>{
   if(active?.panel===panel){stop();return}stop();const audio=el('audio','deen-dua-audio');audio.controls=true;audio.preload='none';audio.setAttribute('aria-label',card.querySelector('h3')?.textContent||labels()[0]);
   status.textContent='';notice.textContent=labels()[2];download.textContent=offline()[0];download.disabled=true;
   const practice=audioPracticeControls(audio);const record={audio,practice,panel,button,card,recording,download,notice,objectUrl:null,controller:null,saved:false};active=record;
   audio.addEventListener('error',()=>{if(active===record)status.textContent=labels()[3]});
   panel.prepend(audio,practice);panel.hidden=false;button.setAttribute('aria-expanded','true');button.textContent=labels()[1];
   const blob=await savedDuaAudio(ref);if(active===record)setSource(record,blob);
  };
  download.onclick=async()=>{
   const record=active;if(!record||record.panel!==panel||download.disabled)return;
   download.disabled=true;const controller=new AbortController();record.controller=controller;
   const timer=setTimeout(()=>controller.abort(),25000);
   try{
    if(record.saved){await removeDuaAudio(ref);if(active!==record)return;setSource(record,null);status.textContent=offline()[5]}
    else{status.textContent=offline()[3];const blob=await downloadDuaAudio(ref,{signal:controller.signal});if(active!==record)return;setSource(record,blob);status.textContent=offline()[4]}
   }catch{if(active===record)status.textContent=offline()[6]}
   finally{clearTimeout(timer);if(active===record){record.controller=null;download.disabled=false}}
  };
 }
 function translate(){stop();const t=labels();for(const {button,notice,lic,source} of panels){button.textContent=t[0];notice.textContent=t[2];lic.textContent=t[4];source.textContent=t[5]}}
 new MutationObserver(translate).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 new MutationObserver(()=>{if(section.hidden||active?.card.hidden)stop()}).observe(section,{subtree:true,attributes:true,attributeFilter:['hidden']});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop()});
 doc.addEventListener('play',e=>{if(active&&e.target!==active.audio)stop()},true);
 doc.addEventListener('click',e=>{if(active&&e.target.closest?.('#adhan-play,#adhan-test-sound,#self-play,#practice-start,#tilawa-try,[data-tab="self-training"],[data-go="self-training"]'))stop()},true);
 translate();return {stop};
}
