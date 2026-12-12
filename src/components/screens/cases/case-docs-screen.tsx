import { formatTaskDueDate } from "@/components/screens/tasks/task-card-item";
import {
  ButtonIcon,
  ButtonText,
  Card,
  EmptyState,
  HStack,
  PrimaryButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  EditIcon,
  ExternalLinkIcon,
  FileTextIcon,
  TrashIcon,
} from "@/components/ui/icons";
import { EMPTY_STATE_IMAGES } from "@/constants/empty-states";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { CaseDocument, CaseItem } from "@/data/mock-data";
import { Folder, Link2 } from "lucide-react-native";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import ReanimatedSwipeable, {
  SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

function isFolderDoc(type: string): boolean {
  const normalized = type.trim().toLowerCase();
  return normalized === "папка" || normalized === "folder";
}

function extractDomain(rawUrl: string): string {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;
    return new URL(normalized).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

interface DocSwipeActionsProps {
  progress: SharedValue<number>;
  swipeableMethods: SwipeableMethods;
  onEdit: () => void;
  onDelete: () => void;
}

function DocSwipeActions({
  progress,
  swipeableMethods,
  onEdit,
  onDelete,
}: DocSwipeActionsProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.value,
      [0, 0.12, 1],
      [0, 1, 1],
      Extrapolation.CLAMP,
    ),
  }));

  return (
    <Animated.View style={[styles.swipeActionsWrapper, animatedStyle]}>
      <View style={styles.swipeActionsCard}>
        <Pressable
          onPress={() => {
            swipeableMethods.close();
            onEdit();
          }}
          style={({ pressed }) => [
            styles.swipeActionBtn,
            styles.editActionBtn,
            pressed && styles.swipeActionPressed,
          ]}
        >
          <EditIcon size={20} color="#FFFFFF" />
          <Text size="xs" weight="semibold" style={styles.swipeActionLabel}>
            Змінити
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            swipeableMethods.close();
            onDelete();
          }}
          style={({ pressed }) => [
            styles.swipeActionBtn,
            styles.deleteActionBtn,
            pressed && styles.swipeActionPressed,
          ]}
        >
          <TrashIcon size={20} color="#FFFFFF" />
          <Text size="xs" weight="semibold" style={styles.swipeActionLabel}>
            Видалити
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

interface CaseDocsScreenProps {
  caseItem: CaseItem;
  role: "lawyer" | "client" | null;
  onAddDoc: () => void;
  onEditDoc: (doc: CaseDocument) => void;
}

export function CaseDocsScreen({
  caseItem,
  role,
  onAddDoc,
  onEditDoc,
}: CaseDocsScreenProps) {
  const { deleteDocumentInCase } = useAppData();
  const { colors } = useBaseTheme();

  const confirmDeleteDoc = (doc: CaseDocument) => {
    Alert.alert(
      "Видалити посилання?",
      `«${doc.title}» буде видалено зі списку документів цієї справи.`,
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: () => {
            deleteDocumentInCase(caseItem.id, doc.id);
            toast.success("Видалено", "Посилання видалено.");
          },
        },
      ],
    );
  };

  const handleOpenUrl = (doc: CaseDocument) => {
    const raw = doc.driveUrl?.trim();
    if (!raw) {
      toast.error("Помилка", "Посилання порожнє.");
      return;
    }
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    Linking.openURL(normalized).catch(() =>
      toast.error("Помилка", "Не вдалося відкрити посилання."),
    );
  };

  const renderDocCard = (doc: CaseDocument) => {
    const folder = isFolderDoc(doc.type);
    const iconBg = folder ? colors.tags.warning.bg : colors.tags.info.bg;
    const iconColor = folder ? colors.tags.warning.text : colors.tags.info.text;
    const domain = extractDomain(doc.driveUrl);
    const metaParts = [
      folder ? "Папка" : "Файл",
      domain || null,
      doc.dateAdded ? formatTaskDueDate(doc.dateAdded) : null,
    ].filter(Boolean);

    const card = (
      <Pressable onPress={() => handleOpenUrl(doc)}>
        <Card variant="elevated" style={styles.docCard}>
          <HStack space="md" style={styles.docCardRow}>
            <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
              {folder ? (
                <Folder size={20} color={iconColor} />
              ) : (
                <FileTextIcon size={20} color={iconColor} />
              )}
            </View>

            <VStack space="2xs" style={styles.flex1}>
              <Text size="md" weight="semibold" numberOfLines={2}>
                {doc.title}
              </Text>
              <Text size="xs" subtle numberOfLines={1}>
                {metaParts.join(" • ")}
              </Text>
            </VStack>

            <ExternalLinkIcon size={16} color={colors.textTertiary} />
          </HStack>
        </Card>
      </Pressable>
    );

    if (role !== "lawyer") {
      return <View key={doc.id}>{card}</View>;
    }

    return (
      <ReanimatedSwipeable
        key={doc.id}
        friction={2}
        rightThreshold={40}
        overshootRight={false}
        childrenContainerStyle={styles.swipeChildren}
        renderRightActions={(progress, _translation, swipeableMethods) => (
          <DocSwipeActions
            progress={progress}
            swipeableMethods={swipeableMethods}
            onEdit={() => onEditDoc(doc)}
            onDelete={() => confirmDeleteDoc(doc)}
          />
        )}
      >
        {card}
      </ReanimatedSwipeable>
    );
  };

  const isEmpty = caseItem.documents.length === 0;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        isEmpty && styles.emptyContainer,
      ]}
    >
      {isEmpty ? (
        <EmptyState
          image={EMPTY_STATE_IMAGES.documents}
          title="Посилання ще не додано"
          description={
            role === "lawyer"
              ? "Додайте посилання на файл або папку справи, щоб мати швидкий доступ до матеріалів."
              : "Адвокат ще не додав посилань на документи по цій справі."
          }
          action={
            role === "lawyer" ? (
              <PrimaryButton size="md" onPress={onAddDoc}>
                <ButtonIcon as={Link2} size={16} />
                <ButtonText>Додати посилання</ButtonText>
              </PrimaryButton>
            ) : undefined
          }
        />
      ) : (
        <VStack space="sm">{caseItem.documents.map(renderDocCard)}</VStack>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  docCard: {
    padding: 14,
  },
  docCardRow: {
    alignItems: "center",
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  flex1: {
    flex: 1,
  },
  swipeChildren: {
    zIndex: 2,
  },
  swipeActionsWrapper: {
    paddingLeft: 10,
    flexDirection: "row",
  },
  swipeActionsCard: {
    flexDirection: "row",
    borderRadius: 16,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  swipeActionBtn: {
    width: 88,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  editActionBtn: {
    backgroundColor: "#3B82F6",
  },
  deleteActionBtn: {
    backgroundColor: "#FF3B30",
  },
  swipeActionPressed: {
    opacity: 0.85,
  },
  swipeActionLabel: {
    color: "#FFFFFF",
  },
});
