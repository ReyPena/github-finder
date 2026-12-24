# GitHub Finder

Look up a GitHub user and see their profile, their public repositories and the languages they write in. You can save users to come back to; they stay in your browser.

**[Try it here](https://reypena.github.io/github-finder/)**

![The profile page for octocat, with language charts and a repository list](docs/profile.png)

I first built this in 2016 with AngularJS, jQuery and Express. It is now a static Angular app with no server.

## Run it

You need Node.js 22.22.3 or newer in the 22 line, 24.15 or newer in the 24 line, or 26 and up.

```sh
npm install
npm start
```

Then open http://localhost:4200.

- `npm test` runs the unit tests. They use a mocked API.
- `npm run lint` checks the code with ESLint and Prettier.
- `npm run build` writes the site to `dist/github-finder/browser`. Any static host can serve that folder, including from a subpath such as GitHub Pages.

## GitHub's request limit

The app calls the [GitHub REST API](https://docs.github.com/en/rest) from the browser without signing in, which GitHub limits to 60 requests an hour. Reading languages takes one request per repository, so:

- The code chart covers the 20 most recently pushed repositories and leaves out forks.
- The repository list stops at 500.
- When the limit runs out, the app keeps what it has loaded and says when to try again.

## Built with

Angular 22, TypeScript, RxJS and Sass. The charts are plain SVG. Tests run on Vitest.
