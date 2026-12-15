import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import 'package:dio/dio.dart';
import 'package:url_launcher/url_launcher.dart';

import '../state/session_store.dart';

class AppointmentsScreen extends StatelessWidget {
  const AppointmentsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('مواعيدي')),
      body: FutureBuilder(
        future: context.read<SessionStore>().bookings(),
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
          if (snapshot.hasError) return const Center(child: Text('تعذر تحميل المواعيد'));
          final items = snapshot.data ?? [];
          if (items.isEmpty) return const Center(child: Text('لا توجد مواعيد محجوزة'));
          return ListView(
            padding: const EdgeInsets.all(14),
            children: items.map((booking) {
              final startsAt = DateTime.parse((booking['slot'] as Map)['startsAt'].toString()).toLocal();
              return Card(
                child: ListTile(
                  leading: const CircleAvatar(child: Icon(Icons.event_rounded)),
                  title: Text(booking['serviceType'] == 'TASMEE' ? 'جلسة تسميع فردية' : 'جلسة تجويد فردية'),
                  subtitle: Text(DateFormat('EEEE d MMMM • h:mm a', 'ar').format(startsAt)),
                  trailing: Chip(label: Text(booking['status'].toString())),
                  onTap: booking['status'] != 'CONFIRMED'
                      ? null
                      : () async {
                          try {
                            final session = await context
                                .read<SessionStore>()
                                .liveSession(booking['id'].toString());
                            await launchUrl(
                              Uri.parse(session['joinUrl'].toString()),
                              mode: LaunchMode.externalApplication,
                            );
                          } on DioException catch (error) {
                            if (!context.mounted) return;
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  error.response?.data is Map
                                      ? error.response?.data['message']?.toString() ?? 'تعذر فتح الجلسة'
                                      : 'تعذر فتح الجلسة',
                                ),
                              ),
                            );
                          }
                        },
                ),
              );
            }).toList(),
          );
        },
      ),
    );
  }
}

