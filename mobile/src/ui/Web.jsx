// WebView على الهاتف، و iframe على الويب
import { Platform, View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function Web({ uri, style }) {
  if (Platform.OS === 'web') return <View style={[{ flex: 1 }, style]}><iframe src={uri} style={{ border: 0, width: '100%', height: '100%' }} allow="autoplay" /></View>;
  return (
    <WebView source={{ uri }} style={[{ flex: 1, backgroundColor: '#000' }, style]} originWhitelist={['*']} allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false} setSupportMultipleWindows={false} />
  );
}
