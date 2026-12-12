import { ScreenTransition } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { toast } from "@/context/toast-context";
import { ServiceItem } from "@/data/mock-data";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { CreateServiceScreen } from "./services/create-service-screen";
import { EditServiceScreen } from "./services/edit-service-screen";
import { ServiceDetailScreen } from "./services/service-detail-screen";
import { ServicesListScreen } from "./services/services-list-screen";

export interface ServicesNavState {
  mode: "list" | "detail" | "create" | "edit";
  serviceTitle?: string | null;
}

interface ServicesScreenProps {
  onOpenChatWithService?: (serviceTitle: string) => void;
  onServicesNavChange?: (nav: ServicesNavState) => void;
  activeServicesNavRef?: React.MutableRefObject<(() => boolean) | null>;
  headerActionRef?: React.MutableRefObject<(() => void) | null>;
}

export function ServicesScreen({
  onOpenChatWithService,
  onServicesNavChange,
  activeServicesNavRef,
  headerActionRef,
}: ServicesScreenProps) {
  const { services, deleteService } = useAppData();
  const { role } = useRole();
  const isLawyer = role === "lawyer";

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
    null
  );
  const [isCreatingService, setIsCreatingService] = useState(false);
  const [isEditingService, setIsEditingService] = useState(false);
  const createSubmitRef = useRef<(() => void) | null>(null);
  const editSubmitRef = useRef<(() => void) | null>(null);

  const activeService: ServiceItem | null = selectedServiceId
    ? services.find((s) => s.id === selectedServiceId) ?? null
    : null;

  const isCreating = isLawyer && isCreatingService;
  const isEditing = isLawyer && isEditingService && Boolean(activeService);

  const handleDeleteService = useCallback(
    (serviceId: string) => {
      if (!isLawyer) return;
      Alert.alert("Видалити послугу?", "Послугу буде приховано з каталогу.", [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: () => {
            deleteService(serviceId);
            setIsEditingService(false);
            setSelectedServiceId(null);
            toast.success("Видалено", "Послугу видалено з каталогу.");
          },
        },
      ]);
    },
    [deleteService, isLawyer]
  );

  useEffect(() => {
    let mode: ServicesNavState["mode"] = "list";
    if (isCreating) {
      mode = "create";
    } else if (isEditing) {
      mode = "edit";
    } else if (activeService) {
      mode = "detail";
    }
    onServicesNavChange?.({
      mode,
      serviceTitle: activeService?.title ?? null,
    });
  }, [isCreating, isEditing, activeService, onServicesNavChange]);

  useEffect(() => {
    if (activeServicesNavRef) {
      activeServicesNavRef.current = () => {
        if (isEditing) {
          setIsEditingService(false);
          return true;
        }
        if (isCreating) {
          setIsCreatingService(false);
          return true;
        }
        if (selectedServiceId) {
          setSelectedServiceId(null);
          return true;
        }
        return false;
      };
    }
  }, [isEditing, isCreating, selectedServiceId, activeServicesNavRef]);

  useEffect(() => {
    if (!headerActionRef) return;
    if (!isLawyer) {
      headerActionRef.current = null;
      return;
    }
    if (isCreating) {
      headerActionRef.current = () => createSubmitRef.current?.();
      return;
    }
    if (isEditing) {
      headerActionRef.current = () => editSubmitRef.current?.();
      return;
    }
    if (activeService) {
      headerActionRef.current = () => setIsEditingService(true);
      return;
    }
    headerActionRef.current = () => setIsCreatingService(true);
  }, [headerActionRef, isLawyer, isCreating, isEditing, activeService]);

  if (isCreating) {
    return (
      <ScreenTransition group="services" depth={1} screenKey="service-create">
        <CreateServiceScreen
          submitRef={createSubmitRef}
          onSuccess={() => setIsCreatingService(false)}
        />
      </ScreenTransition>
    );
  }

  if (isEditing && activeService) {
    return (
      <ScreenTransition
        group="services"
        depth={2}
        screenKey={`service-edit-${activeService.id}`}
      >
        <EditServiceScreen
          service={activeService}
          submitRef={editSubmitRef}
          onSaved={() => setIsEditingService(false)}
          onDelete={() => handleDeleteService(activeService.id)}
        />
      </ScreenTransition>
    );
  }

  if (activeService) {
    return (
      <ScreenTransition
        group="services"
        depth={1}
        screenKey={`service-${activeService.id}`}
      >
        <ServiceDetailScreen
          service={activeService}
          role={role}
          onOpenChatWithService={onOpenChatWithService}
        />
      </ScreenTransition>
    );
  }

  return (
    <ScreenTransition group="services" depth={0} screenKey="services-list">
      <ServicesListScreen
        services={services}
        role={role}
        onSelectService={setSelectedServiceId}
      />
    </ScreenTransition>
  );
}
