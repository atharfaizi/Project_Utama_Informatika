import 'package:flutter/material.dart';

class LatteArtScreen extends StatelessWidget {
  /// Optional dulu (biar home bisa manggil tanpa kamera)
  final List<dynamic>? cameras;

  const LatteArtScreen({super.key, this.cameras});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Latte Art Challenge'),
      ),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: const [
            Icon(Icons.camera_alt, size: 64, color: Colors.brown),
            SizedBox(height: 16),
            Text(
              'Latte Art Challenge',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            SizedBox(height: 8),
            Text(
              'Coming Soon 🚀',
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}
