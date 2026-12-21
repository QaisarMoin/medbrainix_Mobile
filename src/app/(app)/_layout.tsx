import { Tabs } from 'expo-router';
import { LayoutDashboard, Users, ClipboardList, UserCircle, Settings2 } from 'lucide-react-native';

import { useAppTheme } from '@/hooks/useAppTheme';

const secondaryScreenOptions = {
  tabBarItemStyle: { display: 'none' as const },
  tabBarStyle: { display: 'none' as const },
  tabBarButton: () => null,
};

export default function AppLayout() {
  const { colors } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: 'PlusJakartaSans_500Medium',
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="patients"
        options={{
          title: 'Patients',
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="queue"
        options={{
          title: 'Queue',
          tabBarIcon: ({ color, size }) => <ClipboardList size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <UserCircle size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="manage"
        options={{
          title: 'More',
          tabBarIcon: ({ color, size }) => <Settings2 size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="consultation/[patientId]" options={secondaryScreenOptions} />
      <Tabs.Screen name="consultations/[consultationId]" options={secondaryScreenOptions} />
      <Tabs.Screen name="patients/[id]" options={secondaryScreenOptions} />
      <Tabs.Screen name="patients/new" options={secondaryScreenOptions} />
      <Tabs.Screen name="patients/archive" options={secondaryScreenOptions} />
      <Tabs.Screen name="patients/[id]/edit" options={secondaryScreenOptions} />
      <Tabs.Screen name="patients/[id]/history" options={secondaryScreenOptions} />
      <Tabs.Screen name="patients/[id]/reports" options={secondaryScreenOptions} />
      <Tabs.Screen name="patients/[id]/transfer" options={secondaryScreenOptions} />
      <Tabs.Screen name="staff" options={secondaryScreenOptions} />
      <Tabs.Screen name="clinic" options={secondaryScreenOptions} />
      <Tabs.Screen name="catalog" options={secondaryScreenOptions} />
      <Tabs.Screen name="clinic-settings" options={secondaryScreenOptions} />
      <Tabs.Screen name="subscription" options={secondaryScreenOptions} />
      <Tabs.Screen name="tutorial" options={secondaryScreenOptions} />
      <Tabs.Screen name="doctor-profile" options={secondaryScreenOptions} />
      <Tabs.Screen name="whatsapp" options={secondaryScreenOptions} />
      <Tabs.Screen name="feedback" options={secondaryScreenOptions} />
    </Tabs>
  );
}
