import { useState } from 'react';
import { WebView } from 'react-native-webview';
import { colors } from './colors';

const MAX_RELOADS = 5;

/**
 * A finished resume page, shown read-only: no scripts, no navigation, no file access or remote loads.
 *
 * The system can end the process that draws web pages to free memory (often while the app is in the
 * background), which leaves the view blank for good. A new view is made then. The limit stops a
 * page that ends the process every time from reloading for ever.
 */
export function PageView({ html, accessibilityLabel }: { html: string; accessibilityLabel: string }) {
  const [reloads, setReloads] = useState(0);
  const reload = () => setReloads((count) => Math.min(count + 1, MAX_RELOADS));
  return (
    <WebView
      key={reloads}
      originWhitelist={['about:blank']}
      source={{ html }}
      style={{ flex: 1, backgroundColor: colors.desk }}
      javaScriptEnabled={false}
      onShouldStartLoadWithRequest={(request) => request.url === 'about:blank' || request.url.startsWith('data:')}
      allowFileAccess={false}
      setSupportMultipleWindows={false}
      textInteractionEnabled={false}
      onRenderProcessGone={reload}
      onContentProcessDidTerminate={reload}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
