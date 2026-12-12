# Hearth for Mac

[Open the showcase](https://mayank172900.github.io/hearth-showcase/)

Hearth brings coding, creative studios and learning into a Mac workspace for local models. This repository contains the public website. The desktop app is in private development.

## Preview

Serve this directory with `python3 -m http.server 8080 --bind 127.0.0.1`, then open [localhost](http://127.0.0.1:8080/). GitHub Pages publishes the root of `main` without a build step. Use relative asset paths so project URLs work.

The laptop site has three selectable landscapes, a 40-second tour, screenshots from the Mac interface with sample projects, five illustrative studio examples and an interactive memory estimate. Press ⌘K or Ctrl+K to search, use arrow keys to move and Escape to close. All laptop site assets are served from this repository. The voice sample requests an installed English voice on the visitor’s device.

The previous phone experience remains in `phone/`. Phones with a coarse pointer and a short screen edge below 600 CSS pixels go there. Append `?desktop` to the main address to preview the laptop page on a phone.

## Updating the showcase

- Update the dated release notes, FAQ and page metadata in `index.html` when shipping a product change. Keep public availability accurate.
- For the workspace gallery, capture the Mac interface with fictional sample data at 1160 × 704 logical pixels. Check every name, path and conversation before exporting the four WebP files in `media/`. Update alternative text in `app.js` and the tour when navigation changes.
- The calculator uses illustrative chat profiles in `app.js`. Review the model weights, cache per 32K and runtime overhead together with the assumptions under “How we estimate memory”. These examples do not measure hardware.
- `motion.js` aligns the stars, cabin lights, lake reflections and weather to the 1672 × 941 landscapes. Check all three scenes after changing the crop.
- Test navigation, keyboard focus, the picture slider, voice fallback, playback and reduced motion at laptop sizes before publishing. Confirm that the video files load only on request.

The landscapes and fox illustrations were created for the showcase with OpenAI ImageGen. The sample soundtrack, animated snowfall and tour were produced for this website. Studio examples illustrate workflows and are independent of the models in the Mac app. Inter and Newsreader are distributed with their SIL Open Font Licenses in `fonts/`.
