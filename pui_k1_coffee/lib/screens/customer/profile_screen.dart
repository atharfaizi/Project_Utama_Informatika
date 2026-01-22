import 'package:flutter/material.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              "Guest Customer",
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            Text(
              "Fitur Loyalty & Reward akan ditambahkan di sini.",
              style: TextStyle(color: Colors.grey.shade600),
            ),
            const SizedBox(height: 16),

            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: const [
                    Text("⭐ Loyalty (Coming Soon)", style: TextStyle(fontWeight: FontWeight.w700)),
                    SizedBox(height: 8),
                    Text("• Poin dari setiap transaksi"),
                    Text("• Tukar poin jadi diskon / free menu"),
                    Text("• Riwayat reward"),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 12),

            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: const [
                    Text("🎟️ Voucher & Promo", style: TextStyle(fontWeight: FontWeight.w700)),
                    SizedBox(height: 8),
                    Text("• Kode voucher harian"),
                    Text("• Promo jam tertentu"),
                    Text("• Info event K1 Coffee"),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
