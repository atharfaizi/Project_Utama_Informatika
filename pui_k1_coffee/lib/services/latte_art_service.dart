import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;

class LatteArtService {
  static const String baseUrl = "http://10.0.2.2:4000/api/latte";

  static Future<Map<String, dynamic>> uploadAndScore(File image) async {
    final uri = Uri.parse("$baseUrl/score");
    final request = http.MultipartRequest("POST", uri);

    request.files.add(
      await http.MultipartFile.fromPath("image", image.path),
    );

    final streamed = await request.send();
    final res = await http.Response.fromStream(streamed);

    if (res.statusCode == 200) {
      return jsonDecode(res.body) as Map<String, dynamic>;
    } else {
      throw Exception("AI Latte gagal: ${res.body}");
    }
  }

  static Future<List<dynamic>> fetchHistory() async {
    final url = Uri.parse("$baseUrl/history");
    final res = await http.get(url);

    if (res.statusCode == 200) {
      return jsonDecode(res.body) as List;
    } else {
      throw Exception("Gagal ambil history: ${res.body}");
    }
  }

  static Future<List<dynamic>> fetchRanking() async {
    final url = Uri.parse("$baseUrl/ranking");
    final res = await http.get(url);

    if (res.statusCode == 200) {
      return jsonDecode(res.body) as List;
    } else {
      throw Exception("Gagal ambil ranking: ${res.body}");
    }
  }
}

