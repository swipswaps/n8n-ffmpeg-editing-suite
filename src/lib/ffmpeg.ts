import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

class FFmpegSingleton {
  private static instance: FFmpeg | null = null;
  private static loadingPromise: Promise<FFmpeg> | null = null;

  public static async getInstance(): Promise<FFmpeg> {
    if (this.instance) {
      return this.instance;
    }

    if (this.loadingPromise) {
      return this.loadingPromise;
    }

    this.loadingPromise = (async () => {
      const ffmpeg = new FFmpeg();
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      this.instance = ffmpeg;
      return ffmpeg;
    })();

    return this.loadingPromise;
  }
}

export async function generateThumbnail(videoUrl: string): Promise<string> {
  const ffmpegInstance = await FFmpegSingleton.getInstance();
  const uniqueInputName = `input-${Math.random().toString(36).substring(7)}.mp4`;
  const uniqueOutputName = `output-${Math.random().toString(36).substring(7)}.jpg`;

  try {
    const videoData = await fetchFile(videoUrl);
    await ffmpegInstance.writeFile(uniqueInputName, videoData);

    await ffmpegInstance.exec([
      '-i',
      uniqueInputName,
      '-ss',
      '00:00:01',
      '-vframes',
      '1',
      uniqueOutputName,
    ]);

    const thumbnailData = await ffmpegInstance.readFile(uniqueOutputName);
    const blob = new Blob([thumbnailData], { type: 'image/jpeg' });
    return URL.createObjectURL(blob);
  } finally {
    // Clean up the virtual file system
    await ffmpegInstance.deleteFile(uniqueInputName);
    await ffmpegInstance.deleteFile(uniqueOutputName);
  }
}

export async function runFFmpegCommand(commandArgs: string[], inputFiles: { name: string, data: Uint8Array }[]): Promise<Uint8Array> {
  const ffmpegInstance = await FFmpegSingleton.getInstance();

  ffmpegInstance.on('log', ({ message }) => {
    console.log('[FFmpeg log]', message);
  });
  ffmpegInstance.on('progress', ({ progress, time }) => {
    console.log('[FFmpeg progress]', { progress, time });
  });

  // 1. Write input files to FFmpeg's virtual file system
  for (const file of inputFiles) {
    await ffmpegInstance.writeFile(file.name, file.data);
  }

  // 2. Find the output filename from the command args (usually the last one)
  const outputFilename = commandArgs[commandArgs.length - 1];
  
  // 3. Execute the FFmpeg command
  await ffmpegInstance.exec(commandArgs);

  // 4. Read the result
  const data = await ffmpegInstance.readFile(outputFilename);

  // 5. Clean up the virtual file system
  for (const file of inputFiles) {
    await ffmpegInstance.deleteFile(file.name);
  }
  await ffmpegInstance.deleteFile(outputFilename);

  // Clear listeners to avoid memory leaks
  ffmpegInstance.off('log', () => {});
  ffmpegInstance.off('progress', () => {});

  return data as Uint8Array;
}
