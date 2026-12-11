import { getLocalTodayStr } from "@/components/screens/tasks/task-card-item";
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
import React, { useCallback, useEffect, useState } from "react";

interface AddHearingScreenProps {
  caseId: string;
  onSuccess: () => void;
  submitRef?: React.MutableRefObject<(() => void) | null>;
}

export function AddHearingScreen({
  caseId,
  onSuccess,
  submitRef,
}: AddHearingScreenProps) {
  const { addHearingToCase } = useAppData();

  const [hearingType, setHearingType] = useState("Розгляд справи по суті");
  const [date, setDate] = useState(() => getLocalTodayStr());
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("");
  const [court, setCourt] = useState("");
  const [address, setAddress] = useState("");
  const [room, setRoom] = useState("");
  const [judge, setJudge] = useState("");
  const [format, setFormat] = useState<"Очно" | "В режимі ВКЗ">("Очно");
  const [vkzUrl, setVkzUrl] = useState("");

  const handleSubmit = useCallback(() => {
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

    addHearingToCase(caseId, {
      hearingType: hearingType.trim(),
      date: date.trim(),
      time: formattedTime,
      court: court.trim(),
      address: address.trim() || undefined,
      room: room.trim() || "Зал судових засідань",
      judge: judge.trim() || undefined,
      format,
      videoConferenceUrl:
        format === "В режимі ВКЗ" ? vkzUrl.trim() : undefined,
      status: "Заплановано",
    });
    onSuccess();
    toast.success("Успіх", "Засідання успішно призначено та збережено!");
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
    caseId,
    addHearingToCase,
    onSuccess,
  ]);

  useEffect(() => {
    if (!submitRef) return;
    submitRef.current = handleSubmit;
    return () => {
      submitRef.current = null;
    };
  }, [submitRef, handleSubmit]);

  return (
    <FormScreenLayout>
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
    </FormScreenLayout>
  );
}
