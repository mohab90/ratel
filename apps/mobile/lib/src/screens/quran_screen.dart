import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:just_audio/just_audio.dart';

import '../state/session_store.dart';

class QuranScreen extends StatefulWidget {
  const QuranScreen({super.key});

  @override
  State<QuranScreen> createState() => _QuranScreenState();
}

class _QuranScreenState extends State<QuranScreen> {
  int _surah = 1;
  int _ayah = 1;
  String _reciter = 'Alafasy_128kbps';
  Future<List<Map<String, dynamic>>>? _ayahs;
  final AudioPlayer _player = AudioPlayer();

  @override
  void dispose() {
    _player.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _ayahs ??= context.read<SessionStore>().quranAyahs(_surah);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('المصحف')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
            child: DropdownButtonFormField<int>(
              initialValue: _surah,
              decoration: const InputDecoration(
                labelText: 'السورة',
                border: OutlineInputBorder(),
              ),
              items: List.generate(
                114,
                (index) => DropdownMenuItem(
                  value: index + 1,
                  child: Text('سورة رقم ${index + 1}'),
                ),
              ),
              onChanged: (value) {
                if (value == null) return;
                setState(() {
                  _surah = value;
                  _ayahs = context.read<SessionStore>().quranAyahs(value);
                });
              },
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: DropdownButtonFormField<String>(
              initialValue: _reciter,
              decoration: const InputDecoration(
                labelText: 'القارئ',
                border: OutlineInputBorder(),
              ),
              items: const [
                DropdownMenuItem(value: 'Alafasy_128kbps', child: Text('مشاري العفاسي')),
                DropdownMenuItem(value: 'Husary_128kbps', child: Text('محمود خليل الحصري')),
                DropdownMenuItem(value: 'Minshawy_Murattal_128kbps', child: Text('محمد صديق المنشاوي')),
                DropdownMenuItem(value: 'Abdul_Basit_Murattal_192kbps', child: Text('عبدالباسط عبدالصمد')),
                DropdownMenuItem(value: 'Ghamadi_40kbps', child: Text('سعد الغامدي')),
              ],
              onChanged: (value) {
                if (value != null) setState(() => _reciter = value);
              },
            ),
          ),
          Expanded(
            child: FutureBuilder<List<Map<String, dynamic>>>(
              future: _ayahs,
              builder: (context, snapshot) {
                if (snapshot.connectionState != ConnectionState.done) {
                  return const Center(child: CircularProgressIndicator());
                }
                if (snapshot.hasError) {
                  return const Center(
                    child: Padding(
                      padding: EdgeInsets.all(24),
                      child: Text(
                        'لم يتم ربط المصدر القرآني المعتمد بعد. النص غير منشور حتى اعتماد المصدر والترخيص.',
                        textAlign: TextAlign.center,
                      ),
                    ),
                  );
                }
                final ayahs = snapshot.data ?? const [];
                return ListView.separated(
                  padding: const EdgeInsets.all(20),
                  itemCount: ayahs.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (context, index) {
                    final ayah = ayahs[index];
                    final number = ayah['numberInSurah'] ?? index + 1;
                    return Card(
                      child: ListTile(
                        onTap: () => _playAyah(number as int),
                        trailing: Icon(
                          _ayah == number ? Icons.graphic_eq_rounded : Icons.play_circle_outline_rounded,
                          color: const Color(0xFF0D7054),
                        ),
                        title: Text(
                          ayah['text'].toString(),
                          textDirection: TextDirection.rtl,
                          textAlign: TextAlign.right,
                          style: const TextStyle(
                            fontSize: 22,
                            height: 1.8,
                          ),
                        ),
                        leading: CircleAvatar(child: Text(number.toString())),
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _playAyah(int ayah) async {
    final surah = _surah.toString().padLeft(3, '0');
    final verse = ayah.toString().padLeft(3, '0');
    setState(() => _ayah = ayah);
    await _player.setUrl(
      'https://everyayah.com/data/$_reciter/$surah$verse.mp3',
    );
    await _player.play();
  }
}
