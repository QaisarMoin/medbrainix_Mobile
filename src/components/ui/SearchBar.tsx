import { Search, X } from 'lucide-react-native';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { HIT_SLOP, radii, spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Input } from './Input';

interface SearchBarProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  style?: ViewStyle;
  autoFocus?: boolean;
}

export const SearchBar = ({
  value,
  onChangeText,
  placeholder = 'Search',
  style,
  autoFocus,
}: SearchBarProps) => {
  const { colors } = useAppTheme();

  return (
    <Input
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      autoFocus={autoFocus}
      autoCorrect={false}
      returnKeyType="search"
      leftIcon={<Search size={18} color={colors.textMuted} />}
      rightSlot={
        value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            hitSlop={HIT_SLOP}
            onPress={() => onChangeText('')}
          >
            <View style={[styles.clear, { backgroundColor: colors.surfaceMuted }]}>
              <X size={13} color={colors.textSecondary} />
            </View>
          </Pressable>
        ) : null
      }
      containerStyle={style}
    />
  );
};

const styles = StyleSheet.create({
  clear: {
    width: 20,
    height: 20,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});