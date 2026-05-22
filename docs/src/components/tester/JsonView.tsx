import React from "react";
import { useStore } from "@tanstack/react-store";
import * as JSONEdit from "json-edit-react";
import { bearStore } from "@/store.ts";
import { useStarlightTheme } from "@/hooks/use-starlight-theme.tsx";
import { applyStateUpdate } from "./state-bridge.ts";

const ROOT = "[StoreKit]";

/**
 * JSON tree view powered by `json-edit-react`. All edits route through
 * `applyStateUpdate` so the Form view stays in lock-step.
 *
 * Root mutations are locked — top-level keys are owned by the contract
 * schema, not user edits.
 */
export function JsonView() {
  const bears = useStore(bearStore);
  const siteTheme = useStarlightTheme();
  const editorBaseTheme =
    siteTheme === "light"
      ? JSONEdit.githubLightTheme
      : JSONEdit.githubDarkTheme;

  return (
    <JSONEdit.JsonEditor
      maxWidth="100%"
      restrictTypeSelection={[
        "string",
        "number",
        // TODO: boolean support
        // "boolean",
        "object",
        "array",
      ]}
      rootName={ROOT}
      className="w-full"
      restrictDelete={({ path }) => path.length === 0}
      restrictEdit={({ path }) => path.length === 0}
      data={bears}
      theme={[
        editorBaseTheme,
        {
          styles: {
            container: {
              backgroundColor: "transparent",
              fontFamily: "var(--sl-font-mono, ui-monospace, monospace)",
            },
          },
        },
      ]}
      setData={(next: any) => applyStateUpdate(next, "JsonView")}
    />
  );
}
