# Anita Wrapped

A small, mobile-first birthday story built with React, TypeScript, and Vite. The experience opens immediately and has no countdown or automatic deadline. Search engines are asked not to index the site; that is not access control.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To verify a production build:

```sh
npm run build
npm run preview
```

## Personalize before deployment

Edit **[`src/content.ts`](./src/content.ts)**. This is the single content/config file for the story copy, image paths, and optional audio path.

- Add the three supplied photos at the configured locations: `public/photos/standing.jpg`, `public/photos/selfie-1.jpg`, and `public/photos/selfie-2.jpg`. The standing photo is first and used as the initial hero. Change the `photos` array in the config if your filenames or preferred order differ. Images are cropped with `object-fit: cover`; source files are not altered.
- Optional music is configured as `musicPath`. Put your own audio file at `public/audio/birthday-song.mp3`, or change that path. The control is hidden when no playable file is present. Playback begins only after Anita presses the control.

There are currently **no photos or audio files in this repository**. Until you add the photos, the photo chapter displays helpful placeholders; absent audio is hidden.

## Deploy and unpublish

No deployment has been performed. After adding the assets, build with `npm run build` and upload the generated `dist/` directory to the static host of your choice. Configure that host to serve `index.html` for the site root. Do not publish it without Anita's approval.

To take the experience down after the birthday, manually disable/remove the site's deployment or delete the hosted site/project in your hosting provider. Then separately remove the uploaded `dist/` files and hosted photo/audio assets from the provider (including any storage bucket or CDN origin you used). Also remove any local copies you no longer want.

The `noindex` metadata is a request to compliant search engines, not a privacy boundary. Do not put anything here that must be private.
