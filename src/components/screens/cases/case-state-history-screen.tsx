import {
  Card,
  EmptyState,
  HStack,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { CaseItem, CaseStateHistoryEntry } from "@/data/mock-data";
import { Check, History, X } from "lucide-react-native";
import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface CaseStateHistoryScreenProps {
  caseItem: CaseItem;
}

const UK_MONTHS_SHORT = [
  "січ.",
  "лют.",
  "бер.",
  "квіт.",
  "трав.",
  "черв.",
  "лип.",
  "серп.",
  "вер.",
  "жовт.",
  "лист.",
  "груд.",
];

const UK_MONTHS_GENITIVE = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
];

function parseDateSafe(iso?: string, fallback?: string): Date | null {
  const source = iso || fallback;
  if (!source) return null;
  const parsed = new Date(
    source.includes("T") ? source : source.replace(" ", "T")
  );
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatHistoryDateTime(iso?: string, fallback?: string): string {
  const parsed = parseDateSafe(iso, fallback);
  if (!parsed) return fallback ?? iso ?? "";

  const day = parsed.getDate();
  const month = UK_MONTHS_SHORT[parsed.getMonth()] ?? "";
  const year = parsed.getFullYear();
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");

  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

function formatEditedDateTime(iso?: string, fallback?: string): string {
  const parsed = parseDateSafe(iso, fallback);
  if (!parsed) return fallback ?? iso ?? "";

  const day = parsed.getDate();
  const month = UK_MONTHS_GENITIVE[parsed.getMonth()] ?? "";
  const year = parsed.getFullYear();
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");

  return `відредаговано ${day} ${month} ${year}, о ${hours}:${minutes}`;
}

export function CaseStateHistoryScreen({
  caseItem,
}: CaseStateHistoryScreenProps) {
  const { isDark, colors } = useBaseTheme();
  const { role } = useRole();
  const { updateCaseStateHistoryEntry } = useAppData();
  const insets = useSafeAreaInsets();
  const accentBlue = isDark ? "#4DA3FF" : colors.accent;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");

  const entries = useMemo<CaseStateHistoryEntry[]>(() => {
    const raw = caseItem.stateHistory ?? [];
    if (raw.length > 0) {
      return [...raw].sort((a, b) => {
        const ta = new Date(a.createdAtIso || a.createdAt).getTime();
        const tb = new Date(b.createdAtIso || b.createdAt).getTime();
        return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
      });
    }

    if (caseItem.currentPublicState.trim().length > 0) {
      return [
        {
          id: `current-${caseItem.id}`,
          text: caseItem.currentPublicState,
          createdAt: caseItem.stateUpdatedAt,
          createdAtIso: caseItem.stateUpdatedAtIso ?? caseItem.stateUpdatedAt,
        },
      ];
    }

    return [];
  }, [
    caseItem.id,
    caseItem.stateHistory,
    caseItem.currentPublicState,
    caseItem.stateUpdatedAt,
    caseItem.stateUpdatedAtIso,
  ]);

  const startEditing = (entry: CaseStateHistoryEntry) => {
    if (role !== "lawyer") return;
    setEditingId(entry.id);
    setDraftText(entry.text);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setDraftText("");
  };

  const saveEditing = (entry: CaseStateHistoryEntry) => {
    const trimmed = draftText.trim();
    if (!trimmed) {
      cancelEditing();
      return;
    }
    if (trimmed === entry.text.trim()) {
      cancelEditing();
      return;
    }
    updateCaseStateHistoryEntry(caseItem.id, entry.id, trimmed);
    cancelEditing();
    toast.success("Збережено", "Стан справи відредаговано.");
  };

  if (entries.length === 0) {
    return (
      <View style={[styles.emptyWrapper, { backgroundColor: colors.bg }]}>
        <EmptyState
          icon={<History size={28} color={colors.textTertiary} />}
          title="Історія змін порожня"
          description="Тут відображатиметься хронологія всіх оновлень стану цієї справи."
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex1}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Math.max(insets.top, 8) + 54}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.timelineList}>
          {entries.map((entry, index) => {
            const isLatest = index === 0;
            const isLast = index === entries.length - 1;
            const isEditing = editingId === entry.id;
            const isEdited = Boolean(entry.updatedAtIso || entry.updatedAt);

            return (
              <View key={entry.id} style={styles.timelineItem}>
                {/* Left Timeline Rail */}
                <View style={styles.railColumn}>
                  <View
                    style={[
                      styles.dotOuter,
                      isLatest
                        ? {
                            backgroundColor: isDark
                              ? "rgba(77, 163, 255, 0.2)"
                              : "rgba(35, 131, 226, 0.14)",
                          }
                        : undefined,
                    ]}
                  >
                    <View
                      style={[
                        styles.dotInner,
                        {
                          backgroundColor: isLatest
                            ? accentBlue
                            : colors.borderStrong,
                        },
                      ]}
                    />
                  </View>
                  {!isLast && (
                    <View
                      style={[
                        styles.railLine,
                        { backgroundColor: colors.border },
                      ]}
                    />
                  )}
                </View>

                {/* Right Content Column */}
                <VStack
                  space="xs"
                  style={[
                    styles.contentColumn,
                    !isLast && styles.contentSpacing,
                  ]}
                >
                  <HStack style={styles.dateRow}>
                    <Text
                      size="xs"
                      weight={isLatest ? "semibold" : "medium"}
                      style={{
                        color: isLatest ? accentBlue : colors.textSecondary,
                      }}
                    >
                      {formatHistoryDateTime(
                        entry.createdAtIso,
                        entry.createdAt
                      )}
                    </Text>
                  </HStack>

                  <Pressable
                    disabled={role !== "lawyer" || isEditing}
                    delayLongPress={280}
                    onLongPress={() => startEditing(entry)}
                  >
                    <Card
                      variant="outline"
                      style={[
                        styles.stateCard,
                        {
                          backgroundColor: isDark
                            ? colors.card
                            : colors.cardSubtle,
                          borderColor: isEditing
                            ? accentBlue
                            : isLatest
                              ? isDark
                                ? "rgba(77, 163, 255, 0.35)"
                                : "rgba(35, 131, 226, 0.28)"
                              : colors.border,
                        },
                      ]}
                    >
                      {isEditing ? (
                        <VStack space="sm">
                          <TextInput
                            autoFocus
                            multiline
                            value={draftText}
                            onChangeText={setDraftText}
                            placeholder="Введіть текст стану справи..."
                            placeholderTextColor={colors.textTertiary}
                            style={[
                              styles.inlineInput,
                              { color: colors.text },
                            ]}
                          />
                          <HStack space="xs" style={styles.editActionsRow}>
                            <Pressable
                              onPress={cancelEditing}
                              style={({ pressed }) => [
                                styles.editActionBtn,
                                {
                                  backgroundColor: pressed
                                    ? colors.bgTertiary
                                    : colors.bgSecondary,
                                },
                              ]}
                            >
                              <X size={14} color={colors.textSecondary} />
                              <Text
                                size="xs"
                                weight="medium"
                                style={{ color: colors.textSecondary }}
                              >
                                Скасувати
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() => saveEditing(entry)}
                              style={({ pressed }) => [
                                styles.editActionBtn,
                                {
                                  backgroundColor: accentBlue,
                                  opacity: pressed ? 0.85 : 1,
                                },
                              ]}
                            >
                              <Check size={14} color="#FFFFFF" />
                              <Text
                                size="xs"
                                weight="semibold"
                                style={{ color: "#FFFFFF" }}
                              >
                                Зберегти
                              </Text>
                            </Pressable>
                          </HStack>
                        </VStack>
                      ) : (
                        <Text size="sm" style={styles.stateText}>
                          {entry.text}
                        </Text>
                      )}
                    </Card>
                  </Pressable>
                  {role === "lawyer" && !isEditing && isEdited && (
                    <Text
                      style={[
                        styles.editedLabel,
                        { color: colors.textTertiary },
                      ]}
                    >
                      {formatEditedDateTime(
                        entry.updatedAtIso,
                        entry.updatedAt
                      )}
                    </Text>
                  )}
                </VStack>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  emptyWrapper: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
  },
  timelineList: {
    width: "100%",
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  railColumn: {
    width: 24,
    alignItems: "center",
    marginRight: 10,
  },
  dotOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  dotInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  railLine: {
    flex: 1,
    width: 2,
    marginTop: 4,
    marginBottom: 4,
    borderRadius: 1,
  },
  contentColumn: {
    flex: 1,
  },
  contentSpacing: {
    paddingBottom: 18,
  },
  dateRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 22,
  },
  stateCard: {
    padding: 14,
    shadowOpacity: 0,
    elevation: 0,
  },
  stateText: {
    lineHeight: 21,
  },
  editedLabel: {
    fontSize: 10,
    lineHeight: 14,
    textAlign: "right",
    marginTop: 2,
    paddingRight: 2,
  },
  inlineInput: {
    fontSize: 14,
    lineHeight: 21,
    padding: 0,
    minHeight: 42,
    textAlignVertical: "top",
  },
  editActionsRow: {
    justifyContent: "flex-end",
    alignItems: "center",
  },
  editActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
});
