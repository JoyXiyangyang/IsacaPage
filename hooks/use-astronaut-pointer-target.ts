"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import type { PointerEvent, PointerEventHandler } from "react";

import {
  createAstronautPointerController,
  markAstronautPointerEnter,
  markAstronautPointerLeave,
  updateAstronautPointerFromClientPosition,
  type AstronautPointerController,
} from "@/lib/astronaut-showcase/interaction-controller";
import type { MotionConfig } from "@/src/config";

type PointerHandlers = {
  onPointerCancel: PointerEventHandler<HTMLElement>;
  onPointerEnter: PointerEventHandler<HTMLElement>;
  onPointerLeave: PointerEventHandler<HTMLElement>;
  onPointerMove: PointerEventHandler<HTMLElement>;
};

export function useAstronautPointerTarget(
  motion: MotionConfig["astronautShowcase"],
  requestRenderRef?: MutableRefObject<(() => void) | null>,
): {
  pointerController: AstronautPointerController;
  pointerHandlers: PointerHandlers;
} {
  const pointerControllerRef = useRef<AstronautPointerController>(createAstronautPointerController());

  const pointerHandlers = useMemo<PointerHandlers>(() => {
    const handlePointerPosition = (event: PointerEvent<HTMLElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();

      updateAstronautPointerFromClientPosition(
        pointerControllerRef.current,
        event.clientX,
        event.clientY,
        rect,
        motion.pointer,
      );
      requestRenderRef?.current?.();
    };

    return {
      onPointerCancel: () => {
        markAstronautPointerLeave(pointerControllerRef.current);
        requestRenderRef?.current?.();
      },
      onPointerEnter: (event) => {
        markAstronautPointerEnter(pointerControllerRef.current);
        handlePointerPosition(event);
      },
      onPointerLeave: () => {
        markAstronautPointerLeave(pointerControllerRef.current);
        requestRenderRef?.current?.();
      },
      onPointerMove: (event) => {
        if (!pointerControllerRef.current.inside) {
          markAstronautPointerEnter(pointerControllerRef.current);
        }

        handlePointerPosition(event);
      },
    };
  }, [motion.pointer, requestRenderRef]);

  return {
    pointerController: pointerControllerRef.current,
    pointerHandlers,
  };
}
