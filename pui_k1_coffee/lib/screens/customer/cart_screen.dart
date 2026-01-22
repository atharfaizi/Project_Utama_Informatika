import 'dart:async';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app_state.dart';
import '../../services/api_service.dart';
import '../../services/api_config.dart'; // ✅ sesuai lokasi kamu
import '../../utils/currency.dart';
import '../../utils/app_snackbar.dart';
import 'payment_screen.dart';
import 'track_order_screen.dart';
import 'menu_screen.dart';

class CartScreen extends StatefulWidget {
  const CartScreen({super.key});

  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  Timer? _timer;
  bool _checking = false;
  bool _navigating = false;

  // ✅ resolve path/nama file -> full url
  String _resolveImageUrl(String? raw) {
    final s = (raw ?? '').trim();
    if (s.isEmpty) return '';

    // full url dari backend
    if (s.startsWith('http://') || s.startsWith('https://')) return s;

    // kalau cuma nama file (espresso.jpg), arahkan ke /uploads/menu/
    final isJustFileName = !s.contains('/') &&
        (s.toLowerCase().endsWith('.jpg') ||
            s.toLowerCase().endsWith('.jpeg') ||
            s.toLowerCase().endsWith('.png') ||
            s.toLowerCase().endsWith('.webp'));

    final normalizedPath = isJustFileName
        ? '/uploads/menu/$s'
        : (s.startsWith('/') ? s : '/$s');

    final host = ApiConfig.baseUrl.replaceAll('/api', ''); // http://172.25.96.1:4000
    return '$host$normalizedPath';
  }

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(
      const Duration(seconds: 4),
      (_) => _checkPendingStatuses(silent: true),
    );
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _cancelPending(PendingOrder p) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Batalkan pesanan?'),
        content: const Text('Pesanan ini belum dibayar dan akan dibatalkan.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Tidak'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Batalkan'),
          ),
        ],
      ),
    );
    if (ok != true) return;

    try {
      await ApiService.cancelOrder(p.id);
      AppState.I.removePendingOrder(p.id);
      if (!mounted) return;
      showAppSnackBar(context, "Pesanan dibatalkan ✅");
    } catch (e) {
      if (!mounted) return;
      showAppSnackBar(context, "Gagal batalkan: $e", isError: true);
    }
  }

  Future<void> _openTrackOnce(String orderId) async {
    if (_navigating) return;
    _navigating = true;
    try {
      AppState.I.setLastOrderId(orderId);
      if (!mounted) return;
      await Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => TrackOrderScreen(orderId: orderId)),
      );
    } finally {
      _navigating = false;
    }
  }

  Future<void> _checkPendingStatuses({bool silent = false}) async {
    if (_checking) return;
    _checking = true;

    try {
      final pendings = AppState.I.pendingOrders.toList();
      if (pendings.isEmpty) return;

      for (final p in pendings) {
        final data = await ApiService.fetchOrderById(p.id);
        final status = (data['status'] ?? '').toString().toLowerCase();

        if (status == 'pending') continue;

        if (status == 'cancelled') {
          AppState.I.removePendingOrder(p.id);
          if (!silent && mounted) {
            showAppSnackBar(context, "Order dibatalkan: ${p.customerName}");
          }
          continue;
        }

        // paid/processing/ready/done => keluar dari Pending dan langsung buka Track
        AppState.I.removePendingOrder(p.id);

        if (mounted && !silent) {
          showAppSnackBar(context, "Pembayaran terkonfirmasi ✅");
        }

        // ✅ AUTO ke TrackOrder
        if (mounted) {
          await _openTrackOnce(p.id);
        }
      }
    } catch (_) {
      // ignore biar gak spam
    } finally {
      _checking = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      child: AnimatedBuilder(
        animation: AppState.I,
        builder: (_, __) {
          final cart = AppState.I.cart;
          final pendings = AppState.I.pendingOrders;

          return Builder(
            builder: (ctx) {
              final tabController = DefaultTabController.of(ctx)!;

              return Scaffold(
                appBar: AppBar(
                  title: const Text('Cart'),
                  bottom: TabBar(
                    tabs: [
                      Tab(text: 'Cart List (${cart.length})'),
                      Tab(text: 'Pending (${pendings.length})'),
                    ],
                  ),
                ),
                body: TabBarView(
                  children: [
                    // TAB 1: CART LIST
                    cart.isEmpty
                        ? _EmptyCart(
                            onTapMenu: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(builder: (_) => const MenuScreen()),
                              );
                            },
                          )
                        : ListView.builder(
                            itemCount: cart.length,
                            itemBuilder: (_, i) {
                              final c = cart[i];

                              final imgUrl = _resolveImageUrl(c.imageUrl);

                              return ListTile(
                                leading: imgUrl.isNotEmpty
                                    ? ClipRRect(
                                        borderRadius: BorderRadius.circular(8),
                                        child: Image.network(
                                          imgUrl,
                                          width: 48,
                                          height: 48,
                                          fit: BoxFit.cover,
                                          errorBuilder: (_, __, ___) => const SizedBox(
                                            width: 48,
                                            height: 48,
                                          ),
                                        ),
                                      )
                                    : const SizedBox(width: 48, height: 48),
                                title: Text(c.name),
                                subtitle: Text('${rupiah(c.unitPrice)} x ${c.qty}'),
                                trailing: IconButton(
                                  icon: const Icon(Icons.delete),
                                  onPressed: () => AppState.I.removeFromCart(i),
                                ),
                              );
                            },
                          ),

                    // TAB 2: PENDING PAYMENT
                    pendings.isEmpty
                        ? const Center(child: Text("Belum ada pending payment"))
                        : RefreshIndicator(
                            onRefresh: () => _checkPendingStatuses(silent: false),
                            child: ListView.builder(
                              padding: const EdgeInsets.all(12),
                              itemCount: pendings.length,
                              itemBuilder: (_, i) {
                                final p = pendings[i];

                                return Card(
                                  child: ListTile(
                                    title: Text('${p.customerName} • ${rupiah(p.total)}'),
                                    subtitle: Text(
                                      'Status: PENDING • Bayar: ${p.paymentMethod.toUpperCase()}',
                                    ),
                                    trailing: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        if (p.paymentMethod == 'qris' &&
                                            p.redirectUrl.trim().isNotEmpty)
                                          IconButton(
                                            icon: const Icon(Icons.open_in_new),
                                            tooltip: "Lanjutkan pembayaran",
                                            onPressed: () async {
                                              final uri = Uri.parse(p.redirectUrl);
                                              await launchUrl(
                                                uri,
                                                mode: LaunchMode.externalApplication,
                                              );
                                            },
                                          ),
                                        IconButton(
                                          icon: const Icon(Icons.cancel, color: Colors.orange),
                                          tooltip: "Batalkan pesanan",
                                          onPressed: () => _cancelPending(p),
                                        ),
                                      ],
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                  ],
                ),

                bottomNavigationBar: cart.isEmpty
                    ? null
                    : Padding(
                        padding: const EdgeInsets.all(12),
                        child: ElevatedButton(
                          onPressed: () async {
                            final res = await Navigator.push(
                              context,
                              MaterialPageRoute(builder: (_) => const PaymentScreen()),
                            );
                            if (res == 'go_pending') {
                              tabController.animateTo(1);
                            }
                          },
                          child: Text('Checkout • ${rupiah(AppState.I.cartTotal)}'),
                        ),
                      ),
              );
            },
          );
        },
      ),
    );
  }
}

class _EmptyCart extends StatelessWidget {
  final VoidCallback onTapMenu;
  const _EmptyCart({required this.onTapMenu});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.shopping_cart_outlined, size: 64, color: Colors.grey),
            const SizedBox(height: 12),
            const Text("Cart kosong"),
            const SizedBox(height: 10),
            ElevatedButton(
              onPressed: onTapMenu,
              child: const Text("Lihat Menu"),
            ),
          ],
        ),
      ),
    );
  }
}
