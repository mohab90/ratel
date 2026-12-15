import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../state/session_store.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('ملفي الشخصي')),
      body: FutureBuilder(
        future: context.read<SessionStore>().profile(),
        builder: (context, snapshot) {
          final profile = snapshot.data;
          return ListView(
            padding: const EdgeInsets.all(18),
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    children: [
                      CircleAvatar(
                        radius: 35,
                        child: Text(
                          (profile?['name']?.toString().isNotEmpty ?? false)
                              ? profile!['name'].toString().substring(0, 1)
                              : 'ر',
                        ),
                      ),
                      const SizedBox(height: 10),
                      Text(profile?['name']?.toString() ?? 'مستخدم رِتل', style: Theme.of(context).textTheme.titleLarge),
                      Text(profile?['section'] == 'MEN' ? 'قسم الرجال' : 'قسم النساء'),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              _item(context, Icons.mic_rounded, 'تسميعاتي', 'المراجعات والتصحيحات', '/recitations'),
              _item(context, Icons.event_rounded, 'مواعيدي', 'الحجوزات والحلقات القادمة', '/appointments'),
              _item(context, Icons.settings_rounded, 'الإعدادات', 'الخصوصية والإشعارات', null),
              ListTile(
                leading: const Icon(Icons.logout_rounded),
                title: const Text('تسجيل الخروج'),
                onTap: () async {
                  await context.read<SessionStore>().logout();
                  if (context.mounted) context.go('/auth');
                },
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _item(BuildContext context, IconData icon, String title, String subtitle, String? route) {
    return Card(
      child: ListTile(
        leading: Icon(icon, color: const Color(0xFF0D7054)),
        title: Text(title),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_left_rounded),
        onTap: route == null ? null : () => context.push(route),
      ),
    );
  }
}

