// lib/models/menu_item.dart
class MenuItem {
  final String id;
  final String name;

  final String imageAsset;
  final double rating;

  final String imageUrl;

  final int price;
  final String category;
  final String description;
  final bool isBestSeller;
  final bool isNew;
  final bool isRecommended;

  // ✅ READY/SOLD dari web (true=ready, false=sold)
  final bool isActive;

  const MenuItem({
    required this.id,
    required this.name,
    required this.imageAsset,
    required this.imageUrl,
    required this.price,
    required this.category,
    this.description = '',
    this.rating = 4.6,
    this.isBestSeller = false,
    this.isNew = false,
    this.isRecommended = false,
    this.isActive = true,
  });

  factory MenuItem.fromJson(Map<String, dynamic> json) {
    final dynamic rawPrice = json['price'];
    final int parsedPrice = (rawPrice is int)
        ? rawPrice
        : int.tryParse((rawPrice ?? '0').toString()) ?? 0;

    final dynamic rawRating = json['rating'];
    final double parsedRating = (rawRating is num)
        ? rawRating.toDouble()
        : double.tryParse((rawRating ?? '4.6').toString()) ?? 4.6;

    final String rawImg = (json['imageUrl'] ??
            json['image'] ??
            json['photo'] ??
            json['gambar'] ??
            json['imagePath'] ??
            '')
        .toString()
        .trim();

    String fixedImg;
    if (rawImg.isEmpty) {
      fixedImg = '';
    } else if (rawImg.startsWith('http')) {
      fixedImg = rawImg;
    } else if (rawImg.startsWith('/uploads/')) {
      fixedImg = rawImg;
    } else {
      fixedImg = '/uploads/menu/$rawImg';
    }

    // ✅ dukung field berbeda dari backend
    final dynamic rawActive = json['isActive'] ?? json['isAvailable'] ?? json['active'];
    final bool parsedIsActive = rawActive == null ? true : (rawActive == true);

    return MenuItem(
      id: (json['_id'] ?? json['id']).toString(),
      name: (json['name'] ?? '').toString(),
      price: parsedPrice,
      category: (json['category'] ?? '').toString(),
      description: (json['description'] ?? '').toString(),
      imageUrl: fixedImg,

      isBestSeller: json['isBestSeller'] == true,
      isNew: json['isNewItem'] == true,
      isRecommended: json['isRecommended'] == true,

      imageAsset: 'assets/images/placeholder.jpg',
      rating: parsedRating,

      isActive: parsedIsActive,
    );
  }
}
