import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { colors } from '../../ui/components';
import { Masthead } from '../../ui/Masthead';
import { KeyboardScreen } from '../../ui/KeyboardScreen';
import { useResume } from '../../services/storage/resume-store';
import { AtsTool } from '../ats/AtsTool';
import { CheckTool } from '../check/CheckTool';
import { improveHref } from '../check/improve-link';
import { LetterTool } from '../cover-letter/LetterTool';
import { MatchTool } from '../job-match/MatchTool';
import { useT } from '../../services/i18n/localization';

type Tool = 'check' | 'ats' | 'match' | 'letter';

// All tools are deterministic and run on-device. No AI, no network.
export default function ToolsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { resume } = useResume(id);
  const [tool, setTool] = useState<Tool>('check');
  const t = useT();

  if (!resume) return null;

  return (
    <KeyboardScreen>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 64 }} keyboardShouldPersistTaps="handled">
        <Masthead style={{ paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', backgroundColor: colors.navySoft, borderRadius: 14, padding: 3 }} accessibilityRole="tablist">
          {(['check', 'ats', 'match', 'letter'] as const).map((key) => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: tool === key }}
              onPress={() => setTool(key)}
              style={{
                flex: 1,
                minHeight: 44,
                paddingHorizontal: 2,
                borderRadius: 11,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: tool === key ? colors.card : 'transparent',
              }}
            >
              <TabLabel label={t(`tools.tabs.${key}`)} selected={tool === key} />
            </Pressable>
          ))}
        </View>
        </Masthead>
        {tool === 'check' ? (
          // "Improve" returns to the editor below this screen, opened on the warning's section.
          <CheckTool resumeId={resume.id} data={resume.data} language={resume.language} onImprove={(section) => router.dismissTo(improveHref(resume.id, section, Date.now()))} />
        ) : null}
        {tool === 'ats' ? (
          <AtsTool data={resume.data} templateId={resume.templateId} language={resume.language} onImprove={(section) => router.dismissTo(improveHref(resume.id, section, Date.now()))} />
        ) : null}
        {tool === 'match' ? <MatchTool resumeId={resume.id} data={resume.data} language={resume.language} /> : null}
        {/* Stays mounted: the letter is not saved, so looking at another tool must not erase it. */}
        <View style={{ gap: 12, display: tool === 'letter' ? 'flex' : 'none' }}>
          <LetterTool data={resume.data} language={resume.language} />
        </View>
      </ScrollView>
    </KeyboardScreen>
  );
}

/**
 * Two-word labels wrap as before ("Cover / letter"). A one-word label cannot wrap, so it
 * stays on one line and shrinks slightly if the tab is too narrow (e.g. "Anschreiben"),
 * instead of breaking in the middle of the word.
 */
function TabLabel({ label, selected }: { label: string; selected: boolean }) {
  const oneWord = !/\s/.test(label.trim());
  return (
    <Text
      style={{ fontWeight: '600', textAlign: 'center', color: selected ? colors.primary : colors.primaryText }}
      numberOfLines={oneWord ? 1 : 2}
      adjustsFontSizeToFit={oneWord}
      minimumFontScale={oneWord ? 0.8 : undefined}
    >
      {label}
    </Text>
  );
}
