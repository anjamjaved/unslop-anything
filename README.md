<p align="center">
  <img src="docs/logo.png" width="160" height="160" alt="Van Gogh in a straw hat frowning at a phone with a purple gradient screen">
</p>

<h1 align="center">unslop-anything</h1>

<p align="center"><em>Dedicated to Vincent van Gogh, who was not seen, had to be seen, and saw an awful lot more than human eyes could possibly bear.<br>
You are seen now. I see you every day.<br>
Rest under the starry, starry night.</em></p>

<p align="center"><em>Your app looks AI-generated. Vincent Van Gogh noticed.</em></p>

<p align="center"><em>Users don't hate your purple gradient. They hate what you did to the back button.</em></p>

<p align="center">
  <a href="https://www.npmjs.com/package/unslop-anything"><img src="https://img.shields.io/npm/v/unslop-anything?color=E2862A&label=npm" alt="npm version"></a>
  <a href="#install"><img src="https://img.shields.io/badge/works%20with-6%20agents-E2862A" alt="Works with 6 agents"></a>
  <a href="https://github.com/erkamyaman/unslop-anything/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/erkamyaman/unslop-anything/test.yml?branch=main&label=tests" alt="Tests"></a>
  <img src="https://img.shields.io/badge/deps-0-brightgreen" alt="No dependencies">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-E2862A" alt="MIT license"></a>
  <br>
  <a href="https://coderabbit.link/er-kam"><img src="https://img.shields.io/coderabbit/prs/github/erkamyaman/unslop-anything?labelColor=171717&color=FF570A&label=Reviewed+by+CodeRabbit" alt="Pull requests reviewed by CodeRabbit"></a>
  <a href="https://github.com/erkamyaman/unslop-anything"><img src="https://img.shields.io/github/stars/erkamyaman/unslop-anything?style=social" alt="GitHub stars"></a>
</p>

<p align="center">5,008,684 app reviews read · 1 purple gradient found · 37 detector rules · one command</p>

<p align="center"><a href="research/README.md">The study behind it</a>: what people actually complain about, with the method and the code.</p>

<p align="center">Made in Türkiye 🇹🇷 by <a href="https://github.com/erkamyaman">erKam Yaman</a>, who also made <a href="https://github.com/erkamyaman/rust-anything">rust-anything</a> and <a href="https://github.com/erkamyaman/safe-anything">safe-anything</a> · <a href="https://github.com/sponsors/erkamyaman">❤️ Sponsor me</a> · Sponsored by <a href="https://coderabbit.link/er-kam">CodeRabbit</a> and <a href="https://www.atakdomain.com/">Atak Domain</a></p>

![Before: a purple gradient dashboard with sparkles, an AI promo, invented stats, and an ad in the middle of the screen. After: the same app as a native Android zone list with search, swipe actions for purge cache and DNS, a pending zone labeled in words, and one Add site button](docs/before-after.png)

<sub>Dramatization. Your app may be worse.</sub>

```bash
npx unslop-anything
```

Then tell your agent:

```text
/unslop-anything review my app
```

Works in Claude Code, Codex, Cursor, OpenCode, Gemini CLI, and GitHub Copilot ([install options](#install)). Mobile apps, web apps, and websites. Same doctor, different reflexes: on a phone it checks you didn't build a website, and on the web it checks you didn't break one.

## A real run

We ran it on [QuizHub](https://github.com/ramkrishnajha5/QuizHub), an open-source quiz app, and changed nothing by hand:

![QuizHub's quiz setup screen on a phone. Before: two gradient banners, sparkle icons, emoji folder tiles, a quiz summary box and a gradient Start button. After: a plain "Start a quiz" title, folders and tests as list rows, labeled Topic and Length, and a button that says "Start 15-question quiz"](docs/examples/quizhub.png)

Score 10 to 18 out of 24. Detector findings on this screen 39 to 0. It also found that when the topic list fails to load, the screen showed an empty dropdown and a dead button and said nothing. Now it says so and offers Try again. [The report and the diff.](docs/examples/quizhub/)

<sub>The sandbox blocked the app's database, so both sides show the same sample data.</sub>

## Same doctor, three patients

The purple gradient above is the easy case. The harder one is the calm default today's models reach for: white cards, gray borders, one blue accent, a stat row, an AI banner. It looks fine, and it looks like every other app. The doctor treats that too, and the result should look like *your* app, whatever your style is.

![A plant care app. Before: a white card layout with an AI insights banner, three stat tiles, emoji plant icons, and colored status dots. After: a deep green Fernly screen that leads with "3 plants are thirsty today" and a Water button for each one](docs/examples/plant.png)

![A freight dispatch dashboard. Before: a welcome message, four KPI tiles, a gradient chart, an AI insights card, and two recent shipments. After: a dense Dockline board with late loads first, the reason each one is late, and who to call](docs/examples/dash.png)

![A bakery website. Before: a centered hero with gradient text, an eyebrow label, "trusted by 10,000+", and three feature cards. After: a cobalt Nine Loaves page with today's bake, what has sold out, and a box to reserve a Saturday loaf](docs/examples/bakery.png)

<sub>Illustrations of what a treatment aims for, drawn by hand from the skill's rules. The apps are made up.</sub>

## Pick a style

Already unslopped and want a direction? Name a style and the doctor treats the app in it: Material 3 on Android, Apple's HIG on iPhone, black and white for tools, or a serif for reading. Your brand color stays.

```text
/unslop-anything style material-you
/unslop-anything monochrome
```

![Spine, a made-up reading app, in four styles: material-you, ios-native, monochrome, and editorial, each with the same brand teal on the Renew button](docs/styles/gallery.png)

<sub>Four styles so far. [The gallery](docs/styles/), with what each one keeps and how to add one.</sub>

## The doctor did the reading

Dr. Unslopovich read 5,008,684 reviews of 7,786 apps on the App Store and Google Play. "Gradient" came up 163 times, mostly from people asking for one. "Purple gradient" came up once, in a 2-star review asking Copilot to bring its blue and purple gradients back.

Here's what the 2,072,794 reviews rated 3 stars or lower complained about instead:

| | App Store | Google Play |
|---|---|---|
| **It's broken.** Something just doesn't work | 35% | 35% |
| **Nobody helps.** Support, refunds, scams | 22% | 20% |
| **The business behind it.** Late deliveries, unfair games, bad drivers | 18% | 21% |
| **It costs too much.** Paywalls, subscriptions, surprise charges | 20% | 18% |
| **Can't get in.** Login, verification codes, locked accounts | 11% | 11% |
| **You interrupted them.** Ads and popups mid-task | 9% | 12% |
| **You hid everything.** Hard to find or use | 9% | 7% |
| **You moved the button.** A redesign moved or removed something | 7% | 5% |
| **You made it slow.** Lag, freezing, battery | 5% | 6% |
| **It crashed.** | 5% | 4% |
| **You put AI where the feature was.** | 2% | 1% |
| **You never tried it on their phone.** Broken layouts | 1% | 1% |

About a quarter of complaints (26% on the App Store, 24% on Google Play) are things a design and front-end pass can fix. Crashes, lag, and bugs together are 41% on both.

<sub>A random sample of 1,200 low-rated reviews, each read and labelled against written definitions; a review can name several problems. Rounded; 95% intervals are about ±3 to 4 points for the big themes. [The whole method, code, and limits.](research/README.md)</sub>

And the 4-star reviews, from people who mostly like the app? 87% of them on the App Store and 61% on Google Play still name a problem. It's a different list:

| | App Store | Google Play |
|---|---|---|
| **Add this.** A feature they want | 30% | 12% |
| **It's broken.** | 25% | 18% |
| **The business behind it.** | 15% | 15% |
| **It costs too much.** | 12% | 7% |
| **You hid everything.** | 11% | 5% |
| **Nobody helps.** | 2% | 1% |

Support and account trouble mostly drop out. What's left is "add this" and "this is broken". A design pass would fix 20% (App Store) and 12% (Google Play) of them.

<sub>A second random sample of 300 4-star reviews, 150 per store, labelled the same way. Smaller, so intervals are about ±5 to 7 points.</sub>

So the doctor checks what users actually scream about first, and your gradient second.

The biggest bucket is the one no design review can see: you can't read a bug or lag off a screenshot. The doctor flags what code gives away, like lists that render every row up front, and every report says **Not profiled** until someone actually profiles it. A clean review is not a clean bill of health.

## Symptoms

- Controls that moved, vanished, or do nothing
- AI features blocking the thing people came to do
- Numbers and labels that lie
- Website in a phone: hamburger menus, hero sections, fake tab bars
- Cards inside cards inside cards
- The tasteful default: white cards, thin gray borders, one blue accent, a colored dot beside every label
- Emoji pretending to be icons
- Stat tiles with numbers nobody measured
- The keyboard sitting on top of the input
- "Oops! Something went wrong"
- "Unlock your potential"

## Appointments

```text
/unslop-anything review the home screen     diagnosis and a score out of 24, no edits
/unslop-anything treat checkout             diagnose, fix, verify, before and after
/unslop-anything style material-you         treat it in a ready-made style, brand kept
/unslop-anything scan src/                  quick code-only pass with the detector
/unslop-anything chart                      write down your top tasks and brand rules once
/unslop-anything follow-up home             re-check and compare with the last visit
```

The chart lives in `.unslop-anything/chart.md`. It's where you tell the doctor that the gradient is the brand, so it stops bringing it up.

## The detector

New here? Read [CONTRIBUTING.md](CONTRIBUTING.md) before fixing a rule or adding one.

Thirty-seven rules that read SwiftUI, UIKit, Compose, Android XML, React Native, Flutter, Ionic, React, Vue, Svelte, Astro, HTML, server-rendered templates (Blade, ERB, Twig, Nunjucks, Liquid, Handlebars, EJS), CSS, and Tailwind classes. No model, no network, no dependencies. The skill runs it for you, and it works on its own too:

```bash
npx unslop-anything detect src/
npx unslop-anything detect --json ios/ android/   # for agents and CI
npx unslop-anything detect --sarif out.sarif src/ # for GitHub code scanning
npx unslop-anything detect --list-rules           # every rule and its fix
npx unslop-anything --version                     # the installed version, for bug reports
```

It catches purple gradients and the project template's leftover purple, nested cards, decorative status dots, gradient text, glow shadows, emoji icons, unvirtualized lists, text that ignores the user's font size, disabled back gestures, hamburger menus, hover in a touch app, keyboards covering inputs, invented stats, and "Oops! Something went wrong".

On the web it adds clickable divs, removed focus rings, disabled zoom, images without alt text, tracked-caps eyebrows, icons in tinted squares, `transition-all`, cards that grow on hover, things that pulse forever, and "Trusted by 10,000+ teams".

It reads the nearest `package.json` to tell a phone app from a website, so hover is a problem in your Expo app and fine on your Next.js site. A plain HTML and CSS site with no `package.json` that names a framework gets every rule, phone-only ones included, until you pass `--platform web`. `--platform web`, `--platform mobile`, or `--platform universal` settles it when it guesses wrong. Use `universal` when the project ships to both phone and web (React Native Web, Expo web). Phone-only rules, such as hover-only, are skipped.

Exit code `2` means findings, so it can gate a pull request. Exit code `1` means an error, a file it could not read, or no supported files to scan. `--fail-on critical|noticeable|minor` (default `minor`) raises the bar: findings below the threshold are still printed, but only findings at or above it fail the scan, so start a CI gate at `--fail-on noticeable` to report minor findings without failing on them. No detector rule is currently rated `critical`; `--fail-on critical` still reports findings but does not fail the scan because of them. Silence one line with `// unslop-anything-ignore <rule-id>` (`<!-- unslop-anything-ignore <rule-id> -->` in XML and HTML, `/* unslop-anything-ignore <rule-id> */` in CSS, `{/* unslop-anything-ignore <rule-id> */}` in JSX, `{# unslop-anything-ignore <rule-id> #}` in Twig and Nunjucks, `{{-- unslop-anything-ignore <rule-id> --}}` in Blade, `{{!-- unslop-anything-ignore <rule-id> --}}` in Handlebars, `<%# unslop-anything-ignore <rule-id> %>` in EJS and ERB). Several ids can follow the marker, separated by commas or spaces. A rule id that does not exist is not checked in a comment, so a typo silences nothing. Or silence a whole rule in `.unslop-anything/config.json`:

```json
{ "ignoreRules": ["status-dot"], "ignorePaths": ["src/legacy/"] }
```

`ignorePaths` entries are paths from the folder that holds `.unslop-anything/`, matched on whole folder and file names: `src/legacy` skips that folder and what is inside it, and `src` does not skip `mysrc`. An entry can use `*` and `?` inside a name and `**` for any number of folders (`src/legacy/**`, `*.generated.tsx`), and an empty entry is an error that names the config file. It gives the same result from any working directory.

A clean run is not a clean repo. When it scans a folder, the detector does not read dependency and build folders (`node_modules`, `Pods`, `vendor`, `build`, `dist`, `generated`, `www`, and any folder that starts with a dot), test folders (`test`, `tests`, `testing`, `__tests__`, `__mocks__`, `__fixtures__`, `fixtures`, `mocks`, `e2e`, `androidTest`, `testDebug`, `UITests`) and test files (a name ending in `.test`, `.spec`, `.stories`, `.preview`, `.fixture` or `.mock` before the extension, `_test.dart`, and native `*Tests` and `*Previews` Swift and Kotlin files), which `--include-tests` reads, `*.min.js` and `*.d.ts` files, or symbolic links, and it does not scan a file over 1,000,000 characters. A path named directly as a target is read even when it matches these exclusions, except that a path in `ignorePaths` is still ignored and a file over that size is still not scanned. A file it does not scan for size is listed in the output, and as `skipped` in `--json`.

`--sarif` writes SARIF 2.1.0 (to stdout, or to the `.sarif` file named after it) so findings show up inline on pull requests through GitHub code scanning: critical is an `error`, noticeable a `warning`, minor a `note`.

```yaml
permissions:
  contents: read           # checkout needs it
  actions: read            # upload-sarif needs it in a private repository
  security-events: write   # upload-sarif needs it
steps:
  - uses: actions/checkout@v4
  - run: npx unslop-anything detect --sarif unslop.sarif .
  - uses: github/codeql-action/upload-sarif@v4
    if: always()   # upload even when findings fail the step above (exit code 2)
    with:
      sarif_file: unslop.sarif
```

Run it from the repository root: the paths in the SARIF are relative to the folder it runs in, and GitHub reads them against the root. A private repository needs code scanning turned on.

It reads code, not screens. Most of what users complain about, a moved button, a popup in the way, a slow list, only shows up in the running app, which is why the skill looks at that first.

## Bedside manner

> Three gradients, two hamburgers, no back button. I have questions.

> This card contains a card. That card contains a sparkle. Remove all three.

> "Seamless" is not a feature.

Sample verdicts. Yours may be worse.

## Treats

**Mobile:** SwiftUI, UIKit, Jetpack Compose, React Native, Expo, Flutter, Ionic, Capacitor, Angular Native, and NativeScript.

**Web:** React, Next.js, Vue, Nuxt, Svelte, Astro, Angular, and plain HTML and CSS, Tailwind and shadcn/ui included.

It reads your theme, finds the problems, fixes the shared components first, and uses your platform's native building blocks. It won't move your users' favorite button without asking.

It also won't trade your purple gradient for the other default, the calm white one every model reaches for. A treated screen has to pass one test: cover the logo, and it should still look like your app.

Before a big change it tells you how sick the patient is (heavy, light, or healthy) and writes a five-line direction for you to approve. Healthy screens get told they're healthy and left alone.

Only want the bad news? Ask for a review and it stops at the diagnosis.

Some findings are Critical on sight, whatever the detector says: a control with no name or no focus ring, a failed load shown as an empty list, content clipped at 200% zoom. Every finding cites a file and line, and anything it couldn't verify from code is marked as not verified rather than reported as a defect. When a fix needs code, it tries deleting first, then the platform's own element, then a token you already have.

## Prior art

The doctor trained under good people. [Impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus showed that a deterministic detector and design vocabulary beat a longer prompt. [Hallmark](https://github.com/Nutlope/hallmark) by Together AI showed the value of a floor that never bends, defaults you can only waive on the record, and a fresh-eyed reviewer at the end. [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)) showed that deciding how much to change comes before changing anything, and that richness belongs in the content, not the chrome. [idnd](https://github.com/agnogad/i-dont-know-design) by agnogad lists this skill as prior art and gave something back: its linter caught emoji standing in for icons next to numbers ("🔥 0-day streak") that ours missed, and its fix-cost ladder and its list of what is Critical on sight are in the treatment now. unslop-anything is for the screens they leave to others: native mobile apps, and the parts of a web app people use every day.

## Install

```bash
npx unslop-anything
```

The installer finds the coding agents on your machine and installs for each one. Needs Node 18 or later.

| Agent | Installed to | Then type |
|---|---|---|
| Claude Code | `~/.claude/skills/unslop-anything` | `/unslop-anything review my app` |
| Codex | `~/.agents/skills/unslop-anything` | `$unslop-anything review my app` |
| Cursor | `~/.agents/skills/unslop-anything` (Cursor reads it there) | `/unslop-anything review my app` |
| OpenCode | `~/.agents/skills/unslop-anything` (OpenCode reads it there) | `/unslop-anything review my app` |
| Gemini CLI | `.gemini/skills/unslop-anything`, per project | `/unslop-anything review my app` |
| GitHub Copilot | `.github/skills/unslop-anything`, per project | `/unslop-anything review my app` |

Or just ask in your own words ("review my app for AI slop") and the agent picks the skill up.

- **Some agents only:** `npx unslop-anything --agent codex,cursor` (any of `claude`, `codex`, `cursor`, `opencode`, `gemini`, `copilot`)
- **One project, for the whole team:** run `npx unslop-anything --project` in the project and commit the folder it creates
- **Any other agent that reads `SKILL.md`:** `npx unslop-anything --dir path/to/its/skills`
- **As a Claude Code plugin:** `/plugin marketplace add erkamyaman/unslop-anything`, then `/plugin install unslop-anything@unslop-anything`
- **As a Codex plugin:** `codex plugin marketplace add erkamyaman/unslop-anything`, then `codex plugin add unslop-anything@unslop-anything` (the repo also ships `.agents/plugins/marketplace.json` for agents that read it)
- **As a Hermes Agent plugin:** `hermes plugins install erkamyaman/unslop-anything --enable` (Hermes reads `plugin.json` at the repo root, an [Agent Plugins](https://agent-plugins.org/specification) manifest)
- **With the open skills installer:** `npx skills add erkamyaman/unslop-anything`
- **By hand:** copy `skills/unslop-anything` from this repo into your agent's skills folder

The skill is `SKILL.md`, a `reference/` folder it reads on demand, and the detector in `scripts/`.

## Update or remove

Run `npx unslop-anything` again to update. As a plugin, `/plugin marketplace update unslop-anything` in Claude Code, `codex plugin marketplace upgrade` in Codex, or `hermes plugins update unslop-anything` in Hermes Agent.

To remove it, delete the `unslop-anything` folder from your agent's skills folder (the table above says where), or `/plugin uninstall unslop-anything@unslop-anything` and `codex plugin remove unslop-anything@unslop-anything`, or `hermes plugins remove unslop-anything`. None of these removes `.unslop-anything/` from your project. That folder keeps the report each review saves in `.unslop-anything/visits/`, plus your chart and `config.json` if you made them, so delete it yourself if you don't want them.

## What it won't do

- **It can't see your app run.** The detector reads code. The skill looks at screens when your agent can open them, and says so when it couldn't.
- **It can't profile.** Lag and battery need a real device and a profiler. Reports say **Not profiled**.
- **It won't fix your bugs.** The biggest complaint in the study is "it's broken". That's your test suite's job.
- **Taste is still taste.** The rules come from reviews and platform guidelines, but the final call on how your app looks is yours. Write it in the chart.

If something it flags is wrong, [open an issue](https://github.com/erkamyaman/unslop-anything/issues) with the line. False positives get fixed first.

Want to hear when a new version is out? Star the repo, then **Watch → Custom → Releases**.

## Sponsors

<p align="center">
  <a href="https://github.com/erkamyaman/unslop-anything">unslop-anything</a> is free and open source. If it saved you a redesign, please consider sponsoring it.<br>
  Your support keeps development going.
</p>

<p align="center"><sub>Your safety comes first: sponsors get a logo and a link here, nothing more. No paid recommendations and no setup guides for third-party AI API resellers, so nothing here steers your code, keys or data somewhere you didn't choose.</sub></p>

<p align="center"><sub><b>There is no unslop-anything coin or token.</b> Anyone offering or selling one is not affiliated with this project or with me, so don't trust anything shady or dodgy that uses these names.</sub></p>

<p align="center">
  <a href="https://coderabbit.link/er-kam">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/sponsors/company-dark.svg">
      <img src="docs/sponsors/company-light.svg" width="800" alt="Company sponsor: CodeRabbit">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://www.atakdomain.com/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/sponsors/domain-dark.svg">
      <img src="docs/sponsors/domain-light.svg" width="800" alt="Domain sponsor: Atak Domain">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/sponsors/erkamyaman">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/sponsors/sponsors-dark.svg">
      <img src="docs/sponsors/sponsors-light.svg" width="800" alt="Sponsors: Santosh Yadav, Hakan Soytürk, Ali Yilmaz, Ashley Hunter, Fatih Uzuntaş, bugrcvi, starwish.ing, omerrgoren">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/sponsors/erkamyaman"><img src="https://img.shields.io/badge/Become_a_sponsor-%E2%9D%A4-db61a2?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Become a sponsor"></a>
  <a href="https://buymeacoffee.com/erkamyaman"><img src="https://img.shields.io/badge/Buy_me_a_coffee-%E2%98%95-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>
</p>

## License

MIT © [Erkam Yaman](https://github.com/erkamyaman)
