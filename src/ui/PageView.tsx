import { useState } from 'react';
import { WebView } from 'react-native-webview';
import { colors } from './colors';

const MAX_RELOADS = 5;

/** The rule for the space around the page in the renderer's preview, up to its color. */
const RENDERED_DESK = /(html, body \{[^{}]*background: )#E9E7E2/;

/** The page lies on the app's navy desk. Only the space around the paper changes, never the resume. */
const onDesk = (html: string) => html.replace(RENDERED_DESK, (_, rule: string) => rule + colors.primary);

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
      source={{ html: onDesk(html) }}
      style={{ flex: 1, backgroundColor: colors.primary }}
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
