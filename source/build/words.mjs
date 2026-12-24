// The README's words. Small text stays real text, so it can be read, selected and translated.
const GH = 'https://github.com', ME = `${GH}/Nobody-KnowsBetter`, LIVE = 'https://nobody-knowsbetter.github.io';
const DEV = 'https://dev.to/himank_kaushik_0753a0366e';

const pic = (name, href, alt) => `<a href="${href}"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/${name}-dark.svg"><img src="./assets/${name}-light.svg" width="100%" alt="${alt}"></picture></a>`;

export const readme = labels => `<!-- GitHub blocks scripts here, so these pictures carry Motion's springs as keyframes. Source: ${ME}/nobody-knowsbetter.github.io -->

${pic('hero', LIVE, labels.hero)}

**Full-stack developer in Delhi.** I build developer tools on local, open-weight models.

[Open the live version](${LIVE}), where the letters follow your cursor.

<br>

${pic('docguard', `${ME}/ooli`, labels.docguard)}

**[DocGuard](${ME}/ooli)** reads a pull request, finds the sentences in your docs that it just made wrong, and suggests the fix. It runs inside your own GitHub Actions with a local Qwen model, so there is no API key. Built by a team of four. [Try it](https://docguard-org.vercel.app)

<br>

${pic('codesage', `${ME}/code-sage`, labels.codesage)}

**[CodeSage](${ME}/code-sage)** reviews code from the command line with a model on your own machine. In its sample review it catches code that reads \`u.id\` four lines before checking that \`u\` exists. [How I built it](${DEV}/i-built-a-local-ai-code-reviewer-that-never-sends-your-code-to-the-cloud-5ejm)

<br>

${pic('hauntshell', `${ME}/haunt-shell`, labels.hauntshell)}

**[HauntShell](${ME}/haunt-shell)** runs your command, then a ghost comments on it. Gemma writes the lines, and with no model installed it still answers offline. Above is the last line of its real reply to \`git reset --hard\`. [How I built it](${DEV}/i-built-a-haunted-terminal-possessed-by-an-open-weight-ai-and-it-works-100-offline-3m98)

<br>

${pic('engageiq', `${GH}/newton-school-ai/engageiq-ai_1`, labels.engageiq)}

**[EngageIQ](${GH}/newton-school-ai/engageiq-ai_1)** watches a lecture through your webcam and works out which of five states you are in, without sending any video. Built by a team of five. I wrote the webcam pipeline, gaze and yawn detection, sign-in and the database schema. [My nine merged pull requests](${GH}/newton-school-ai/engageiq-ai_1/pulls?q=is%3Apr+is%3Amerged+author%3ANobody-KnowsBetter)

<br>

${pic('infrabay', `${ME}/infrabay`, labels.infrabay)}

**[InfraBay](${ME}/infrabay)** is a marketplace for building a house: hire workers by rating, buy materials, rent machines, and follow the job from foundations to handover. Made with React and Motion, on sample data. [Open it](https://infrabay.vercel.app)

<br>

${pic('accord', `${GH}/accordproject/apap/pull/519`, labels.accord)}

**Open source at the [Accord Project](${GH}/accordproject).** One NUL character in a filter made the server answer 500 and print its SQL ([issue](${GH}/accordproject/apap/issues/518)). My [pull request](${GH}/accordproject/apap/pull/519) makes it answer 400. [Another](${GH}/accordproject/template-playground/pull/1295) stops the formatter deleting every comment in a model. Both are in review.

<br>

${pic('closing', LIVE, labels.closing)}

I write about these on [DEV](${DEV}). To reach me, [open an issue](${ME}/Nobody-KnowsBetter/issues/new).
`;
