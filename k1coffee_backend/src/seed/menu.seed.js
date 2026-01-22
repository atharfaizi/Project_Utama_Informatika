require('dotenv').config();
const mongoose = require('mongoose');
const Menu = require('../models/Menu');

mongoose.connect(process.env.MONGO_URI);

// =========================
// 🔥 SEED MENU K1 COFFEE
// =========================
const menus = [

  // =========================
  // ☕ COFFEE
  // =========================
  {
    name: 'Americano',
    price: 18000,
    category: 'coffee',
    description: 'Espresso + air panas. Strong & clean.',
    imageUrl: '/uploads/menu/americano.jpg',
    isBestSeller: true,
    isRecommended: true
  },
  {
    name: 'Espresso',
    price: 15000,
    category: 'coffee',
    description: 'Single shot espresso yang bold.',
    imageUrl: '/uploads/menu/espresso.jpg',
  },
  {
    name: 'Cappuccino',
    price: 22000,
    category: 'coffee',
    description: 'Espresso + steamed milk + foam.',
    imageUrl: '/uploads/menu/cappucino.jpg',
    isBestSeller: true
  },
  {
    name: 'Caramel Macchiato',
    price: 28000,
    category: 'coffee',
    description: 'Sweet caramel & espresso.',
    imageUrl: '/uploads/menu/caramel_machiato.jpg',
    isBestSeller: true
  },
  {
    name: 'Cold Brew',
    price: 24000,
    category: 'coffee',
    description: 'Smooth, low acidity.',
    imageUrl: '/uploads/menu/cold_brew.jpg',
    isRecommended: true
  },
  {
    name: 'Long Black',
    price: 19000,
    category: 'coffee',
    description: 'Bold & strong coffee.',
    imageUrl: '/uploads/menu/long_black.jpg'
  },
  {
    name: 'Affogato',
    price: 28000,
    category: 'coffee',
    description: 'Espresso + vanilla ice cream.',
    imageUrl: '/uploads/menu/affogato.jpg',
    isNewItem: true,
    isBestSeller: true
  },

  // =========================
  // 🥛 MILK BASED
  // =========================
  {
    name: 'Cafe Latte',
    price: 23000,
    category: 'milkbased',
    description: 'Creamy milk & espresso.',
    imageUrl: '/uploads/menu/cafe_latte.jpg',
    isBestSeller: true
  },
  {
    name: 'Hazelnut Latte',
    price: 26000,
    category: 'milkbased',
    description: 'Hazelnut creamy & wangi.',
    imageUrl: '/uploads/menu/hazelnut_latte.jpg',
    isNewItem: true

  },
  {
    name: 'Vanilla Latte',
    price: 27000,
    category: 'milkbased',
    description: 'Sweet vanilla latte.',
    imageUrl: '/uploads/menu/vanilla-latte.jpg'
  },
  {
    name: 'Matcha Latte',
    price: 26000,
    category: 'milkbased',
    description: 'Premium matcha milk.',
    imageUrl: '/uploads/menu/matcha_latte.jpg',
    isRecommended: true
  },
  {
    name: 'Taro Latte',
    price: 26000,
    category: 'milkbased',
    description: 'Taro creamy & legit.',
    imageUrl: '/uploads/menu/taro_latte.jpg'
  },
  {
    name: 'Red Velvet',
    price: 26000,
    category: 'milkbased',
    description: 'Sweet dessert drink.',
    imageUrl: '/uploads/menu/red_velvet.jpg'
  },
  {
    name: 'Chocolate',
    price: 24000,
    category: 'milkbased',
    description: 'Rich chocolate milk.',
    imageUrl: '/uploads/menu/chocolate.jpg'
  },

  // =========================
  // 🍹 MOCKTAIL
  // =========================
  {
    name: 'Mango Breeze',
    price: 24000,
    category: 'mocktail',
    description: 'Mango fresh & cold.',
    imageUrl: '/uploads/menu/mango_breeze.jpg',
    isNewItem: true

  },
  {
    name: 'Orange Sunrise',
    price: 24000,
    category: 'mocktail',
    description: 'Orange fresh mocktail.',
    imageUrl: '/uploads/menu/orange_sunrise.jpg'
  },
  {
    name: 'Lemonade Sparkling',
    price: 24000,
    category: 'mocktail',
    description: 'Sparkling lemonade.',
    imageUrl: '/uploads/menu/lemonade_sparkling.jpg',
    isBestSeller: true
  },
  {
    name: 'Lychee Sparkling',
    price: 24000,
    category: 'mocktail',
    description: 'Lychee + soda.',
    imageUrl: '/uploads/menu/lyche_spark.jpg'
  },

  // =========================
  // 🍵 TEA
  // =========================
  {
    name: 'Chamomile Tea',
    price: 18000,
    category: 'tea',
    description: 'Herbal calming tea.',
    imageUrl: '/uploads/menu/chamomile_tea.jpg'
  },
  {
    name: 'Earl Grey Tea',
    price: 18000,
    category: 'tea',
    description: 'Classic citrus tea.',
    imageUrl: '/uploads/menu/early_grey_tea.jpg'
  },
  {
    name: 'Lemon Tea',
    price: 20000,
    category: 'tea',
    description: 'Fresh lemon tea.',
    imageUrl: '/uploads/menu/lemon_tea.jpg'
  },
  {
    name: 'Peach Tea',
    price: 21000,
    category: 'tea',
    description: 'Sweet peach tea.',
    imageUrl: '/uploads/menu/peach_tea.jpg'
  },
  {
    name: 'Lychee Tea',
    price: 20000,
    category: 'tea',
    description: 'Lychee tea fresh.',
    imageUrl: '/uploads/menu/lyche_tea.jpg',
    isBestSeller: true
  },

  // =========================
  // 🥐 SNACK
  // =========================
  {
    name: 'Croissant',
    price: 15000,
    category: 'snack',
    description: 'Buttery & flaky.',
    imageUrl: '/uploads/menu/croissant.jpg',
    isBestSeller: true
  },
  {
    name: 'Churros',
    price: 17000,
    category: 'snack',
    description: 'Cinnamon sugar churros.',
    imageUrl: '/uploads/menu/churos.jpg'
  },
  {
    name: 'Roti Bakar',
    price: 18000,
    category: 'snack',
    description: 'Toasted bread hangat.',
    imageUrl: '/uploads/menu/roti_bakar.jpg'
  },
  {
    name: 'Crispy Baked Chicken',
    price: 32000,
    category: 'snack',
    description: 'Crispy & juicy.',
    imageUrl: '/uploads/menu/Crispy_Baked_Chicken.jpg',
    isNewItem: true

  }
];

// =========================
// 🚀 EXECUTE SEED
// =========================
(async () => {
  try {
    await Menu.deleteMany();
    await Menu.insertMany(menus);
    console.log(`✅ ${menus.length} menu berhasil di-seed`);
    process.exit();
  } catch (err) {
    console.error('❌ Seed gagal:', err);
    process.exit(1);
  }
})();
