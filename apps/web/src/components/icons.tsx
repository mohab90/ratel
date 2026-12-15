type IconProps = { name: 'home' | 'teacher' | 'quran' | 'group' | 'profile' | 'message' | 'bell' | 'mic' | 'calendar' | 'search' | 'arrow'; size?: number };

export function Icon({ name, size = 22 }: IconProps) {
  const paths: Record<IconProps['name'], React.ReactNode> = {
    home: <><path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></>,
    teacher: <><path d="M4 4.5 12 2l8 2.5v9c0 4-3.5 6.6-8 8.5-4.5-1.9-8-4.5-8-8.5z" /><path d="m8 9 4 2.2L16 9M8 13l4 2.2 4-2.2" /></>,
    quran: <><path d="M3 5c3-1 6-.5 9 2v14c-3-2.5-6-3-9-2zM21 5c-3-1-6-.5-9 2v14c3-2.5 6-3 9-2z" /></>,
    group: <><circle cx="12" cy="12" r="10" /><circle cx="8.5" cy="10" r="2" /><circle cx="15.5" cy="10" r="2" /><path d="M4.8 17c1-2.2 2.4-3.2 3.7-3.2M19.2 17c-1-2.2-2.4-3.2-3.7-3.2M10 18h4" /></>,
    profile: <><circle cx="12" cy="7" r="4" /><path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7" /></>,
    message: <><path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.2 9.2 0 0 1-4-.9L3 21l1.8-4.6A8.5 8.5 0 1 1 21 11.5z" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
    search: <><circle cx="10.5" cy="10.5" r="7" /><path d="m16 16 5 5" /></>,
    arrow: <path d="m9 18 6-6-6-6" />
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{paths[name]}</svg>;
}

