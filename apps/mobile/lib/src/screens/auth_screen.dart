import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../state/session_store.dart';

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _phone = TextEditingController();
  final _name = TextEditingController();
  final _code = TextEditingController();
  String _section = 'MEN';
  bool _isAdult = false;
  bool _codeSent = false;
  bool _loading = false;
  String? _message;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Image.asset('assets/retel-logo.png', height: 112, fit: BoxFit.contain),
                  const SizedBox(height: 16),
                  Text('رِتــل', textAlign: TextAlign.center, style: Theme.of(context).textTheme.displaySmall?.copyWith(fontWeight: FontWeight.bold)),
                  Text(
                    'رَتِّلِ الْقُرْآنَ تَرْتِيلًا',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      color: const Color(0xFFB58D3A),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text('تعلم القرآن والتجويد في مجتمع خيرِي آمن', textAlign: TextAlign.center),
                  const SizedBox(height: 32),
                  TextField(
                    controller: _phone,
                    keyboardType: TextInputType.phone,
                    textDirection: TextDirection.ltr,
                    decoration: const InputDecoration(labelText: 'رقم الهاتف الدولي', hintText: '+201000000000', border: OutlineInputBorder()),
                  ),
                  if (_codeSent) ...[
                    const SizedBox(height: 16),
                    TextField(
                      controller: _name,
                      decoration: const InputDecoration(labelText: 'الاسم', border: OutlineInputBorder()),
                    ),
                    const SizedBox(height: 16),
                    DropdownButtonFormField<String>(
                      initialValue: _section,
                      decoration: const InputDecoration(labelText: 'القسم', border: OutlineInputBorder()),
                      items: const [
                        DropdownMenuItem(value: 'MEN', child: Text('قسم الرجال')),
                        DropdownMenuItem(value: 'WOMEN', child: Text('قسم النساء')),
                      ],
                      onChanged: (value) => setState(() => _section = value ?? 'MEN'),
                    ),
                    const SizedBox(height: 12),
                    CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      value: _isAdult,
                      title: const Text('أقر أنني أبلغ سن الرشد بحسب شروط الخدمة'),
                      onChanged: (value) => setState(() => _isAdult = value ?? false),
                    ),
                    TextField(
                      controller: _code,
                      keyboardType: TextInputType.number,
                      textDirection: TextDirection.ltr,
                      decoration: const InputDecoration(labelText: 'رمز التحقق من 6 أرقام', border: OutlineInputBorder()),
                    ),
                  ],
                  if (_message != null) ...[
                    const SizedBox(height: 12),
                    Text(_message!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
                  ],
                  const SizedBox(height: 20),
                  FilledButton(
                    onPressed: _loading ? null : _submit,
                    child: _loading
                        ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2))
                        : Text(_codeSent ? 'تأكيد الحساب' : 'إرسال رمز التحقق'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _submit() async {
    setState(() {
      _loading = true;
      _message = null;
    });
    final session = context.read<SessionStore>();
    try {
      if (!_codeSent) {
        final result = await session.requestOtp(_phone.text.trim());
        setState(() {
          _codeSent = true;
          _message = result['developmentCode'] == null
              ? 'تم إرسال الرمز إلى هاتفك'
              : 'رمز بيئة التطوير: ${result['developmentCode']}';
        });
      } else {
        await session.verifyOtp(
          phone: _phone.text.trim(),
          code: _code.text.trim(),
          name: _name.text.trim(),
          section: _section,
          isAdult: _isAdult,
        );
        if (mounted) context.go('/');
      }
    } on DioException catch (error) {
      final response = error.response?.data;
      setState(() => _message = response is Map && response['message'] != null ? response['message'].toString() : 'تعذر الاتصال بالخادم');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }
}

