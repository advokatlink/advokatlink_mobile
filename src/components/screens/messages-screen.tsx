import { ScreenTransition } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import React, { useEffect, useState } from "react";
import { ChatScreen } from "./messages/chat-screen";
import { DialogsListScreen } from "./messages/dialogs-list-screen";

interface MessagesScreenProps {
  onBackToClients?: () => void;
  activeClientId?: string | null;
  onSelectClient?: (clientId: string | null) => void;
}

export function MessagesScreen({
  activeClientId,
  onSelectClient,
}: MessagesScreenProps = {}) {
  const { clients, blockedClients, sendMessage, editMessage, markDialogRead } =
    useAppData();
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

  useEffect(() => {
    if (selectedClientId) {
      markDialogRead(selectedClientId);
    }
  }, [selectedClientId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!selectedClientId) {
    const myClientId = user?.id ?? clients[0]?.id ?? "client-kovalenko";
    const myDialog = clients.find((c) => c.id === myClientId);
    const contactsList =
      role === "client"
        ? [
            {
              id: myClientId,
              name: lawyerProfile.name || "Адвокат",
              avatarColorIndex: lawyerProfile.avatarColorIndex,
              lastMessage:
                myDialog?.lastMessage || "Натисніть, щоб відкрити чат",
              lastMessageTime: myDialog?.lastMessageTime ?? "",
              unreadCount: myDialog?.unreadCount ?? 0,
            },
          ]
        : clients;

    return (
      <ScreenTransition group="messages" depth={0} screenKey="dialogs-list">
        <DialogsListScreen
          contacts={contactsList}
          onSelectContact={setSelectedClientId}
        />
      </ScreenTransition>
    );
  }

  const activeClient = [...clients, ...blockedClients].find(
    (c) => c.id === selectedClientId
  );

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
