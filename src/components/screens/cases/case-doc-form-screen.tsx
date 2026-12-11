import {
  FormScreenLayout,
  HStack,
  Input,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import { FileTextIcon } from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { CaseDocument } from "@/data/mock-data";
import { Folder } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet } from "react-native";

type DocResourceType = "Файл" | "Папка";

function isFolderDoc(type: string): boolean {
  const normalized = type.trim().toLowerCase();
  return normalized === "папка" || normalized === "folder";
}

interface CaseDocFormScreenProps {
  caseId: string;
  doc?: CaseDocument | null;
  onSaved: () => void;
  onDeleted?: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function CaseDocFormScreen({
  caseId,
  doc,
  onSaved,
  onDeleted,
  submitRef,
}: CaseDocFormScreenProps) {
  const { addDocumentToCase, updateDocumentInCase, deleteDocumentInCase } =
    useAppData();
  const { colors } = useBaseTheme();

  const [docType, setDocType] = useState<DocResourceType>(
    doc && isFolderDoc(doc.type) ? "Папка" : "Файл",
  );
  const [title, setTitle] = useState(doc?.title ?? "");
  const [url, setUrl] = useState(doc?.driveUrl ?? "");

  const handleSave = useCallback(() => {
    const cleanTitle = title.trim();
    const rawUrl = url.trim();

    if (!cleanTitle) {
      toast.error("Помилка", "Введіть назву файлу або папки.");
      return;
    }
    if (!rawUrl) {
      toast.error("Помилка", "Вставте посилання на ресурс.");
      return;
    }

    const normalizedUrl = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;

    if (doc) {
      updateDocumentInCase(caseId, doc.id, {
        title: cleanTitle,
        type: docType,
        driveUrl: normalizedUrl,
      });
      toast.success("Оновлено", "Посилання успішно збережено.");
    } else {
      addDocumentToCase(caseId, {
        title: cleanTitle,
        type: docType,
        driveUrl: normalizedUrl,
      });
      toast.success("Додано", "Нове посилання додано до справи.");
    }

    onSaved();
  }, [
    title,
    url,
    doc,
    docType,
    caseId,
    updateDocumentInCase,
    addDocumentToCase,
    onSaved,
  ]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSave;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSave]);

  const handleDelete = () => {
    if (!doc) return;
    Alert.alert(
      "Видалити посилання?",
      `«${doc.title}» буде видалено зі списку документів цієї справи.`,
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: () => {
            deleteDocumentInCase(caseId, doc.id);
            onDeleted?.();
            toast.success("Видалено", "Посилання видалено.");
          },
        },
      ],
    );
  };

  return (
    <FormScreenLayout
      onDelete={doc ? handleDelete : undefined}
      deleteLabel="Видалити посилання"
    >
      <VStack space="xs">
        <Text size="xs" weight="bold" style={{ color: colors.text }}>
          Тип ресурсу
        </Text>
        <HStack space="sm">
          {(["Файл", "Папка"] as const).map((typeOption) => {
            const isSelected = docType === typeOption;
            const isFolder = typeOption === "Папка";
            const activeTag = isFolder ? colors.tags.warning : colors.tags.info;

            return (
              <Pressable
                key={typeOption}
                onPress={() => setDocType(typeOption)}
                style={[
                  styles.typeOptionBtn,
                  {
                    backgroundColor: isSelected ? activeTag.bg : colors.inputBg,
                    borderColor: isSelected ? activeTag.text : "transparent",
                  },
                ]}
              >
                {isFolder ? (
                  <Folder
                    size={16}
                    color={isSelected ? activeTag.text : colors.textSecondary}
                  />
                ) : (
                  <FileTextIcon
                    size={16}
                    color={isSelected ? activeTag.text : colors.textSecondary}
                  />
                )}
                <Text
                  size="sm"
                  weight={isSelected ? "semibold" : "medium"}
                  style={{
                    color: isSelected ? activeTag.text : colors.textSecondary,
                  }}
                >
                  {typeOption}
                </Text>
              </Pressable>
            );
          })}
        </HStack>
      </VStack>

      <Input
        label="Назва"
        placeholder={
          docType === "Папка"
            ? "Наприклад: Матеріали справи"
            : "Наприклад: Позовна заява.pdf"
        }
        value={title}
        onChangeText={setTitle}
      />

      <Input
        label="Посилання"
        placeholder="https://"
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
    </FormScreenLayout>
  );
}

const styles = StyleSheet.create({
  typeOptionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderCurve: "continuous",
    borderWidth: 1.5,
  },
});
