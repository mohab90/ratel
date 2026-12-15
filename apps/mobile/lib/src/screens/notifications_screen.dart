import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/session_store.dart';

class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  String _title(String type) {
    return switch (type) {
      'RECITATION_RECEIVED' => 'وصل تسميع جديد',
      'RECITATION_REVIEWED' => 'تصحيح جديد لتسميعك',
      'BOOKING_CONFIRMED' => 'تم تأكيد الموعد',
      'GROUP_JOINED' => 'تم انضمامك للحلقة',
      'MESSAGE_RECEIVED' => 'لديك رسالة جديدة',
      'TEACHER_APPLICATION_UPDATED' => 'تحديث في طلب الاعتماد',
      'IMMEDIATE_REQUEST' => 'طلب تسميع فوري',
      'IMMEDIATE_ACCEPTED' => 'قبل المقرئ طلب التسميع',
      'IMMEDIATE_REJECTED' => 'تعذر قبول الطلب الفوري',
      _ => 'تحديث من رِتل',
    };
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('الإشعارات')),
      body: FutureBuilder(
        future: context.read<SessionStore>().notifications(),
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
          if (snapshot.hasError) return const Center(child: Text('تعذر تحميل الإشعارات'));
          final items = snapshot.data ?? [];
          if (items.isEmpty) return const Center(child: Text('لا توجد إشعارات'));
          return ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: items.length,
            itemBuilder: (_, index) {
              final notification = items[index];
              final unread = notification['readAt'] == null;
              return Card(
                child: ListTile(
                  leading: CircleAvatar(
                    backgroundColor: unread ? const Color(0xFFDFF1E7) : null,
                    child: const Icon(Icons.notifications_rounded),
                  ),
                  title: Text(_title(notification['type'].toString())),
                  subtitle: Text(unread ? 'غير مقروء' : 'مقروء'),
                  onTap: () => context.read<SessionStore>().markNotificationRead(notification['id'].toString()),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

