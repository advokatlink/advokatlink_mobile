import { ScreenTransition } from "@/components/ui";
import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import React, { useEffect, useRef, useState } from "react";
import { CreateTaskScreen } from "./tasks/create-task-screen";
import { EditTaskScreen } from "./tasks/edit-task-screen";
import { EnrichedTask } from "./tasks/task-card-item";
import { TaskDetailScreen } from "./tasks/task-detail-screen";
import { TasksListScreen } from "./tasks/tasks-list-screen";

export {
  getDueDateInfo,
  getLocalTodayStr,
  TaskCardItem,
} from "./tasks/task-card-item";
export type { EnrichedTask } from "./tasks/task-card-item";

export interface TasksNavState {
  mode: "list" | "detail" | "create" | "edit";
  taskTitle?: string | null;
  hideRightAction?: boolean;
  canEdit?: boolean;
}

interface TasksScreenProps {
  initialSelectedTaskId?: string | null;
  onOpenCaseDetail?: (caseId: string) => void;
  onTasksNavChange?: (nav: TasksNavState) => void;
  activeTasksNavRef?: React.MutableRefObject<(() => boolean) | null>;
  headerActionRef?: React.MutableRefObject<(() => void) | null>;
}

export function TasksScreen({
  initialSelectedTaskId,
  onOpenCaseDetail,
  onTasksNavChange,
  activeTasksNavRef,
  headerActionRef,
}: TasksScreenProps) {
  const { cases, standaloneTasks } = useAppData();
  const { role } = useRole();

  const [selectedTaskRef, setSelectedTaskRef] = useState<{
    caseId: string;
    taskId: string;
  } | null>(() =>
    initialSelectedTaskId ? { caseId: "", taskId: initialSelectedTaskId } : null
  );
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [createStep, setCreateStep] = useState<1 | 2>(1);
  const [isEditingTask, setIsEditingTask] = useState(false);
  const createSubmitRef = useRef<(() => void) | null>(null);
  const createBackRef = useRef<(() => boolean) | null>(null);
  const editSubmitRef = useRef<(() => void) | null>(null);

  const allTasks: EnrichedTask[] = [];
  cases.forEach((c) => {
    c.tasks.forEach((t) => {
      if (role === "client" && t.isInternal) {
        return;
      }
      if (role === "lawyer" && t.proposedByClient && t.status === "Чернетка") {
        return;
      }
      allTasks.push({
        ...t,
        caseId: c.id,
        caseNumber: c.caseNumber,
        caseTitle: c.title,
        caseStatus: c.status,
      });
    });
  });
  standaloneTasks.forEach((t) => {
    if (role === "client" && t.isInternal) {
      return;
    }
    if (role === "lawyer" && t.proposedByClient && t.status === "Чернетка") {
      return;
    }
    allTasks.push({
      ...t,
      caseId: "",
      caseNumber: "",
      caseTitle: "",
    });
  });

  const activeTask: EnrichedTask | null = selectedTaskRef
    ? allTasks.find((t) => t.id === selectedTaskRef.taskId) ?? null
    : null;

  const canEditActiveTask =
    (role === "lawyer" && !activeTask?.proposedByClient) ||
    (role === "client" && activeTask?.status === "Чернетка");

  useEffect(() => {
    let mode: TasksNavState["mode"] = "list";
    if (isCreatingTask) {
      mode = "create";
    } else if (isEditingTask && activeTask) {
      mode = "edit";
    } else if (activeTask) {
      mode = "detail";
    }
    onTasksNavChange?.({
      mode,
      taskTitle: activeTask?.title ?? null,
      hideRightAction: isCreatingTask && createStep === 2,
      canEdit: canEditActiveTask,
    });
  }, [
    isCreatingTask,
    createStep,
    isEditingTask,
    activeTask,
    canEditActiveTask,
    onTasksNavChange,
  ]);

  useEffect(() => {
    if (activeTasksNavRef) {
      activeTasksNavRef.current = () => {
        if (isEditingTask) {
          setIsEditingTask(false);
          return true;
        }
        if (isCreatingTask) {
          if (createBackRef.current?.()) {
            return true;
          }
          setCreateStep(1);
          setIsCreatingTask(false);
          return true;
        }
        if (selectedTaskRef) {
          setSelectedTaskRef(null);
          return true;
        }
        return false;
      };
    }
  }, [isEditingTask, isCreatingTask, selectedTaskRef, activeTasksNavRef]);

  useEffect(() => {
    if (!headerActionRef) return;
    if (isCreatingTask) {
      headerActionRef.current = () => createSubmitRef.current?.();
      return;
    }
    if (isEditingTask) {
      headerActionRef.current = () => editSubmitRef.current?.();
      return;
    }
    if (activeTask) {
      headerActionRef.current = canEditActiveTask
        ? () => setIsEditingTask(true)
        : null;
      return;
    }
    headerActionRef.current = () => {
      setCreateStep(1);
      setIsCreatingTask(true);
    };
  }, [
    headerActionRef,
    isCreatingTask,
    isEditingTask,
    activeTask,
    canEditActiveTask,
  ]);

  if (isCreatingTask) {
    return (
      <ScreenTransition group="tasks" depth={1} screenKey="task-create">
        <CreateTaskScreen
          role={role}
          submitRef={createSubmitRef}
          backRef={createBackRef}
          onStepChange={setCreateStep}
          onSuccess={() => {
            setCreateStep(1);
            setIsCreatingTask(false);
          }}
        />
      </ScreenTransition>
    );
  }

  if (isEditingTask && activeTask) {
    return (
      <ScreenTransition
        group="tasks"
        depth={2}
        screenKey={`task-edit-${activeTask.id}`}
      >
        <EditTaskScreen
          task={activeTask}
          role={role}
          submitRef={editSubmitRef}
          onSaved={() => setIsEditingTask(false)}
          onDeleted={() => {
            setIsEditingTask(false);
            setSelectedTaskRef(null);
          }}
        />
      </ScreenTransition>
    );
  }

  if (activeTask) {
    return (
      <ScreenTransition
        group="tasks"
        depth={1}
        screenKey={`task-${activeTask.id}`}
      >
        <TaskDetailScreen
          task={activeTask}
          onOpenCaseDetail={onOpenCaseDetail}
        />
      </ScreenTransition>
    );
  }

  return (
    <ScreenTransition group="tasks" depth={0} screenKey="tasks-list">
      <TasksListScreen tasks={allTasks} onSelectTask={setSelectedTaskRef} />
    </ScreenTransition>
  );
}
