import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { Language } from '../domain/i18n/languages';
import { colors } from './colors';
import { contentTextStyle } from './direction';
import { Icon } from './Icon';
import { useStableKeys } from './entry-keys';

export { colors };

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
  accessibilityHint,
  accessibilityLabel,
  icon,
  leading,
  fit,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
  accessibilityLabel?: string;
  /** Shown after the title. */
  icon?: ReactNode;
  /** Shown before the title. */
  leading?: ReactNode;
  /** Keeps the title on one line, shrinking it slightly in narrow buttons instead of wrapping. */
  fit?: boolean;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      // Always explicit: without a label, Android keeps announcing "busy" instead of the title after loading ends.
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        styles[`button_${variant}`],
        pressed && { opacity: 0.75 },
        isDisabled && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.primaryText : colors.text} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' }}>
          {leading}
          <Text
            style={[styles.buttonText, styles[`buttonText_${variant}`], fit && { flexShrink: 1 }]}
            numberOfLines={fit ? 1 : undefined}
            adjustsFontSizeToFit={fit}
            minimumFontScale={fit ? 0.8 : undefined}
          >
            {title}
          </Text>
          {icon}
        </View>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  contentLanguage,
  ...props
}: TextInputProps & {
  label: string;
  /** For resume content: typing direction and alignment follow the resume's language. */
  contentLanguage?: Language;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.placeholder}
        accessibilityLabel={label}
        {...props}
        style={[styles.input, props.multiline && styles.multiline, contentLanguage && contentTextStyle(contentLanguage), props.style]}
      />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Heading of a group of items. */
export function SectionTitle({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return <Text accessibilityRole="header" style={[styles.sectionTitle, style]}>{children}</Text>;
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <SectionTitle style={{ flexShrink: 1 }}>{title}</SectionTitle>
      {action}
    </View>
  );
}

/**
 * Uncontrolled by default (`initiallyOpen`). Pass `open` (and `onOpenChange`) to
 * control it, e.g. to open a section from outside.
 */
export function Collapsible({
  title,
  subtitle,
  initiallyOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
}: {
  title: string;
  subtitle?: string;
  initiallyOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(initiallyOpen);
  const open = controlledOpen ?? internalOpen;
  const toggle = () => {
    // Internal state follows every toggle, so it is correct if control is released later.
    setInternalOpen(!open);
    onOpenChange?.(!open);
  };
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={toggle}
        style={styles.collapsibleHeader}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.collapsibleTitle}>{title}</Text>
          {subtitle ? <Text style={styles.caption} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} color={colors.muted} />
      </Pressable>
      {open ? <View style={{ marginTop: 12 }}>{children}</View> : null}
    </Card>
  );
}

/** Edits a list of strings (bullets, skills, awards) one line per item. */
export function StringListEditor({
  label,
  items,
  onChange,
  placeholder,
  addLabel,
  emptyHint,
  itemLabel,
  removeLabel,
  contentLanguage,
  confirmRemove,
  renderAction,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  /** All visible and accessibility text comes from the caller (the app catalog). */
  addLabel: string;
  emptyHint: string;
  itemLabel: (index: number) => string;
  removeLabel: (index: number) => string;
  contentLanguage?: Language;
  /** Asks before a line with text is removed (there is no undo). Empty lines go at once. */
  confirmRemove: (proceed: () => void) => void;
  /** Optional per-row action shown under the row (e.g. the Writing Coach). */
  renderAction?: (item: string, index: number) => ReactNode;
}) {
  // Stable row keys, so deleting a row keeps focus and input state on the right rows.
  const [keys, applyKeys] = useStableKeys(items.length);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {items.length === 0 ? <Text style={styles.emptyHint}>{emptyHint}</Text> : null}
      {items.map((item, index) => (
        <View key={keys[index]}>
          <View style={styles.listRow}>
          <TextInput
            value={item}
            multiline
            placeholder={placeholder}
            placeholderTextColor={colors.placeholder}
            accessibilityLabel={itemLabel(index)}
            onChangeText={(text) => onChange(items.map((v, i) => (i === index ? text : v)))}
            style={[styles.input, { flex: 1 }, contentLanguage && contentTextStyle(contentLanguage)]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={removeLabel(index)}
            onPress={() => {
              const remove = () => {
                applyKeys({ type: 'remove', index });
                onChange(items.filter((_, i) => i !== index));
              };
              if (item.trim()) confirmRemove(remove);
              else remove();
            }}
            style={styles.removeButton}
          >
            <Icon name="close" size={18} color={colors.muted} />
          </Pressable>
        </View>
          {renderAction ? renderAction(item, index) : null}
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          applyKeys({ type: 'add' });
          onChange([...items, '']);
        }}
        style={styles.addRow}
      >
        <Text style={styles.addText}>+ {addLabel}</Text>
      </Pressable>
    </View>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button_primary: { backgroundColor: colors.accent },
  button_secondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  button_ghost: { backgroundColor: 'transparent' },
  button_danger: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.danger },
  buttonText: { fontSize: 16, fontWeight: '600' },
  buttonText_primary: { color: colors.primaryText },
  buttonText_secondary: { color: colors.text },
  buttonText_ghost: { color: colors.text },
  buttonText_danger: { color: colors.danger },
  field: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: colors.muted, marginBottom: 6 },
  input: {
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 48,
    fontSize: 16,
    color: colors.text,
  },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    minHeight: 44,
  },
  sectionTitle: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: colors.text },
  collapsibleHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  collapsibleTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  muted: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  /** Labels and details beside a title; sentences use `muted`. */
  caption: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  /** One of several choices in a row. */
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  /** The same choices on navy: the selected one is white. */
  chipOnNavy: { borderColor: colors.navyLine, backgroundColor: 'transparent' },
  chipOnNavySelected: { borderColor: colors.primaryText, backgroundColor: colors.primaryText },
  chipText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  chipTextSelected: { color: colors.primaryText },
  listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginBottom: 8 },
  removeButton: { width: 44, height: 48, marginEnd: -8, alignItems: 'center', justifyContent: 'center' },
  addRow: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  emptyHint: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 23,
  },
  addText: { color: colors.primary, fontWeight: '600', fontSize: 16 },
});
