import React from "react";
import { useStore } from "@tanstack/react-store";
import { JsonForms } from "@jsonforms/react";
import {
  vanillaCells,
  vanillaRenderers,
  JsonFormsStyleContext,
} from "@jsonforms/vanilla-renderers";
import { generateJsonSchema, generateDefaultUISchema } from "@jsonforms/core";

import { bearStore } from "@/store.ts";
import { toPaths } from "@awesome-algorand/store-kit/objects";
import { applyStateUpdate } from "./state-bridge.ts";

const styleContextValue = {
  styles: [
    {
      name: "control.input",
      classNames: [
        "shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline",
      ],
    },
    {
      name: "input.description",
      classNames: ["block text-gray-700 text-sm font-bold mb-2"],
    },
    { name: "control.select", classNames: ["select"] },
    { name: "control.checkbox", classNames: ["checkbox"] },
    { name: "control.radio", classNames: ["radio"] },
    { name: "array.button", classNames: ["custom-array-button"] },
  ],
};

/**
 * Form view powered by `@jsonforms`. The schema is derived from the live
 * state's *shape* (key paths) so it only regenerates when the structure
 * changes, not on every value edit. All writes route through
 * `applyStateUpdate` to stay in sync with the JSON view.
 */
export function FormView() {
  const state = useStore(bearStore);

  // Stable signature of the *shape* of the data — used both as the
  // memoization key for schema/uischema and as a remount `key` for
  // `<JsonForms>` itself. JsonForms maintains its own internal data
  // context once mounted and does not always reconcile structural
  // changes from a new `data` prop, so we re-mount it whenever keys
  // are added or removed in the JSON tree.
  const shapeKey = React.useMemo(
    () => JSON.stringify(toPaths(state || {}).sort()),
    [state],
  );

  const schema = React.useMemo(() => {
    if (!state) return {};
    const generated = generateJsonSchema(state) as any;
    // `generateJsonSchema` emits `type: "null"` for properties whose
    // current value is `null` / `undefined`. The vanilla renderers
    // have no cell for `null`, so the form throws "No applicable cell
    // found." Coerce those to `string` so newly-added keys are at
    // least editable.
    const props = generated?.properties;
    if (props && typeof props === "object") {
      for (const k of Object.keys(props)) {
        if (props[k]?.type === "null") props[k] = { type: "string" };
      }
    }
    return generated;
  }, [shapeKey]);

  const uischema = React.useMemo(
    () => generateDefaultUISchema(schema),
    [schema],
  );

  return (
    <JsonFormsStyleContext.Provider value={styleContextValue}>
      <JsonForms
        key={shapeKey}
        data={state}
        schema={schema}
        uischema={uischema}
        renderers={vanillaRenderers}
        cells={vanillaCells}
        onChange={({ data }) => {
          // Guard: ignore the spurious "empty" emission JsonForms fires
          // before it has hydrated from `data`.
          if (
            (!data || Object.keys(data).length === 0) &&
            state &&
            Object.keys(state).length > 0
          ) {
            return;
          }
          applyStateUpdate(data, "FormView");
        }}
      />
    </JsonFormsStyleContext.Provider>
  );
}
