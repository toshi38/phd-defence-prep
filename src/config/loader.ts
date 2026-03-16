import * as yaml from "js-yaml";
import { readFileSync, existsSync } from "fs";
import { DefenceConfigSchema, type DefenceConfig } from "./schema.js";

export type LoadConfigSuccess = { success: true; data: DefenceConfig };
export type LoadConfigFailure = { success: false; error: string };
export type LoadConfigResult = LoadConfigSuccess | LoadConfigFailure;

export type ValidateConfigSuccess = { success: true };
export type ValidateConfigFailure = { success: false; errors: string[] };
export type ValidateConfigResult =
  | ValidateConfigSuccess
  | ValidateConfigFailure;

export function loadConfig(configPath: string): LoadConfigResult {
  if (!existsSync(configPath)) {
    return {
      success: false,
      error: `Config file not found: ${configPath}`,
    };
  }

  let raw: string;
  try {
    raw = readFileSync(configPath, "utf-8");
  } catch (err) {
    return {
      success: false,
      error: `Failed to read config file: ${configPath}`,
    };
  }

  let parsed: unknown;
  try {
    parsed = yaml.load(raw);
  } catch (err) {
    return {
      success: false,
      error: `Failed to parse YAML: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const result = DefenceConfigSchema.safeParse(parsed);

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => {
        const path = issue.path.join(".");
        return `  ${path}: ${issue.message}`;
      })
      .join("\n");
    return {
      success: false,
      error: `Config validation failed:\n${formatted}`,
    };
  }

  return { success: true, data: result.data };
}

export function validateConfig(data: unknown): ValidateConfigResult {
  const result = DefenceConfigSchema.safeParse(data);

  if (result.success) {
    return { success: true };
  }

  const errors = result.error.issues.map((issue) => {
    const path = issue.path.join(".");
    return `${path}: ${issue.message}`;
  });

  return { success: false, errors };
}
