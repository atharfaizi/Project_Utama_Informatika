import 'dart:async';
import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../app_state.dart';
import '../../utils/currency.dart';

bool isPaid(Map<String, dynamic>? order) {
  if (order == null) return false;
  return order['paidAt'] != null;
}

Widget paidBadge(Map<String, dynamic>? order) {
  final paid = isPaid(order);

  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(999),
      color: paid
          ? const Color(0xFF16A34A).withOpacity(0.15)
          : const Color(0xFFF59E0B).withOpacity(0.15),
      border: Border.all(
        color: paid
            ? const Color(0xFF16A34A).withOpacity(0.35)
            : const Color(0xFFF59E0B).withOpacity(0.35),
      ),
    ),
    child: Text(
      paid ? "SUDAH DIBAYAR" : "BELUM DIBAYAR",
      style: TextStyle(
        fontWeight: FontWeight.w800,
        fontSize: 11,
        color: paid ? const Color(0xFF16A34A) : const Color(0xFFF59E0B),
      ),
    ),
  );
}

String paidAtText(Map<String, dynamic>? order) {
  final v = order?['paidAt'];
  if (v == null) return "-";
  final dt = DateTime.tryParse(v.toString());
  if (dt == null) return v.toString();
  return "${dt.day.toString().padLeft(2, '0')}-${dt.month.toString().padLeft(2, '0')}-${dt.year} "
      "${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}";
}

class TrackOrderScreen extends StatefulWidget {
  final String? orderId;
  final bool justCreated; // ✅ untuk snackbar setelah navigasi
  const TrackOrderScreen({super.key, this.orderId, this.justCreated = false});

  @override
  State<TrackOrderScreen> createState() => _TrackOrderScreenState();
}

class _TrackOrderScreenState extends State<TrackOrderScreen> {
  Timer? _timer;
  Map<String, dynamic>? _order;
  bool _loading = false;

  // ✅ fallback: kalau tab Track buka tanpa parameter, pakai lastOrderId
  String get _id {
    final a = (widget.orderId ?? '').trim();
    if (a.isNotEmpty) return a;
    return (AppState.I.lastOrderId ?? '').trim();
  }

  @override
  void initState() {
    super.initState();

    if (widget.justCreated) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Order berhasil dibuat ✅')),
        );
      });
    }

    if (_id.isNotEmpty) {
      _loading = true;
      _load();
      _timer = Timer.periodic(const Duration(seconds: 3), (_) => _load());
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    if (_id.isEmpty) return;
    try {
      final data = await ApiService.fetchOrderById(_id);
      if (!mounted) return;
      setState(() {
        _order = data;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_id.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: const Text('Track Order')),
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: const [
              Icon(Icons.receipt_long, size: 60, color: Colors.grey),
              SizedBox(height: 12),
              Text('Belum ada order untuk ditrack'),
              SizedBox(height: 6),
              Text('Silakan checkout dulu ya 👌',
                  style: TextStyle(color: Colors.grey)),
            ],
          ),
        ),
      );
    }

    final o = _order;

    final status = (o?['status'] ?? '...').toString();
    final queueNumber = o?['queueNumber'];
    final customerName = (o?['customerName'] ?? '-').toString();
    final payment = (o?['paymentMethod'] ?? '-').toString();

    final totalRaw = o?['total'] ?? 0;
    final totalInt =
        (totalRaw is num) ? totalRaw.toInt() : int.tryParse('$totalRaw') ?? 0;

    return Scaffold(
      appBar: AppBar(title: const Text('Track Order')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : o == null
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Text('Gagal memuat order'),
                      const SizedBox(height: 12),
                      ElevatedButton(
                        onPressed: () {
                          setState(() => _loading = true);
                          _load();
                        },
                        child: const Text('Retry'),
                      )
                    ],
                  ),
                )
              : Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Card(
                        child: ListTile(
                          leading: const Icon(Icons.confirmation_number),
                          title: Text('Order ID: $_id'),
                          subtitle: Text(
                            queueNumber != null
                                ? 'Nomor Antrian: $queueNumber'
                                : 'Nomor Antrian: -',
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Card(
                        child: ListTile(
                          leading: const Icon(Icons.person),
                          title: const Text('Atas Nama'),
                          subtitle: Text(
                            customerName,
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Card(
                        child: ListTile(
                          leading: const Icon(Icons.sync),
                          title: const Text('Status'),
                          subtitle: Text(
                            status.toUpperCase(),
                            style: const TextStyle(
                                fontWeight: FontWeight.bold, fontSize: 16),
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),

                      // ✅ PAYMENT CARD + PAID/UNPAID dari paidAt
                      Card(
                        child: ListTile(
                          leading: const Icon(Icons.payments),
                          title: const Text('Payment'),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(payment.toUpperCase()),
                              const SizedBox(height: 6),
                              paidBadge(o),
                              const SizedBox(height: 6),
                              Text(
                                "Paid at: ${paidAtText(o)}",
                                style: const TextStyle(
                                    fontSize: 12, color: Colors.grey),
                              ),
                            ],
                          ),
                          trailing: Text(rupiah(totalInt)),
                        ),
                      ),

                      const SizedBox(height: 12),
                      const Text('Item Pesanan',
                          style: TextStyle(fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      Expanded(
                        child: ListView.builder(
                          itemCount: (o['items'] as List).length,
                          itemBuilder: (_, i) {
                            final it = (o['items'] as List)[i]
                                as Map<String, dynamic>;
                            final qty = it['qty'] ?? 0;
                            final unit = it['unitPrice'] ?? 0;

                            return ListTile(
                              title: Text('${it['name']}'),
                              subtitle: Text('Rp $unit x $qty'),
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                ),
    );
  }
}
