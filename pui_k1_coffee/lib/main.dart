import 'package:flutter/material.dart';
import 'app_state.dart';
import 'splash/splash_screen.dart';
import 'screens/customer/customer_main_shell.dart';


void main() {
  WidgetsFlutterBinding.ensureInitialized();
  AppState.I.init(); // init AppState (load menu / theme / dll sesuai implementasimu)
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  ThemeData _lightTheme() {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      colorSchemeSeed: Colors.brown,
      scaffoldBackgroundColor: const Color(0xFFF8F5F2),

      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.brown,
        foregroundColor: Colors.white,
        centerTitle: true,
      ),

      // ✅ Flutter 3.38.3 -> ThemeData.cardTheme expects CardThemeData?
      cardTheme: CardThemeData(
        elevation: 6,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
        ),
      ),

      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide.none,
        ),
      ),

      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          minimumSize: const Size(double.infinity, 48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),

      navigationBarTheme: const NavigationBarThemeData(
        indicatorColor: Color(0xFFD7CCC8),
      ),
    );
  }

  ThemeData _darkTheme() {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorSchemeSeed: Colors.brown,
      scaffoldBackgroundColor: const Color(0xFF121212),

      appBarTheme: const AppBarTheme(
        backgroundColor: Color(0xFF1F1F1F),
        foregroundColor: Colors.white,
        centerTitle: true,
      ),

      // ✅ Flutter 3.38.3 -> CardThemeData
      cardTheme: CardThemeData(
        elevation: 4,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
        ),
      ),

      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFF1C1C1C),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide.none,
        ),
      ),

      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          minimumSize: const Size(double.infinity, 48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),

      navigationBarTheme: const NavigationBarThemeData(
        indicatorColor: Color(0xFF3E2723),
      ),
    );
  }
  @override
Widget build(BuildContext context) {
  return AnimatedBuilder(
    animation: AppState.I,
    builder: (_, __) {
      return MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'K1 Coffee',
        theme: _lightTheme(),
        darkTheme: _darkTheme(),
        themeMode: AppState.I.themeMode,

        initialRoute: '/',
        routes: {
          '/': (context) => SplashScreen(), // ← TANPA const
          '/home': (context) => const CustomerMainShell(),
        },
      );
    },
  );
}
}