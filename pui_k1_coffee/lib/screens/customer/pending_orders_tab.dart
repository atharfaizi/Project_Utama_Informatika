import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import 'track_order_screen.dart';

class PendingOrdersTab extends StatefulWidget {
  const PendingOrdersTab({super.key});

  @override
  State<PendingOrdersTab> createState() => _PendingOrdersTabState();
}

class _PendingOrdersTabState extends State<PendingOrdersTab> {
  bool _loading = false;
  List<dynamic> _orders = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final data = await ApiService.fetchOrders(status: 'pending');
      if (!mounted) return;
      setState(() {
        _orders = data;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    }
  }

  Future<void> _cancel(String id) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Batalkan pesanan?'),
        content: const Text('Pesanan pending akan dibatalkan.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Tidak')),
          ElevatedButton(onPressed: () => Navigator.pop(context, true), child: const Text('Batalkan')),
        ],
      ),
    );

    if (ok != true) return;

    setState(() => _loading = true);
    try {
      await ApiService.cancelOrder(id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Pesanan dibatalkan ✅')),
      );
      await _load();
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading && _orders.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: _orders.length,
        itemBuilder: (_, i) {
          final o = _orders[i] as Map<String, dynamic>;
          final id = (o['_id'] ?? o['id']).toString();
          final q = o['queueNumber'] ?? '-';
          final name = (o['customerName'] ?? 'Guest').toString();
          final pay = (o['paymentMethod'] ?? '').toString().toUpperCase();
          final total = (o['total'] ?? 0).toString();

          return Card(
            child: ListTile(
              title: Text('Antrian: $q • PENDING'),
              subtitle: Text('Customer: $name\nBayar: $pay\nTotal: Rp $total'),
              trailing: IconButton(
                icon: const Icon(Icons.cancel, color: Colors.orange),
                onPressed: _loading ? null : () => _cancel(id),
              ),
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => TrackOrderScreen(orderId: id)),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
