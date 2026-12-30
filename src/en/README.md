# The English site (/en/)

`/en/` is made at build time from the finished Hebrew pages (`scripts/en.cjs`), so layout and design changes reach it by themselves.
These files hold the words: `"Hebrew text": "English text"`. Numbered tags such as `<1>...</1>` and `<2/>` stand for the markup inside the text.

- Changed or added a Hebrew text? Add its English here. `npm run build` lists every text that has no English, and until then the English page shows the Hebrew.
- An entry whose Hebrew is no longer on the site does no harm.
- Words inside scripts are written in both languages there: `t('עברית', 'English')` from `site/js/lang.js`.
- The left-to-right stylesheet is made from `main.css` by `scripts/ltr.cjs`. Rules for English only go under `html[lang="en"]`.
