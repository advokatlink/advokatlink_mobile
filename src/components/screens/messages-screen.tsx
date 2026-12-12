import { ScreenTransition } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import type { ClientContact } from "@/data/mock-data";
import React, { useEffect, useMemo, useState } from "react";
import { ChatScreen } from "./messages/chat-screen";
import {
  DialogContactItem,
  DialogsListScreen,
} from "./messages/dialogs-list-screen";

interface MessagesScreenProps {
  onBackToClients?: () => void;
  activeClientId?: string | null;
  onSelectClient?: (clientId: string | null) => void;
}

function getLastMessageTimeMs(client: ClientContact): number {
  const lastMsg = client.messages[client.messages.length - 1];
  if (!lastMsg?.createdAtIso) return 0;
  const parsed = Date.parse(lastMsg.createdAtIso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function MessagesScreen({
  activeClientId,
  onSelectClient,
}: MessagesScreenProps = {}) {
  const {
    clients,
    blockedClients,
    sendMessage,
    editMessage,
    markDialogRead,
    refreshAll,
  } = useAppData();
  const { role, user, lawyerProfile } = useRole();

  const [internalClientId, setInternalClientId] = useState<string | null>(null);

  const selectedClientId =
    activeClientId !== undefined ? activeClientId : internalClientId;

  const setSelectedClientId = (id: string | null) => {
    if (onSelectClient) {
      onSelectClient(id);
    } else {
      setInternalClientId(id);
    }
  };

  const activeClient = useMemo(
    () =>
      selectedClientId
        ? [...clients, ...blockedClients].find((c) => c.id === selectedClientId)
        : undefined,
    [clients, blockedClients, selectedClientId]
  );

  // Mark dialog read when entering a chat or when a new message arrives while inside it
  const activeUnreadCount = activeClient?.unreadCount ?? 0;
  useEffect(() => {
    if (selectedClientId && activeUnreadCount > 0) {
      markDialogRead(selectedClientId);
    }
  }, [selectedClientId, activeUnreadCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const contactsList = useMemo<DialogContactItem[]>(() => {
    if (role === "client") {
      const myClientId = user?.id ?? clients[0]?.id ?? "client-kovalenko";
      const myDialog = clients.find((c) => c.id === myClientId);
      return [
        {
          id: myClientId,
          name: lawyerProfile.name || "Адвокат",
          subtitle: "Ваш адвокат",
          avatarColorIndex: lawyerProfile.avatarColorIndex,
          lastMessage: myDialog?.lastMessage || "",
          lastMessageTime: myDialog?.lastMessageTime ?? "",
          unreadCount: myDialog?.unreadCount ?? 0,
        },
      ];
    }

    return [...clients]
      .sort((a, b) => {
        const diff = getLastMessageTimeMs(b) - getLastMessageTimeMs(a);
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name, "uk");
      })
      .map((client) => ({
        id: client.id,
        name: client.name,
        subtitle: client.privateLabel || client.activeCaseNumber || undefined,
        avatarColorIndex: client.avatarColorIndex,
        lastMessage: client.lastMessage,
        lastMessageTime: client.lastMessageTime,
        unreadCount: client.unreadCount,
      }));
  }, [role, user?.id, clients, lawyerProfile]);

  if (!selectedClientId) {
    return (
      <ScreenTransition group="messages" depth={0} screenKey="dialogs-list">
        <DialogsListScreen
          contacts={contactsList}
          onSelectContact={setSelectedClientId}
          onRefresh={refreshAll}
          role={role}
        />
      </ScreenTransition>
    );
  }

  return (
    <ScreenTransition
      group="messages"
      depth={1}
      screenKey={`chat-${selectedClientId}`}
    >
      <ChatScreen
        client={activeClient}
        role={role}
        onSendMessage={(text) => {
          if (!activeClient) return;
          sendMessage(
            activeClient.id,
            text,
            role === "lawyer" ? "lawyer" : "client"
          );
        }}
        onEditMessage={async (messageId, text) => {
          if (!activeClient) return {};
          return editMessage(activeClient.id, messageId, text);
        }}
      />
    </ScreenTransition>
  );
}
