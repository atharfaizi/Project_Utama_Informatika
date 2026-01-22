import 'dart:async';
import 'package:flutter/material.dart';
import '../../app_state.dart';
import '../../widgets/menu_card.dart';
import 'latte_art_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  Timer? _timer;
@override
void initState() {
  super.initState();

  // LOAD MENU SETELAH FRAME PERTAMA (AMAN)
  WidgetsBinding.instance.addPostFrameCallback((_) {
    if (AppState.I.menus.isEmpty) {
      AppState.I.loadMenus();
    }
  });

  _timer = Timer.periodic(const Duration(seconds: 4), (_) {
    if (!mounted) return;
    AppState.I.nextBanner();
  });
}

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.I,
      builder: (_, __) {
        final banner = AppState.I.currentBanner;

        final all = AppState.I.menus;
        final recs = all.where((m) => m.isRecommended).take(6).toList();
        final shown = recs.isNotEmpty ? recs : all.take(6).toList();

        return Scaffold(
          appBar: AppBar(title: const Text('K1 Coffee')),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              TextField(
                onChanged: AppState.I.setSearchQuery,
                decoration: InputDecoration(
                  hintText: 'Cari menu favorit kamu...',
                  prefixIcon: const Icon(Icons.search),
                  suffixIcon: AppState.I.searchQuery.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.close),
                          onPressed: AppState.I.clearSearch,
                        )
                      : null,
                ),
              ),
              const SizedBox(height: 16),

              Card(
                child: ListTile(
                  leading: Text(banner.emoji, style: const TextStyle(fontSize: 28)),
                  title: Text(banner.title),
                  subtitle: Text(banner.subtitle),
                ),
              ),
              const SizedBox(height: 20),

              ElevatedButton.icon(
                icon: const Icon(Icons.camera_alt),
                label: const Text('Latte Art Challenge'),
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => const LatteArtScreen()),
                  );
                },
              ),
              const SizedBox(height: 20),

              const Text(
                'Recommended Today',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),

              if (shown.isEmpty)
                const Text('Menu belum tersedia. Cek koneksi server ya.')
              else
                SizedBox(
                  height: 260,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: shown.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 12),
                    itemBuilder: (_, i) => SizedBox(
                      width: 180,
                      child: MenuCard(item: shown[i]),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}
