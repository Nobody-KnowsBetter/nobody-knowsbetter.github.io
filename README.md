# nobody-knowsbetter.github.io

The live version of my [GitHub profile](https://github.com/Nobody-KnowsBetter), and the source of the pictures in it.

## The idea

Every block of type is a softmax. Rows share the height and letters share the width the way a language model shares attention:

```
share(i) = prior(i) * e^(attention(i) / temperature) / sum
```

The shares always add up to 1, so a block always fills its rectangle. Whatever is in focus takes space, and everything else gives it up. New words, letters and digits arrive the same way.

`source/src/engine.js` does the layout and bends the letters. `source/src/block.js` moves them with [Motion](https://motion.dev)'s springs. GitHub blocks scripts in a README, so for the profile the same springs run at build time and are saved as SVG keyframes (`source/build/film.mjs`).

## What is real

- **DocGuard** uses the timeout example from [its README](https://github.com/Nobody-KnowsBetter/ooli).
- **CodeSage** uses the lines from the sample review in [its README](https://github.com/Nobody-KnowsBetter/code-sage).
- **HauntShell** gives its own offline replies, copied from [`fallback_lore.py`](https://github.com/Nobody-KnowsBetter/haunt-shell/blob/main/hauntshell/fallback_lore.py). No command is run.
- **EngageIQ** uses the weights, thresholds and waiting times from [`scoring_weights.py`](https://github.com/newton-school-ai/engageiq-ai_1/blob/dev/src/config/scoring_weights.py) and [`state_machine.py`](https://github.com/newton-school-ai/engageiq-ai_1/blob/dev/src/scoring/state_machine.py).
- **Accord Project** shows the answers recorded in [issue 518](https://github.com/accordproject/apap/issues/518) and [pull request 519](https://github.com/accordproject/apap/pull/519). No request is sent.

## Run it

```
cd source
npm install
npm run dev
```

`npm run publish` builds the page into the root of this repository. `npm run readme` writes the profile README and its pictures to `source/dist/readme`.

It works with a mouse, a finger or a keyboard (type a letter of my name), and keeps still when the system asks for reduced motion.

The letters are [Mona Sans](https://github.com/github/mona-sans) and the code is [Monaspace Neon](https://github.com/githubnext/monaspace), both by GitHub under the SIL Open Font License. Built with help from Claude Code.
