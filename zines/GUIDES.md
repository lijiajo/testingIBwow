# zine site: my guides and rules

These are the sources we use for this site. When I ask Claude for help,
it should stick to these.

## How we write code
- Plain HTML and CSS only. I type it myself and learn one new thing at a time.
- One `style.css` file linked from every page (an external stylesheet).
- Images live in an `images/` folder, fonts in a `fonts/` folder.
- Final site goes on GitHub, then Cloudflare Pages.

## Guides: sadgrl.online
List of all guides: https://sadgrl.online/guides/
All resources: https://sadgrl.online/resources/

HTML and CSS guides (roughly in the order we'll need them):
1. The HTML Skeleton: https://sadgrl.online/guides/the-html-skeleton
2. Including CSS on your website: https://sadgrl.online/guides/including-css
3. Using absolute and relative links: https://sadgrl.online/guides/links
4. Creating and styling lists: https://sadgrl.online/guides/lists
5. Creating and styling background images: https://sadgrl.online/guides/background-images
6. Using custom fonts: https://sadgrl.online/guides/custom-fonts
7. Using CSS variables: https://sadgrl.online/guides/css-variables
8. Using flexbox: https://sadgrl.online/guides/flexbox
9. Understanding position:absolute: https://sadgrl.online/guides/position-absolute
10. Creating text columns: https://sadgrl.online/guides/text-columns
11. Making a website responsive: https://sadgrl.online/guides/responsive-website
12. Display a thumbnail image when sharing your site: https://sadgrl.online/guides/meta-thumbnail
13. Using RSS on a static website: https://sadgrl.online/guides/rss

Code snippets (CodePen) that fit a zine site:
- Image gallery: https://codepen.io/sadness97/pen/zYEgjmB
- Responsive horizontal navbar: https://codepen.io/sadness97/pen/PoeMYEg
- Custom list bullets: https://codepen.io/sadness97/pen/WNRgwjo
- Add image border to div: https://codepen.io/sadness97/pen/dyOaBYX
- Endless marquee: https://codepen.io/sadness97/pen/BaQbJQb
- Rotate link on hover: https://codepen.io/sadness97/pen/wvpjwpG
- Stacking backgrounds: https://codepen.io/sadness97/pen/WNoyKLM
- Having trouble with snippets? https://sadgrl.online/guides/snippet-trouble

Archived tools (still free to use):
- Layout builder: https://codepen.io/sadness97/full/XJbLxNj
- 88x31 button maker: https://codepen.io/sadness97/full/YPXMmve
- Free tiled backgrounds: https://codepen.io/sadness97/full/dPoEqNN
- Free fonts: https://codepen.io/sadness97/full/YPXbOEx
- Free layouts: https://codepen.io/sadness97/full/XJbLxZM

## Graphics: glitter-graphics.com only
https://www.glitter-graphics.com/
Categories: blinkies, dividers, backgrounds, glitter text, sparkles,
stickers, pixel art, banners, animated GIFs. There's also a Blinkie Studio
(https://www.glitter-graphics.com/make/blinkie/) and a Glitter Editor
(https://www.glitter-graphics.com/editor/) to make your own.

Rules (from their FAQ and Terms of Service):
- Free for **personal** use on your own website.
- No commercial use and no re-distribution unless the image's owner says OK.
  So: fine to decorate my site; not fine on zines I sell, or in a pack for
  others to download.

How to use one: each graphic page gives "HTML code". That code loads the
image from glitter-graphics' servers (hotlinking) and links back to their
site. Safer option: save the image into my `images/` folder and write my own
`<img>` tag, so it doesn't break if their server changes. Add a small
"graphics from glitter-graphics.com" credit in the footer.

## Inspiration: kareemsoenharjo.com
Not copying it, making my own version of the feeling.
What I like about it:
- handwritten signature as the logo, top left
- a few big plain UPPERCASE links stacked on the left
- one photo in the middle, lots of white space
- white background, black text, simple sans-serif font
- clicking a main link opens a smaller list of projects under it
My version: my signature, my photo, sections = ZINES / ABOUT / CONTACT.

## Progress
- Lesson 1: HTML skeleton (sadgrl style)
- Lesson 2: home page HTML: nav, links, list, images
- Next, Lesson 3: style.css for the minimal look
