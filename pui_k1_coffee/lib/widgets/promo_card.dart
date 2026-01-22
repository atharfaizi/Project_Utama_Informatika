import 'package:flutter/material.dart';
import '../app_state.dart';

class PromoCard extends StatelessWidget {
  const PromoCard({super.key});

  @override
  Widget build(BuildContext context) {
    final banner = AppState.I.currentBanner;

    return Card(
      child: ListTile(
        leading: Text(
          banner.emoji,
          style: const TextStyle(fontSize: 28),
        ),
        title: Text(
          banner.title,
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        subtitle: Text(banner.subtitle),
      ),
    );
  }
}
