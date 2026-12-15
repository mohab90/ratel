import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/session_store.dart';

class MessagesScreen extends StatelessWidget {
  const MessagesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('الرسائل')),
      body: FutureBuilder(
        future: context.read<SessionStore>().conversations(),
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
          if (snapshot.hasError) return const Center(child: Text('تعذر تحميل المحادثات'));
          final items = snapshot.data ?? [];
          if (items.isEmpty) return const Center(child: Text('لا توجد محادثات بعد'));
          return ListView.builder(
            itemCount: items.length,
            itemBuilder: (_, index) {
              final conversation = items[index];
              final messages = conversation['messages'] as List? ?? [];
              return ListTile(
                leading: const CircleAvatar(child: Icon(Icons.person_rounded)),
                title: const Text('محادثة تعليمية'),
                subtitle: Text(messages.isEmpty ? 'لا توجد رسائل' : ((messages.first as Map)['body']?.toString() ?? 'رسالة صوتية')),
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ChatScreen(conversationId: conversation['id'].toString()))),
              );
            },
          );
        },
      ),
    );
  }
}

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.conversationId});
  final String conversationId;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _controller = TextEditingController();
  bool _sending = false;

  Future<List<Map<String, dynamic>>> get _messages => context.read<SessionStore>().messages(widget.conversationId);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('المحادثة')),
      body: Column(
        children: [
          Expanded(
            child: FutureBuilder(
              future: _messages,
              builder: (context, snapshot) {
                final messages = snapshot.data ?? [];
                return ListView(
                  reverse: true,
                  padding: const EdgeInsets.all(14),
                  children: messages.reversed.map((message) => Align(
                    alignment: Alignment.centerLeft,
                    child: Card(child: Padding(padding: const EdgeInsets.all(12), child: Text(message['body']?.toString() ?? 'رسالة صوتية'))),
                  )).toList(),
                );
              },
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Expanded(child: TextField(controller: _controller, decoration: const InputDecoration(hintText: 'اكتب رسالة قصيرة…', border: OutlineInputBorder()))),
                const SizedBox(width: 8),
                IconButton.filled(
                  onPressed: _sending ? null : _send,
                  icon: const Icon(Icons.send_rounded),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _send() async {
    final text = _controller.text.trim();
    if (text.isEmpty) return;
    setState(() => _sending = true);
    await context.read<SessionStore>().sendMessage(widget.conversationId, text);
    _controller.clear();
    if (mounted) setState(() => _sending = false);
  }
}

