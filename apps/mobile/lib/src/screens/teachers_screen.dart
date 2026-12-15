import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/session_store.dart';

class TeachersScreen extends StatelessWidget {
  const TeachersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('المقرئون المعتمدون')),
      body: FutureBuilder(
        future: context.read<SessionStore>().teachers(),
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return const Center(child: Text('تعذر تحميل قائمة المقرئين'));
          }
          final teachers = snapshot.data ?? [];
          if (teachers.isEmpty) {
            return const Center(child: Text('لا يوجد مقرئون متاحون حاليًا'));
          }
          return ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: teachers.length,
            itemBuilder: (_, index) {
              final teacher = teachers[index];
              final available = teacher['availabilityStatus'] == 'AVAILABLE';
              return Card(
                child: ListTile(
                  leading: const CircleAvatar(child: Icon(Icons.person_rounded)),
                  title: Text(teacher['displayName'].toString()),
                  subtitle: Text(available ? 'متاح الآن' : 'لديه مواعيد متاحة'),
                  trailing: FilledButton.tonal(
                    onPressed: () {},
                    child: const Text('عرض'),
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

