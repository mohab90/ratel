import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/session_store.dart';

class GroupsScreen extends StatelessWidget {
  const GroupsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('حلقات التجويد')),
      body: FutureBuilder(
        future: context.read<SessionStore>().groups(),
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return const Center(child: Text('تعذر تحميل الحلقات'));
          }
          final groups = snapshot.data ?? [];
          if (groups.isEmpty) return const Center(child: Text('لا توجد حلقات مفتوحة حاليًا'));
          return ListView.separated(
            padding: const EdgeInsets.all(12),
            itemCount: groups.length,
            separatorBuilder: (_, __) => const SizedBox(height: 8),
            itemBuilder: (_, index) {
              final group = groups[index];
              return Card(
                child: ListTile(
                  title: Text(group['title'].toString()),
                  subtitle: Text('${group['level']} • يوم ${group['weekday']}'),
                  trailing: FilledButton.tonal(
                    onPressed: () async {
                      try {
                        await context.read<SessionStore>().joinGroup(group['id'].toString());
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('تم انضمامك للحلقة بنجاح')),
                          );
                        }
                      } catch (_) {
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('تعذر الانضمام للحلقة')),
                          );
                        }
                      }
                    },
                    child: const Text('انضمام'),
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

