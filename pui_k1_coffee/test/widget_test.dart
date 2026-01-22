import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pui_k1_coffee/main.dart';

void main() {
  testWidgets('App starts and shows home screen',
      (WidgetTester tester) async {
    // Build app
    await tester.pumpWidget(const MyApp());

    // Verify MaterialApp exists
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
