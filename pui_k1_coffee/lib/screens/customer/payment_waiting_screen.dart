import 'dart:async';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app_state.dart';
import '../../services/api_service.dart';
import '../../utils/app_snackbar.dart';
import 'track_order_screen.dart';

class PaymentWaitingScreen extends StatefulWidget {
  final String orderId;
  final String paymentMethod; // 'midtrans' | 'cash'
  final String redirectUrl;   // kosong kalau cash

  const PaymentWaitingScreen({
    super.key,
    required this.orderId,
    required this.paymentMethod,
    required this.redirectUrl,
  });

  @override
  State<PaymentWaitingScreen> createState() => _PaymentWaitingScreenState();
}

class _PaymentWaitingScreenState extends State<PaymentWaitingScreen>
    with WidgetsBindingObserver {
  Timer? _timer;
  bool _loading = true;
  String _status = 'pending';
  bool _openedOnce = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);

    // ✅ auto-open midtrans sekali
    if (widget.paymentMethod == 'midtrans') {
      Future.delayed(const Duration(milliseconds: 350), () async {
        if (!mounted) return;
        await _openPaymentPage();
      });
    }

    _pollOnce();
    _timer = Timer.periodic(const Duration(seconds: 3), (_) => _pollOnce());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    super.dispose();
  }

  // saat user balik dari browser
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _pollOnce();
    }
  }

  Future<void> _openPaymentPage() async {
    final url = widget.redirectUrl.trim();
    if (url.isEmpty) return;

    if (_openedOnce) return; // hanya auto open sekali
    _openedOnce = true;

    final uri = Uri.parse(url);
    final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!ok && mounted) {
      showAppSnackBar(context, 'Gagal membuka halaman pembayaran', isError: true);
    }
  }

  Future<void> _pollOnce() async {
    try {
      final o = await ApiService.fetchOrderById(widget.orderId);
      final s = (o['status'] ?? 'pending').toString();

      if (!mounted) return;
      setState(() {
        _status = s;
        _loading = false;
      });

      // ✅ sukses bayar kalau sudah paid atau lebih lanjut
      final paid = ['paid', 'processing', 'ready', 'done'].contains(s);
      if (paid) {
        _timer?.cancel();

        // ✅ BARU DISINI: clear cart + simpan lastOrderId + masuk Track
        AppState.I.setLastOrderId(widget.orderId);
        AppState.I.clearCart();

        showAppSnackBar(context, 'Pembayaran berhasil ✅');

        if (!mounted) return;
        Navigator.pushReplacement(
          context,
          MaterialPageRoute(
            builder: (_) => TrackOrderScreen(orderId: widget.orderId),
          ),
        );
      }

      // ❌ dibatalkan
      if (s == 'cancelled') {
        _timer?.cancel();
        showAppSnackBar(context, 'Pembayaran dibatalkan ❌', isError: true);
        // cart tetap ada (sesuai request kamu)
      }
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
      // biarkan polling lanjut
    }
  }

  @override
  Widget build(BuildContext context) {
    final statusLabel = _status.toUpperCase();

    final subtitle = widget.paymentMethod == 'cash'
        ? 'Tunggu kasir mengonfirmasi pembayaran (Paid).'
        : 'Selesaikan pembayaran di Midtrans, lalu kembali ke aplikasi.';

    return Scaffold(
      appBar: AppBar(title: const Text('Menunggu Konfirmasi')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            Card(
              child: ListTile(
                leading: const Icon(Icons.receipt_long),
                title: Text('Order ID: ${widget.orderId}'),
                subtitle: Text('Status: $statusLabel'),
              ),
            ),
            const SizedBox(height: 12),
            if (_loading) const LinearProgressIndicator(),
            const SizedBox(height: 16),
            Text(subtitle, textAlign: TextAlign.center),
            const SizedBox(height: 16),

            if (widget.paymentMethod == 'midtrans')
              ElevatedButton.icon(
                onPressed: () async {
                  _openedOnce = false; // biar bisa dibuka lagi
                  await _openPaymentPage();
                },
                icon: const Icon(Icons.open_in_new),
                label: const Text('Buka Halaman Pembayaran'),
              ),
          ],
        ),
      ),
    );
  }
}
