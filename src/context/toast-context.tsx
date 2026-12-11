import { useBaseTheme } from "@/components/ui";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Info,
  X,
} from "lucide-react-native";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastOptions {
  title: string;
  message?: string;
  type?: ToastType;
  durationMs?: number;
}

interface ToastContextType {
  showToast: (options: ToastOptions) => void;
  hideToast: () => void;
}

const DEFAULT_DURATION_MS = 3000;

const ToastContext = createContext<ToastContextType>({
  showToast: () => {},
  hideToast: () => {},
});

let globalShowToast: ((options: ToastOptions) => void) | null = null;

export const toast = {
  show(options: ToastOptions) {
    globalShowToast?.(options);
  },
  success(title: string, message?: string, durationMs = DEFAULT_DURATION_MS) {
    globalShowToast?.({ title, message, type: "success", durationMs });
  },
  error(title: string, message?: string, durationMs = DEFAULT_DURATION_MS) {
    globalShowToast?.({ title, message, type: "error", durationMs });
  },
  info(title: string, message?: string, durationMs = DEFAULT_DURATION_MS) {
    globalShowToast?.({ title, message, type: "info", durationMs });
  },
  warning(title: string, message?: string, durationMs = DEFAULT_DURATION_MS) {
    globalShowToast?.({ title, message, type: "warning", durationMs });
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { isDark } = useBaseTheme();
  const insets = useSafeAreaInsets();

  const [currentToast, setCurrentToast] = useState<ToastOptions | null>(null);
  const [measuredHeight, setMeasuredHeight] = useState(0);
  const [heightAnim] = useState(() => new Animated.Value(0));
  const [opacityAnim] = useState(() => new Animated.Value(0));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isVisibleRef = useRef(false);

  const hideToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    isVisibleRef.current = false;

    Animated.parallel([
      Animated.timing(heightAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished && !isVisibleRef.current) {
        setCurrentToast(null);
        setMeasuredHeight(0);
      }
    });
  }, [heightAnim, opacityAnim]);

  const animateOpen = useCallback(
    (targetHeight: number) => {
      if (targetHeight <= 0) return;
      Animated.parallel([
        Animated.timing(heightAnim, {
          toValue: targetHeight,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: false,
        }),
      ]).start();
    },
    [heightAnim, opacityAnim],
  );

  const showToast = useCallback(
    (options: ToastOptions) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      isVisibleRef.current = true;
      setCurrentToast(options);

      if (measuredHeight > 0) {
        animateOpen(measuredHeight);
      }

      const duration = options.durationMs ?? DEFAULT_DURATION_MS;
      timerRef.current = setTimeout(() => {
        hideToast();
      }, duration);
    },
    [animateOpen, hideToast, measuredHeight],
  );

  useEffect(() => {
    globalShowToast = showToast;
    return () => {
      if (globalShowToast === showToast) {
        globalShowToast = null;
      }
    };
  }, [showToast]);

  const handleMeasureLayout = (e: LayoutChangeEvent) => {
    const nextHeight = Math.ceil(e.nativeEvent.layout.height);
    if (nextHeight > 0 && nextHeight !== measuredHeight) {
      setMeasuredHeight(nextHeight);
      if (isVisibleRef.current) {
        animateOpen(nextHeight);
      }
    }
  };

  const gradientStart = isDark ? "#2383E2" : "#2B8CEB";
  const gradientEnd = isDark ? "#0b3e72" : "#084685";
  const surfaceBg = gradientStart;
  const titleColor = "#FFFFFF";
  const messageColor = "rgba(255, 255, 255, 0.9)";
  const dismissColor = "#FFFFFF";
  const iconBoxBg = "rgba(255, 255, 255, 0.18)";

  const toastType: ToastType = currentToast?.type ?? "info";

  const renderIcon = () => {
    const color = "#FFFFFF";
    switch (toastType) {
      case "success":
        return <Check size={15} color={color} strokeWidth={2.2} />;
      case "error":
        return <AlertCircle size={15} color={color} strokeWidth={2} />;
      case "warning":
        return <AlertTriangle size={15} color={color} strokeWidth={2} />;
      default:
        return <Info size={15} color={color} strokeWidth={2} />;
    }
  };

  const renderBannerInner = (showBackground: boolean) => {
    const gradId = `toastAccentGrad-${isDark ? "dark" : "light"}`;
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={hideToast}
        style={[
          styles.bannerInner,
          {
            paddingTop: Math.max(insets.top, 8) + 8,
            paddingBottom: 12,
          },
        ]}
      >
        {showBackground && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <Defs>
                <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={gradientStart} stopOpacity="1" />
                  <Stop offset="1" stopColor={gradientEnd} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100" height="100" fill={`url(#${gradId})`} />
            </Svg>
          </View>
        )}
        <View style={[styles.iconBox, { backgroundColor: iconBoxBg }]}>
          {renderIcon()}
        </View>
        <View style={styles.textBlock}>
          <Text style={[styles.title, { color: titleColor }]} numberOfLines={2}>
            {currentToast?.title}
          </Text>
          {currentToast?.message ? (
            <Text
              style={[styles.message, { color: messageColor }]}
              numberOfLines={3}
            >
              {currentToast.message}
            </Text>
          ) : null}
        </View>
        <View style={styles.dismissBtn}>
          <X size={16} color={dismissColor} strokeWidth={1.75} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      <View style={styles.root}>
        {/* Animated push-down banner above AppHeader */}
        <Animated.View
          style={[
            styles.bannerWrapper,
            {
              height: heightAnim,
              opacity: opacityAnim,
              backgroundColor: surfaceBg,
            },
          ]}
        >
          {currentToast ? renderBannerInner(true) : null}
        </Animated.View>

        {/* Offscreen measurer to get exact natural height before/during animation */}
        {currentToast && (
          <View
            pointerEvents="none"
            style={styles.measurer}
            onLayout={handleMeasureLayout}
          >
            {renderBannerInner(false)}
          </View>
        )}

        {/* Main app content pushed down smoothly */}
        <View style={styles.content}>{children}</View>
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  bannerWrapper: {
    width: "100%",
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  measurer: {
    position: "absolute",
    top: -9999,
    left: 0,
    right: 0,
    opacity: 0,
  },
  bannerInner: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 10,
  },
  iconBox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  textBlock: {
    flex: 1,
  },
  title: {
    fontSize: 13.5,
    fontWeight: "600",
    lineHeight: 18,
  },
  message: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
  },
  dismissBtn: {
    paddingLeft: 4,
    paddingVertical: 2,
  },
});
