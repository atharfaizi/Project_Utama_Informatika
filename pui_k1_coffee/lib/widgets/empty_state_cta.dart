import 'package:flutter/material.dart';

class EmptyStateCTA extends StatelessWidget {
  final String title;
  final String message;
  final String ctaText;
  final VoidCallback onTap;

  const EmptyStateCTA({
    super.key,
    required this.title,
    required this.message,
    required this.ctaText,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.inbox, size: 64, color: Colors.grey),
            const SizedBox(height: 12),
            Text(
              title,
              style: Theme.of(context)
                  .textTheme
                  .titleMedium
                  ?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.grey),
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: onTap,
              child: Text(ctaText),
            ),
          ],
        ),
      ),
    );
  }
}
