import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../../shared/clipboard';
import { isIpInCidr, parseCidr } from './cidr.util';

const PRESETS = [
  { label: '10.24.0.0/22 (Azure VNet)', value: '10.24.0.0/22' },
  { label: '192.168.1.0/24 (LAN)', value: '192.168.1.0/24' },
  { label: '172.16.0.0/16 (Docker)', value: '172.16.0.0/16' },
  { label: '203.0.113.42/28 (Firewall)', value: '203.0.113.42/28' },
  { label: '198.51.100.7/32 (Single IP)', value: '198.51.100.7/32' },
];

@Component({
  selector: 'app-cidr-tool',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  templateUrl: './cidr.html',
  styleUrl: './cidr.scss',
})
export class CidrTool {
  readonly input = signal('10.24.0.0/22');
  readonly checkIp = signal('10.24.2.15');
  readonly copied = signal('');
  readonly presets = PRESETS;

  readonly parsed = computed(() => {
    try {
      return { info: parseCidr(this.input()), error: '' };
    } catch (e: unknown) {
      return { info: null, error: e instanceof Error ? e.message : 'Invalid CIDR' };
    }
  });

  readonly containment = computed<{ status: 'idle' | 'inside' | 'outside' | 'error'; msg: string }>(() => {
    const target = this.checkIp().trim();
    if (!target || !this.parsed().info) return { status: 'idle', msg: '' };
    try {
      const ok = isIpInCidr(target, this.input());
      return ok
        ? { status: 'inside', msg: `${target} is INSIDE ${this.parsed().info!.cidr}` }
        : { status: 'outside', msg: `${target} is OUTSIDE ${this.parsed().info!.cidr}` };
    } catch {
      return { status: 'error', msg: 'Enter a valid IPv4 address' };
    }
  });

  onInput(e: Event): void { this.input.set((e.target as HTMLInputElement).value); }
  onCheckIp(e: Event): void { this.checkIp.set((e.target as HTMLInputElement).value); }

  applyPreset(val: string): void {
    this.input.set(val);
  }

  async copyField(key: string, val: string): Promise<void> {
    if (await copyToClipboard(val)) {
      this.copied.set(key);
      setTimeout(() => this.copied.set(''), 1500);
    }
  }
}
