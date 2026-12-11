import { FormScreenLayout, Input } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Share } from "react-native";

interface CreateClientScreenProps {
  onSuccess: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function CreateClientScreen({
  onSuccess,
  submitRef,
}: CreateClientScreenProps) {
  const { addClient } = useAppData();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [privateLabel, setPrivateLabel] = useState("");

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    if (!name.trim()) {
      toast.error("Помилка", "Вкажіть ПІБ або назву клієнта");
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await addClient({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        privateLabel: privateLabel.trim() || undefined,
      });
      if (result.error) {
        toast.error("Помилка", result.error);
        return;
      }
      onSuccess();
      if (result.otpSent) {
        toast.success(
          "Запрошення надіслано",
          `Клієнту на пошту ${email.trim()} надіслано 6-значний OTP-код для першого входу та створення пароля.`,
        );
      } else if (result.inviteCode) {
        const shareText = `Запрошення до кабінету «Мій адвокат».\nEmail: ${email.trim()}\nКод: ${result.inviteCode}`;
        Alert.alert(
          "Клієнта додано",
          `Клієнта додано до кабінету, але OTP не вдалося надіслати автоматично (${result.otpError ?? "перевірте SMTP"}). Клієнт може запросити OTP у застосунку на вкладці «Увійти за OTP».`,
          [
            { text: "Закрити", style: "cancel" },
            {
              text: "Поділитися",
              onPress: () => {
                void Share.share({ message: shareText });
              },
            },
          ],
        );
      } else {
        toast.success("Додано", "Нового клієнта успішно додано!");
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, name, phone, email, privateLabel, addClient, onSuccess]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = () => {
      void handleSubmit();
    };
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSubmit]);

  return (
    <FormScreenLayout isSubmitting={isSubmitting}>
      <Input
        label="ПІБ або назва компанії"
        placeholder="Введіть ім'я клієнта"
        value={name}
        onChangeText={setName}
      />
      <Input
        label="Телефон"
        placeholder="+380..."
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhone}
      />
      <Input
        label="Email"
        placeholder="client@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <Input
        label="Приватний підпис (бачите тільки ви)"
        placeholder="Наприклад: Директор, рекомендація від..."
        maxLength={200}
        value={privateLabel}
        onChangeText={setPrivateLabel}
      />
    </FormScreenLayout>
  );
}
