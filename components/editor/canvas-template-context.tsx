"use client";

import { createContext, useContext } from "react";
import type { CanvasTemplate } from "./starter-templates";

export type TemplateImportHandler = (template: CanvasTemplate) => void;

type RegisterTemplateImporter = (handler: TemplateImportHandler | null) => void;

const CanvasTemplateContext = createContext<RegisterTemplateImporter | null>(null);

export const CanvasTemplateProvider = CanvasTemplateContext.Provider;

export function useRegisterTemplateImporter() {
  return useContext(CanvasTemplateContext);
}
