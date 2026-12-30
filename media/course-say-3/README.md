# Third student film, held back

Not on the site until we know the boy is 14 or older (Roei, 2026-12-30: no children under 14 beside the course).
To add it back: move the `.mp4` to `public/video/`, the pictures to `public/img/`, and put this third in the list "מה אומרים אחרי הקורס" of `site/course/index.html`:

```html
        <li class="review review--film">
          <figure>
            <button class="video-thumb" type="button" data-video="/video/course-say-3.mp4" data-video-poster="/img/course-say-3-first.webp" data-video-title="תלמיד צעיר מציג פריט ברזל שחישל"><pic name="course-say-3" alt="תלמיד צעיר מציג פריט ברזל שחישל" sizes="(min-width:1100px) 30vw, (min-width:760px) 46vw, 80vw"><span class="video-thumb__play"><!-- include:icon-play -->לצפייה</span></button>
            <blockquote class="review__text"><p>אמנון ממש טוב. הוא יודע מתי לעזור.</p></blockquote>
          </figure>
        </li>
```

The English texts and the `src/images.json` entry are already in place.
