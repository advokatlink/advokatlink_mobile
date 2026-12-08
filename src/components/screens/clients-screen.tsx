import { useAppData } from "@/context/app-data-context";
import { ClientContact } from "@/data/mock-data";
import React, { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { ClientDetailScreen } from "./clients/client-detail-screen";
import { ClientsListScreen } from "./clients/clients-list-screen";
import { CreateClientScreen } from "./clients/create-client-screen";

export interface ClientNavState {
  clientName: string | null;
  isCreating?: boolean;
}

interface ClientsScreenProps {
  initialSelectedClientId?: string | null;
  onOpenChatWithClient?: (clientId: string) => void;
  onOpenCaseDetail?: (caseId: string) => void;
  onClientNavChange?: (nav: ClientNavState) => void;
  activeClientNavRef?: React.MutableRefObject<(() => boolean) | null>;
  moreTriggerRef?: React.MutableRefObject<(() => void) | null>;
  addTriggerRef?: React.MutableRefObject<(() => void) | null>;
}

export function ClientsScreen({
  initialSelectedClientId,
  onOpenChatWithClient,
  onOpenCaseDetail,
  onClientNavChange,
  activeClientNavRef,
  moreTriggerRef,
  addTriggerRef,
}: ClientsScreenProps) {
  const { clients, cases } = useAppData();

  const [isCreatingClient, setIsCreatingClient] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientContact | null>(
    () => {
      if (initialSelectedClientId) {
        return clients.find((c) => c.id === initialSelectedClientId) ?? null;
      }
      return null;
    }
  );

  const handleBackToList = useCallback(() => {
    if (isCreatingClient) {
      setIsCreatingClient(false);
      return true;
    }
    if (selectedClient) {
      setSelectedClient(null);
      return true;
    }
    return false;
  }, [isCreatingClient, selectedClient]);

  useEffect(() => {
    onClientNavChange?.({
      clientName: selectedClient ? selectedClient.name : null,
      isCreating: isCreatingClient,
    });
  }, [selectedClient, isCreatingClient, onClientNavChange]);

  useEffect(() => {
    if (activeClientNavRef) {
      activeClientNavRef.current =
        selectedClient || isCreatingClient ? handleBackToList : null;
    }
  }, [activeClientNavRef, selectedClient, isCreatingClient, handleBackToList]);

  useEffect(() => {
    if (addTriggerRef) {
      addTriggerRef.current =
        !selectedClient && !isCreatingClient
          ? () => setIsCreatingClient(true)
          : null;
    }
  }, [addTriggerRef, selectedClient, isCreatingClient]);

  useEffect(() => {
    if (moreTriggerRef) {
      moreTriggerRef.current = selectedClient
        ? () => {
            Alert.alert(
              selectedClient.name,
              `Тел: ${selectedClient.phone}\nEmail: ${selectedClient.email}`,
              [
                {
                  text: "Написати в чат",
                  onPress: () => onOpenChatWithClient?.(selectedClient.id),
                },
                { text: "Закрити", style: "cancel" },
              ]
            );
          }
        : null;
    }
  }, [moreTriggerRef, selectedClient, onOpenChatWithClient]);

  if (isCreatingClient) {
    return (
      <CreateClientScreen
        onCancel={() => setIsCreatingClient(false)}
        onSuccess={() => setIsCreatingClient(false)}
      />
    );
  }

  if (selectedClient) {
    return (
      <ClientDetailScreen
        client={selectedClient}
        cases={cases}
        onOpenChatWithClient={onOpenChatWithClient}
        onOpenCaseDetail={onOpenCaseDetail}
      />
    );
  }

  return (
    <ClientsListScreen
      clients={clients}
      cases={cases}
      onSelectClient={setSelectedClient}
    />
  );
}
