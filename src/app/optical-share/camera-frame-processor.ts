import { Injectable } from '@angular/core';
import {
  DecodedOpticalFrame,
  OpticalFrameDecoder,
  OpticalPixelImage,
} from './optical-frame';

const MAX_CAMERA_DIMENSION = 640;

@Injectable({ providedIn: 'root' })
export class CameraFrameProcessor {
  private worker: Worker | null = null;
  private video: HTMLVideoElement | null = null;
  private captureCanvas: HTMLCanvasElement | null = null;
  private readonly decoder = new OpticalFrameDecoder();
  private frameCallbackId: number | null = null;
  private timeoutId: number | null = null;
  private busy = false;
  private stopped = true;

  start(
    video: HTMLVideoElement,
    onFrame: (frame: DecodedOpticalFrame) => void,
    onError: (message: string) => void,
    onProcessed: () => void,
  ): void {
    this.stop();
    this.stopped = false;
    this.video = video;
    this.decoder.reset();
    if (typeof Worker !== 'undefined') {
      try {
        const worker = new Worker(new URL('./camera-frame.worker', import.meta.url), { type: 'module' });
        this.worker = worker;
        worker.addEventListener('message', event => {
          if (this.worker !== worker) {
            return;
          }
          this.busy = false;
          const response = event.data as {
            processed?: boolean;
            frameId?: number;
            payload?: ArrayBuffer;
            error?: string;
          };
          if (response.error) {
            onError(response.error);
          } else {
            if (response.processed) {
              onProcessed();
            }
            if (response.frameId !== undefined && response.payload) {
              onFrame({ frameId: response.frameId, payload: new Uint8Array(response.payload) });
            }
          }
        });
        worker.addEventListener('error', event => {
          event.preventDefault();
          worker.terminate();
          if (this.worker !== worker) {
            return;
          }
          this.worker = null;
          this.busy = false;
        });
      } catch {
        this.worker = null;
      }
    }

    const capture = (): void => {
      if (this.stopped) {
        return;
      }
      if (!this.busy && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        this.busy = true;
        void createImageBitmap(video)
          .then(bitmap => {
            if (this.stopped) {
              bitmap.close();
              this.busy = false;
              return;
            }
            let image: OpticalPixelImage;
            try {
              image = this.captureImage(bitmap);
            } catch (error) {
              bitmap.close();
              this.busy = false;
              onError(error instanceof Error ? error.message : 'Unable to read a camera frame.');
              return;
            }
            bitmap.close();
            if (this.worker) {
              this.worker.postMessage(
                { width: image.width, height: image.height, data: image.data.buffer },
                [image.data.buffer],
              );
            } else {
              this.processOnMainThread(image, onFrame, onProcessed, onError);
            }
          })
          .catch(error => {
            this.busy = false;
            onError(error instanceof Error ? error.message : 'Unable to capture a camera frame.');
          });
      }
      if (typeof video.requestVideoFrameCallback === 'function') {
        this.frameCallbackId = video.requestVideoFrameCallback(capture);
      } else {
        this.timeoutId = window.setTimeout(capture, 34);
      }
    };
    capture();
  }

  stop(): void {
    this.stopped = true;
    if (this.frameCallbackId !== null) {
      if (this.video && typeof this.video.cancelVideoFrameCallback === 'function') {
        this.video.cancelVideoFrameCallback(this.frameCallbackId);
      }
      this.frameCallbackId = null;
    }
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    this.worker?.terminate();
    this.worker = null;
    this.video = null;
    this.captureCanvas = null;
    this.decoder.reset();
    this.busy = false;
  }

  private captureImage(bitmap: ImageBitmap): OpticalPixelImage {
    if (!this.captureCanvas) {
      this.captureCanvas = document.createElement('canvas');
    }
    const scale = MAX_CAMERA_DIMENSION / Math.max(bitmap.width, bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    this.captureCanvas.width = width;
    this.captureCanvas.height = height;
    const context = this.captureCanvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      throw new Error('Camera image processor could not create a canvas context.');
    }
    context.drawImage(bitmap, 0, 0, width, height);
    return context.getImageData(0, 0, width, height);
  }

  private processOnMainThread(
    image: OpticalPixelImage,
    onFrame: (frame: DecodedOpticalFrame) => void,
    onProcessed: () => void,
    onError: (message: string) => void,
  ): void {
    try {
      const frame = this.decoder.decode(image);
      onProcessed();
      if (frame) {
        onFrame(frame);
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Camera frame processing failed.');
    } finally {
      this.busy = false;
    }
  }
}
