import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('رِتل'),
        actions: [
          IconButton(
            onPressed: () => context.push('/messages'),
            tooltip: 'الرسائل',
            icon: const Icon(Icons.chat_bubble_outline_rounded),
          ),
          IconButton(
            onPressed: () => context.push('/notifications'),
            tooltip: 'الإشعارات',
            icon: const Icon(Icons.notifications_none_rounded),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text('السلام عليكم', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 4),
          const Text('ما الذي تود تعلمه اليوم؟'),
          const SizedBox(height: 20),
          _FeatureCard(
            icon: Icons.mic_rounded,
            title: 'سَمِّع الآن',
            subtitle: 'سجل تسميعك أو أرسل طلبًا فوريًا',
            color: const Color(0xFF0D7054),
            onTap: () => context.push('/recitation'),
          ),
          _FeatureCard(
            icon: Icons.workspace_premium_rounded,
            title: 'المقرئون المتاحون',
            subtitle: 'ابحث في قسمك عن مقرئ معتمد',
            color: const Color(0xFF387E6F),
            onTap: () => context.push('/teachers'),
          ),
          _FeatureCard(
            icon: Icons.diversity_3_rounded,
            title: 'حلقات التجويد',
            subtitle: 'انضم إلى مجموعة أسبوعية مجانية',
            color: const Color(0xFFB58D3A),
            onTap: () => context.push('/groups'),
          ),
          _FeatureCard(
            icon: Icons.menu_book_rounded,
            title: 'المصحف',
            subtitle: 'اختر السورة والآيات لبدء التسميع',
            color: const Color(0xFF4B6F92),
            onTap: () => context.push('/quran'),
          ),
          const SizedBox(height: 24),
          Text('حالة رحلتك', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          const Card(child: ListTile(
            leading: Icon(Icons.auto_graph_rounded),
            title: Text('ابدأ أول تسميع لك'),
            subtitle: Text('ستظهر مراجعاتك وتقدمك هنا'),
          )),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: 0,
        onDestinationSelected: (index) {
          const routes = ['/', '/teachers', '/quran', '/groups', '/profile'];
          if (index != 0) context.push(routes[index]);
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_rounded), label: 'الرئيسية'),
          NavigationDestination(icon: Icon(Icons.person_search_rounded), label: 'المقرئون'),
          NavigationDestination(icon: Icon(Icons.menu_book_rounded), label: 'المصحف'),
          NavigationDestination(icon: Icon(Icons.groups_rounded), label: 'الحلقات'),
          NavigationDestination(icon: Icon(Icons.person_rounded), label: 'حسابي'),
        ],
      ),
    );
  }
}

class _FeatureCard extends StatelessWidget {
  const _FeatureCard({required this.icon, required this.title, required this.subtitle, required this.color, required this.onTap});

  final IconData icon;
  final String title;
  final String subtitle;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        leading: CircleAvatar(backgroundColor: color.withValues(alpha: 0.12), foregroundColor: color, child: Icon(icon)),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_left_rounded),
        onTap: onTap,
      ),
    );
  }
}

