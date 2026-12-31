# Demo

A small web page, published on GitHub Pages, where anyone can try the library without installing it. It exists only to show the library in action.

The visitor drops in one or more images, follows the progress of each one, and downloads the results as PNGs with a transparent background.

The demo imports the library's `dist/`, so rebuild the library to see its changes here. The dependency is `link:..` because Bun copies the folder with `file:..`, which leaves the demo on a stale build.
