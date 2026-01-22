import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../utils/currency.dart';
import 'track_order_screen.dart';

class OrderHistoryScreen extends StatefulWidget {
  const OrderHistoryScreen({super.key});

  @override
  State<OrderHistoryScreen> createState() => _OrderHistoryScreenState();
}

class _OrderHistoryScreenState extends State<OrderHistoryScreen> {
  bool loading = true;
  List<dynamic> todayOrders = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => loading = true);
    try {
      // history harian (today=true). Kalau mau semua history, ganti ke ApiService.fetchOrders()
      final list = await ApiService.fetchTodayOrders();
      if (!mounted) return;

      // sort:
      // - aktif: createdAt terbaru di atas
      // - selesai: doneAt terbaru di atas (yang paling awal otomatis di bawah)
      list.sort((a, b) {
        final ma = a is Map ? a : <String, dynamic>{};
        final mb = b is Map ? b : <String, dynamic>{};

        final sa = (ma['status'] ?? '').toString();
        final sb = (mb['status'] ?? '').toString();

        final aDone = sa == 'done';
        final bDone = sb == 'done';

        DateTime parseDt(dynamic v) {
          try {
            if (v == null) return DateTime.fromMillisecondsSinceEpoch(0);
            return DateTime.tryParse(v.toString()) ?? DateTime.fromMillisecondsSinceEpoch(0);
          } catch (_) {
            return DateTime.fromMillisecondsSinceEpoch(0);
          }
        }

        // selesai pakai doneAt, lainnya pakai createdAt
        final da = aDone ? parseDt(ma['doneAt']) : parseDt(ma['createdAt']);
        final db = bDone ? parseDt(mb['doneAt']) : parseDt(mb['createdAt']);

        // DESC (terbaru di atas)
        return db.compareTo(da);
      });

      setState(() {
        todayOrders = list;
        loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => loading = false);
    }
  }

  bool _isFinished(String status) => status == 'done';
  bool _isActive(String status) =>
      status == 'pending' || status == 'paid' || status == 'processing' || status == 'ready';

  String _fmtDateTime(dynamic iso) {
    if (iso == null) return '-';
    final dt = DateTime.tryParse(iso.toString());
    if (dt == null) return '-';
    final local = dt.toLocal();
    String two(int n) => n.toString().padLeft(2, '0');
    return '${two(local.day)}-${two(local.month)}-${local.year} ${two(local.hour)}:${two(local.minute)}';
  }

  String _payLabel(Map<String, dynamic> o) {
    final pm = (o['paymentMethod'] ?? '').toString(); // cash/qris/transfer
    final pt = (o['paymentType'] ?? '').toString();   // qris/bank_transfer/gopay dll (midtrans)
    if (pm.isEmpty && pt.isEmpty) return '-';
    if (pt.isNotEmpty) return '$pm ($pt)';
    return pm;
  }

  @override
  Widget build(BuildContext context) {
    final active = todayOrders.where((o) => _isActive((o['status'] ?? '').toString())).toList();
    final finished = todayOrders.where((o) => _isFinished((o['status'] ?? '').toString())).toList();

    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Orders'),
          bottom: const TabBar(
            tabs: [
              Tab(text: 'Aktif'),
              Tab(text: 'Selesai'),
            ],
          ),
        ),
        body: loading
            ? const Center(child: CircularProgressIndicator())
            : TabBarView(
                children: [
                  _buildList(active, isFinishedTab: false),
                  _buildList(finished, isFinishedTab: true),
                ],
              ),
      ),
    );
  }

  Widget _buildList(List<dynamic> orders, {required bool isFinishedTab}) {
    if (orders.isEmpty) {
      return const Center(child: Text('Belum ada data'));
    }

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(
        itemCount: orders.length,
        itemBuilder: (_, i) {
          final o = (orders[i] as Map).cast<String, dynamic>();
          final id = (o['_id'] ?? o['id'] ?? '').toString();
          final status = (o['status'] ?? '').toString();
          final q = o['queueNumber'];
          final customer = (o['customerName'] ?? '-').toString();
          final total = (o['total'] is num) ? (o['total'] as num).toInt() : 0;

          final createdAt = _fmtDateTime(o['createdAt']);
          final doneAt = _fmtDateTime(o['doneAt']);
          final paidAt = _fmtDateTime(o['paidAt']);

          final pay = _payLabel(o);

          final timeLabel = isFinishedTab
              ? 'Selesai: $doneAt'
              : 'Order: $createdAt';

          return Card(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            child: ListTile(
              leading: const Icon(Icons.receipt_long),
              title: Text(
                'Antrian: ${q ?? "-"}  •  ${status.toUpperCase()}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              subtitle: Text(
                'Customer: $customer\n'
                '$timeLabel\n'
                'PaidAt: $paidAt\n'
                'Bayar: $pay\n'
                'Total: ${rupiah(total)}',
              ),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => _openDetail(o),
            ),
          );
        },
      ),
    );
  }

  void _openDetail(Map<String, dynamic> o) {
    final id = (o['_id'] ?? o['id'] ?? '').toString();
    final items = (o['items'] is List) ? (o['items'] as List) : <dynamic>[];

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (_) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: DraggableScrollableSheet(
            expand: false,
            initialChildSize: 0.75,
            minChildSize: 0.4,
            maxChildSize: 0.95,
            builder: (_, controller) {
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Detail Order',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 6),
                  Text('Order ID: $id', style: const TextStyle(color: Colors.grey)),
                  const SizedBox(height: 12),

                  Expanded(
                    child: ListView.separated(
                      controller: controller,
                      itemCount: items.length,
                      separatorBuilder: (_, __) => const Divider(height: 18),
                      itemBuilder: (_, i) {
                        final it = (items[i] as Map).cast<String, dynamic>();
                        final name = (it['name'] ?? '-').toString();
                        final qty = (it['qty'] ?? 0).toString();
                        final price = (it['unitPrice'] is num) ? (it['unitPrice'] as num).toInt() : 0;

                        final opts = (it['options'] is Map)
                            ? (it['options'] as Map).cast<String, dynamic>()
                            : <String, dynamic>{};

                        String optLine() {
                          if (opts.isEmpty) return '-';
                          final parts = <String>[];
                          opts.forEach((k, v) {
                            if (v == null) return;
                            final s = v.toString().trim();
                            if (s.isEmpty || s == 'false') return;
                            if (s == 'true') {
                              parts.add(k);
                            } else {
                              parts.add('$k: $s');
                            }
                          });
                          return parts.isEmpty ? '-' : parts.join(', ');
                        }

                        return ListTile(
                          contentPadding: EdgeInsets.zero,
                          title: Text('$name  x$qty'),
                          subtitle: Text('Opsi: ${optLine()}'),
                          trailing: Text(rupiah(price)),
                        );
                      },
                    ),
                  ),

                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => Navigator.pop(context),
                          child: const Text('Tutup'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: ElevatedButton(
                          onPressed: () {
                            Navigator.pop(context);
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => TrackOrderScreen(orderId: id),
                              ),
                            );
                          },
                          child: const Text('Track Order'),
                        ),
                      ),
                    ],
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}
