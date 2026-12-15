import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/session_store.dart';

class RecitationsScreen extends StatelessWidget {
  const RecitationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('تسميعاتي')),
      body: FutureBuilder(
        future: context.read<SessionStore>().recitations(),
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
          if (snapshot.hasError) return const Center(child: Text('تعذر تحميل التسميعات'));
          final items = snapshot.data ?? [];
          if (items.isEmpty) return const Center(child: Text('لم ترسل تسميعًا بعد'));
          return ListView.builder(
            padding: const EdgeInsets.all(14),
            itemCount: items.length,
            itemBuilder: (_, index) {
              final item = items[index];
              final feedback = item['feedback'] as List? ?? [];
              return Card(
                child: ListTile(
                  leading: const CircleAvatar(child: Icon(Icons.mic_rounded)),
                  title: Text('السورة ${item['surahFrom']} • الآيات ${item['ayahFrom']}–${item['ayahTo']}'),
                  subtitle: Text('${item['status']} • ${feedback.length} ملاحظة'),
                  trailing: feedback.isNotEmpty ? const Chip(label: Text('تم التصحيح')) : const Chip(label: Text('قيد المراجعة')),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

