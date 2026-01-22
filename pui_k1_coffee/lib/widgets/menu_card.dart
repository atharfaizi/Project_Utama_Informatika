import 'package:flutter/material.dart';
import '../models/menu_item.dart';
import '../screens/customer/menu_detail_screen.dart';
import '../utils/currency.dart';
import '../services/api_config.dart';

class MenuCard extends StatelessWidget {
  final MenuItem item;
  const MenuCard({super.key, required this.item});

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

    final host = ApiConfig.baseUrl.replaceAll('/api', '');
    return '$host$path';
  }

  void _showNotAvailable(BuildContext context) {
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text("Menu belum tersedia"), duration: Duration(seconds: 2)),
    );
  }
@override
Widget build(BuildContext context) {
  final bool isReady = item.isActive == true;

  return InkWell(
    borderRadius: BorderRadius.circular(18),
    onTap: () {
      if (!isReady) {
        _showNotAvailable(context);
        return;
      }
      Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => MenuDetailScreen(item: item)),
      );
    },
    child: Card(
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      child: Stack(
        children: [
          // konten asli
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Stack(
                  children: [
                    Positioned.fill(
                      child: Hero(tag: item.id, child: _menuImage(item)),
                    ),
                    if (item.isBestSeller)
                      _badge(text: 'BEST', color: Colors.redAccent, align: Alignment.topLeft),
                    if (item.isNew)
                      _badge(text: 'NEW', color: Colors.green, align: Alignment.topRight),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 4),
                    Text(rupiah(item.price)),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        const Icon(Icons.star, size: 14, color: Colors.amber),
                        const SizedBox(width: 4),
                        Text(item.rating.toStringAsFixed(1)),
                        const Spacer(),
                        if (item.isRecommended) const Icon(Icons.thumb_up, size: 16),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),

          // ✅ overlay SOLD yang rapi
          if (!isReady) ...[
            Positioned.fill(
              child: Container(
                color: Colors.black.withOpacity(0.35),
              ),
            ),
            Positioned(
              left: 10,
              top: 10,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: Colors.black.withOpacity(0.55),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Text(
                  "SOLD",
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
            ),
            Positioned(
              left: 10,
              right: 10,
              bottom: 12,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.white.withOpacity(0.18)),
                ),
                child: const Text(
                  "Menu belum tersedia",
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    ),
  );
}

  Widget _menuImage(MenuItem item) {
    final url = _resolveImageUrl(item.imageUrl);

    if (url.isNotEmpty) {
      return Image.network(
        url,
        fit: BoxFit.cover,
        loadingBuilder: (context, child, progress) {
          if (progress == null) return child;
          return const Center(child: CircularProgressIndicator(strokeWidth: 2));
        },
        errorBuilder: (context, error, stackTrace) {
          return Image.asset(
            item.imageAsset,
            fit: BoxFit.cover,
            errorBuilder: (_, __, ___) => Container(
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
      fit: BoxFit.cover,
      errorBuilder: (_, __, ___) => Container(
        color: Colors.black12,
        alignment: Alignment.center,
        child: const Icon(Icons.image_not_supported_outlined),
      ),
    );
  }

  Widget _badge({required String text, required Color color, required Alignment align}) {
    return Align(
      alignment: align,
      child: Container(
        margin: const EdgeInsets.all(8),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(12)),
        child: Text(
          text,
          style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
        ),
      ),
    );
  }
}
