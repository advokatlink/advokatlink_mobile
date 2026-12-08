import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import { ServiceItem } from "@/data/mock-data";
import React, { useEffect, useState } from "react";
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
  const { services } = useAppData();
  const { role } = useRole();

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
    null
  );
  const [isCreatingService, setIsCreatingService] = useState(false);
  const [isEditingService, setIsEditingService] = useState(false);

  const activeService: ServiceItem | null = selectedServiceId
    ? services.find((s) => s.id === selectedServiceId) ?? null
    : null;

  useEffect(() => {
    let mode: ServicesNavState["mode"] = "list";
    if (isCreatingService) {
      mode = "create";
    } else if (isEditingService && activeService) {
      mode = "edit";
    } else if (activeService) {
      mode = "detail";
    }
    onServicesNavChange?.({
      mode,
      serviceTitle: activeService?.title ?? null,
    });
  }, [isCreatingService, isEditingService, activeService, onServicesNavChange]);

  useEffect(() => {
    if (activeServicesNavRef) {
      activeServicesNavRef.current = () => {
        if (isEditingService) {
          setIsEditingService(false);
          return true;
        }
        if (isCreatingService) {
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
  }, [
    isEditingService,
    isCreatingService,
    selectedServiceId,
    activeServicesNavRef,
  ]);

  useEffect(() => {
    if (!headerActionRef) return;
    if (isCreatingService || isEditingService) {
      headerActionRef.current = null;
      return;
    }
    if (activeService) {
      headerActionRef.current = () => setIsEditingService(true);
      return;
    }
    headerActionRef.current = () => setIsCreatingService(true);
  }, [headerActionRef, isCreatingService, isEditingService, activeService]);

  if (isCreatingService) {
    return (
      <CreateServiceScreen
        onCancel={() => setIsCreatingService(false)}
        onSuccess={() => setIsCreatingService(false)}
      />
    );
  }

  if (isEditingService && activeService) {
    return (
      <EditServiceScreen
        service={activeService}
        role={role}
        onCancel={() => setIsEditingService(false)}
        onSaved={() => setIsEditingService(false)}
        onDeleted={() => {
          setIsEditingService(false);
          setSelectedServiceId(null);
        }}
      />
    );
  }

  if (activeService) {
    return (
      <ServiceDetailScreen
        service={activeService}
        role={role}
        onOpenChatWithService={onOpenChatWithService}
      />
    );
  }

  return (
    <ServicesListScreen
      services={services}
      onSelectService={setSelectedServiceId}
    />
  );
}
