import 'package:go_router/go_router.dart';

import 'screens/auth_screen.dart';
import 'screens/home_screen.dart';
import 'screens/recitation_screen.dart';
import 'screens/teachers_screen.dart';
import 'screens/groups_screen.dart';
import 'screens/quran_screen.dart';
import 'screens/profile_screen.dart';
import 'screens/recitations_screen.dart';
import 'screens/appointments_screen.dart';
import 'screens/messages_screen.dart';
import 'screens/notifications_screen.dart';
import 'state/session_store.dart';

GoRouter createAppRouter(SessionStore session) => GoRouter(
      initialLocation: '/auth',
      refreshListenable: session,
      redirect: (_, state) {
        if (session.isRestoring) return null;
        final signedIn = session.accessToken != null;
        final signingIn = state.uri.path == '/auth';
        if (!signedIn && !signingIn) return '/auth';
        if (signedIn && signingIn) return '/';
        return null;
      },
      routes: [
        GoRoute(path: '/auth', builder: (_, __) => const AuthScreen()),
        GoRoute(path: '/', builder: (_, __) => const HomeScreen()),
        GoRoute(path: '/teachers', builder: (_, __) => const TeachersScreen()),
        GoRoute(path: '/recitation', builder: (_, __) => const RecitationScreen()),
        GoRoute(path: '/groups', builder: (_, __) => const GroupsScreen()),
        GoRoute(path: '/quran', builder: (_, __) => const QuranScreen()),
        GoRoute(path: '/profile', builder: (_, __) => const ProfileScreen()),
        GoRoute(path: '/recitations', builder: (_, __) => const RecitationsScreen()),
        GoRoute(path: '/appointments', builder: (_, __) => const AppointmentsScreen()),
        GoRoute(path: '/messages', builder: (_, __) => const MessagesScreen()),
        GoRoute(path: '/notifications', builder: (_, __) => const NotificationsScreen()),
      ],
    );

