import {publishLoaderProjects} from './publish-loader-projects.ts';
import assert from 'node:assert/strict';
import {copyFile, mkdir, readFile, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parse as parseYaml} from 'yaml';

import {renderSiteHeader} from '@kubohiroya/turbowarp-kamishibai-site-navigation';
import {publishEditionPages, renderEditionHistory} from '@kubohiroya/turbowarp-kamishibai-work-tools/edition-pages';
import {readPreviousEditions} from '@kubohiroya/turbowarp-kamishibai-work-tools/previous-pages';
import {publishLatestPages} from '@kubohiroya/turbowarp-kamishibai-work-tools/latest-pages';
import {retainPreviousPages} from '@kubohiroya/turbowarp-kamishibai-work-tools/retain-pages';
import {readThumbnailGallery} from '@kubohiroya/turbowarp-kamishibai-work-tools/thumbnail-gallery';
import {projectRoot, readAppRelease, work} from './app-dependency.ts';

import {cp} from 'node:fs/promises';
import {buildLighthousePlayback, lighthouseSourceRoot} from './build-lighthouse.ts';

const site = path.join(projectRoot, 'site');
const publish = JSON.parse(await readFile(path.join(site, 'publication.json'), 'utf8')) as {
  title: string;
  story: string;
  edition: string;
  publicUrl: string;
  samplesSourceCommit: string;
  workSourceCommit: string;
};
assert.match(publish.samplesSourceCommit, /^[a-f0-9]{40}$/u);
assert.match(publish.workSourceCommit, /^[a-f0-9]{40}$/u);
assert.equal(
  publish.edition,
  'editions/app-' + (await readAppRelease()).version + '-' + publish.workSourceCommit.slice(0, 7),
);
assert(new URL(publish.publicUrl).pathname.endsWith(`/${publish.edition}/stories/${publish.story}/`));

const previousEditions = await readPreviousEditions(work);

const thumbnails = await readThumbnailGallery(projectRoot);
const pages = path.join(projectRoot, 'dist/pages');
const edition = path.join(pages, publish.edition);
const story = path.join(edition, 'stories', publish.story);
const details = (await readFile(path.join(site, 'details.html'), 'utf8'))
  .replaceAll('{{edition}}', publish.edition)
  .replaceAll('{{thumbnailPath}}', thumbnails.href)
  .replaceAll('{{editionPath}}', path.posix.basename(publish.edition) + '/')
  .replaceAll('{{storyPath}}', `${publish.edition}/stories/${publish.story}/`)
  .replaceAll('{{encodedWorkUrl}}', encodeURIComponent(publish.publicUrl))
  .replaceAll('{{appVersion}}', (await readAppRelease()).version)
  .replaceAll('{{previousEditions}}', renderEditionHistory(previousEditions));
const storyHtml = (await readFile(path.join(site, 'story.html'), 'utf8'))
  .replaceAll('{{encodedWorkUrl}}', encodeURIComponent(publish.publicUrl));
await rm(pages, {recursive: true, force: true});
await cp(path.join(site, 'thumbnail-history'), path.join(pages, 'media'), {recursive: true});
await thumbnails.publish(pages);
await buildLighthousePlayback(story);
const {include: sceneModules} = parseYaml(
  await readFile(path.join(lighthouseSourceRoot, 'main.k4.yml'), 'utf8'),
) as {include: string[]};
await Promise.all([
  ...['README.md', 'LICENSES.md', 'main.k4.yml', ...sceneModules, 'actors.source.json', 'card-scenes.gif'].map((name) =>
    copyFile(path.join(lighthouseSourceRoot, name), path.join(story, name)),
  ),
  ...['assets', 'art', 'tracks', 'card-scenes'].map((name) =>
    cp(path.join(lighthouseSourceRoot, name), path.join(story, name), {recursive: true}),
  ),
]);

await Promise.all([
  writeFile(path.join(story, 'index.html'), storyHtml),
  copyFile(path.join(site, 'site-shell.css'), path.join(edition, 'site-shell.css')),
  copyFile(path.join(site, 'favicon.png'), path.join(edition, 'favicon.png')),
  copyFile(path.join(site, 'publication.json'), path.join(edition, 'publication.json')),
  copyFile(path.join(site, 'previous-pages.json'), path.join(edition, 'previous-pages.json')),
  copyFile(path.join(projectRoot, 'LICENSE'), path.join(edition, 'LICENSE')),
  writeFile(path.join(pages, '.nojekyll'), ''),
  writeFile(path.join(pages, 'index.html'), details),
]);

await retainPreviousPages(work, pages);
await publishEditionPages(pages, publish, previousEditions, 'web/index.html', {
  renderHeader: (assetBase) => renderSiteHeader({
    assetBase, site: 'turbowarp-kamishibai-samples', pathname: '/turbowarp-kamishibai-samples/',
  }),
});
await publishLatestPages(pages, `${publish.edition}/stories/${publish.story}`,
  ['lighthouse.sb3'], '灯台に火をともすの作品ページを開く', {galleryPath: thumbnails.href});

for (const [html, directory] of [[storyHtml, story], [details, pages]] as const) {
  for (const match of html.matchAll(/(?:href|src|srcset)="([a-z0-9./-]+)"/giu)) {
    const relative = match[1]!;
    const target = path.join(directory, relative.endsWith('/') ? relative + 'index.html' : relative);
    assert((await stat(target)).isFile(), `Missing public file ${relative}`);
  }
}

await publishLoaderProjects(pages, publish.publicUrl, (await readAppRelease()).version, ['playback-manifest.json']);
