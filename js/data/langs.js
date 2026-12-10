// Contenu A1 des 4 langues, organisé par situations du quotidien.
// Format phrase : [langue cible, translittération (arabe seulement), français]
// Dialogue : [qui ('p' = l'autre personne, 'm' = moi), cible, translittération, français]

export const LANGS = {
  en: { code: 'EN', name: 'Anglais', tts: 'en-GB', rtl: false },
  ar: { code: 'AR', name: 'Arabe littéraire', tts: 'ar-SA', rtl: true },
  wo: { code: 'WO', name: 'Wolof', tts: null, rtl: false },
  es: { code: 'ES', name: 'Espagnol', tts: 'es-ES', rtl: false },
};
export const LEVELS = ['A1', 'A2', 'B1', 'B2'];

export const SITS = [
  ['present', 'Me présenter', 'user'],
  ['inconnu', 'Rencontrer un inconnu', 'chat'],
  ['ami', 'Retrouver un ami', 'heart'],
  ['famille', 'Repas de famille', 'house'],
  ['pro', 'Rendez-vous professionnel', 'brief'],
  ['courses', 'Faire les courses', 'cart'],
];

export const ROLES = {
  present: "Tu arrives à un nouveau cours. On te demande de te présenter : ton prénom, d'où tu viens, où tu habites et ce que tu fais dans la vie.",
  inconnu: "Tu croises quelqu'un que tu ne connais pas. Salue-le, demande-lui comment il va et dis-lui que tu ne comprends pas tout.",
  ami: "Tu retrouves une amie que tu n'as pas vue depuis longtemps. Salue-la, dis-lui qu'elle t'a manqué, demande les nouvelles et propose un café.",
  famille: "Tu es invitée à un repas de famille. Commence le repas, dis que c'est délicieux, demande de l'eau et dis que tu as assez mangé.",
  pro: "Tu arrives à un rendez-vous pour une alternance. Salue, dis avec qui tu as rendez-vous, ce que tu étudies et ce que tu cherches.",
  courses: "Tu fais les courses au marché. Demande le prix, demande un produit, dis que c'est cher, puis remercie et dis au revoir.",
};

export const CONTENT = {
  // ===================== ANGLAIS =====================
  en: {
    present: {
      phrases: [['Hello, my name is {nom}.', '', 'Bonjour, je m\'appelle {nom}.'], ['Nice to meet you.', '', 'Enchantée.'], ['I am from France.', '', 'Je viens de France.'], ['I live in Paris.', '', 'J\'habite à Paris.'], ['I am a student.', '', 'Je suis étudiante.'], ['I study sales and negotiation.', '', 'J\'étudie la vente et la négociation.'], ['I speak French and a little English.', '', 'Je parle français et un peu anglais.']],
      dialogue: [['p', 'Hi! What\'s your name?', '', 'Salut ! Comment tu t\'appelles ?'], ['m', 'My name is {nom}. Nice to meet you.', '', 'Je m\'appelle {nom}. Enchantée.'], ['p', 'Where are you from?', '', 'D\'où viens-tu ?'], ['m', 'I am from France. I live in Paris.', '', 'Je viens de France. J\'habite à Paris.'], ['p', 'What do you do?', '', 'Qu\'est-ce que tu fais dans la vie ?'], ['m', 'I am a student.', '', 'Je suis étudiante.']],
    },
    inconnu: {
      phrases: [['Excuse me.', '', 'Excusez-moi.'], ['How are you?', '', 'Comment allez-vous ?'], ['I\'m fine, thank you. And you?', '', 'Je vais bien, merci. Et vous ?'], ['Sorry, I don\'t understand.', '', 'Désolée, je ne comprends pas.'], ['Can you repeat, please?', '', 'Pouvez-vous répéter, s\'il vous plaît ?'], ['Do you speak French?', '', 'Parlez-vous français ?'], ['Have a nice day!', '', 'Bonne journée !']],
      dialogue: [['m', 'Excuse me, hello!', '', 'Excusez-moi, bonjour !'], ['p', 'Hello! How are you?', '', 'Bonjour ! Comment allez-vous ?'], ['m', 'I\'m fine, thank you. And you?', '', 'Je vais bien, merci. Et vous ?'], ['p', 'Very well. Are you new here?', '', 'Très bien. Vous êtes nouvelle ici ?'], ['m', 'Sorry, I don\'t understand. Can you repeat, please?', '', 'Désolée, je ne comprends pas. Pouvez-vous répéter ?']],
    },
    ami: {
      phrases: [['Hey! Long time no see!', '', 'Salut ! Ça fait longtemps !'], ['I missed you.', '', 'Tu m\'as manqué.'], ['What\'s new?', '', 'Quoi de neuf ?'], ['Everything is good.', '', 'Tout va bien.'], ['Do you want a coffee?', '', 'Tu veux un café ?'], ['See you soon!', '', 'À bientôt !']],
      dialogue: [['p', 'Hey {nom}! Long time no see!', '', 'Salut {nom} ! Ça fait longtemps !'], ['m', 'Hey! I missed you. What\'s new?', '', 'Salut ! Tu m\'as manqué. Quoi de neuf ?'], ['p', 'Everything is good. And you?', '', 'Tout va bien. Et toi ?'], ['m', 'Good! Do you want a coffee?', '', 'Bien ! Tu veux un café ?'], ['p', 'Yes, with pleasure!', '', 'Oui, avec plaisir !']],
    },
    famille: {
      phrases: [['Enjoy your meal!', '', 'Bon appétit !'], ['It\'s delicious.', '', 'C\'est délicieux.'], ['Can I have some water, please?', '', 'Je peux avoir de l\'eau, s\'il te plaît ?'], ['Can you pass me the bread?', '', 'Tu peux me passer le pain ?'], ['I\'m full, thank you.', '', 'J\'ai assez mangé, merci.'], ['This is my mother.', '', 'Voici ma mère.'], ['This is my father.', '', 'Voici mon père.']],
      dialogue: [['p', 'Dinner is ready! Enjoy your meal!', '', 'Le dîner est prêt ! Bon appétit !'], ['m', 'Thank you! It\'s delicious.', '', 'Merci ! C\'est délicieux.'], ['p', 'Do you want some more?', '', 'Tu en veux encore ?'], ['m', 'No, thank you. I\'m full.', '', 'Non merci. J\'ai assez mangé.'], ['m', 'Can I have some water, please?', '', 'Je peux avoir de l\'eau, s\'il te plaît ?']],
    },
    pro: {
      phrases: [['Good morning.', '', 'Bonjour (le matin).'], ['I have an appointment with Mr Smith.', '', 'J\'ai rendez-vous avec M. Smith.'], ['I am looking for a work-study contract.', '', 'Je cherche une alternance.'], ['I study technical sales.', '', 'J\'étudie la vente technique.'], ['Here is my CV.', '', 'Voici mon CV.'], ['Thank you for your time.', '', 'Merci pour votre temps.']],
      dialogue: [['m', 'Good morning. I have an appointment with Mr Smith.', '', 'Bonjour. J\'ai rendez-vous avec M. Smith.'], ['p', 'Welcome. Please, sit down.', '', 'Bienvenue. Asseyez-vous, je vous prie.'], ['p', 'Tell me about yourself.', '', 'Parlez-moi de vous.'], ['m', 'I study technical sales. I am looking for a work-study contract.', '', 'J\'étudie la vente technique. Je cherche une alternance.'], ['m', 'Here is my CV. Thank you for your time.', '', 'Voici mon CV. Merci pour votre temps.']],
    },
    courses: {
      phrases: [['How much is it?', '', 'C\'est combien ?'], ['I would like a kilo of apples.', '', 'Je voudrais un kilo de pommes.'], ['Do you have bread?', '', 'Avez-vous du pain ?'], ['Where is the milk?', '', 'Où est le lait ?'], ['It\'s too expensive.', '', 'C\'est trop cher.'], ['Can I pay by card?', '', 'Je peux payer par carte ?'], ['Thank you, goodbye!', '', 'Merci, au revoir !']],
      dialogue: [['p', 'Hello, can I help you?', '', 'Bonjour, je peux vous aider ?'], ['m', 'Yes, I would like a kilo of apples.', '', 'Oui, je voudrais un kilo de pommes.'], ['p', 'Here you are.', '', 'Voilà.'], ['m', 'How much is it?', '', 'C\'est combien ?'], ['p', 'Three euros.', '', 'Trois euros.'], ['m', 'Can I pay by card? Thank you, goodbye!', '', 'Je peux payer par carte ? Merci, au revoir !']],
    },
  },

  // ===================== ARABE LITTÉRAIRE =====================
  ar: {
    present: {
      phrases: [['مَرْحَبًا', 'marḥaban', 'Bonjour'], ['اِسْمِي ...', 'ismī ...', 'Je m\'appelle …'], ['تَشَرَّفْنَا', 'tasharrafnā', 'Enchantée'], ['أَنَا مِنْ فَرَنْسَا', 'anā min faransā', 'Je viens de France'], ['أَسْكُنُ فِي بَارِيس', 'askunu fī bārīs', 'J\'habite à Paris'], ['أَنَا طَالِبَةٌ', 'anā ṭālibatun', 'Je suis étudiante'], ['أَتَكَلَّمُ ٱلْفَرَنْسِيَّةَ', 'atakallamu l-faransiyyata', 'Je parle français']],
      dialogue: [['p', 'مَا ٱسْمُكِ؟', 'mā smuki?', 'Comment t\'appelles-tu ?'], ['m', 'اِسْمِي ...، تَشَرَّفْنَا.', 'ismī ..., tasharrafnā.', 'Je m\'appelle …, enchantée.'], ['p', 'مِنْ أَيْنَ أَنْتِ؟', 'min ayna anti?', 'D\'où viens-tu ?'], ['m', 'أَنَا مِنْ فَرَنْسَا.', 'anā min faransā.', 'Je viens de France.'], ['p', 'مَاذَا تَعْمَلِينَ؟', 'mādhā taʿmalīna?', 'Que fais-tu dans la vie ?'], ['m', 'أَنَا طَالِبَةٌ.', 'anā ṭālibatun.', 'Je suis étudiante.']],
    },
    inconnu: {
      phrases: [['اَلسَّلَامُ عَلَيْكُمْ', 'as-salāmu ʿalaykum', 'Que la paix soit sur vous'], ['وَعَلَيْكُمُ ٱلسَّلَامُ', 'wa ʿalaykumu s-salām', 'Et sur vous la paix'], ['كَيْفَ حَالُكَ؟', 'kayfa ḥāluka?', 'Comment vas-tu ? (à un homme)'], ['بِخَيْرٍ، وَٱلْحَمْدُ لِلَّهِ', 'bikhayrin, wa-l-ḥamdu lillāh', 'Bien, Dieu merci'], ['عَفْوًا، لَا أَفْهَمُ', 'ʿafwan, lā afhamu', 'Pardon, je ne comprends pas'], ['هَلْ تَتَكَلَّمُ ٱلْفَرَنْسِيَّةَ؟', 'hal tatakallamu l-faransiyyata?', 'Parles-tu français ? (à un homme)'], ['شُكْرًا', 'shukran', 'Merci']],
      dialogue: [['m', 'اَلسَّلَامُ عَلَيْكُمْ', 'as-salāmu ʿalaykum', 'Que la paix soit sur vous'], ['p', 'وَعَلَيْكُمُ ٱلسَّلَامُ. كَيْفَ حَالُكِ؟', 'wa ʿalaykumu s-salām. kayfa ḥāluki?', 'Et sur vous la paix. Comment vas-tu ?'], ['m', 'بِخَيْرٍ، وَٱلْحَمْدُ لِلَّهِ. وَأَنْتَ؟', 'bikhayrin, wa-l-ḥamdu lillāh. wa anta?', 'Bien, Dieu merci. Et toi ?'], ['p', 'بِخَيْرٍ. هَلْ أَنْتِ جَدِيدَةٌ هُنَا؟', 'bikhayrin. hal anti jadīdatun hunā?', 'Bien. Tu es nouvelle ici ?'], ['m', 'عَفْوًا، لَا أَفْهَمُ.', 'ʿafwan, lā afhamu.', 'Pardon, je ne comprends pas.']],
    },
    ami: {
      phrases: [['أَهْلًا يَا صَدِيقَتِي', 'ahlan yā ṣadīqatī', 'Salut mon amie'], ['اِشْتَقْتُ إِلَيْكِ', 'ishtaqtu ilayki', 'Tu m\'as manqué (à une femme)'], ['مَا ٱلْأَخْبَارُ؟', 'mā l-akhbār?', 'Quoi de neuf ?'], ['كُلُّ شَيْءٍ بِخَيْرٍ', 'kullu shayʾin bikhayr', 'Tout va bien'], ['هَلْ تُرِيدِينَ قَهْوَةً؟', 'hal turīdīna qahwatan?', 'Tu veux un café ? (à une femme)'], ['إِلَى ٱللِّقَاءِ', 'ilā l-liqāʾ', 'Au revoir']],
      dialogue: [['p', 'أَهْلًا يَا ...!', 'ahlan yā ...!', 'Salut … !'], ['m', 'أَهْلًا يَا صَدِيقَتِي! اِشْتَقْتُ إِلَيْكِ.', 'ahlan yā ṣadīqatī! ishtaqtu ilayki.', 'Salut mon amie ! Tu m\'as manqué.'], ['m', 'مَا ٱلْأَخْبَارُ؟', 'mā l-akhbār?', 'Quoi de neuf ?'], ['p', 'كُلُّ شَيْءٍ بِخَيْرٍ، وَٱلْحَمْدُ لِلَّهِ.', 'kullu shayʾin bikhayr, wa-l-ḥamdu lillāh.', 'Tout va bien, Dieu merci.'], ['m', 'هَلْ تُرِيدِينَ قَهْوَةً؟', 'hal turīdīna qahwatan?', 'Tu veux un café ?']],
    },
    famille: {
      phrases: [['بِسْمِ ٱللَّهِ', 'bismi llāh', 'Au nom d\'Allah (avant de manger)'], ['بِٱلْهَنَاءِ وَٱلشِّفَاءِ', 'bi-l-hanāʾi wa-sh-shifāʾ', 'Bon appétit'], ['اَلطَّعَامُ لَذِيذٌ', 'aṭ-ṭaʿāmu ladhīdhun', 'Le repas est délicieux'], ['أُرِيدُ مَاءً، مِنْ فَضْلِكِ', 'urīdu māʾan, min faḍliki', 'Je veux de l\'eau, s\'il te plaît (à une femme)'], ['شَبِعْتُ، اَلْحَمْدُ لِلَّهِ', 'shabiʿtu, al-ḥamdu lillāh', 'J\'ai assez mangé, Dieu merci'], ['هَٰذِهِ أُمِّي', 'hādhihi ummī', 'Voici ma mère'], ['هَٰذَا أَبِي', 'hādhā abī', 'Voici mon père']],
      dialogue: [['p', 'تَفَضَّلِي، بِٱلْهَنَاءِ وَٱلشِّفَاءِ!', 'tafaḍḍalī, bi-l-hanāʾi wa-sh-shifāʾ!', 'Je t\'en prie, bon appétit !'], ['m', 'بِسْمِ ٱللَّهِ. اَلطَّعَامُ لَذِيذٌ!', 'bismi llāh. aṭ-ṭaʿāmu ladhīdhun!', 'Au nom d\'Allah. Le repas est délicieux !'], ['p', 'هَلْ تُرِيدِينَ ٱلْمَزِيدَ؟', 'hal turīdīna l-mazīd?', 'Tu en veux encore ?'], ['m', 'شَبِعْتُ، اَلْحَمْدُ لِلَّهِ.', 'shabiʿtu, al-ḥamdu lillāh.', 'J\'ai assez mangé, Dieu merci.']],
    },
    pro: {
      phrases: [['صَبَاحَ ٱلْخَيْرِ', 'ṣabāḥa l-khayr', 'Bonjour (le matin)'], ['عِنْدِي مَوْعِدٌ مَعَ ...', 'ʿindī mawʿidun maʿa ...', 'J\'ai un rendez-vous avec …'], ['أَدْرُسُ ٱلتِّجَارَةَ', 'adrusu t-tijārata', 'J\'étudie le commerce'], ['أَبْحَثُ عَنْ عَمَلٍ', 'abḥathu ʿan ʿamalin', 'Je cherche un travail'], ['هَٰذِهِ سِيرَتِي ٱلذَّاتِيَّةُ', 'hādhihi sīratī dh-dhātiyyatu', 'Voici mon CV'], ['شُكْرًا عَلَى وَقْتِكَ', 'shukran ʿalā waqtika', 'Merci pour ton temps (à un homme)']],
      dialogue: [['m', 'صَبَاحَ ٱلْخَيْرِ. عِنْدِي مَوْعِدٌ مَعَ ...', 'ṣabāḥa l-khayr. ʿindī mawʿidun maʿa ...', 'Bonjour. J\'ai un rendez-vous avec …'], ['p', 'صَبَاحَ ٱلنُّورِ. تَفَضَّلِي.', 'ṣabāḥa n-nūr. tafaḍḍalī.', 'Bonjour. Entre, je t\'en prie.'], ['p', 'مَاذَا تَدْرُسِينَ؟', 'mādhā tadrusīna?', 'Qu\'est-ce que tu étudies ?'], ['m', 'أَدْرُسُ ٱلتِّجَارَةَ، وَأَبْحَثُ عَنْ عَمَلٍ.', 'adrusu t-tijārata, wa abḥathu ʿan ʿamalin.', 'J\'étudie le commerce et je cherche un travail.'], ['m', 'شُكْرًا عَلَى وَقْتِكَ.', 'shukran ʿalā waqtika.', 'Merci pour ton temps.']],
    },
    courses: {
      phrases: [['بِكَمْ هَٰذَا؟', 'bikam hādhā?', 'Combien ça coûte ?'], ['أُرِيدُ كِيلُو تُفَّاحٍ', 'urīdu kīlū tuffāḥin', 'Je veux un kilo de pommes'], ['هَلْ عِنْدَكَ خُبْزٌ؟', 'hal ʿindaka khubzun?', 'As-tu du pain ? (à un homme)'], ['أَيْنَ ٱلْحَلِيبُ؟', 'ayna l-ḥalību?', 'Où est le lait ?'], ['هَٰذَا غَالٍ', 'hādhā ghālin', 'C\'est cher'], ['شُكْرًا، مَعَ ٱلسَّلَامَةِ', 'shukran, maʿa s-salāma', 'Merci, au revoir']],
      dialogue: [['m', 'اَلسَّلَامُ عَلَيْكُمْ. أُرِيدُ كِيلُو تُفَّاحٍ.', 'as-salāmu ʿalaykum. urīdu kīlū tuffāḥin.', 'Bonjour. Je veux un kilo de pommes.'], ['p', 'تَفَضَّلِي.', 'tafaḍḍalī.', 'Voilà.'], ['m', 'بِكَمْ هَٰذَا؟', 'bikam hādhā?', 'Combien ça coûte ?'], ['p', 'ثَلَاثَةُ يُورُو.', 'thalāthatu yūrū.', 'Trois euros.'], ['m', 'شُكْرًا، مَعَ ٱلسَّلَامَةِ.', 'shukran, maʿa s-salāma.', 'Merci, au revoir.']],
    },
  },

  // ===================== WOLOF =====================
  wo: {
    present: {
      phrases: [['Salaamaleekum', '', 'Bonjour (que la paix soit sur vous)'], ['Maa ngi tudd {nom}.', '', 'Je m\'appelle {nom}.'], ['Faraas laa joge.', '', 'Je viens de France.'], ['Maa ngi dëkk Pari.', '', 'J\'habite à Paris.'], ['Ndongo laa.', '', 'Je suis étudiante.'], ['Damay jàng njaay.', '', 'J\'étudie le commerce.'], ['Dama dégg wolof tuuti.', '', 'Je comprends un peu le wolof.']],
      dialogue: [['p', 'Naka nga tudd?', '', 'Comment tu t\'appelles ?'], ['m', 'Maa ngi tudd {nom}.', '', 'Je m\'appelle {nom}.'], ['p', 'Fan nga joge?', '', 'D\'où viens-tu ?'], ['m', 'Faraas laa joge. Maa ngi dëkk Pari.', '', 'Je viens de France. J\'habite à Paris.'], ['p', 'Looy def?', '', 'Qu\'est-ce que tu fais ?'], ['m', 'Ndongo laa.', '', 'Je suis étudiante.']],
    },
    inconnu: {
      phrases: [['Salaamaleekum', '', 'Bonjour (que la paix soit sur vous)'], ['Maleekum salaam', '', 'Réponse : et sur vous la paix'], ['Na nga def?', '', 'Comment vas-tu ?'], ['Maa ngi fi rekk.', '', 'Je vais bien (je suis là).'], ['Baal ma.', '', 'Excuse-moi / Pardon.'], ['Dégguma.', '', 'Je ne comprends pas.'], ['Jërëjëf.', '', 'Merci.']],
      dialogue: [['m', 'Salaamaleekum.', '', 'Bonjour.'], ['p', 'Maleekum salaam. Na nga def?', '', 'Bonjour. Comment vas-tu ?'], ['m', 'Maa ngi fi rekk. Yow nag?', '', 'Je vais bien. Et toi ?'], ['p', 'Maa ngi fi. Ndax dégg nga wolof?', '', 'Je vais bien. Tu comprends le wolof ?'], ['m', 'Tuuti rekk. Baal ma, dégguma lépp.', '', 'Un peu seulement. Pardon, je ne comprends pas tout.']],
    },
    ami: {
      phrases: [['Namm naa la.', '', 'Tu m\'as manqué.'], ['Lu bees?', '', 'Quoi de neuf ?'], ['Dara.', '', 'Rien.'], ['Jàmm rekk?', '', 'Tout va bien ? (la paix seulement ?)'], ['Jàmm rekk, alxamdulilaay.', '', 'Tout va bien, Dieu merci.'], ['Ba beneen yoon!', '', 'À la prochaine !']],
      dialogue: [['p', '{nom}! Namm naa la!', '', '{nom} ! Tu m\'as manqué !'], ['m', 'Man itam namm naa la. Lu bees?', '', 'Toi aussi tu m\'as manqué. Quoi de neuf ?'], ['p', 'Dara. Jàmm rekk?', '', 'Rien. Tout va bien ?'], ['m', 'Jàmm rekk, alxamdulilaay.', '', 'Tout va bien, Dieu merci.'], ['p', 'Ba beneen yoon!', '', 'À la prochaine !']],
    },
    famille: {
      phrases: [['Kaay lekk!', '', 'Viens manger !'], ['Bisimilaay.', '', 'Au nom de Dieu (invitation à manger)'], ['Ceeb bi neex na.', '', 'Le riz est délicieux.'], ['Jox ma ndox.', '', 'Donne-moi de l\'eau.'], ['Suur naa, alxamdulilaay.', '', 'J\'ai assez mangé, Dieu merci.'], ['Kii mooy sama yaay.', '', 'Voici ma mère.'], ['Kii mooy sama baay.', '', 'Voici mon père.']],
      dialogue: [['p', '{nom}, kaay lekk!', '', '{nom}, viens manger !'], ['m', 'Waaw. Bisimilaay.', '', 'Oui. Au nom de Dieu.'], ['m', 'Ceeb bi neex na!', '', 'Le riz est délicieux !'], ['p', 'Lekkaatal!', '', 'Ressers-toi !'], ['m', 'Déedéet, suur naa. Jërëjëf.', '', 'Non, j\'ai assez mangé. Merci.']],
    },
    pro: {
      phrases: [['Salaamaleekum. Na ngeen def?', '', 'Bonjour. Comment allez-vous ?'], ['Dama ñëw ngir ndaje mi.', '', 'Je viens pour le rendez-vous.'], ['Damay wut liggéey.', '', 'Je cherche du travail.'], ['Damay jàng njaay.', '', 'J\'étudie le commerce.'], ['Jërëjëf ci sa jot.', '', 'Merci pour ton temps.']],
      dialogue: [['m', 'Salaamaleekum. Dama ñëw ngir ndaje mi.', '', 'Bonjour. Je viens pour le rendez-vous.'], ['p', 'Maleekum salaam. Dalal jàmm, toogal.', '', 'Bonjour. Bienvenue, assieds-toi.'], ['p', 'Looy def?', '', 'Qu\'est-ce que tu fais ?'], ['m', 'Damay jàng njaay, te damay wut liggéey.', '', 'J\'étudie le commerce et je cherche du travail.'], ['m', 'Jërëjëf ci sa jot.', '', 'Merci pour ton temps.']],
    },
    courses: {
      phrases: [['Ñaata la?', '', 'C\'est combien ?'], ['Dama bëgg mburu.', '', 'Je veux du pain.'], ['Am nga meew?', '', 'As-tu du lait ?'], ['Dafa cher.', '', 'C\'est cher.'], ['Wàññi ko tuuti.', '', 'Baisse un peu le prix.'], ['Jërëjëf, ba beneen yoon.', '', 'Merci, à la prochaine.']],
      dialogue: [['m', 'Salaamaleekum. Am nga meew?', '', 'Bonjour. As-tu du lait ?'], ['p', 'Waaw, am naa.', '', 'Oui, j\'en ai.'], ['m', 'Ñaata la?', '', 'C\'est combien ?'], ['p', 'Ñaari euro.', '', 'Deux euros.'], ['m', 'Baax na. Jërëjëf, ba beneen yoon.', '', 'D\'accord. Merci, à la prochaine.']],
    },
  },

  // ===================== ESPAGNOL =====================
  es: {
    present: {
      phrases: [['Hola, me llamo {nom}.', '', 'Bonjour, je m\'appelle {nom}.'], ['Encantada.', '', 'Enchantée.'], ['Soy de Francia.', '', 'Je viens de France.'], ['Vivo en París.', '', 'J\'habite à Paris.'], ['Soy estudiante.', '', 'Je suis étudiante.'], ['Estudio comercio.', '', 'J\'étudie le commerce.'], ['Hablo un poco de español.', '', 'Je parle un peu espagnol.']],
      dialogue: [['p', '¡Hola! ¿Cómo te llamas?', '', 'Salut ! Comment tu t\'appelles ?'], ['m', 'Me llamo {nom}. Encantada.', '', 'Je m\'appelle {nom}. Enchantée.'], ['p', '¿De dónde eres?', '', 'D\'où viens-tu ?'], ['m', 'Soy de Francia. Vivo en París.', '', 'Je viens de France. J\'habite à Paris.'], ['p', '¿A qué te dedicas?', '', 'Qu\'est-ce que tu fais dans la vie ?'], ['m', 'Soy estudiante.', '', 'Je suis étudiante.']],
    },
    inconnu: {
      phrases: [['Perdone.', '', 'Excusez-moi.'], ['¿Qué tal?', '', 'Comment ça va ?'], ['Bien, gracias. ¿Y usted?', '', 'Bien, merci. Et vous ?'], ['Lo siento, no entiendo.', '', 'Désolée, je ne comprends pas.'], ['¿Puede repetir, por favor?', '', 'Pouvez-vous répéter, s\'il vous plaît ?'], ['¿Habla francés?', '', 'Parlez-vous français ?'], ['¡Que tenga un buen día!', '', 'Bonne journée !']],
      dialogue: [['m', 'Perdone, ¡buenos días!', '', 'Excusez-moi, bonjour !'], ['p', '¡Buenos días! ¿Qué tal?', '', 'Bonjour ! Comment ça va ?'], ['m', 'Bien, gracias. ¿Y usted?', '', 'Bien, merci. Et vous ?'], ['p', 'Muy bien. ¿Es nueva aquí?', '', 'Très bien. Vous êtes nouvelle ici ?'], ['m', 'Lo siento, no entiendo. ¿Puede repetir, por favor?', '', 'Désolée, je ne comprends pas. Pouvez-vous répéter ?']],
    },
    ami: {
      phrases: [['¡Cuánto tiempo!', '', 'Ça fait longtemps !'], ['Te he echado de menos.', '', 'Tu m\'as manqué.'], ['¿Qué hay de nuevo?', '', 'Quoi de neuf ?'], ['Todo bien.', '', 'Tout va bien.'], ['¿Quieres un café?', '', 'Tu veux un café ?'], ['¡Hasta pronto!', '', 'À bientôt !']],
      dialogue: [['p', '¡{nom}! ¡Cuánto tiempo!', '', '{nom} ! Ça fait longtemps !'], ['m', '¡Hola! Te he echado de menos. ¿Qué hay de nuevo?', '', 'Salut ! Tu m\'as manqué. Quoi de neuf ?'], ['p', 'Todo bien. ¿Y tú?', '', 'Tout va bien. Et toi ?'], ['m', 'Bien. ¿Quieres un café?', '', 'Bien. Tu veux un café ?'], ['p', '¡Sí, con mucho gusto!', '', 'Oui, avec plaisir !']],
    },
    famille: {
      phrases: [['¡Buen provecho!', '', 'Bon appétit !'], ['Está delicioso.', '', 'C\'est délicieux.'], ['¿Me das agua, por favor?', '', 'Tu me donnes de l\'eau, s\'il te plaît ?'], ['¿Me pasas el pan?', '', 'Tu me passes le pain ?'], ['Estoy llena, gracias.', '', 'J\'ai assez mangé, merci.'], ['Esta es mi madre.', '', 'Voici ma mère.'], ['Este es mi padre.', '', 'Voici mon père.']],
      dialogue: [['p', '¡La cena está lista! ¡Buen provecho!', '', 'Le dîner est prêt ! Bon appétit !'], ['m', '¡Gracias! Está delicioso.', '', 'Merci ! C\'est délicieux.'], ['p', '¿Quieres más?', '', 'Tu en veux encore ?'], ['m', 'No, gracias. Estoy llena.', '', 'Non merci. J\'ai assez mangé.'], ['m', '¿Me das agua, por favor?', '', 'Tu me donnes de l\'eau, s\'il te plaît ?']],
    },
    pro: {
      phrases: [['Buenos días.', '', 'Bonjour.'], ['Tengo una cita con el señor García.', '', 'J\'ai rendez-vous avec M. García.'], ['Busco un contrato de alternancia.', '', 'Je cherche une alternance.'], ['Estudio ventas técnicas.', '', 'J\'étudie la vente technique.'], ['Aquí tiene mi currículum.', '', 'Voici mon CV.'], ['Gracias por su tiempo.', '', 'Merci pour votre temps.']],
      dialogue: [['m', 'Buenos días. Tengo una cita con el señor García.', '', 'Bonjour. J\'ai rendez-vous avec M. García.'], ['p', 'Bienvenida. Siéntese, por favor.', '', 'Bienvenue. Asseyez-vous, je vous prie.'], ['p', 'Hábleme de usted.', '', 'Parlez-moi de vous.'], ['m', 'Estudio ventas técnicas. Busco un contrato de alternancia.', '', 'J\'étudie la vente technique. Je cherche une alternance.'], ['m', 'Aquí tiene mi currículum. Gracias por su tiempo.', '', 'Voici mon CV. Merci pour votre temps.']],
    },
    courses: {
      phrases: [['¿Cuánto cuesta?', '', 'Combien ça coûte ?'], ['Quiero un kilo de manzanas.', '', 'Je veux un kilo de pommes.'], ['¿Tiene pan?', '', 'Avez-vous du pain ?'], ['¿Dónde está la leche?', '', 'Où est le lait ?'], ['Es demasiado caro.', '', 'C\'est trop cher.'], ['¿Puedo pagar con tarjeta?', '', 'Je peux payer par carte ?'], ['Gracias, ¡adiós!', '', 'Merci, au revoir !']],
      dialogue: [['p', 'Hola, ¿qué desea?', '', 'Bonjour, que désirez-vous ?'], ['m', 'Quiero un kilo de manzanas.', '', 'Je veux un kilo de pommes.'], ['p', 'Aquí tiene.', '', 'Voilà.'], ['m', '¿Cuánto cuesta?', '', 'Combien ça coûte ?'], ['p', 'Tres euros.', '', 'Trois euros.'], ['m', '¿Puedo pagar con tarjeta? Gracias, ¡adiós!', '', 'Je peux payer par carte ? Merci, au revoir !']],
    },
  },
};

// Les bases des phrases (grammaire A1) : [titre, explication, exemple, traduction]
export const GRAMMAR = {
  en: [
    ['Le verbe to be (être)', 'I am, you are, he/she is, we are, they are. En parlant : I\'m, you\'re, she\'s.', 'I am a student.', 'Je suis étudiante.'],
    ['Les pronoms', 'I (je), you (tu/vous), he (il), she (elle), we (nous), they (ils/elles).', 'She is my friend.', 'Elle est mon amie.'],
    ['Le présent simple', 'Verbe à la forme de base ; on ajoute -s avec he/she/it.', 'I work. She works.', 'Je travaille. Elle travaille.'],
    ['Poser une question', 'Avec do/does ou un mot interrogatif : what (quoi), where (où), how (comment).', 'Where do you live?', 'Où habites-tu ?'],
    ['La négation', 'don\'t / doesn\'t devant le verbe, ou not après be.', 'I don\'t understand. I\'m not tired.', 'Je ne comprends pas. Je ne suis pas fatiguée.'],
    ['Les articles', 'a / an (un, une), the (le, la, les).', 'I want an apple and the bread.', 'Je veux une pomme et le pain.'],
  ],
  ar: [
    ['Les pronoms personnels', 'أَنَا (moi), أَنْتَ (toi, homme), أَنْتِ (toi, femme), هُوَ (lui), هِيَ (elle), نَحْنُ (nous).', 'أَنَا طَالِبَةٌ', 'Je suis étudiante.'],
    ['La phrase nominale', 'Au présent, pas de verbe « être » : on met le pronom puis l\'attribut.', 'هُوَ مُعَلِّمٌ', 'Il est professeur.'],
    ['Poser une question', 'مَا (quoi), مَنْ (qui), أَيْنَ (où), كَيْفَ (comment), هَلْ (est-ce que).', 'أَيْنَ ٱلْحَلِيبُ؟', 'Où est le lait ?'],
    ['Le masculin et le féminin', 'Le féminin se forme souvent avec ة (tā\' marbūṭa).', 'طَالِبٌ ← طَالِبَةٌ', 'étudiant → étudiante'],
    ['Mon, ma, mes', 'On ajoute ـِي à la fin du nom.', 'كِتَابِي – أُمِّي', 'mon livre – ma mère'],
    ['La négation', 'لَا devant le verbe au présent.', 'لَا أَفْهَمُ', 'Je ne comprends pas.'],
  ],
  wo: [
    ['Les pronoms', 'man (moi), yow (toi), moom (lui/elle), nun (nous), yeen (vous), ñoom (eux).', 'Man, {nom} laa tudd.', 'Moi, je m\'appelle {nom}.'],
    ['« Maa ngi » : maintenant', 'Maa ngi + verbe = je suis en train de… (nga ngi : tu, mu ngi : il/elle).', 'Maa ngi lekk.', 'Je suis en train de manger.'],
    ['« Dama / Damay »', 'Dama + verbe d\'état (je…), Damay + action habituelle.', 'Dama bëgg ndox. Damay jàng.', 'Je veux de l\'eau. J\'étudie.'],
    ['Poser une question', 'Naka (comment), Fan (où), Kan (qui), Lan (quoi), Ñaata (combien), Ndax (est-ce que).', 'Fan nga dëkk?', 'Où habites-tu ?'],
    ['La négation', 'On ajoute -uma au verbe pour « je ne … pas ».', 'Dégguma. Bëgguma.', 'Je ne comprends pas. Je ne veux pas.'],
    ['Mon, ma, mes', 'sama devant le nom (sa = ton, ta).', 'sama yaay, sa kër', 'ma mère, ta maison'],
  ],
  es: [
    ['Ser et estar', 'ser : identité (soy estudiante) ; estar : état ou lieu (estoy bien, estoy en casa).', 'Soy de Francia. Estoy cansada.', 'Je viens de France. Je suis fatiguée.'],
    ['Les pronoms', 'yo (je), tú (tu), él/ella (il/elle), usted (vous poli), nosotros (nous).', 'Ella es mi amiga.', 'Elle est mon amie.'],
    ['Le présent en -ar', 'hablar : hablo, hablas, habla, hablamos, habláis, hablan.', 'Hablo francés.', 'Je parle français.'],
    ['Poser une question', '¿Qué? (quoi), ¿Dónde? (où), ¿Cómo? (comment), ¿Cuánto? (combien). Avec ¿ au début.', '¿Dónde vives?', 'Où habites-tu ?'],
    ['La négation', 'no devant le verbe.', 'No entiendo.', 'Je ne comprends pas.'],
    ['Masculin et féminin', 'el / un (masculin), la / una (féminin). Souvent -o au masculin, -a au féminin.', 'el pan, la leche', 'le pain, le lait'],
  ],
};

// Vocabulaire de base : [mot, translittération, français]
export const VOCAB = {
  en: [['book', '', 'livre'], ['water', '', 'eau'], ['bread', '', 'pain'], ['house', '', 'maison'], ['family', '', 'famille'], ['friend', '', 'ami(e)'], ['work', '', 'travail'], ['school', '', 'école'], ['thank you', '', 'merci'], ['yes', '', 'oui'], ['no', '', 'non'], ['today', '', 'aujourd\'hui'], ['tomorrow', '', 'demain'], ['mother', '', 'mère'], ['father', '', 'père'], ['coffee', '', 'café'], ['money', '', 'argent'], ['customer', '', 'client'], ['price', '', 'prix'], ['meeting', '', 'réunion']],
  ar: [['كِتَابٌ', 'kitābun', 'livre'], ['مَاءٌ', 'māʾun', 'eau'], ['خُبْزٌ', 'khubzun', 'pain'], ['بَيْتٌ', 'baytun', 'maison'], ['عَائِلَةٌ', 'ʿāʾilatun', 'famille'], ['صَدِيقٌ', 'ṣadīqun', 'ami'], ['عَمَلٌ', 'ʿamalun', 'travail'], ['مَدْرَسَةٌ', 'madrasatun', 'école'], ['شُكْرًا', 'shukran', 'merci'], ['نَعَمْ', 'naʿam', 'oui'], ['لَا', 'lā', 'non'], ['اَلْيَوْمَ', 'al-yawma', 'aujourd\'hui'], ['غَدًا', 'ghadan', 'demain'], ['أُمٌّ', 'ummun', 'mère'], ['أَبٌ', 'abun', 'père'], ['قَهْوَةٌ', 'qahwatun', 'café'], ['مَالٌ', 'mālun', 'argent'], ['سُوقٌ', 'sūqun', 'marché'], ['قَلَمٌ', 'qalamun', 'stylo'], ['بَابٌ', 'bābun', 'porte']],
  wo: [['téere', '', 'livre'], ['ndox', '', 'eau'], ['mburu', '', 'pain'], ['kër', '', 'maison'], ['njaboot', '', 'famille'], ['xarit', '', 'ami(e)'], ['liggéey', '', 'travail'], ['lekkool', '', 'école'], ['jërëjëf', '', 'merci'], ['waaw', '', 'oui'], ['déedéet', '', 'non'], ['tey', '', 'aujourd\'hui'], ['suba', '', 'demain'], ['yaay', '', 'mère'], ['baay', '', 'père'], ['kafe', '', 'café'], ['xaalis', '', 'argent'], ['marse', '', 'marché'], ['ceeb', '', 'riz'], ['jën', '', 'poisson']],
  es: [['libro', '', 'livre'], ['agua', '', 'eau'], ['pan', '', 'pain'], ['casa', '', 'maison'], ['familia', '', 'famille'], ['amigo / amiga', '', 'ami / amie'], ['trabajo', '', 'travail'], ['escuela', '', 'école'], ['gracias', '', 'merci'], ['sí', '', 'oui'], ['no', '', 'non'], ['hoy', '', 'aujourd\'hui'], ['mañana', '', 'demain'], ['madre', '', 'mère'], ['padre', '', 'père'], ['café', '', 'café'], ['dinero', '', 'argent'], ['cliente', '', 'client'], ['precio', '', 'prix'], ['reunión', '', 'réunion']],
};
