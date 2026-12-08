import {
  Button,
  ButtonIcon,
  ButtonText,
  Card,
  EmptyState,
  HStack,
  Input,
  ModalSheet,
  PrimaryButton,
  SecondaryButton,
  SecondaryCircleButton,
  Text,
  useBaseTheme,
  VStack,
} from "@/components/ui";
import {
  EditIcon,
  ExternalLinkIcon,
  FileTextIcon,
  PlusIcon,
} from "@/components/ui/icons";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { CaseItem } from "@/data/mock-data";
import React, { useState } from "react";
import { Alert, Linking, ScrollView, StyleSheet } from "react-native";

interface CaseDocsScreenProps {
  caseItem: CaseItem;
  role: "lawyer" | "client" | null;
  onDriveUrlChanged: (url: string) => void;
}

export function CaseDocsScreen({
  caseItem,
  role,
  onDriveUrlChanged,
}: CaseDocsScreenProps) {
  const { updateCase } = useAppData();
  const { isDark, colors } = useBaseTheme();
  const secondaryCircleIconColor = isDark ? "#FFFFFF" : "#191919";

  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [driveUrlInput, setDriveUrlInput] = useState("");

  const hasDriveLink = Boolean(caseItem.googleDriveFolderUrl?.trim());

  const openDriveModal = () => {
    setDriveUrlInput(caseItem.googleDriveFolderUrl ?? "");
    setIsDriveModalOpen(true);
  };

  const handleSaveDriveUrl = () => {
    const raw = driveUrlInput.trim();
    if (!raw) {
      toast.error("Помилка", "Вставте посилання на Google Drive.");
      return;
    }
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    updateCase(caseItem.id, { googleDriveFolderUrl: normalized });
    onDriveUrlChanged(normalized);
    setIsDriveModalOpen(false);
    toast.success(
      hasDriveLink ? "Оновлено" : "Додано",
      "Посилання на Google Drive збережено."
    );
  };

  const handleDeleteDriveUrl = () => {
    Alert.alert(
      "Видалити посилання?",
      "Посилання на папку Google Drive буде видалено з цієї справи.",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: () => {
            updateCase(caseItem.id, { googleDriveFolderUrl: "" });
            onDriveUrlChanged("");
            setIsDriveModalOpen(false);
            toast.success("Видалено", "Посилання на Google Drive видалено.");
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      {!hasDriveLink ? (
        <EmptyState
          icon={<FileTextIcon size={28} color={colors.textTertiary} />}
          title="Посилання на документи ще не додано"
          description={
            role === "lawyer"
              ? "Додайте посилання на папку справи в Google Drive, щоб мати швидкий доступ до матеріалів."
              : "Адвокат ще не додав посилання на папку Google Drive для цієї справи."
          }
          action={
            role === "lawyer" ? (
              <PrimaryButton size="md" onPress={openDriveModal}>
                <ButtonIcon as={PlusIcon} size={16} />
                <ButtonText>Додати посилання на Google Drive</ButtonText>
              </PrimaryButton>
            ) : undefined
          }
        />
      ) : (
        <VStack space="md">
          <HStack space="sm" style={styles.driveRow}>
            <PrimaryButton
              size="lg"
              style={styles.flex1}
              onPress={() =>
                Linking.openURL(caseItem.googleDriveFolderUrl).catch(() =>
                  toast.error(
                    "Помилка",
                    "Не вдалося відкрити посилання на Google Drive"
                  )
                )
              }
            >
              <ButtonIcon as={ExternalLinkIcon} size={18} />
              <ButtonText>Відкрити Google Drive</ButtonText>
            </PrimaryButton>

            {role === "lawyer" && (
              <SecondaryCircleButton
                size="lg"
                onPress={openDriveModal}
                icon={<EditIcon size={18} color={secondaryCircleIconColor} />}
              />
            )}
          </HStack>

          {caseItem.documents.length > 0 && (
            <Card variant="filled" style={styles.subScreenCard}>
              <VStack space="xs">
                {caseItem.documents.map((doc) => (
                  <HStack key={doc.id} style={styles.docRow}>
                    <HStack space="xs" style={styles.flex1}>
                      <FileTextIcon size={16} color={colors.textSecondary} />
                      <Text size="xs">{doc.title}</Text>
                    </HStack>
                    <Text size="2xs" subtle>
                      {doc.dateAdded}
                    </Text>
                  </HStack>
                ))}
              </VStack>
            </Card>
          )}
        </VStack>
      )}

      <ModalSheet
        visible={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        title={
          hasDriveLink
            ? "Редагувати посилання Google Drive"
            : "Додати посилання Google Drive"
        }
        footer={
          <>
            <SecondaryButton
              size="sm"
              onPress={() => setIsDriveModalOpen(false)}
            >
              <ButtonText>Скасувати</ButtonText>
            </SecondaryButton>
            <PrimaryButton size="sm" onPress={handleSaveDriveUrl}>
              <ButtonText>Зберегти</ButtonText>
            </PrimaryButton>
          </>
        }
      >
        <Input
          label="Посилання на папку Google Drive"
          placeholder="https://drive.google.com/..."
          value={driveUrlInput}
          onChangeText={setDriveUrlInput}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        {hasDriveLink && (
          <Button
            size="sm"
            variant="outline"
            action="negative"
            onPress={handleDeleteDriveUrl}
          >
            <ButtonText>Видалити посилання</ButtonText>
          </Button>
        )}
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  driveRow: {
    alignItems: "center",
    width: "100%",
  },
  flex1: {
    flex: 1,
  },
  subScreenCard: {
    padding: 16,
    marginTop: 8,
  },
  docRow: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: "#DFDFDC50",
  },
});
