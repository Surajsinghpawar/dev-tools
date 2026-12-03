import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CameraFrameProcessor } from './camera-frame-processor';
import { requestContinuousAutofocus } from './camera-focus';
import { MAX_TRANSFER_SIZE } from './optical-protocol';
import { ReceiverManager } from './receiver-manager';
import { SenderFrameRate, TransmissionManager } from './transmission-manager';

@Component({
  selector: 'app-optical-share',
  imports: [MatIconModule],
  templateUrl: './optical-share.html',
  styleUrl: './optical-share.scss',
})
export class OpticalShare implements OnDestroy {
  @ViewChild('cameraVideo') private cameraVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('transmitCanvas') private transmitCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('senderDisplay') private senderDisplay?: ElementRef<HTMLElement>;

  readonly selectedFile = signal<File | null>(null);
  readonly isDragging = signal(false);
  readonly cameraActive = signal(false);
  readonly cameraFocusHint = signal('');
  readonly errorMessage = signal('');
  readonly senderPassphrase = signal('');
  readonly receiverPassphrase = signal('');
  readonly sender = inject(TransmissionManager);
  readonly receiver = inject(ReceiverManager);
  readonly sending = computed(() => this.sender.status() === 'sending');
  readonly senderElapsedSeconds = computed(() => Math.floor(this.sender.elapsedMilliseconds() / 1000));
  readonly receiverElapsedSeconds = computed(() => Math.floor(this.receiver.elapsedMilliseconds() / 1000));

  private cameraStream: MediaStream | null = null;
  private readonly cameraProcessor = inject(CameraFrameProcessor);

  onFileSelected(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    this.setFile(input.files?.[0] ?? null);
    input.value = '';
  }

  onFileDropped(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    this.setFile(event.dataTransfer?.files[0] ?? null);
  }

  setDragging(isDragging: boolean): void {
    this.isDragging.set(isDragging);
  }

  clearFile(): void {
    this.selectedFile.set(null);
    this.errorMessage.set('');
    this.sender.clearPrepared();
    this.exitFullscreenIfActive();
  }

  async prepareTransfer(): Promise<void> {
    this.errorMessage.set('');
    const file = this.selectedFile();
    if (!file) {
      this.errorMessage.set('Choose a file before preparing the transfer.');
      return;
    }
    try {
      await this.sender.prepare(file, this.senderPassphrase());
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to prepare this file.');
    }
  }

  async startTransmission(): Promise<void> {
    const canvas = this.transmitCanvas?.nativeElement;
    if (!canvas) {
      this.errorMessage.set('The optical display is not ready.');
      return;
    }
    try {
      const display = this.senderDisplay?.nativeElement;
      if (display && document.fullscreenEnabled && !document.fullscreenElement) {
        await display.requestFullscreen();
      }
    } catch {
      this.errorMessage.set('Fullscreen is unavailable; displaying the transfer in this page instead.');
    }
    try {
      this.sender.start(canvas);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to start the optical display.');
    }
  }

  stopTransmission(): void {
    this.sender.stop();
    this.exitFullscreenIfActive(true);
  }

  async startReceiver(): Promise<void> {
    this.errorMessage.set('');
    if (this.receiverPassphrase().length < 12) {
      this.errorMessage.set('Enter the sender’s passphrase (at least 12 characters).');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.errorMessage.set('Camera access is not available in this browser.');
      return;
    }

    try {
      this.receiver.start(this.receiverPassphrase());
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 60, max: 60 },
        },
      });
      this.cameraActive.set(true);
      const videoTrack = this.cameraStream.getVideoTracks()[0];
      if (videoTrack) {
        try {
          const enabled = await requestContinuousAutofocus(videoTrack);
          this.cameraFocusHint.set(enabled
            ? 'Continuous autofocus requested. Keep the four corner markers sharp and visible.'
            : 'This camera does not expose continuous-focus controls. Move slightly closer or farther until the markers look sharp.');
        } catch {
          this.cameraFocusHint.set('Continuous autofocus could not be enabled. Move slightly closer or farther until the markers look sharp.');
        }
      }
      const video = this.cameraVideo?.nativeElement;
      if (!video) {
        throw new Error('The camera preview is not ready.');
      }
      video.srcObject = this.cameraStream;
      await video.play();
      this.cameraProcessor.start(
        video,
        frame => {
          this.receiver.acceptFrame(frame);
          if (this.receiver.status() === 'decrypting' ||
              this.receiver.status() === 'complete' || this.receiver.status() === 'error') {
            this.stopCameraPreview(false);
          }
        },
        message => this.errorMessage.set(message),
        () => this.receiver.recordScannedFrame(),
      );
    } catch (error) {
      this.stopCameraPreview();
      this.receiver.stop();
      this.errorMessage.set(error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'Camera permission was denied. Allow camera access in your browser settings to scan a transfer.'
        : error instanceof Error ? error.message : 'Unable to open the camera.');
    }
  }

  stopCameraPreview(stopReceiver = true): void {
    this.cameraProcessor.stop();
    this.cameraStream?.getTracks().forEach(track => track.stop());
    this.cameraStream = null;
    this.cameraActive.set(false);
    this.cameraFocusHint.set('');
    if (this.cameraVideo) {
      this.cameraVideo.nativeElement.srcObject = null;
    }
    if (stopReceiver) {
      this.receiver.stop();
    }
  }

  onSenderPassphraseInput(event: Event): void {
    this.senderPassphrase.set((event.target as HTMLInputElement).value);
  }

  onReceiverPassphraseInput(event: Event): void {
    this.receiverPassphrase.set((event.target as HTMLInputElement).value);
  }

  onFrameRateChange(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (value === 15 || value === 20 || value === 24 || value === 30) {
      this.sender.setFrameRate(value as SenderFrameRate);
    }
  }

  downloadReceivedFile(): void {
    const file = this.receiver.result();
    const manifest = this.receiver.manifest();
    if (!file || !manifest) {
      return;
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = safeFilename(manifest.filename);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  resetReceiver(): void {
    this.stopCameraPreview(false);
    this.receiver.reset();
    this.errorMessage.set('');
  }

  ngOnDestroy(): void {
    this.stopCameraPreview();
    this.sender.dispose();
    this.receiver.reset();
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(0)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private setFile(file: File | null): void {
    this.errorMessage.set('');
    if (!file) {
      return;
    }
    if (file.size > MAX_TRANSFER_SIZE) {
      this.selectedFile.set(null);
      this.errorMessage.set('This file is larger than the 100 MB limit.');
      return;
    }
    this.selectedFile.set(file);
    this.sender.clearPrepared();
    this.exitFullscreenIfActive();
  }

  private exitFullscreenIfActive(reportError = false): void {
    if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {
        if (reportError) {
          this.errorMessage.set('Unable to exit fullscreen mode.');
        }
      });
    }
  }

  formatDuration(seconds: number | null): string {
    if (seconds === null || !Number.isFinite(seconds)) {
      return 'Calculating…';
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return minutes ? `${minutes}m ${remainingSeconds}s` : `${remainingSeconds}s`;
  }
}

function safeFilename(filename: string): string {
  const safe = filename.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim();
  return safe && safe !== '.' && safe !== '..' ? safe : 'received-file';
}
