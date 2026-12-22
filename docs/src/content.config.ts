import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({
      extend: z.object({
        // What src/components/Hero.astro shows besides the hero of Starlight.
        hero: z
          .object({
            /** The command that installs StoreKit, with a button that copies it. */
            install: z.string().optional(),
            /** A line over the image, on a narrow screen: what the image shows. */
            caption: z.string().optional(),
            license: z
              .object({ text: z.string(), link: z.string() })
              .optional(),
            // What follows the hero: a narrow screen shows the hero as its
            // first screen, with an arrow that leads there.
            more: z.object({ text: z.string(), link: z.string() }).optional(),
          })
          .optional(),
      }),
    }),
  }),
};
