import {
  Chip,
  DatePickerField,
  FormScreenLayout,
  HStack,
  Input,
  Text,
  TimePickerField,
  VStack,
} from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { toast } from "@/context/toast-context";
import { HearingItem } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, ScrollView } from "react-native";

const HEARING_STATUSES: HearingItem["status"][] = [
  "Заплановано",
  "Відбулося",
  "Перенесено",
  "Скасовано",
];

function splitTimeRange(time: string): { start: string; end: string } {
  const parts = time
    .split(/\s*[-–]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  return {
    start: parts[0] ?? "",
    end: parts[1] ?? "",
  };
}

interface EditHearingScreenProps {
  caseId: string;
  hearing: HearingItem;
  role: "lawyer" | "client" | null;
  onSaved: (updated: Partial<HearingItem>) => void;
  onDeleted: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function EditHearingScreen({
  caseId,
  hearing,
  role,
  onSaved,
  onDeleted,
  submitRef,
}: EditHearingScreenProps) {
  const { updateHearingInCase, deleteHearingInCase } = useAppData();

  const initialTime = splitTimeRange(hearing.time);

  const [hearingType, setHearingType] = useState(hearing.hearingType ?? "");
  const [date, setDate] = useState(hearing.date);
  const [startTime, setStartTime] = useState(initialTime.start);
  const [endTime, setEndTime] = useState(initialTime.end);
  const [court, setCourt] = useState(hearing.court);
  const [address, setAddress] = useState(hearing.address ?? "");
  const [room, setRoom] = useState(hearing.room);
  const [judge, setJudge] = useState(hearing.judge ?? "");
  const [format, setFormat] = useState<"Очно" | "В режимі ВКЗ">(hearing.format);
  const [vkzUrl, setVkzUrl] = useState(hearing.videoConferenceUrl ?? "");
  const [status, setStatus] = useState<HearingItem["status"]>(hearing.status);

  const handleSave = useCallback(() => {
    if (!court.trim() || !date.trim() || !startTime.trim()) {
      toast.error(
        "Помилка",
        "Вкажіть назву суду, дату та час початку засідання."
      );
      return;
    }

    const formattedTime = endTime.trim()
      ? `${startTime.trim()} - ${endTime.trim()}`
      : startTime.trim();

    const payload: Partial<HearingItem> = {
      hearingType: hearingType.trim(),
      date: date.trim(),
      time: formattedTime,
      court: court.trim(),
      address: address.trim(),
      room: room.trim() || "Зал судових засідань",
      judge: judge.trim(),
      format,
      videoConferenceUrl: format === "В режимі ВКЗ" ? vkzUrl.trim() : "",
      status,
    };

    updateHearingInCase(caseId, hearing.id, payload);
    onSaved(payload);
    toast.success("Оновлено", "Засідання успішно відредаговано!");
  }, [
    court,
    date,
    startTime,
    endTime,
    hearingType,
    address,
    room,
    judge,
    format,
    vkzUrl,
    status,
    caseId,
    hearing.id,
    updateHearingInCase,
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
    Alert.alert(
      "Видалити засідання?",
      "Засідання буде переміщено в архів (Soft Delete).",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: () => {
            deleteHearingInCase(caseId, hearing.id);
            onDeleted();
            toast.success("Видалено", "Засідання видалено.");
          },
        },
      ]
    );
  };

  return (
    <FormScreenLayout
      onDelete={role === "lawyer" ? handleDelete : undefined}
      deleteLabel="Видалити засідання"
    >
      <Input
        label="Тип / процесуальний формат"
        placeholder="Тип засідання"
        value={hearingType}
        onChangeText={setHearingType}
      />

      <DatePickerField label="Дата засідання" value={date} onChange={setDate} />

      <HStack space="sm" style={{ width: "100%" }}>
        <TimePickerField
          label="Час початку"
          placeholder="Початок"
          value={startTime}
          onChange={setStartTime}
          containerStyle={{ flex: 1 }}
        />
        <TimePickerField
          label="Час завершення"
          placeholder="Необов'язково"
          value={endTime}
          onChange={setEndTime}
          allowClear
          containerStyle={{ flex: 1 }}
        />
      </HStack>

      <Input
        label="Назва суду"
        placeholder="Введіть назву суду"
        value={court}
        onChangeText={setCourt}
      />

      <Input
        label="Адреса суду"
        placeholder="Введіть адресу суду"
        value={address}
        onChangeText={setAddress}
      />

      <Input
        label="Зал засідань"
        placeholder="Номер залу"
        value={room}
        onChangeText={setRoom}
      />

      <Input
        label="Склад суду / Суддя"
        placeholder="ПІБ судді"
        value={judge}
        onChangeText={setJudge}
      />

      <VStack space="xs">
        <Text size="xs" subtle weight="medium">
          Формат
        </Text>
        <HStack space="xs">
          {(["Очно", "В режимі ВКЗ"] as const).map((fmt) => (
            <Chip
              key={fmt}
              label={fmt}
              selected={format === fmt}
              onPress={() => setFormat(fmt)}
            />
          ))}
        </HStack>
      </VStack>

      {format === "В режимі ВКЗ" && (
        <Input
          label="Посилання на ВКЗ"
          placeholder="https://vkz.court.gov.ua/..."
          value={vkzUrl}
          onChangeText={setVkzUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      )}

      <VStack space="xs">
        <Text size="xs" subtle weight="medium">
          Статус
        </Text>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          <HStack space="xs">
            {HEARING_STATUSES.map((st) => (
              <Chip
                key={st}
                label={st}
                selected={status === st}
                onPress={() => setStatus(st)}
              />
            ))}
          </HStack>
        </ScrollView>
      </VStack>
    </FormScreenLayout>
  );
}
