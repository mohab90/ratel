import 'dart:async';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:just_audio/just_audio.dart';
import 'package:path_provider/path_provider.dart';
import 'package:provider/provider.dart';
import 'package:record/record.dart';
import 'package:url_launcher/url_launcher.dart';

import '../state/session_store.dart';

class RecitationScreen extends StatefulWidget {
  const RecitationScreen({super.key});

  @override
  State<RecitationScreen> createState() => _RecitationScreenState();
}

class _RecitationScreenState extends State<RecitationScreen> {
  bool _recording = false;
  bool _uploading = false;
  bool _requestingImmediate = false;
  String? _teacherId;
  String? _recordingPath;
  String? _message;
  int _surah = 1;
  int _ayahFrom = 1;
  int _ayahTo = 1;
  final _recorder = AudioRecorder();
  final _player = AudioPlayer();
  Timer? _immediateTimer;

  @override
  void dispose() {
    _recorder.dispose();
    _player.dispose();
    _immediateTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('تسميع جديد')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<int>(
              initialValue: _surah,
              decoration: const InputDecoration(labelText: 'السورة', border: OutlineInputBorder()),
              items: const [
                DropdownMenuItem(value: 1, child: Text('الفاتحة')),
                DropdownMenuItem(value: 36, child: Text('يس')),
                DropdownMenuItem(value: 67, child: Text('الملك')),
              ],
              onChanged: (value) => setState(() {
                _surah = value ?? 1;
                _ayahFrom = 1;
                _ayahTo = 1;
              }),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextFormField(
                    initialValue: '1',
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'من آية', border: OutlineInputBorder()),
                    onChanged: (value) => _ayahFrom = int.tryParse(value) ?? 1,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: TextFormField(
                    initialValue: '1',
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'إلى آية', border: OutlineInputBorder()),
                    onChanged: (value) => _ayahTo = int.tryParse(value) ?? 1,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            FutureBuilder(
              future: context.read<SessionStore>().teachers(),
              builder: (context, snapshot) {
                final teachers = snapshot.data ?? [];
                return DropdownButtonFormField<String>(
                  initialValue: _teacherId,
                  decoration: const InputDecoration(labelText: 'المقرئ المعتمد', border: OutlineInputBorder()),
                  items: teachers.map((teacher) => DropdownMenuItem(
                    value: teacher['id'].toString(),
                    child: Text(teacher['displayName'].toString()),
                  )).toList(),
                  onChanged: (value) => setState(() => _teacherId = value),
                );
              },
            ),
            const SizedBox(height: 24),
            const Text('المقرئ المستهدف والمقطع يحددانه قبل بدء التسجيل.'),
            const Spacer(),
            Semantics(
              button: true,
              label: _recording ? 'إيقاف التسجيل' : 'بدء التسجيل',
              child: GestureDetector(
                onTap: _uploading ? null : _toggleRecording,
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  width: 120,
                  height: 120,
                  decoration: BoxDecoration(
                    color: _recording ? Colors.red.shade700 : const Color(0xFF0D7054),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(_recording ? Icons.stop_rounded : Icons.mic_rounded, color: Colors.white, size: 52),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              _recording ? 'جارٍ التسجيل… اضغط للإيقاف' : 'اضغط لبدء التسجيل',
              textAlign: TextAlign.center,
            ),
            if (_recordingPath != null && !_recording) ...[
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: _preview,
                icon: const Icon(Icons.play_arrow_rounded),
                label: const Text('الاستماع للتسجيل'),
              ),
            ],
            if (_message != null) ...[
              const SizedBox(height: 8),
              Text(
                _message!,
                textAlign: TextAlign.center,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ],
            const Spacer(),
            FilledButton(
              onPressed: _recording || _recordingPath == null || _teacherId == null || _uploading ? null : _submit,
              child: _uploading
                  ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : const Text('إرسال للمراجعة'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: _teacherId == null || _requestingImmediate || _recording
                  ? null
                  : _requestImmediate,
              icon: const Icon(Icons.wifi_calling_3_rounded),
              label: Text(_requestingImmediate ? 'بانتظار رد المقرئ…' : 'طلب تسميع فوري'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _toggleRecording() async {
    if (_recording) {
      final path = await _recorder.stop();
      setState(() {
        _recording = false;
        _recordingPath = path;
      });
      return;
    }
    if (!await _recorder.hasPermission()) {
      setState(() => _message = 'يجب السماح باستخدام الميكروفون');
      return;
    }
    final directory = await getTemporaryDirectory();
    final path = '${directory.path}/retel-${DateTime.now().millisecondsSinceEpoch}.m4a';
    await _recorder.start(
      const RecordConfig(encoder: AudioEncoder.aacLc),
      path: path,
    );
    setState(() {
      _recording = true;
      _recordingPath = null;
      _message = null;
    });
  }

  Future<void> _preview() async {
    final path = _recordingPath;
    if (path == null) return;
    await _player.setFilePath(path);
    await _player.play();
  }

  Future<void> _submit() async {
    final path = _recordingPath;
    final teacherId = _teacherId;
    if (path == null || teacherId == null) return;
    setState(() {
      _uploading = true;
      _message = null;
    });
    try {
      await context.read<SessionStore>().submitRecitation(
        audioFile: File(path),
        teacherId: teacherId,
        surah: _surah,
        ayahFrom: _ayahFrom,
        ayahTo: _ayahTo,
      );
      if (mounted) {
        setState(() {
          _recordingPath = null;
          _message = 'تم إرسال التسجيل إلى المقرئ بنجاح';
        });
      }
    } on DioException catch (error) {
      setState(() => _message = error.response?.data is Map
          ? error.response?.data['message']?.toString()
          : 'تعذر رفع التسجيل. يمكنك المحاولة مجددًا دون إعادة التسجيل.');
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  Future<void> _requestImmediate() async {
    final teacherId = _teacherId;
    if (teacherId == null) return;
    setState(() {
      _requestingImmediate = true;
      _message = null;
    });
    try {
      final request = await context.read<SessionStore>().requestImmediate(
        teacherId: teacherId,
        surah: _surah,
        ayahFrom: _ayahFrom,
        ayahTo: _ayahTo,
      );
      final id = request['id'].toString();
      if (mounted) {
        setState(() => _message = 'تم إرسال الطلب للمقرئ لمدة ثلاث دقائق.');
      }
      _immediateTimer?.cancel();
      _immediateTimer = Timer.periodic(const Duration(seconds: 3), (_) async {
        try {
          final status = await context.read<SessionStore>().immediateStatus(id);
          final liveSession = status['liveSession'];
          if (liveSession is Map && liveSession['joinUrl'] != null) {
            _immediateTimer?.cancel();
            if (mounted) {
              setState(() => _requestingImmediate = false);
              await launchUrl(
                Uri.parse(liveSession['joinUrl'].toString()),
                mode: LaunchMode.externalApplication,
              );
            }
          } else if (status['status'] == 'REJECTED') {
            _immediateTimer?.cancel();
            if (mounted) {
              setState(() {
                _requestingImmediate = false;
                _message = 'رفض المقرئ الطلب الفوري. يمكنك إرسال تسميع غير متزامن.';
              });
            }
          } else if (DateTime.parse(status['expiresAt'].toString()).isBefore(DateTime.now())) {
            _immediateTimer?.cancel();
            if (mounted) {
              setState(() {
                _requestingImmediate = false;
                _message = 'انتهت مهلة الطلب الفوري.';
              });
            }
          }
        } on DioException catch (error) {
          _immediateTimer?.cancel();
          if (mounted) {
            setState(() {
              _requestingImmediate = false;
              _message = error.response?.data is Map
                  ? error.response?.data['message']?.toString()
                  : 'تعذر متابعة الطلب الفوري.';
            });
          }
        }
      });
    } on DioException catch (error) {
      if (mounted) {
        setState(() {
          _requestingImmediate = false;
          _message = error.response?.data is Map
              ? error.response?.data['message']?.toString()
              : 'تعذر إرسال الطلب الفوري.';
        });
      }
    }
  }
}
