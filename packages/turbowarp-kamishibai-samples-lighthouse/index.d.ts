export declare const storyRoot: string;
export declare const lighthousePlaybackLanguages: readonly ['ja', 'en', 'fr'];
export declare const lighthousePlaybackFilename: 'lighthouse.sb3';
interface LighthouseArtifact {
  path: string;
  size: number;
  sha256: string;
}
export interface LighthousePlaybackManifest<Runtime = unknown> {
  runtime: Runtime;
  playback: LighthouseArtifact;
  locales: typeof lighthousePlaybackLanguages;
  blocks: LighthouseArtifact;
  web: LighthouseArtifact;
}
interface Builder {
  root: string;
  cli: string;
  authorOptions: string[];
}
interface Services {
  arrangeSb3(archive: Uint8Array): Uint8Array;
  /** The rest of these, except `packageWeb`, are the App's `/work-sb3`. */
  showScriptAsBlocks(archive: Uint8Array): Promise<Uint8Array>;
  installStoryAssets(archive: Uint8Array, storyArchive: Uint8Array): Promise<Uint8Array>;
  embedBlockDocuments(archive: Uint8Array, options: {entryFile: string}): Promise<Uint8Array>;
  assertStoryBlocks(
    archive: Uint8Array,
    sourceText: string,
    options: {storyDirectory: string},
  ): Promise<void>;
  packageWeb(
    input: string,
    outputDirectory: string,
    title: string,
  ): Promise<string>;
}
interface BuildOptions {
  base: Uint8Array;
  builder: Builder;
  services: Services;
  outputDirectory: string;
}
/** Build the multilingual SB3, Web player and Japanese editable block project. */
export declare function buildLighthouseFromBase(
  options: BuildOptions,
): Promise<LighthouseArtifact[]>;
export declare function buildLighthousePlayback<Runtime>(
  options: BuildOptions & {runtime: Runtime},
): Promise<LighthousePlaybackManifest<Runtime>>;
