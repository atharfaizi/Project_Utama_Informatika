class ApiConfig {
  static const bool useEmulator = true; // emulator

  static const String emulatorBaseUrl = "http://172.25.96.1:4000/api";
  static const String phoneBaseUrl    = "http://192.168.1.7:4000/api"; // nanti untuk HP

  static String get baseUrl => useEmulator ? emulatorBaseUrl : phoneBaseUrl;

  static Map<String, String> headers({String? token}) {
    final h = <String, String>{"Content-Type": "application/json"};
    if (token != null && token.trim().isNotEmpty) {
      h["Authorization"] = "Bearer $token";
    }
    return h;
  }
}
