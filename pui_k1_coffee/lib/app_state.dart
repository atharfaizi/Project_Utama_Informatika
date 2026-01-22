import 'package:flutter/material.dart';
import 'services/api_service.dart';
import 'models/menu_item.dart';
import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

class PendingOrder {
  final String id;
  final String customerName;
  final String paymentMethod; // qris / cash / transfer
  final int total;
  final String redirectUrl; // dari midtrans snap (kalau ada)
  final Map<String, dynamic> raw; // snapshot order dari backend (items/options dll)

  PendingOrder({
    required this.id,
    required this.customerName,
    required this.paymentMethod,
    required this.total,
    required this.redirectUrl,
    required this.raw,
  });
    Map<String, dynamic> toJson() => {
        "id": id,
        "customerName": customerName,
        "paymentMethod": paymentMethod,
        "total": total,
        "redirectUrl": redirectUrl,
        "raw": raw,
      };

  factory PendingOrder.fromJson(Map<String, dynamic> j) => PendingOrder(
        id: (j["id"] ?? "").toString(),
        customerName: (j["customerName"] ?? "").toString(),
        paymentMethod: (j["paymentMethod"] ?? "").toString(),
        total: (j["total"] is int) ? j["total"] as int : int.tryParse("${j["total"]}") ?? 0,
        redirectUrl: (j["redirectUrl"] ?? "").toString(),
        raw: (j["raw"] is Map<String, dynamic>)
            ? (j["raw"] as Map<String, dynamic>)
            : <String, dynamic>{},
      );

}

/// ================================
/// GLOBAL APP STATE (NO PROVIDER)
/// ================================
/// Akses dari mana saja:
/// - AppState.I (singleton)
/// - AppState.I.cart, AppState.I.searchQuery, AppState.I.orders, dll.
/// - notifyListeners() akan update UI via AnimatedBuilder di main.dart
class AppState extends ChangeNotifier {
  AppState._internal();
  static final AppState I = AppState._internal();
  // =========================
  // LAST ORDER ID (TRACK TAB)
  // =========================
  String? _lastOrderId;
String? get lastOrderId => _lastOrderId;

void setLastOrderId(String id) {
  _lastOrderId = id.trim().isEmpty ? null : id.trim();
  notifyListeners();
}

  // ================================
  // THEME
  // ================================
  ThemeMode _themeMode = ThemeMode.system;
  ThemeMode get themeMode => _themeMode;

  void setThemeMode(ThemeMode mode) {
    _themeMode = mode;
    notifyListeners();
  }

  // ================================
  // AUTH / ROLE
  // ================================
  UserSession? _session;
  UserSession? get session => _session;

  bool get isLoggedIn => _session != null;
  bool get isAdmin => _session?.role == UserRole.admin;
  bool get isCustomer => _session?.role == UserRole.customer;
  Future<bool> loginAdminFromApi({
  required String email,
  required String password,
}) async {
  try {
    final res = await ApiService.loginAdmin(email, password);

    _session = UserSession(
      id: (res['_id'] ?? res['id'] ?? '').toString(),
      role: UserRole.admin,
      token: (res['token'] ?? res['accessToken'] ?? '').toString(),
      displayName: (res['name'] ?? res['displayName'] ?? 'Admin').toString(),
    );

    notifyListeners();
    return true;
  } catch (e) {
    return false;
  }
}


// ================================
// MENU (FROM API)
// ================================
List<MenuItem> _menus = [];
List<MenuItem> get menus => List.unmodifiable(_menus);

bool _menuLoading = false;
bool get menuLoading => _menuLoading;

Future<void> loadMenus() async {
  _menuLoading = true;
  notifyListeners();

  try {
    final raw = await ApiService.fetchMenuRaw();
    _menus = raw.map((e) => MenuItem.fromJson(e)).toList();
  } catch (e) {
    _menus = [];
  } finally {
    _menuLoading = false;
    notifyListeners();
  }
}

  /// Login kasir/admin statik sesuai request kamu:
  /// username: admin
  /// password: admin123
  bool loginAsAdmin({required String username, required String password}) {
  if (username == 'admin' && password == 'admin123') {
    _session = UserSession(
      id: 'local-admin',
      role: UserRole.admin,
      token: '',
      displayName: 'Kasir',
    );
    notifyListeners();
    return true;
  }
  return false;
}


  void logout() {
    _session = null;
    clearCart();
    _searchQuery = '';
    notifyListeners();
  }

  // ================================
  // SEARCH (GLOBAL)
  // ================================
  String _searchQuery = '';
  String get searchQuery => _searchQuery;

  void setSearchQuery(String value) {
    _searchQuery = value.trim();
    notifyListeners();
  }

  void clearSearch() {
    _searchQuery = '';
    notifyListeners();
  }
  
  // ================================
  // PROMO BANNERS / ADS (REKOMENDASI IKLAN)
  // ================================
  final List<PromoBanner> _banners = [
    const PromoBanner(
      title: 'Buy 1 Get 1 Latte',
      subtitle: 'Spesial jam 10:00 - 12:00',
      emoji: '🔥',
    ),
    const PromoBanner(
      title: 'Diskon 20% Coffee Series',
      subtitle: 'Pakai kode: K1COFFEE',
      emoji: '☕',
    ),
    const PromoBanner(
      title: 'Latte Art Challenge',
      subtitle: 'Upload hasil latte art, dapat skor!',
      emoji: '🏆',
    ),
  ];

  List<PromoBanner> get banners => List.unmodifiable(_banners);

  int _bannerIndex = 0;
  int get bannerIndex => _bannerIndex;
  PromoBanner get currentBanner => _banners[_bannerIndex];

  /// Dipanggil tiap beberapa detik dari Home UI
  void nextBanner() {
    _bannerIndex = (_bannerIndex + 1) % _banners.length;
    notifyListeners();
  }

  // ================================
  // CART
  // ================================
  final List<CartItem> _cart = [];
  List<CartItem> get cart => List.unmodifiable(_cart);

  int get cartCount => _cart.fold<int>(0, (sum, it) => sum + it.qty);

  int get cartTotal => _cart.fold<int>(
        0,
        (sum, it) => sum + (it.unitPrice * it.qty),
      );

  void addToCart({
    required String menuId,
    required String name,
    required int unitPrice,
    required String imageAsset,
    String imageUrl = '',
    int qty = 1,
    String note = '',
    Map<String, dynamic>? options,
  }) {
    final idx = _cart.indexWhere((c) =>
        c.name == name &&
        c.unitPrice == unitPrice &&
        c.imageAsset == imageAsset &&
        c.imageUrl == imageUrl &&

        _mapEquals(c.options, options ?? {}));

    if (idx >= 0) {
      _cart[idx] = _cart[idx].copyWith(qty: _cart[idx].qty + qty);
    } else {
      _cart.add(CartItem(
        menuId: menuId,
        name: name,
        unitPrice: unitPrice,
        imageAsset: imageAsset,
        imageUrl: imageUrl,
        qty: qty,
        note: note,
        options: options ?? const {},
      ));
    }
    notifyListeners();
  }

  void updateQty(int index, int qty) {
    if (index < 0 || index >= _cart.length) return;
    if (qty <= 0) {
      _cart.removeAt(index);
    } else {
      _cart[index] = _cart[index].copyWith(qty: qty);
    }
    notifyListeners();
  }

  void removeFromCart(int index) {
    if (index < 0 || index >= _cart.length) return;
    _cart.removeAt(index);
    notifyListeners();
  }

  void clearCart() {
    _cart.clear();
    notifyListeners();
  }

    // =====================
  // PENDING ORDERS (belum dibayar / belum dikonfirmasi)
  // =====================
  final List<PendingOrder> _pendingOrders = [];
    static const _kPendingPrefsKey = "k1_pending_orders_v1";

  Future<void> _savePendingToPrefs() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final list = _pendingOrders.map((e) => e.toJson()).toList();
      await prefs.setString(_kPendingPrefsKey, jsonEncode(list));
    } catch (_) {}
  }

  Future<void> loadPendingFromPrefs() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_kPendingPrefsKey);
      if (raw == null || raw.trim().isEmpty) return;

      final decoded = jsonDecode(raw);
      if (decoded is! List) return;

      _pendingOrders
        ..clear()
        ..addAll(decoded
            .whereType<Map>()
            .map((m) => PendingOrder.fromJson(Map<String, dynamic>.from(m)))
            .toList());
      notifyListeners();
    } catch (_) {}
  }

  List<PendingOrder> get pendingOrders => List.unmodifiable(_pendingOrders);

    void addPendingOrder(PendingOrder o) {
    _pendingOrders.removeWhere((x) => x.id == o.id);
    _pendingOrders.insert(0, o);
    notifyListeners();
    _savePendingToPrefs();
  }

  void removePendingOrder(String id) {
    _pendingOrders.removeWhere((x) => x.id == id);
    notifyListeners();
    _savePendingToPrefs();
  }


  PendingOrder? getPendingOrder(String id) {
    for (final x in _pendingOrders) {
      if (x.id == id) return x;
    }
    return null;
  }

  // ================================
  // ORDER + TRACK ORDER
  // ================================
  final List<Order> _orders = [];
  List<Order> get orders => List.unmodifiable(_orders);
  // ✅ Simpan orderId terakhir dari backend (untuk tab Track Order)
  
  /// Buat order dari cart (dipanggil dari Payment Screen)
  /// Return orderId untuk Track Order
  String placeOrder({
    required String customerName,
    String paymentMethod = 'Cash',
  }) {
    final id = _newOrderId();
    final items = _cart
        .map((c) => OrderItem(
              name: c.name,
              qty: c.qty,
              price: c.unitPrice,
            ))
        .toList();

    final total = cartTotal;

    final order = Order(
      id: id,
      customerName: customerName,
      paymentMethod: paymentMethod,
      items: items,
      total: total,
      status: OrderStatus.received,
      createdAt: DateTime.now(),
      timeline: [
        OrderTimeline(status: OrderStatus.received, at: DateTime.now()),
      ],
    );

    _orders.insert(0, order);
    clearCart(); // setelah checkout
    notifyListeners();
    return id;
  }

  Order? getOrderById(String id) {
    try {
      return _orders.firstWhere((o) => o.id == id);
    } catch (_) {
      return null;
    }
  }
  // ================================
// ADMIN SESSION (Kasir)
// ================================
String? adminToken;
String? adminEmail;

bool get isAdminLoggedIn => (adminToken != null && adminToken!.trim().isNotEmpty);

void setAdminSession({required String token, required String email}) {
  adminToken = token;
  adminEmail = email;
  notifyListeners();
}

void logoutAdmin() {
  adminToken = null;
  adminEmail = null;
  notifyListeners();
}

  /// Update status order (dipakai admin)
  void advanceOrderStatus(String id, OrderStatus next) {
    final idx = _orders.indexWhere((o) => o.id == id);
    if (idx < 0) return;

    final current = _orders[idx];
    final updated = current.copyWith(
      status: next,
      timeline: [
        ...current.timeline,
        OrderTimeline(status: next, at: DateTime.now()),
      ],
    );
    _orders[idx] = updated;
    notifyListeners();
  }

  // ================================
  // LATTE ART CHALLENGE
  // ================================
  final List<LatteResult> _latteHistory = [];
  List<LatteResult> get latteHistory => List.unmodifiable(_latteHistory);

  LatteResult? get lastLatte => _latteHistory.isEmpty ? null : _latteHistory.first;

  /// Dipanggil setelah dapat AI result (score+confidence)
  void saveLatteResult({
    required String imagePathOrUrl,
    required double score,
    required double confidence,
  }) {
    _latteHistory.insert(
      0,
      LatteResult(
        imagePathOrUrl: imagePathOrUrl,
        score: score,
        confidence: confidence,
        createdAt: DateTime.now(),
      ),
    );
    notifyListeners();
  }

  // ================================
  // INIT
  // ================================
  bool _inited = false;

  void init() {
    if (_inited) return;
    _inited = true;

    // Optional: seed 1 dummy order biar Track Order bisa dites langsung
    _orders.add(
      Order(
        id: 'K1-00001',
        customerName: 'Demo Customer',
        paymentMethod: 'Cash',
        items: const [
          OrderItem(name: 'Americano', qty: 1, price: 18000),
          OrderItem(name: 'Croissant', qty: 1, price: 15000),
        ],
        total: 33000,
        status: OrderStatus.preparing,
        createdAt: DateTime.now().subtract(const Duration(minutes: 15)),
        timeline: [
          OrderTimeline(
            status: OrderStatus.received,
            at: DateTime.now().subtract(const Duration(minutes: 15)),
          ),
          OrderTimeline(
            status: OrderStatus.preparing,
            at: DateTime.now().subtract(const Duration(minutes: 10)),
          ),
        ],
      ),
    );
  }

  // ================================
  // HELPERS
  // ================================
  String _newOrderId() {
    final n = (_orders.length + 1).toString().padLeft(5, '0');
    return 'K1-$n';
  }

  bool _mapEquals(Map<String, dynamic> a, Map<String, dynamic> b) {
    if (a.length != b.length) return false;
    for (final k in a.keys) {
      if (!b.containsKey(k)) return false;
      if (a[k] != b[k]) return false;
    }
    return true;
  }
}

/// ================================
/// MODELS (CORE)
/// ================================
enum UserRole { admin, customer }

class UserSession {
  final String id;
  final UserRole role;
  final String token;
  final String displayName;

  const UserSession({
    required this.id,
    required this.role,
    required this.token,
    required this.displayName,
  });
}

class PromoBanner {
  final String title;
  final String subtitle;
  final String emoji;
  const PromoBanner({
    required this.title,
    required this.subtitle,
    required this.emoji,
  });
}

class CartItem {
  final String menuId;
  final String name;
  final int unitPrice;
  final String imageAsset;
  final int qty;
  final String note;
  final Map<String, dynamic> options;
  final String imageUrl;


  const CartItem({
    required this.menuId,
    required this.name,
    this.imageUrl = '',
    required this.unitPrice,
    required this.imageAsset,
    required this.qty,
    this.note = '',
    this.options = const {},
  });

  CartItem copyWith({
    String? name,
    int? unitPrice,
    String? imageAsset,
    String? imageUrl,
    int? qty,
    
    String? note,
    Map<String, dynamic>? options,
  }) {
    return CartItem(
      menuId: menuId ?? this.menuId,
      name: name ?? this.name,
      unitPrice: unitPrice ?? this.unitPrice,
      imageAsset: imageAsset ?? this.imageAsset,
      imageUrl: imageUrl ?? this.imageUrl,
      qty: qty ?? this.qty,
      note: note ?? this.note,
      options: options ?? this.options,
    );
  }
}

enum OrderStatus { received, preparing, ready, delivered, cancelled }

class OrderTimeline {
  final OrderStatus status;
  final DateTime at;
  const OrderTimeline({required this.status, required this.at});
}

class OrderItem {
  final String name;
  final int qty;
  final int price;
  const OrderItem({required this.name, required this.qty, required this.price});
}

class Order {
  final String id;
  final String customerName;
  final String paymentMethod;
  final List<OrderItem> items;
  final int total;
  final OrderStatus status;
  final DateTime createdAt;
  final List<OrderTimeline> timeline;

  const Order({
    required this.id,
    required this.customerName,
    required this.paymentMethod,
    required this.items,
    required this.total,
    required this.status,
    required this.createdAt,
    required this.timeline,
  });

  Order copyWith({
    String? id,
    String? customerName,
    String? paymentMethod,
    List<OrderItem>? items,
    int? total,
    OrderStatus? status,
    DateTime? createdAt,
    List<OrderTimeline>? timeline,
  }) {
    return Order(
      id: id ?? this.id,
      customerName: customerName ?? this.customerName,
      paymentMethod: paymentMethod ?? this.paymentMethod,
      items: items ?? this.items,
      total: total ?? this.total,
      status: status ?? this.status,
      createdAt: createdAt ?? this.createdAt,
      timeline: timeline ?? this.timeline,
    );
  }
}

class LatteResult {
  final String imagePathOrUrl;
  final double score;
  final double confidence;
  final DateTime createdAt;

  const LatteResult({
    required this.imagePathOrUrl,
    required this.score,
    required this.confidence,
    required this.createdAt,
  });
}
