import 'package:flutter/material.dart';
import '../../app_state.dart';
import '../../models/menu_item.dart';
import '../../utils/currency.dart';
import '../../services/api_config.dart';

class MenuDetailScreen extends StatefulWidget {
  final MenuItem item;
  const MenuDetailScreen({super.key, required this.item});

  @override
  State<MenuDetailScreen> createState() => _MenuDetailScreenState();
}

class _MenuDetailScreenState extends State<MenuDetailScreen> {
  bool isHot = true;
  bool extraShot = false;
  bool lessSugar = false;
  bool lessIce = false; // ✅ TAMBAH
  int qty = 1;

  bool get isCoffee => widget.item.category.toLowerCase() == 'coffee';
  bool get isSnack => widget.item.category.toLowerCase() == 'snack';

  int get totalPrice {
    int base = widget.item.price;
    if (isCoffee && extraShot) base += 7000; // ✅ EXTRA SHOT hanya coffee
    return base * qty;
  }

  String _resolveImageUrl(String raw) {
    final s = raw.trim();
    if (s.isEmpty) return '';
    if (s.startsWith('http://') || s.startsWith('https://')) return s;

    final isJustFileName = !s.contains('/') &&
        (s.toLowerCase().endsWith('.jpg') ||
            s.toLowerCase().endsWith('.jpeg') ||
            s.toLowerCase().endsWith('.png') ||
            s.toLowerCase().endsWith('.webp'));

    final path = isJustFileName
        ? '/uploads/menu/$s'
        : (s.startsWith('/') ? s : '/$s');

    final host = ApiConfig.baseUrl.replaceAll('/api', ''); // http://172.25.96.1:4000
    return '$host$path';
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;

    // ✅ safety: snack tidak pakai opsi minuman
    if (isSnack) {
      isHot = false;
      lessSugar = false;
      lessIce = false;
      extraShot = false;
    } else {
      // ✅ non-coffee tidak boleh extra shot
      if (!isCoffee) extraShot = false;
    }

    return Scaffold(
      appBar: AppBar(title: Text(item.name)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(16),
            child: Hero(
              tag: item.id,
              child: _detailImage(item),
            ),
          ),

          const SizedBox(height: 16),
          Text(item.description),
          const SizedBox(height: 16),

          // ✅ HOT hanya jika bukan snack
          if (!isSnack)
            SwitchListTile(
              title: const Text('Hot'),
              value: isHot,
              onChanged: (v) => setState(() => isHot = v),
            ),

          // ✅ EXTRA SHOT hanya untuk COFFEE & bukan snack
          if (!isSnack && isCoffee)
            CheckboxListTile(
              title: const Text('Extra Shot (+Rp 7.000)'),
              value: extraShot,
              onChanged: (v) => setState(() => extraShot = v ?? false),
            ),

          // ✅ LESS SUGAR hanya jika bukan snack
          if (!isSnack)
            CheckboxListTile(
              title: const Text('Less Sugar'),
              value: lessSugar,
              onChanged: (v) => setState(() => lessSugar = v ?? false),
            ),

          // ✅ LESS ICE hanya untuk selain snack (minuman)
          if (!isSnack)
            CheckboxListTile(
              title: const Text('Less Ice'),
              value: lessIce,
              onChanged: (v) => setState(() => lessIce = v ?? false),
            ),

          Row(
            children: [
              IconButton(
                onPressed: qty > 1 ? () => setState(() => qty--) : null,
                icon: const Icon(Icons.remove),
              ),
              Text('$qty'),
              IconButton(
                onPressed: () => setState(() => qty++),
                icon: const Icon(Icons.add),
              ),
              const Spacer(),
              Text(
                rupiah(totalPrice),
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                ),
              ),
            ],
          ),

          const SizedBox(height: 16),

          ElevatedButton(
            onPressed: () {
              AppState.I.addToCart(
                menuId: item.id,
                name: item.name,
                unitPrice: (isCoffee && extraShot) ? item.price + 7000 : item.price,
                imageAsset: item.imageAsset,
                imageUrl: item.imageUrl,
                qty: qty,
                options: {
                  'hot': !isSnack ? isHot : false,
                  'extraShot': (!isSnack && isCoffee) ? extraShot : false,
                  'lessSugar': !isSnack ? lessSugar : false,
                  'lessIce': !isSnack ? lessIce : false, // ✅ TAMBAH
                },
              );
              Navigator.pop(context);
            },
            child: const Text('Tambah ke Cart'),
          ),
        ],
      ),
    );
  }

  Widget _detailImage(MenuItem item) {
    final url = _resolveImageUrl(item.imageUrl);

    if (url.isNotEmpty) {
      return Image.network(
        url,
        height: 220,
        fit: BoxFit.cover,
        loadingBuilder: (context, child, progress) {
          if (progress == null) return child;
          return const SizedBox(
            height: 220,
            child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
          );
        },
        errorBuilder: (context, error, stackTrace) {
          return Image.asset(
            item.imageAsset,
            height: 220,
            fit: BoxFit.cover,
            errorBuilder: (_, __, ___) => Container(
              height: 220,
              color: Colors.black12,
              alignment: Alignment.center,
              child: const Icon(Icons.image_not_supported_outlined),
            ),
          );
        },
      );
    }

    return Image.asset(
      item.imageAsset,
      height: 220,
      fit: BoxFit.cover,
      errorBuilder: (_, __, ___) => Container(
        height: 220,
        color: Colors.black12,
        alignment: Alignment.center,
        child: const Icon(Icons.image_not_supported_outlined),
      ),
    );
  }
}
