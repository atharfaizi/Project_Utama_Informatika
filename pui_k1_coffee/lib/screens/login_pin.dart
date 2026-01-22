import 'package:flutter/material.dart';

class LoginPinScreen extends StatefulWidget {
  const LoginPinScreen({super.key});

  @override
  State<LoginPinScreen> createState() => _LoginPinScreenState();
}

class _LoginPinScreenState extends State<LoginPinScreen> {
  final pinController = TextEditingController();
  String? error;

  final correctPin = "1234"; // bebas diganti

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text("PIN Kasir / Admin")),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.lock, size: 64),
            const SizedBox(height: 16),

            TextField(
              controller: pinController,
              maxLength: 4,
              obscureText: true,
              keyboardType: TextInputType.number,
              decoration: InputDecoration(
                labelText: "Masukkan PIN",
                border: const OutlineInputBorder(),
                errorText: error,
              ),
            ),
            const SizedBox(height: 16),

            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: () {
                  if (pinController.text == correctPin) {
                    Navigator.pushNamed(context, "/login-admin");
                  } else {
                    setState(() => error = "PIN salah");
                  }
                },
                child: const Text("Lanjut"),
              ),
            )
          ],
        ),
      ),
    );
  }
}
