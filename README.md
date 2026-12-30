# Graphic designer portfolio

A static portfolio site. No build step and no dependencies: plain HTML, CSS and JavaScript, hosted on GitHub Pages.

Live: https://jagadeesh-mod.github.io/graphic-designer-portfolio/

## Make it yours

| To change | Edit |
|---|---|
| The big name on the home page | `index.html`: the `<h1 class="name-art">` line, in both `data-name` and the text. Letters A to Z, figures and `. - ' &` work. |
| The name on project pages | `work/*.html`: the link in the header, and the `<title>` |
| Email address | `index.html`: search for `hello@example.com` (it appears three times) |
| About text and services | `index.html`: the section with `id="about"` |
| A project on the home page | `index.html`: one `<a class="board">` block per project. In a pair, `--r` is the picture's width divided by its height |
| A project page | the matching file in `work/` |
| Images | replace files in `art/`, then update `width`, `height` and `alt` on the `<img>` |
| Colours | the variables at the top of `css/style.css` |

## Sample work

Sorry, Chicken is the owner's own piece. The other five projects (Raga Hours, Quarter, Kerb, Pulli, Monsoon Matches) are concept pieces for invented clients, there to show the layout. Replace them with your own, and update the footer line that says so.

`fonts/quarter.otf` is a working font made for the Quarter project.

## Type

Shrikhand and Anek Latin are used under the SIL Open Font License. The licences are in `fonts/licences/`.
