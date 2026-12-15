import 'package:flutter_test/flutter_test.dart';
import 'package:retel/main.dart';
import 'package:provider/provider.dart';
import 'package:retel/src/state/session_store.dart';

void main() {
  testWidgets('shows the sign-in screen first', (tester) async {
    await tester.pumpWidget(
      ChangeNotifierProvider(
        create: (_) => SessionStore(),
        child: const RetelApp(),
      ),
    );
    await tester.pump();

    expect(find.text('رِتــل'), findsOneWidget);
    expect(find.text('رقم الهاتف الدولي'), findsOneWidget);
  });
}
