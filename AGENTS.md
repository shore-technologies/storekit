# AGENTS.md

## 📋 Plan Mode

- Make the plan extremely concise. Sacrifice grammar for the sake of concision.
- At the end of each plan, give me a list of unresolved questions to answer, if any.

## 📚 Site headings

The pages under `docs/src/content/docs/` are the storekit.io site. The API reference under `api/` is generated and is exempt.

- Start each `##` and `###` heading of a page with one emoji and a space: "## 🌐 Networks". Use the emoji that other pages already use for the same concept, such as networks, installing or what is out of scope, so that a reader recognises the topic at a glance; look at the existing headings before you pick a new one.
- Try not to use an emoji twice on one page, and read the emoji of a page from top to bottom: they follow what the reader does, for example install, connect, create, show, deploy, read on the guide.
- Put no emoji in a page title, a link text, the sidebar or body text. The emoji is not part of the anchor: the heading above is `#networks`. `docs/src/integrations/heading-anchors.mjs` sets the anchors.
- Use no heading below `###`. Next to the emoji of the headings above it, a heading without one reads as their equal, on the page and in the table of contents. Name a group inside a section in bold text or in a row of its table.
- A link that names a page or a heading uses its title or its heading exactly, without the emoji: "see [Get started](/get-started/#before-you-start)".

## 📝 Repository documents and workflows

The Markdown files that GitHub renders and the workflows get the emoji treatment of the site. `npm run check:emoji` checks both, and the site headings.

- Start each `##` and `###` heading of `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, this file, the `README.md` of a package and the pull request template with one emoji and a space, and take the emoji of the site for the same concept where one fits. Their headings stay in sentence case.
- GitHub drops the emoji from the anchor of a heading but keeps the hyphen of the space after it, and it keeps a variation selector. So use an emoji of one character without a selector, and link to `## 🌐 Networks` as `#-networks`.
- Start the name of every job and every step of a workflow with one emoji and a space. The name of a workflow is its title and has none.
- Give the same kind of step the same emoji in every workflow: 📥 a checkout, 🧰 a tool that the job sets up, 📦 dependencies that a job installs, 🔨 a build, 🧪 a test, 🎲 fuzzing, 🐳 the LocalNet, 📤 files that it keeps for later, 🚚 a push, 🔏 a signature, ✅ a verification, 🐤 the canary.
