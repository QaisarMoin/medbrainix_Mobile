import { Image } from 'expo-image';
import { StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';

import { fontFamily } from '@/constants/theme';
import { avatarColor, initials } from '@/utils/format';
import { Text } from './Text';

interface AvatarProps {
  name?: string | null;
  uri?: string | null;
  size?: number;
  style?: ViewStyle;
}

export const Avatar = ({ name, uri, size = 44, style }: AvatarProps) => {
  const backgroundColor = avatarColor(name);

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={
          [
            styles.base,
            { width: size, height: size, borderRadius: size / 2, backgroundColor },
            style,
          ] as StyleProp<ImageStyle>
        }
        contentFit="cover"
        transition={150}
        cachePolicy="memory-disk"
      />
    );
  }

  return (
    <View
      style={[
        styles.base,
        styles.fallback,
        { width: size, height: size, borderRadius: size / 2, backgroundColor },
        style,
      ]}
    >
      <Text
        color="#ffffff"
        style={{
          fontFamily: fontFamily.bold,
          fontSize: Math.max(11, size * 0.36),
          lineHeight: Math.max(13, size * 0.42),
        }}
      >
        {initials(name)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});