"use client";

import {
  useCallback, useEffect, useEffectEvent, useRef, useSyncExternalStore,
  type ComponentPropsWithoutRef, type PointerEvent, type ReactNode,
} from "react";

const portraitQuery = "(orientation: portrait)";
type TouchPhoneMode = "unavailable" | "portrait" | "landscape";

function getServerPhoneMode(): TouchPhoneMode {
  return "unavailable";
}

function getTouchPhoneMode(): TouchPhoneMode {
  const { maxTouchPoints, userAgent } = window.navigator;
  const isPhone = /\biPhone\b/i.test(userAgent)
    || (/\bAndroid\b/i.test(userAgent) && /\bMobile\b/i.test(userAgent));

  if (maxTouchPoints < 1 || !isPhone) return "unavailable";
  return window.matchMedia(portraitQuery).matches ? "portrait" : "landscape";
}

function subscribeToOrientation(onChange: () => void) {
  const orientation = window.matchMedia(portraitQuery);
  orientation.addEventListener("change", onChange);
  return () => orientation.removeEventListener("change", onChange);
}

export function useTouchPhoneMode() {
  return useSyncExternalStore(subscribeToOrientation, getTouchPhoneMode, getServerPhoneMode);
}

export function useTouchPointers<Action>({
  disabled,
  onPress,
  onRelease,
  onTap,
  onClear,
}: {
  disabled: boolean;
  onPress?: (action: Action, pointerId: number) => void;
  onRelease?: (action: Action, pointerId: number) => void;
  onTap?: (action: Action) => void;
  onClear?: () => void;
}) {
  const active = useRef(new Map<number, { action: Action; button: HTMLButtonElement }>());
  const isHeld = useCallback((action: Action) => (
    Array.from(active.current.values()).some((entry) => entry.action === action)
  ), []);

  const clear = useEffectEvent(() => {
    const pointers = Array.from(active.current);
    active.current.clear();
    for (const [id, { button }] of pointers) {
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    }
    onClear?.();
  });

  useEffect(() => {
    const blur = () => clear();
    const hide = () => { if (document.hidden) clear(); };
    const rotate = () => { if (getTouchPhoneMode() === "landscape") clear(); };
    const unsubscribe = subscribeToOrientation(rotate);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", hide);
    return () => {
      unsubscribe();
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", hide);
      clear();
    };
  }, []);

  useEffect(() => {
    if (disabled) clear();
  }, [disabled]);

  function finish(event: PointerEvent<HTMLButtonElement>, tapped = false) {
    const entry = active.current.get(event.pointerId);
    if (!entry || entry.button !== event.currentTarget) return;
    active.current.delete(event.pointerId);
    onRelease?.(entry.action, event.pointerId);
    if (tapped && !disabled && onTap) {
      const { left, right, top, bottom } = entry.button.getBoundingClientRect();
      if (event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom) {
        onTap(entry.action);
      }
    }
  }

  function bind(action: Action): ComponentPropsWithoutRef<"button"> {
    return {
      onPointerDown(event) {
        if (disabled || document.hidden || event.button !== 0 || active.current.has(event.pointerId)) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        active.current.set(event.pointerId, { action, button: event.currentTarget });
        onPress?.(action, event.pointerId);
      },
      onPointerUp: (event) => finish(event, true),
      onPointerCancel: (event) => finish(event),
      onLostPointerCapture: (event) => finish(event),
      onClick(event) {
        if (event.detail === 0 && !disabled && !document.hidden) onTap?.(action);
      },
    };
  }

  return { bind, isHeld };
}

export function TouchControls({
  label,
  paused,
  finished,
  children,
}: {
  label: string;
  paused: boolean;
  finished: boolean;
  children: ReactNode;
}) {
  const phoneMode = useTouchPhoneMode();

  if (phoneMode !== "portrait") return null;

  return (
    <fieldset
      aria-label={label}
      disabled={paused || finished}
      className="mt-3.5 min-w-0 select-none border-0 p-0"
    >
      {children}
    </fieldset>
  );
}

type TouchControlButtonProps = Omit<ComponentPropsWithoutRef<"button">, "type" | "aria-label"> & {
  label: string;
};

export function TouchControlButton({ label, className = "", ...props }: TouchControlButtonProps) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      className={`min-h-11 min-w-11 touch-none rounded border border-(--game-dim) bg-bg text-lg font-bold text-(--game) enabled:cursor-pointer enabled:active:bg-(--game) enabled:active:text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow disabled:opacity-40 ${className}`}
    />
  );
}
