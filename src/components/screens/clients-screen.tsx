import { useAppData } from "@/context/app-data-context";
import { ClientContact } from "@/data/mock-data";
import React, { useCallback, useEffect, useRef, useState } from "react";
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
  const { clients, cases, archivedCases } = useAppData();

  const [isCreatingClient, setIsCreatingClient] = useState(false);
  const createSubmitRef = useRef<(() => void) | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(
    () => initialSelectedClientId ?? null
  );
  const selectedClient = selectedClientId
    ? clients.find((c) => c.id === selectedClientId) ?? null
    : null;

  const handleBackToList = useCallback(() => {
    if (isCreatingClient) {
      setIsCreatingClient(false);
      return true;
    }
    if (selectedClientId) {
      setSelectedClientId(null);
      return true;
    }
    return false;
  }, [isCreatingClient, selectedClientId]);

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
    if (!addTriggerRef) return;
    if (isCreatingClient) {
      addTriggerRef.current = () => createSubmitRef.current?.();
      return;
    }
    addTriggerRef.current = !selectedClient
      ? () => setIsCreatingClient(true)
      : null;
  }, [addTriggerRef, selectedClient, isCreatingClient]);

  useEffect(() => {
    if (moreTriggerRef && !selectedClient) {
      moreTriggerRef.current = null;
    }
  }, [moreTriggerRef, selectedClient]);

  if (isCreatingClient) {
    return (
      <CreateClientScreen
        submitRef={createSubmitRef}
        onSuccess={() => setIsCreatingClient(false)}
      />
    );
  }

  if (selectedClient) {
    return (
      <ClientDetailScreen
        client={selectedClient}
        cases={cases}
        moreTriggerRef={moreTriggerRef}
        onClientBlocked={() => setSelectedClientId(null)}
        onOpenChatWithClient={onOpenChatWithClient}
        onOpenCaseDetail={onOpenCaseDetail}
      />
    );
  }

  return (
    <ClientsListScreen
      clients={clients}
      cases={cases}
      archivedCases={archivedCases}
      onSelectClient={(client: ClientContact) => setSelectedClientId(client.id)}
    />
  );
}
