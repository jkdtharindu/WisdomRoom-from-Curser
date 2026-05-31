require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./database');

function seedIfEmpty() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount > 0) {
    console.log('Database already seeded, skipping.');
    return;
  }

  console.log('Seeding WisdomRoot database...');

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@wisdomroot.app';
  const adminPassword = process.env.ADMIN_PASSWORD || 'WisdomRoot@123';
  const adminName = process.env.ADMIN_NAME || 'WisdomRoot Admin';
  const hash = bcrypt.hashSync(adminPassword, 10);

  db.prepare(
    `INSERT INTO users (email, password_hash, name, role, locale, onboarding_complete)
     VALUES (?, ?, ?, 'admin', 'en', 1)`
  ).run(adminEmail, hash, adminName);

  const rituals = [
    {
      slug: 'morning-meditation',
      icon: 'lotus',
      origin: 'Buddhist',
      sort_order: 1,
      translations: {
        en: { title: 'Morning Meditation', description: 'Begin the day with mindful breath and stillness.', instructions: 'Sit quietly for 10 minutes. Focus on your breath. Observe thoughts without judgment.' },
        si: { title: 'උදෑසන� භාවනා', description: 'දවස සිහිකල්පනාව සහ නිශ්ශබ්දතාවයෙන් ආරම්භ කරන්න.', instructions: 'විනාඩි 10ක් නිහඬව වාඩි වන්න. ඔබේ හුස්ම මත අවධානය යොමු කරන්න.' },
        hi: { title: 'प्रातः ध्यान', description: 'दिन की शुरुआत सचेत श्वास और शांति से करें।', instructions: '10 मिनट शांत बैठें। अपनी साँस पर ध्यान दें। विचारों को बिना निर्णय के देखें।' }
      }
    },
    {
      slug: 'evening-review',
      icon: 'moon',
      origin: 'Stoic',
      sort_order: 2,
      translations: {
        en: { title: 'Evening Review', description: 'Reflect on the day with gratitude and honest assessment.', instructions: 'List three things you are grateful for. Note one lesson learned today.' },
        si: { title: 'සවසේ සමාලෝචනය', description: 'කෘතඥතාව සහ අවංක තක්සේරුවකින් දවස පිළිබඳව සිතන්න.', instructions: 'ඔබ කෘතඥ වන දේවල් තුනක් ලියන්න. අද ඉගෙන ගත් පාඩමක් සටහන් කරන්න.' },
        hi: { title: 'संध्या समीक्षा', description: 'कृतज्ञता और ईमानदार मूल्यांकन के साथ दिन पर विचार करें।', instructions: 'तीन चीज़ें लिखें जिनके लिए आप आभारी हैं। आज सीखा एक पाठ नोट करें।' }
      }
    },
    {
      slug: 'shinrin-yoku',
      icon: 'tree',
      origin: 'Japanese',
      sort_order: 3,
      translations: {
        en: { title: 'Shinrin-Yoku', description: 'Forest bathing — immerse in nature to restore balance.', instructions: 'Spend 20 minutes among trees. Walk slowly, breathe deeply, engage all senses.' },
        si: { title: 'Shinrin-Yoku', description: 'වනාන්තර න bathrooms — සමතුලිතතාව восстановить කිරීමට ස්වභාවයේ ගිලෙන්න.', instructions: 'ගස් අතර විනාඩි 20ක් ගත කරන්න. සෙමින් ඇවිද, ගැඹුරින් හුස්ම ගන්න.' },
        hi: { title: 'Shinrin-Yoku', description: 'वन स्नान — संतुलन बहाल करने के लिए प्रकृति में डूब जाएँ।', instructions: 'पेड़ों के बीच 20 मिनट बिताएँ। धीरे चलें, गहरी साँस लें।' }
      }
    },
    {
      slug: 'ubuntu-kindness',
      icon: 'heart',
      origin: 'African',
      sort_order: 4,
      translations: {
        en: { title: 'Ubuntu Kindness', description: 'I am because we are — practice one act of community kindness.', instructions: 'Perform one kind act for someone in your community today without expectation.' },
        si: { title: 'Ubuntu කරුණාව', description: 'අපි නිසා මම — ප්‍රජාව සඳහා කරුණාවක ක්‍රියාවක් අනුශීලනය කරන්න.', instructions: 'අද බලාපොරොත්තුවකින් තොරව ඔබේ ප්‍රජාවේ කෙනෙකුට කරුණාවක ක්‍රියාවක් කරන්න.' },
        hi: { title: 'Ubuntu दया', description: 'हम हैं इसलिए मैं हूँ — समुदाय के लिए एक दयालु कार्य करें।', instructions: 'आज बिना अपेक्षा के अपने समुदाय में किसी के लिए एक दयालु कार्य करें।' }
      }
    },
    {
      slug: 'ayurveda-routine',
      icon: 'sun',
      origin: 'Ayurvedic',
      sort_order: 5,
      translations: {
        en: { title: 'Ayurveda Routine', description: 'Align daily habits with your dosha constitution.', instructions: 'Wake before sunrise. Drink warm water. Practice oil pulling or gentle yoga.' },
        si: { title: 'ආයුර්වේද දිනචරියාව', description: 'ඔබේ දෝෂ සංවිධානය සමඟ දෛනික පුරුදු සම්පිරිමින්.', instructions: 'හිරු උදාවට පෙර අවදි වන්න. උණු වතුර බොන්න. තෙල් pulling හෝ මෘදු යෝගා අනුශීලනය කරන්න.' },
        hi: { title: 'आयुर्वेद दिनचर्या', description: 'अपनी दोष प्रकृति के साथ दैनिक आदतें संरेखित करें।', instructions: 'सूर्योदय से पहले जागें। गर्म पानी पिएँ। तेल कुल्ला या हल्का योग करें।' }
      }
    },
    {
      slug: 'feng-shui',
      icon: 'balance',
      origin: 'Chinese',
      sort_order: 6,
      translations: {
        en: { title: 'Feng Shui', description: 'Harmonize your living space to invite positive energy flow.', instructions: 'Declutter one area. Open windows for fresh air. Place a plant in the east corner.' },
        si: { title: 'Feng Shui', description: 'ධනාත්මක ශක්ති ප්‍රවාහයට ආරාධනා කිරීමට ඔබේ ජීවන අවකාශය සම්පිරිමින්.', instructions: 'එක් ප්‍රදේශයක් පිරිසිදු කරන්න. නැවුම් වාතය සඳහා කවුළු විවෘත කරන්න.' },
        hi: { title: 'Feng Shui', description: 'सकारात्मक ऊर्जा प्रवाह के लिए अपने रहने की जगह को सामंजस्य में लाएँ।', instructions: 'एक क्षेत्र साफ करें। ताजी हवा के लिए खिड़कियाँ खोलें। पूर्व कोने में पौधा रखें।' }
      }
    },
    {
      slug: 'compassion-journaling',
      icon: 'pen',
      origin: 'Tibetan',
      sort_order: 7,
      translations: {
        en: { title: 'Compassion Journaling', description: 'Cultivate loving-kindness through written reflection.', instructions: 'Write a compassionate letter to yourself or someone you find difficult.' },
        si: { title: 'කරුණාවක ලිවීම', description: 'ලිඛිත පිළිබිඹුව හරහා ප්‍රේම කරුණාව වගා කරන්න.', instructions: 'ඔබටම හෝ ඔබට අපහසු කෙනෙකුට කරුණාවක ලිපියක් ලියන්න.' },
        hi: { title: 'करुणा जर्नलिंग', description: 'लिखित चिंतन के माध्यम से मैत्री भाव विकसित करें।', instructions: 'अपने लिए या किसी कठिन व्यक्ति के लिए करुणामय पत्र लिखें।' }
      }
    }
  ];

  const insertRitual = db.prepare(
    `INSERT INTO rituals (slug, icon, origin, sort_order) VALUES (?, ?, ?, ?)`
  );
  const insertRitualTrans = db.prepare(
    `INSERT INTO ritual_translations (ritual_id, locale, title, description, instructions)
     VALUES (?, ?, ?, ?, ?)`
  );

  for (const r of rituals) {
    const result = insertRitual.run(r.slug, r.icon, r.origin, r.sort_order);
    for (const [locale, t] of Object.entries(r.translations)) {
      insertRitualTrans.run(result.lastInsertRowid, locale, t.title, t.description, t.instructions);
    }
  }

  const meals = [
    {
      slug: 'rice-curry-sri-lankan', category: 'Sri Lankan',
      ingredients: [{ name: 'Basmati rice', qty: 200, unit: 'g' }, { name: 'Coconut milk', qty: 150, unit: 'ml' }, { name: 'Curry leaves', qty: 10, unit: 'g' }, { name: 'Mixed vegetables', qty: 250, unit: 'g' }, { name: 'Turmeric', qty: 5, unit: 'g' }],
      calories: 520, protein: 12, carbs: 78, fats: 18,
      dosha_vata: 'balancing', dosha_pitta: 'neutral', dosha_kapha: 'increasing',
      allergens: [], diet_tags: ['vegetarian', 'vegan-option'],
      translations: {
        en: { name: 'Sri Lankan Rice & Curry', description: 'Traditional rice with coconut-based vegetable curry.', instructions: 'Cook rice. Sauté vegetables with curry leaves, turmeric, and coconut milk.' },
        si: { name: 'ශ්‍රී ලංකික බත් සහ කරි', description: 'පොල් කිරි පදනම් කරගත් එළවළු කරිය සමඟ සාම්ප්‍රදායික බත්.', instructions: 'බත් පිසන්න. කරි පatta, kurundu සහ pol kiri සමඟ elavalu saute කරන්න.' },
        hi: { name: 'श्रीलंकाई चावल और करी', description: 'नारियल आधारित सब्जी करी के साथ पारंपरिक चावल।', instructions: 'चावल पकाएँ। करी पत्ते, हल्दी और नारियल दूध के साथ सब्ज़ियाँ भूनें।' }
      }
    },
    {
      slug: 'hoppers-sri-lankan', category: 'Sri Lankan',
      ingredients: [{ name: 'Rice flour', qty: 200, unit: 'g' }, { name: 'Coconut milk', qty: 100, unit: 'ml' }, { name: 'Yeast', qty: 3, unit: 'g' }, { name: 'Sugar', qty: 10, unit: 'g' }],
      calories: 380, protein: 8, carbs: 65, fats: 10,
      dosha_vata: 'increasing', dosha_pitta: 'neutral', dosha_kapha: 'increasing',
      allergens: ['gluten'], diet_tags: ['vegetarian'],
      translations: {
        en: { name: 'Sri Lankan Hoppers', description: 'Crispy bowl-shaped fermented rice pancakes.', instructions: 'Ferment batter overnight. Cook in hopper pan with coconut milk swirl.' },
        si: { name: 'ආප්ප', description: 'කරක්කස වට්ටරයක් වන අනුධානිත අරisi පැන්කේක්.', instructions: 'රාත්‍රිය පුරා batter අනුධානය කරන්න. pol kiri swirl සමඟ hopper pan එකේ පිසන්න.' },
        hi: { name: 'श्रीलंकाई हॉपर्स', description: 'कुरकुरे कटोरे के आकार के किण्वित चावल के पैनकेक।', instructions: 'रात भर बैटर को ferment करें। नारियल दूध के swirl के साथ hopper pan में पकाएँ।' }
      }
    },
    {
      slug: 'dhal-sri-lankan', category: 'Sri Lankan',
      ingredients: [{ name: 'Red lentils', qty: 150, unit: 'g' }, { name: 'Coconut milk', qty: 100, unit: 'ml' }, { name: 'Onion', qty: 50, unit: 'g' }, { name: 'Garlic', qty: 10, unit: 'g' }, { name: 'Curry powder', qty: 8, unit: 'g' }],
      calories: 340, protein: 18, carbs: 42, fats: 12,
      dosha_vata: 'balancing', dosha_pitta: 'balancing', dosha_kapha: 'neutral',
      allergens: [], diet_tags: ['vegetarian', 'vegan', 'high-protein'],
      translations: {
        en: { name: 'Sri Lankan Dhal Curry', description: 'Creamy red lentil curry with coconut and spices.', instructions: 'Boil lentils. Temper with onion, garlic, and curry powder in coconut oil.' },
        si: { name: 'පරිප්පු', description: 'පොල් සහ කුළුබඩු සමඟ ක්‍රීමි රතු පරිප්පු කරි.', instructions: 'පarippu boiled කරන්න. pol tel සමඟ lunu, sudu lunu, kudu miris temper කරන්න.' },
        hi: { name: 'श्रीलंकाई दाल करी', description: 'नारियल और मसालों के साथ क्रीमी लाल दाल करी।', instructions: 'दाल उबालें। नारियल तेल में प्याज, लहसुन और करी पाउडर से तड़का लगाएँ।' }
      }
    },
    {
      slug: 'dal-tadka-indian', category: 'Indian',
      ingredients: [{ name: 'Yellow lentils', qty: 150, unit: 'g' }, { name: 'Tomato', qty: 80, unit: 'g' }, { name: 'Ghee', qty: 15, unit: 'ml' }, { name: 'Cumin seeds', qty: 5, unit: 'g' }, { name: 'Ginger', qty: 10, unit: 'g' }],
      calories: 310, protein: 16, carbs: 38, fats: 11,
      dosha_vata: 'balancing', dosha_pitta: 'increasing', dosha_kapha: 'neutral',
      allergens: ['dairy'], diet_tags: ['vegetarian'],
      translations: {
        en: { name: 'Dal Tadka', description: 'Tempered yellow lentil dal with aromatic spices.', instructions: 'Pressure cook dal. Add tadka of cumin, garlic, and dried red chili in ghee.' },
        si: { name: 'Dal Tadka', description: 'සුවඳවත් කුළුබඩු සමඟ tempered කහ පarippu dal.', instructions: 'Dal pressure cook කරන්න. ghee එකේ jeera, sudu lunu, kudu miris tadka එකතු කරන්න.' },
        hi: { name: 'दाल तड़का', description: 'सुगंधित मसालों के साथ तड़का वाली पीली दाल।', instructions: 'दाल को प्रेशर कook करें। घी में जीरा, लहसुन और सूखी लाल मिर्च का तड़का डालें।' }
      }
    },
    {
      slug: 'idli-sambar-indian', category: 'Indian',
      ingredients: [{ name: 'Idli batter', qty: 200, unit: 'g' }, { name: 'Toor dal', qty: 80, unit: 'g' }, { name: 'Tamarind', qty: 15, unit: 'g' }, { name: 'Drumstick', qty: 50, unit: 'g' }, { name: 'Sambar powder', qty: 10, unit: 'g' }],
      calories: 290, protein: 10, carbs: 52, fats: 4,
      dosha_vata: 'balancing', dosha_pitta: 'neutral', dosha_kapha: 'increasing',
      allergens: [], diet_tags: ['vegetarian', 'vegan'],
      translations: {
        en: { name: 'Idli Sambar', description: 'Steamed rice-lentil cakes with tangy lentil stew.', instructions: 'Steam idli batter. Prepare sambar with toor dal, tamarind, and vegetables.' },
        si: { name: 'Idli Sambar', description: 'අම්ල පarippu stew සමඟ steam කරන ලද arisi-lentil cakes.', instructions: 'Idli batter steam කරන්න. toor dal, sinhala, elavalu samඟ sambar සාදන්න.' },
        hi: { name: 'इडली सांभर', description: 'खट्टी दाल स्टू के साथ स्टीम किए गए चावल-दाल के केक।', instructions: 'इडली बैटर को स्टीम करें। अरहर दाल, इमली और सब्ज़ियों से सांभर बनाएँ।' }
      }
    },
    {
      slug: 'miso-soup-japanese', category: 'Japanese',
      ingredients: [{ name: 'Miso paste', qty: 30, unit: 'g' }, { name: 'Tofu', qty: 100, unit: 'g' }, { name: 'Wakame seaweed', qty: 10, unit: 'g' }, { name: 'Green onion', qty: 15, unit: 'g' }, { name: 'Dashi stock', qty: 300, unit: 'ml' }],
      calories: 120, protein: 10, carbs: 8, fats: 5,
      dosha_vata: 'balancing', dosha_pitta: 'neutral', dosha_kapha: 'balancing',
      allergens: ['soy'], diet_tags: ['vegetarian', 'vegan', 'low-calorie'],
      translations: {
        en: { name: 'Miso Soup', description: 'Light umami broth with tofu and seaweed.', instructions: 'Heat dashi. Dissolve miso off heat. Add tofu and wakame. Garnish with green onion.' },
        si: { name: 'Miso Soup', description: 'Tofu සහ seaweed සමඟ light umami broth.', instructions: 'Dashi heat කරන්න. miso off heat dissolve කරන්න. tofu, wakame එකතු කරන්න.' },
        hi: { name: 'मिसो सूप', description: 'टोफू और समुद्री शैवाल के साथ हल्का उमामी शोरबा।', instructions: 'दाशी गर्म करें। गर्मी बंद कर miso घोलें। टोफू और वकामे डालें।' }
      }
    },
    {
      slug: 'mediterranean-bowl', category: 'Mediterranean',
      ingredients: [{ name: 'Quinoa', qty: 100, unit: 'g' }, { name: 'Chickpeas', qty: 80, unit: 'g' }, { name: 'Cucumber', qty: 60, unit: 'g' }, { name: 'Cherry tomatoes', qty: 80, unit: 'g' }, { name: 'Olive oil', qty: 15, unit: 'ml' }, { name: 'Feta cheese', qty: 40, unit: 'g' }],
      calories: 420, protein: 16, carbs: 48, fats: 18,
      dosha_vata: 'balancing', dosha_pitta: 'balancing', dosha_kapha: 'neutral',
      allergens: ['dairy'], diet_tags: ['vegetarian', 'high-fiber'],
      translations: {
        en: { name: 'Mediterranean Bowl', description: 'Quinoa bowl with chickpeas, fresh vegetables, and olive oil.', instructions: 'Cook quinoa. Combine with chickpeas, diced vegetables, feta, and lemon dressing.' },
        si: { name: 'Mediterranean Bowl', description: 'Chickpeas, fresh elavalu, olive oil සමඟ quinoa bowl.', instructions: 'Quinoa cook කරන්න. chickpeas, elavalu, feta, lemon dressing සමඟ එකතු කරන්න.' },
        hi: { name: 'भूमध्यसागरीय बाउल', description: 'चना, ताजी सब्जियों और जैतून के तेल के साथ कinoa बाउल।', instructions: 'कinoa पकाएँ। चना, कटी सब्जियाँ, फेटा और नींबू ड्रेसिंग मिलाएँ।' }
      }
    },
    {
      slug: 'grilled-chicken-western', category: 'Western',
      ingredients: [{ name: 'Chicken breast', qty: 180, unit: 'g' }, { name: 'Sweet potato', qty: 150, unit: 'g' }, { name: 'Broccoli', qty: 100, unit: 'g' }, { name: 'Olive oil', qty: 10, unit: 'ml' }, { name: 'Herbs', qty: 5, unit: 'g' }],
      calories: 450, protein: 42, carbs: 35, fats: 14,
      dosha_vata: 'neutral', dosha_pitta: 'increasing', dosha_kapha: 'balancing',
      allergens: [], diet_tags: ['high-protein', 'omnivore', 'gluten-free'],
      translations: {
        en: { name: 'Grilled Chicken & Veg', description: 'Lean grilled chicken with roasted sweet potato and broccoli.', instructions: 'Season and grill chicken. Roast sweet potato and steam broccoli.' },
        si: { name: 'Grilled Chicken & Veg', description: 'Roasted sweet potato, broccoli සමඟ lean grilled chicken.', instructions: 'Chicken season කර grill කරන්න. sweet potato roast, broccoli steam කරන්න.' },
        hi: { name: 'ग्रिल्ड चिकन और सब्जी', description: 'भुनी शकरकंद और ब्रोकली के साथ दुबला ग्रिल्ड चिकन।', instructions: 'चिकन को मसाला लगाकर ग्रिल करें। शकरकंद भूनें और ब्रोकली स्टीम करें।' }
      }
    },
    {
      slug: 'oatmeal-western', category: 'Western',
      ingredients: [{ name: 'Rolled oats', qty: 80, unit: 'g' }, { name: 'Almond milk', qty: 200, unit: 'ml' }, { name: 'Banana', qty: 100, unit: 'g' }, { name: 'Honey', qty: 15, unit: 'g' }, { name: 'Walnuts', qty: 20, unit: 'g' }],
      calories: 380, protein: 10, carbs: 58, fats: 12,
      dosha_vata: 'balancing', dosha_pitta: 'neutral', dosha_kapha: 'increasing',
      allergens: ['nuts'], diet_tags: ['vegetarian', 'breakfast'],
      translations: {
        en: { name: 'Warm Oatmeal Bowl', description: 'Hearty oats with banana, honey, and walnuts.', instructions: 'Cook oats in almond milk. Top with sliced banana, honey, and crushed walnuts.' },
        si: { name: 'Warm Oatmeal Bowl', description: 'Kesel, honey, walnuts සමඟ hearty oats.', instructions: 'Almond milk එකේ oats cook කරන්න. kesel, honey, walnuts topping කරන්න.' },
        hi: { name: 'गर्म दलिया बाउल', description: 'केले, शहद और अखरोट के साथ hearty oats।', instructions: 'बादाम दूध में oats पकाएँ। कटा केला, शहद और कुचले अखरोट डालें।' }
      }
    }
  ];

  const insertMeal = db.prepare(
    `INSERT INTO meals (slug, category, ingredients, calories, protein, carbs, fats,
      dosha_vata, dosha_pitta, dosha_kapha, allergens, diet_tags)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertMealTrans = db.prepare(
    `INSERT INTO meal_translations (meal_id, locale, name, description, instructions)
     VALUES (?, ?, ?, ?, ?)`
  );

  for (const m of meals) {
    const result = insertMeal.run(
      m.slug, m.category, JSON.stringify(m.ingredients),
      m.calories, m.protein, m.carbs, m.fats,
      m.dosha_vata, m.dosha_pitta, m.dosha_kapha,
      JSON.stringify(m.allergens), JSON.stringify(m.diet_tags)
    );
    for (const [locale, t] of Object.entries(m.translations)) {
      insertMealTrans.run(result.lastInsertRowid, locale, t.name, t.description, t.instructions);
    }
  }

  const uiKeys = {
    'nav.dashboard': { en: 'Dashboard', si: 'Dashboard', hi: 'डैशबोर्ड' },
    'nav.grocery': { en: 'Grocery', si: 'Grocery', hi: 'किराना' },
    'nav.journal': { en: 'Journal', si: 'Journal', hi: 'जर्नल' },
    'nav.meals': { en: 'Meals', si: 'Meals', hi: 'भोजन' },
    'nav.admin': { en: 'Admin', si: 'Admin', hi: 'व्यवस्थापक' },
    'nav.logout': { en: 'Logout', si: 'Logout', hi: 'लॉग आउट' },
    'auth.login': { en: 'Login', si: 'Login', hi: 'लॉग इन' },
    'auth.register': { en: 'Register', si: 'Register', hi: 'पंजीकरण' },
    'auth.email': { en: 'Email', si: 'Email', hi: 'ईमेल' },
    'auth.password': { en: 'Password', si: 'Password', hi: 'पासवर्ड' },
    'auth.name': { en: 'Full Name', si: 'Full Name', hi: 'पूरा नाम' },
    'dashboard.welcome': { en: 'Welcome back', si: 'Welcome back', hi: 'वापसी पर स्वागत है' },
    'dashboard.streak': { en: 'Day Streak', si: 'Day Streak', hi: 'दिन की लकीर' },
    'dashboard.rituals': { en: 'Daily Rituals', si: 'Daily Rituals', hi: 'दैनिक अनुष्ठान' },
    'dashboard.macros': { en: 'Today\'s Nutrition', si: 'Today\'s Nutrition', hi: 'आज का पोषण' },
    'grocery.title': { en: 'Grocery List', si: 'Grocery List', hi: 'किराना सूची' },
    'grocery.startShopping': { en: 'Start Shopping', si: 'Start Shopping', hi: 'खरीदारी शुरू करें' },
    'grocery.share': { en: 'Share List', si: 'Share List', hi: 'सूची साझा करें' },
    'grocery.generate': { en: 'Generate from Meal Plan', si: 'Generate from Meal Plan', hi: 'भोजन योजना से बनाएँ' },
    'onboarding.title': { en: 'Your Wellness Journey', si: 'Your Wellness Journey', hi: 'आपकी wellness यात्रा' },
    'onboarding.step1': { en: 'Health Metrics', si: 'Health Metrics', hi: 'स्वास्थ्य माप' },
    'onboarding.step2': { en: 'Diet Type', si: 'Diet Type', hi: 'आहार प्रकार' },
    'onboarding.step3': { en: 'Preferences', si: 'Preferences', hi: 'प्राथमिकताएँ' },
    'onboarding.step4': { en: 'Dosha Quiz', si: 'Dosha Quiz', hi: 'दोष प्रश्नोत्तरी' },
    'gateway.tagline': { en: 'From Daily Practice to Wisdom Achievers', si: 'From Daily Practice to Wisdom Achievers', hi: 'दैनिक अभ्यास से ज्ञान achievers तक' },
    'gateway.selectLanguage': { en: 'Choose Your Path', si: 'Choose Your Path', hi: 'अपना मार्ग चुनें' },
    'admin.users': { en: 'User Management', si: 'User Management', hi: 'उपयोगकर्ता प्रबंधन' },
    'admin.recipes': { en: 'Recipe Approval', si: 'Recipe Approval', hi: 'रेसिपी अनुमोदन' },
    'admin.translations': { en: 'Translations', si: 'Translations', hi: 'अनुवाद' },
    'common.save': { en: 'Save', si: 'Save', hi: 'सहेजें' },
    'common.cancel': { en: 'Cancel', si: 'Cancel', hi: 'रद्द करें' },
    'common.loading': { en: 'Loading...', si: 'Loading...', hi: 'लोड हो रहा है...' },
    'common.error': { en: 'Something went wrong', si: 'Something went wrong', hi: 'कुछ गलत हो गया' }
  };

  const insertUI = db.prepare(
    `INSERT INTO ui_translations (key, locale, value) VALUES (?, ?, ?)`
  );

  for (const [key, locales] of Object.entries(uiKeys)) {
    for (const [locale, value] of Object.entries(locales)) {
      insertUI.run(key, locale, value);
    }
  }

  db.prepare(
    `INSERT INTO announcements (title, content, locale, active)
     VALUES ('Welcome to WisdomRoot', 'Begin your ancient wisdom journey today.', 'en', 1)`
  ).run();

  console.log('Database seeded successfully.');
}

if (require.main === module) {
  seedIfEmpty();
}

module.exports = { seedIfEmpty };
