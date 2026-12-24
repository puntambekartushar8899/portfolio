# Design rules

These are the rules of the website. Keep them when changing anything. The public page uses `assets/site.css`; the editor uses `assets/admin.css` with the same colours and font.

## Purpose

A recruiter in Ireland should understand in half a minute who Tushar is, what he did at Amazon, his degree, his projects and how to reach him. Everything on the page serves that.

## Look

| Colour | Value | Used for |
|---|---|---|
| Navy | `#13233f` | text, blue slides, main buttons |
| White | `#ffffff` | white slides, text on navy |
| Stone | `#c1b6b0` | the intro, behind the portrait |
| Pale | `#f3f0ee` | the editor's background |
| Gold | `#f4c51c` | one thing at a time: the dot in the logo, the First Class grade, the active field, the picture that is playing |
| Red | `#b3261e` | errors only, always with words |

- **Font:** Schibsted Grotesk only. Headings 800, labels 700, text 400. Never below 15px on the public page.
- **Logo:** the "T." mark. White on navy, navy on white, always with the gold dot. Files are in `assets/logo/`.
- **Shape:** square corners, dotted lines between items. No shadows, gradients as decoration, rounded cards, emoji or stock icons.
- **Backgrounds:** stone intro, then blue, white, blue, white, and a blue footer. The menu is white over blue slides and blue over the others.

## Layout

- **Order:** Intro, Experience, Projects, Education, Skills, footer. Contact is a popup, never a section.
- **One slide per screen.** The next slide never shows at the edge. One wheel turn, swipe or arrow key moves one slide. A menu click fades straight to its slide without scrolling past the others.
- **Small screens:** a section that does not fit becomes several slides. An item is never cut in half.
- **Sizes:** everything is in rem and grows with the window, so text, photo and spacing keep their proportions. `--h2` is a section heading, `--h3` a main item, `--h4` a smaller item, `--gut` the side margin, `--s` the space inside a slide. Content is at most 80rem wide.
- **Portrait:** stays under the middle of the menu at every window size.
- **Must fit** from 280px to 2560px wide, upright and sideways, with no sideways scroll.

## Behaviour

- **Motion explains something.** It is quick, plays by itself and repeats; nothing needs a click. About 4 seconds a picture. Pictures run only while their slide is on screen, and all motion stops for people who ask for reduced motion.
- **Buttons:** one filled button per view, the rest outlined, at least 44px high.
- **Form fields:** label above, single underline, gold when active, red with a message when something is wrong.
- **Access:** everything works by keyboard, has a visible focus, and has a name for screen readers.

## Words

- Short, plain and professional. Irish and British spelling. Positive tone.
- Say what was done and the result. No filler such as "passionate" or "seamless", no exclamation marks, no long dashes.
- Every number must come from Tushar's CV or his own projects. Never invent or round up.
- Say when data is simulated, as with the marketing project.
