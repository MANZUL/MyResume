import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { scoreResume } from '../../domain/check/resume-score';
import type { EditorSection } from '../../domain/resume/sections';
import { Card, Muted, SectionTitle, colors } from '../../ui/components';
import { Masthead } from '../../ui/Masthead';
import { Icon } from '../../ui/Icon';
import { useRollingNumber } from '../../ui/motion';
import type { Language } from '../../domain/i18n/languages';
import { useLocalization } from '../../services/i18n/localization';
import { renderText } from '../../i18n/analysis';
import { EnglishRulesNote } from '../tools/EnglishRulesNote';

// Resume Check (FREE). Same rules and order as the web tool: score, categories,
// what is working, what needs attention (each with "Improve"), disclaimer.
const RING = 172;
const STROKE = 10;

/** The score as an arc, from the top. Its color is a hint only: the number is always shown. */
function ScoreRing({ score, children }: { score: number; children: ReactNode }) {
  const radius = (RING - STROKE) / 2;
  const length = 2 * Math.PI * radius;
  const color = score >= 80 ? colors.goodOnNavy : score >= 50 ? colors.warnOnNavy : colors.badOnNavy;
  const circle = { cx: RING / 2, cy: RING / 2, r: radius, strokeWidth: STROKE, fill: 'none' };
  return (
    <View style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute' }}>
        <Svg width={RING} height={RING}>
          <Circle {...circle} stroke={colors.navyLine} />
          <Circle {...circle} stroke={color} strokeLinecap="round" strokeDasharray={`${(length * score) / 100} ${length}`} rotation={-90} origin={[RING / 2, RING / 2]} />
        </Svg>
      </View>
      {children}
    </View>
  );
}

/** The score last shown for each resume, so that a new one can roll from it. Not saved. */
const lastScores = new Map<string, number>();

export function CheckTool({
  resumeId,
  data,
  language,
  onImprove,
}: {
  resumeId: string;
  data: Parameters<typeof scoreResume>[0];
  /** The resume's language (English rules today; see EnglishRulesNote). */
  language: Language;
  onImprove: (section: EditorSection) => void;
}) {
  const { t, formatNumber } = useLocalization();
  const score = useMemo(() => scoreResume(data, language), [data, language]);
  const [previous] = useState(() => lastScores.get(resumeId));
  const shown = useRollingNumber(score.score, previous);
  useEffect(() => {
    lastScores.set(resumeId, score.score);
  }, [resumeId, score.score]);
  return (
    <>
      <Masthead joined style={{ alignItems: 'center', gap: 16, marginTop: -20, paddingBottom: 32 }}>
        <Text style={{ fontSize: 16, color: colors.onNavy }}>{t('check.title')}</Text>
        <ScoreRing score={shown}>
          <Text style={{ fontSize: 60, lineHeight: 68, fontWeight: '700', color: colors.primaryText }} accessibilityLabel={formatNumber(score.score)}>{formatNumber(shown)}</Text>
          <Text style={{ fontSize: 14, color: colors.onNavy, marginTop: -4 }}>{t('check.outOf').trim()}</Text>
        </ScoreRing>
      </Masthead>
      <EnglishRulesNote support={score.support} />
      <Card style={{ gap: 12 }}>
        {score.categories.map((category) => (
          <View key={category.labelText.code} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Text style={{ flexShrink: 1, color: colors.text, fontSize: 16 }}>{renderText(t, category.labelText)}</Text>
            <Text style={{ color: category.status === 'Strong' ? colors.success : colors.warn, fontSize: 16, fontWeight: '600' }}>
              {category.status === 'Strong' ? t('check.status.strong') : t('check.status.needsAttention')}
            </Text>
          </View>
        ))}
      </Card>
      {score.strengthTexts.length ? (
        <Card style={{ gap: 8 }}>
          <SectionTitle>{t('check.working')}</SectionTitle>
          {score.strengthTexts.map((s) => (
            <View key={s.code} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="check" size={18} weight={2.4} color={colors.success} />
              <Text style={{ flex: 1, color: colors.text, fontSize: 16 }}>{renderText(t, s)}</Text>
            </View>
          ))}
        </Card>
      ) : null}
      {score.warnings.length ? (
        <Card style={{ gap: 10 }}>
          <SectionTitle>{t('check.attention')}</SectionTitle>
          {score.warnings.map((w) => (
            <View key={w.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
              <Icon name="alert" size={19} color={colors.warn} />
              <Text style={{ flex: 1, color: colors.text, fontSize: 16, lineHeight: 23 }}>{renderText(t, w.messageText)}</Text>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={t('check.improveA11y', { action: t('check.improve'), message: renderText(t, w.messageText) })}
                onPress={() => onImprove(w.section)}
                style={{ minHeight: 44, marginVertical: -10, justifyContent: 'center' }}
              >
                <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '600' }}>{t('check.improve')}</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      ) : null}
      <Muted>{t('check.disclaimer')}</Muted>
    </>
  );
}
