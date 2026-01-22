import 'dart:async';
import 'package:flutter/material.dart';
import '../../app_state.dart';
import '../../models/menu_item.dart';
import '../../widgets/menu_card.dart';
import '../../widgets/fade_in.dart';

class MenuScreen extends StatefulWidget {
  const MenuScreen({super.key});

  @override
  State<MenuScreen> createState() => _MenuScreenState();
}

class _MenuScreenState extends State<MenuScreen> {
  Timer? _poll;

  @override
  void initState() {
    super.initState();
    AppState.I.clearSearch();

    // ✅ load awal (biar menu baru & status SOLD/READY langsung kebaca)
    AppState.I.loadMenus();

    // ✅ realtime-ish: refresh tiap 4 detik
    _poll = Timer.periodic(const Duration(seconds: 4), (_) {
      AppState.I.loadMenus();
    });
  }

  @override
  void dispose() {
    _poll?.cancel();
    super.dispose();
  }

  List<MenuItem> _byCat(String cat) {
    final q = AppState.I.searchQuery.toLowerCase();

    // ✅ aman: bandingkan kategori pakai lowercase
    final base = AppState.I.menus
        .where((m) => m.category.toLowerCase() == cat.toLowerCase())
        .toList();

    if (q.isEmpty) return base;

    return base
        .where((m) =>
            m.name.toLowerCase().contains(q) ||
            m.description.toLowerCase().contains(q))
        .toList();
  }

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 5,
      child: AnimatedBuilder(
        animation: AppState.I,
        builder: (_, __) {
          if (AppState.I.menuLoading) {
            return const Scaffold(
              body: Center(child: CircularProgressIndicator()),
            );
          }

          return Scaffold(
            appBar: AppBar(
              title: const Text('Menu'),
              bottom: const TabBar(
                isScrollable: true,
                tabs: [
                  Tab(text: 'Coffee ☕'),
                  Tab(text: 'Milk Based 🥛'),
                  Tab(text: 'Mocktail 🍹'),
                  Tab(text: 'Tea 🍵'),
                  Tab(text: 'Snack 🥐'),
                ],
              ),
            ),
            body: TabBarView(
              children: [
                _grid(_byCat('coffee')),
                _grid(_byCat('milkbased')),
                _grid(_byCat('mocktail')),
                _grid(_byCat('tea')),
                _grid(_byCat('snack')),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _grid(List<MenuItem> list) {
    if (list.isEmpty) {
      return const Center(
        child: Text(
          'Menu tidak ditemukan',
          style: TextStyle(color: Colors.grey),
        ),
      );
    }

    return GridView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: list.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        childAspectRatio: 0.75,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
      ),
      itemBuilder: (_, i) => FadeIn(
        child: MenuCard(item: list[i]),
      ),
    );
  }
}
