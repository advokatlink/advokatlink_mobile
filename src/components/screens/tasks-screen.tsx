import { useAppData } from "@/context/app-data-context";
import { useRole } from "@/context/role-context";
import React, { useEffect, useState } from "react";
import { CreateTaskScreen } from "./tasks/create-task-screen";
import { EditTaskScreen } from "./tasks/edit-task-screen";
import { EnrichedTask } from "./tasks/task-card-item";
import { TaskDetailScreen } from "./tasks/task-detail-screen";
import { TasksListScreen } from "./tasks/tasks-list-screen";

export {
  getDueDateInfo,
  getLocalTodayStr,
  TASK_FILTERS,
  TaskCardItem,
} from "./tasks/task-card-item";
export type { EnrichedTask, TaskFilter } from "./tasks/task-card-item";

export interface TasksNavState {
  mode: "list" | "detail" | "create" | "edit";
  taskTitle?: string | null;
}

interface TasksScreenProps {
  onOpenCaseDetail?: (caseId: string) => void;
  onTasksNavChange?: (nav: TasksNavState) => void;
  activeTasksNavRef?: React.MutableRefObject<(() => boolean) | null>;
  headerActionRef?: React.MutableRefObject<(() => void) | null>;
}

export function TasksScreen({
  onOpenCaseDetail,
  onTasksNavChange,
  activeTasksNavRef,
  headerActionRef,
}: TasksScreenProps) {
  const { cases } = useAppData();
  const { role } = useRole();

  const [selectedTaskRef, setSelectedTaskRef] = useState<{
    caseId: string;
    taskId: string;
  } | null>(null);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [isEditingTask, setIsEditingTask] = useState(false);

  const allTasks: EnrichedTask[] = [];
  cases.forEach((c) => {
    c.tasks.forEach((t) => {
      if (role === "client" && t.isInternal) {
        return;
      }
      allTasks.push({
        ...t,
        caseId: c.id,
        caseNumber: c.caseNumber,
        caseTitle: c.title,
      });
    });
  });

  const activeTask: EnrichedTask | null = selectedTaskRef
    ? allTasks.find(
        (t) =>
          t.caseId === selectedTaskRef.caseId &&
          t.id === selectedTaskRef.taskId
      ) ?? null
    : null;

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
    });
  }, [isCreatingTask, isEditingTask, activeTask, onTasksNavChange]);

  useEffect(() => {
    if (activeTasksNavRef) {
      activeTasksNavRef.current = () => {
        if (isEditingTask) {
          setIsEditingTask(false);
          return true;
        }
        if (isCreatingTask) {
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
    if (isCreatingTask || isEditingTask) {
      headerActionRef.current = null;
      return;
    }
    if (activeTask) {
      headerActionRef.current = () => setIsEditingTask(true);
      return;
    }
    headerActionRef.current = () => setIsCreatingTask(true);
  }, [headerActionRef, isCreatingTask, isEditingTask, activeTask]);

  if (isCreatingTask) {
    return (
      <CreateTaskScreen
        role={role}
        onCancel={() => setIsCreatingTask(false)}
        onSuccess={() => setIsCreatingTask(false)}
      />
    );
  }

  if (isEditingTask && activeTask) {
    return (
      <EditTaskScreen
        task={activeTask}
        role={role}
        onCancel={() => setIsEditingTask(false)}
        onSaved={() => setIsEditingTask(false)}
        onDeleted={() => {
          setIsEditingTask(false);
          setSelectedTaskRef(null);
        }}
      />
    );
  }

  if (activeTask) {
    return (
      <TaskDetailScreen
        task={activeTask}
        onOpenCaseDetail={onOpenCaseDetail}
      />
    );
  }

  return (
    <TasksListScreen tasks={allTasks} onSelectTask={setSelectedTaskRef} />
  );
}
