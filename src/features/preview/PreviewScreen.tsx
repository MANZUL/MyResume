import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, colors, styles } from '../../ui/components';
import { Icon } from '../../ui/Icon';
import { KeyboardScreen } from '../../ui/KeyboardScreen';
import { PopIn } from '../../ui/motion';
import { sheetStyle } from '../../ui/Masthead';
import { PageView } from '../../ui/PageView';
import { contentTextStyle } from '../../ui/direction';
import { accentsFor, CUSTOM_COLOR_EXAMPLE, customAccent } from '../../domain/templates/accents';
import { TEMPLATES } from '../../domain/templates/templates';
import { templateText } from '../../i18n/templates';
import { useT } from '../../services/i18n/localization';
import {
  ExportCancelledError,
  ExportInProgressError,
  ExportInterruptedError,
  type Delivery,
} from '../../services/export/export-service';
import { usePaperSize } from '../../services/export/use-paper-size';
import { useExportService } from '../../services/export/use-export-service';
import { renderPreview } from '../../services/preview/preview-service';
import { useResume } from '../../services/storage/resume-store';

const PAPER_SIZES = ['letter', 'a4'] as const;

/** One group of choices at a time, so that the page keeps most of the screen. */
const PANELS = ['template', 'color', 'paper'] as const;
const PANEL_LABELS = { template: 'nav.template', color: 'preview.color', paper: 'preview.paper.label' } as const;
const row = { minHeight: 60, alignItems: 'center' } as const;

const EXPORT_BUTTONS = [
  { kind: 'pdf', variant: 'primary' },
  { kind: 'docx', variant: 'secondary' },
  { kind: 'image', variant: 'secondary' },
] as const;

export default function PreviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { resume, setTemplate, setAccent, flush } = useResume(id);
  const exporter = useExportService();
  const t = useT();
  const resumeId = resume?.id;

  // Template and color changes are saved when the screen loses focus.
  useFocusEffect(
    useCallback(() => {
      if (!resumeId) return undefined;
      return () => {
        void flush(resumeId);
      };
    }, [resumeId, flush]),
  );
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState<'pdf' | 'docx' | 'image' | null>(null);
  const [saved, setSaved] = useState<'pdf' | 'docx' | 'image' | null>(null);
  const [panel, setPanel] = useState<(typeof PANELS)[number]>('template');
  // One paper size for the page shown and for every export (PDF, Word, image) from this screen.
  const [paper, setPaper] = usePaperSize();
  // A color typed by the user: applied only when it is exactly six hex digits.
  const [customColor, setCustomColor] = useState('');
  const [customColorInvalid, setCustomColorInvalid] = useState(false);
  const html = useMemo(() => (resume ? renderPreview(resume, paper) : ''), [resume, paper]);

  if (!resume) return null;
  const sameColor = (a: string, b: string) => a.toUpperCase() === b.toUpperCase();
  // The presets, plus the resume's own color when it is a custom one, so the selection is always visible.
  const presets = accentsFor(resume.templateId);
  const swatches = presets.some((color) => sameColor(color, resume.accent)) ? presets : [...presets, resume.accent];
  const applyCustomColor = () => {
    const result = customAccent(customColor, resume.accent);
    if (!result.valid) {
      setCustomColorInvalid(true); // the current color is left as it is
      return;
    }
    setCustomColorInvalid(false);
    setCustomColor(result.accent);
    setAccent(resume.id, result.accent);
  };

  // Every export goes to the ExportService (prepare → opaque handle → share). All formats are free.
  const runExport = async (kind: 'pdf' | 'docx' | 'image', delivery: Delivery): Promise<void> => {
    setBusy(kind);
    setSaved(null);
    try {
      if (kind === 'pdf') await exporter.exportPdf(resume, paper, delivery);
      else if (kind === 'docx') await exporter.exportDocx(resume, paper, delivery);
      else await exporter.exportImage(resume, paper, delivery);
      if (delivery === 'save') setSaved(kind);
    } catch (error) {
      if (error instanceof ExportInProgressError || error instanceof ExportInterruptedError || error instanceof ExportCancelledError) {
        // Expected outcomes: another export is running, the app left the foreground, or the user cancelled.
      } else Alert.alert(t('preview.exportFailed'), error instanceof Error ? error.message : t('preview.tryAgain'));
    } finally {
      setBusy(null);
    }
  };

  // Android's share sheet often has no "save" choice, so ask first. On iOS it does ("Save to Files").
  const startExport = (kind: 'pdf' | 'docx' | 'image', format: string) => {
    if (!exporter.canSave) return void runExport(kind, 'share');
    Alert.alert(
      t('preview.export', { format }),
      undefined,
      [
        { text: t('home.cancel'), style: 'cancel' },
        { text: t('letter.share'), onPress: () => void runExport(kind, 'share') },
        { text: t('preview.save'), onPress: () => void runExport(kind, 'save') },
      ],
      { cancelable: true },
    );
  };

  return (
    <KeyboardScreen>
      <View style={{ flex: 1, backgroundColor: colors.primary }}>
      <PageView html={html} accessibilityLabel={t('preview.a11y')} />
      <View
        style={{
          ...sheetStyle,
          paddingBottom: Math.max(insets.bottom, 12),
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', marginHorizontal: 16, backgroundColor: colors.soft, borderRadius: 14, padding: 3 }} accessibilityRole="tablist">
          {PANELS.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: panel === key }}
              onPress={() => setPanel(key)}
              style={{ flex: 1, minHeight: 44, paddingHorizontal: 4, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: panel === key ? colors.card : 'transparent' }}
            >
              <Text style={styles.chipText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{t(PANEL_LABELS[key])}</Text>
            </Pressable>
          ))}
        </View>
        {panel === 'template' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ ...row, paddingHorizontal: 16, gap: 8 }}>
          {TEMPLATES.map((option) => {
            const selected = option.id === resume.templateId;
            const text = templateText(t, option.id);
            return (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={t('preview.templateA11y', { name: text.name, category: text.category })}
                onPress={() => setTemplate(resume.id, option.id)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{text.shortName}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        ) : null}
        {panel === 'color' ? (
        <>
        <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={{ ...row, paddingHorizontal: 12, gap: 2 }}>
          {swatches.map((color) => {
            const selected = sameColor(color, resume.accent);
            return (
              <Pressable
                key={color}
                accessibilityRole="button"
                accessibilityLabel={t('preview.accentA11y', { color })}
                accessibilityState={{ selected }}
                onPress={() => setAccent(resume.id, color)}
                // A dark ring with a gap marks the selection whatever the color is; the thin
                // border keeps white and very light colors visible on the white bar.
                style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: selected ? colors.text : 'transparent', alignItems: 'center', justifyContent: 'center' }}
              >
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: color, borderWidth: 1, borderColor: colors.border }} />
              </Pressable>
            );
          })}
          <TextInput
            value={customColor}
            onChangeText={(text) => {
              setCustomColor(text);
              setCustomColorInvalid(false);
            }}
            onSubmitEditing={applyCustomColor}
            placeholder={t('preview.customColor.placeholder')}
            placeholderTextColor={colors.placeholder}
            accessibilityLabel={t('preview.customColor.label')}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={12}
            returnKeyType="done"
            // A color code is always left-to-right, in an Arabic app too.
            style={[{ width: 116, height: 44, marginStart: 8, marginEnd: 6, borderWidth: 1, borderColor: customColorInvalid ? colors.danger : colors.border, borderRadius: 10, paddingHorizontal: 10, fontSize: 16, color: colors.text }, contentTextStyle('en')]}
          />
          <Button title={t('preview.customColor.apply')} variant="secondary" fit onPress={applyCustomColor} style={{ minHeight: 44, paddingHorizontal: 14 }} />
        </ScrollView>
        {customColorInvalid ? (
          <Text accessibilityRole="alert" style={{ color: colors.danger, fontSize: 16, paddingHorizontal: 16 }}>
            {t('preview.customColor.invalid', { example: CUSTOM_COLOR_EXAMPLE })}
          </Text>
        ) : null}
        </>
        ) : null}
        {panel === 'paper' ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('preview.paper.label')}
          accessibilityHint={t('preview.paper.hint')}
          style={{ ...row, flexDirection: 'row', gap: 8, paddingHorizontal: 16 }}
        >
          {PAPER_SIZES.map((size) => {
            const selected = size === paper;
            const name = t(`preview.paper.${size}`);
            return (
              <Pressable
                key={size}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: busy !== null }}
                accessibilityLabel={name}
                disabled={busy !== null}
                onPress={() => setPaper(size)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{name}</Text>
              </Pressable>
            );
          })}
        </View>
        ) : null}
        {saved ? (
          <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.success, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>
            {t('preview.saved')}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16 }}>
          {EXPORT_BUTTONS.map(({ kind, variant }) => {
            const format = t(`preview.formats.${kind}`);
            return (
            <Button
              key={kind}
              // The format alone fits in every language; screen readers hear the full sentence.
              title={format}
              accessibilityLabel={t('preview.export', { format })}
              leading={
                saved === kind ? (
                  <PopIn>
                    <Icon name="check" size={18} weight={2.6} color={variant === 'primary' ? colors.primaryText : colors.success} />
                  </PopIn>
                ) : (
                  <Icon name="download" size={18} weight={2.2} color={variant === 'primary' ? colors.primaryText : colors.text} />
                )
              }
              variant={variant}
              fit
              loading={busy === kind}
              onPress={() => startExport(kind, format)}
              style={{ flex: 1, paddingHorizontal: 6 }}
            />
            );
          })}
        </View>
      </View>
      </View>
    </KeyboardScreen>
  );
}
