import 'dart:convert';
import 'package:http/http.dart' as http;
import 'api_config.dart';

class ApiService {
  static String _extractMessage(String body) {
    try {
      final j = jsonDecode(body);
      if (j is Map && j['message'] != null) return j['message'].toString();
    } catch (_) {}
    return body;
  }

  // ================= MENU =================
  static Future<List<dynamic>> fetchMenuRaw({String? token}) async {
    final url = Uri.parse("${ApiConfig.baseUrl}/menu");
    final res = await http.get(url, headers: ApiConfig.headers(token: token));
    if (res.statusCode == 200) return jsonDecode(res.body) as List;
    throw Exception("Gagal ambil menu: ${_extractMessage(res.body)}");
  }

  // ================= AUTH (ADMIN/KASIR) =================
  static Future<Map<String, dynamic>> loginAdmin(String email, String password) async {
    // ✅ endpoint BACKEND yang akan kita buat: /api/admin/login
    final url = Uri.parse("${ApiConfig.baseUrl}/admin/login");
    final res = await http.post(
      url,
      headers: ApiConfig.headers(),
      body: jsonEncode({"email": email.trim(), "password": password}),
    );

    if (res.statusCode == 200 || res.statusCode == 201) {
      return jsonDecode(res.body) as Map<String, dynamic>;
    }
    throw Exception("Gagal login: ${_extractMessage(res.body)}");
  }

  // ================= ORDER =================
  static Future<Map<String, dynamic>> createOrder(
    Map<String, dynamic> body, {
    String? token,
  }) async {
    final url = Uri.parse("${ApiConfig.baseUrl}/orders");
    final res = await http.post(
      url,
      headers: ApiConfig.headers(token: token),
      body: jsonEncode(body),
    );
    if (res.statusCode == 201) return jsonDecode(res.body) as Map<String, dynamic>;
    throw Exception("Gagal membuat order: ${_extractMessage(res.body)}");
  }

  static Future<Map<String, dynamic>> fetchOrderById(String id, {String? token}) async {
    final url = Uri.parse("${ApiConfig.baseUrl}/orders/$id");
    final res = await http.get(url, headers: ApiConfig.headers(token: token));
    if (res.statusCode == 200) return jsonDecode(res.body) as Map<String, dynamic>;
    throw Exception("Gagal ambil order: ${_extractMessage(res.body)}");
  }

  static Future<List<dynamic>> fetchOrders({String? status, bool today = false, String? token}) async {
    final query = <String, String>{};
    if (status != null && status.trim().isNotEmpty) query['status'] = status.trim();
    if (today) query['today'] = 'true';

    final url = Uri.parse("${ApiConfig.baseUrl}/orders")
        .replace(queryParameters: query.isEmpty ? null : query);

    final res = await http.get(url, headers: ApiConfig.headers(token: token));
    if (res.statusCode == 200) return jsonDecode(res.body) as List;
    throw Exception("Gagal ambil orders: ${_extractMessage(res.body)}");
  }

  static Future<List<dynamic>> fetchTodayOrders({String? token}) async {
    return fetchOrders(today: true, token: token);
  }

  static Future<Map<String, dynamic>> updateOrderStatus(
    String id,
    String status, {
    String? token,
  }) async {
    final url = Uri.parse("${ApiConfig.baseUrl}/orders/$id/status");
    final res = await http.patch(
      url,
      headers: ApiConfig.headers(token: token),
      body: jsonEncode({"status": status}),
    );
    if (res.statusCode == 200) return jsonDecode(res.body) as Map<String, dynamic>;
    throw Exception("Gagal update status: ${_extractMessage(res.body)}");
  }

  // ✅ CANCEL order (PENDING -> CANCELLED)
  static Future<Map<String, dynamic>> cancelOrder(String id, {String? token}) async {
    final url = Uri.parse("${ApiConfig.baseUrl}/orders/$id/cancel");
    final res = await http.patch(url, headers: ApiConfig.headers(token: token));
    if (res.statusCode == 200) return jsonDecode(res.body) as Map<String, dynamic>;
    throw Exception("Gagal cancel order: ${_extractMessage(res.body)}");
  }

  // ✅ DELETE order (hapus dari DB) - hanya untuk PENDING/CANCELLED
  static Future<Map<String, dynamic>> deleteOrder(String id, {String? token}) async {
    final url = Uri.parse("${ApiConfig.baseUrl}/orders/$id");
    final res = await http.delete(url, headers: ApiConfig.headers(token: token));
    if (res.statusCode == 200) return jsonDecode(res.body) as Map<String, dynamic>;
    throw Exception("Gagal hapus order: ${_extractMessage(res.body)}");
  }

  // ================= REPORTS =================
  static Future<Map<String, dynamic>> fetchDoneHistory({
    String? startYmd, // "YYYY-MM-DD"
    String? endYmd,
    String? token,
  }) async {
    final query = <String, String>{};
    if (startYmd != null && startYmd.trim().isNotEmpty) query["start"] = startYmd.trim();
    if (endYmd != null && endYmd.trim().isNotEmpty) query["end"] = endYmd.trim();

    final url = Uri.parse("${ApiConfig.baseUrl}/reports/history")
        .replace(queryParameters: query.isEmpty ? null : query);

    final res = await http.get(url, headers: ApiConfig.headers(token: token));
    if (res.statusCode == 200) return jsonDecode(res.body) as Map<String, dynamic>;
    throw Exception("Gagal load history: ${_extractMessage(res.body)}");
  }

  static Future<Map<String, dynamic>> fetchRevenueDaily({
    String? startYmd, // "YYYY-MM-DD"
    String? endYmd,
    String? token,
  }) async {
    final query = <String, String>{};
    if (startYmd != null && startYmd.trim().isNotEmpty) query["start"] = startYmd.trim();
    if (endYmd != null && endYmd.trim().isNotEmpty) query["end"] = endYmd.trim();

    final url = Uri.parse("${ApiConfig.baseUrl}/reports/revenue/daily")
        .replace(queryParameters: query.isEmpty ? null : query);

    final res = await http.get(url, headers: ApiConfig.headers(token: token));
    if (res.statusCode == 200) return jsonDecode(res.body) as Map<String, dynamic>;
    throw Exception("Gagal revenue daily: ${_extractMessage(res.body)}");
  }

  static Future<Map<String, dynamic>> fetchRevenueMonthly({
    String? startYm, // "YYYY-MM"
    String? endYm,
    String? token,
  }) async {
    final query = <String, String>{};
    if (startYm != null && startYm.trim().isNotEmpty) query["start"] = startYm.trim();
    if (endYm != null && endYm.trim().isNotEmpty) query["end"] = endYm.trim();

    final url = Uri.parse("${ApiConfig.baseUrl}/reports/revenue/monthly")
        .replace(queryParameters: query.isEmpty ? null : query);

    final res = await http.get(url, headers: ApiConfig.headers(token: token));
    if (res.statusCode == 200) return jsonDecode(res.body) as Map<String, dynamic>;
    throw Exception("Gagal revenue monthly: ${_extractMessage(res.body)}");
  }

  // ================= MIDTRANS =================
  static Future<Map<String, dynamic>> createMidtransSnap(String orderId, {String? token}) async {
    final url = Uri.parse("${ApiConfig.baseUrl}/payments/midtrans/snap");
    final payload = {"orderId": orderId.trim()};

    final res = await http.post(
      url,
      headers: ApiConfig.headers(token: token),
      body: jsonEncode(payload),
    );

    if (res.statusCode != 200) {
      throw Exception("Gagal create snap (${res.statusCode}): ${_extractMessage(res.body)}");
    }
    return jsonDecode(res.body) as Map<String, dynamic>;
  }
}
