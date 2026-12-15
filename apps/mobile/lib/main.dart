import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:provider/provider.dart';

import 'src/app.dart';
import 'src/state/session_store.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(
    ChangeNotifierProvider(
      create: (_) => SessionStore()..restore(),
      child: const RetelApp(),
    ),
  );
}

class RetelApp extends StatefulWidget {
  const RetelApp({super.key});

  @override
  State<RetelApp> createState() => _RetelAppState();
}

class _RetelAppState extends State<RetelApp> {
  late final appRouter = createAppRouter(context.read<SessionStore>());

  @override
  void dispose() {
    appRouter.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'رِتل',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar'), Locale('en')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: RetelTheme.light,
      routerConfig: appRouter,
    );
  }
}

class RetelTheme {
  static final light = ThemeData(
    useMaterial3: true,
    fontFamily: 'Arial',
    colorScheme: ColorScheme.fromSeed(
      seedColor: const Color(0xFF0D7054),
      primary: const Color(0xFF0D7054),
      secondary: const Color(0xFFB58D3A),
      surface: const Color(0xFFFFFBF2),
    ),
    scaffoldBackgroundColor: const Color(0xFFFFFBF2),
    appBarTheme: const AppBarTheme(
      backgroundColor: Color(0xFFFFFBF2),
      foregroundColor: Color(0xFF164B3C),
      centerTitle: true,
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(52),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
      ),
    ),
  );
}

