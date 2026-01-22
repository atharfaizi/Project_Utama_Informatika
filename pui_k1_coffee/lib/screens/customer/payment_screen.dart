import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app_state.dart';
import '../../utils/currency.dart';
import '../../utils/app_snackbar.dart';
import '../../services/api_service.dart';
import '../../services/api_config.dart';

class PaymentScreen extends StatefulWidget {
  const PaymentScreen({super.key});

  @override
  State<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends State<PaymentScreen> {
  bool _loading = false;

  @override
  Widget build(BuildContext context) {
    final total = AppState.I.cartTotal;

    return Scaffold(
      appBar: AppBar(title: const Text('Payment')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            Card(
              child: ListTile(
                leading: const Icon(Icons.receipt_long),
                title: const Text('Total Pembayaran'),
                subtitle: Text(
                  rupiah(total),
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Card(
              child: ListTile(
                leading: const Icon(Icons.qr_code),
                title: const Text('Bayar QRIS (Midtrans)'),
                subtitle: const Text('Akan membuka halaman pembayaran'),
                onTap: _loading ? null : () => _startPayment(method: 'qris'),
              ),
            ),
            const SizedBox(height: 8),
            Card(
              child: ListTile(
                leading: const Icon(Icons.payments),
                title: const Text('Bayar Cash'),
                subtitle: const Text('Bayar di kasir (butuh konfirmasi kasir)'),
                onTap: _loading ? null : () => _startPayment(method: 'cash'),
              ),
            ),
            const Spacer(),
            if (_loading) const LinearProgressIndicator(),
          ],
        ),
      ),
    );
  }

  Future<void> _startPayment({required String method}) async {
    if (_loading) return;

    if (AppState.I.cart.isEmpty) {
      showAppSnackBar(context, 'Cart masih kosong', isError: true);
      return;
    }

    final name = await _askCustomerName();
    if (!mounted) return;

    if (name == null || name.trim().isEmpty) {
      showAppSnackBar(context, 'Nama wajib diisi', isError: true);
      return;
    }

    await _processPayment(customerName: name.trim(), method: method);
  }

  Future<String?> _askCustomerName() async {
    final c = TextEditingController();
    return showDialog<String>(
      context: context,
      barrierDismissible: false,
      builder: (dialogCtx) => AlertDialog(
        title: const Text('Atas Nama'),
        content: TextField(
          controller: c,
          autofocus: true,
          textInputAction: TextInputAction.done,
          decoration: const InputDecoration(hintText: 'Contoh: Athar Faizi'),
          onSubmitted: (_) => Navigator.pop(dialogCtx, c.text),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogCtx, null),
            child: const Text('Batal'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(dialogCtx, c.text),
            child: const Text('Lanjut'),
          ),
        ],
      ),
    );
  }

  /// Fix image url jika backend menyimpan localhost (emulator tidak bisa akses localhost laptop).
  String _normalizeImageUrl(String? url) {
  final u = (url ?? '').trim();
  if (u.isEmpty) return u;

  // Ambil base dari ApiConfig.baseUrl, contoh: http://10.0.2.2:4000/api
  final apiBase = ApiConfig.baseUrl;

  // Buang suffix /api kalau ada → jadi http://10.0.2.2:4000
  final hostBase = apiBase.endsWith('/api') ? apiBase.substring(0, apiBase.length - 3) : apiBase;

  // Replace localhost:<port> dengan hostBase
  // contoh: http://localhost:4000/uploads/... -> http://10.0.2.2:4000/uploads/...
  return u.replaceFirst(RegExp(r'^http:\/\/localhost:\d+'), hostBase);
}


  Map<String, dynamic> _unwrapData(Map<String, dynamic> res) {
    if (res['data'] is Map<String, dynamic>) return (res['data'] as Map<String, dynamic>);
    return res;
  }

  Future<void> _processPayment({
    required String customerName,
    required String method, // qris | cash
  }) async {
    if (_loading) return;
    setState(() => _loading = true);

    try {
      final cart = AppState.I.cart;
      if (cart.isEmpty) {
        showAppSnackBar(context, 'Cart masih kosong', isError: true);
        return;
      }

      // ✅ VALIDASI menuId wajib ada
      for (final c in cart) {
        final id = (c.menuId ?? '').toString().trim(); // butuh field menuId di CartItem
        if (id.isEmpty) {
          throw Exception(
            "menuId kosong untuk item '${c.name}'. "
            "Pastikan saat addToCart kamu simpan menuId dari data menu (_id).",
          );
        }
      }

      final items = cart.map((c) {
  return {
    "menuId": c.menuId, // ✅ FIX D (menuId tidak kosong)
    "name": c.name,
    "qty": c.qty,
    "unitPrice": c.unitPrice,
    "imageUrl": _normalizeImageUrl(c.imageUrl), // ✅ biar localhost tidak bikin image error
    "options": c.options,
  };
}).toList();


      final subtotal = AppState.I.cartTotal;

      // 1) Create order (status default: pending)
      final body = {
        "customerName": customerName,
        "customerPhone": "",
        "items": items,
        "subtotal": subtotal,
        "tax": 0,
        "total": subtotal,
        "paymentMethod": method,
      };

      final createdRaw = await ApiService.createOrder(body);
      final created = _unwrapData(createdRaw);

      final orderId = (created["_id"] ?? created["id"] ?? created["orderId"] ?? "").toString().trim();
      if (orderId.isEmpty) throw Exception("OrderId kosong: $createdRaw");

      // 2) Jika QRIS -> create Snap, buka halaman pembayaran
      String redirectUrl = "";
      if (method == "qris") {
        final snapRaw = await ApiService.createMidtransSnap(orderId);
        final snap = snapRaw['data'] is Map<String, dynamic> ? (snapRaw['data'] as Map<String, dynamic>) : snapRaw;

        redirectUrl = (snap["redirectUrl"] ?? snap["redirect_url"] ?? "").toString().trim();
        if (redirectUrl.isEmpty) throw Exception("redirectUrl kosong: $snapRaw");

        final uri = Uri.parse(redirectUrl);
        final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
        if (!ok) throw Exception("Gagal membuka halaman pembayaran");
      }

      // 3) Simpan ke PENDING
      AppState.I.addPendingOrder(
        PendingOrder(
          id: orderId,
          customerName: customerName,
          paymentMethod: method,
          total: subtotal,
          redirectUrl: redirectUrl,
          raw: createdRaw,
        ),
      );

      // 4) Clear cart
      AppState.I.clearCart();

      if (!mounted) return;

      showAppSnackBar(
        context,
        method == "qris"
            ? "Silakan selesaikan pembayaran. Order masuk tab Pending."
            : "Order Cash dibuat. Menunggu kasir konfirmasi pembayaran (PAID).",
      );

      // ✅ balik ke Cart dan minta pindah ke tab Pending
      Navigator.pop(context, 'go_pending');
    } catch (e) {
      if (!mounted) return;
      showAppSnackBar(context, 'Gagal membuat order: $e', isError: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }
}
