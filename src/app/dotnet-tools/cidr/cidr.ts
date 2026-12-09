import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../../shared/clipboard';
import { OutputActionsComponent, OutputCopyVariant } from '../../shared/output-actions';
import { buildShareUrl, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { doCidrsOverlap, isIpInCidr, parseCidr, splitCidrSubnets, supernetCidr } from './cidr.util';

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
  imports: [MatCardModule, MatIconModule, OutputActionsComponent, ToolShellComponent],
  templateUrl: './cidr.html',
  styleUrl: './cidr.scss',
})
export class CidrTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService, { optional: true });

  readonly input = signal('10.24.0.0/22');
  readonly checkIp = signal('10.24.2.15');
  readonly checkCidr = signal('');
  readonly splitBits = signal<1 | 2 | 3 | 4>(1);
  readonly copied = signal('');
  readonly shared = signal(false);
  readonly presets = PRESETS;
  readonly splitOptions: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];

  subnetCountForStep(step: number): number {
    return 1 << step;
  }

  ngOnInit(): void {
    const incoming = this.handoff?.consume('cidr');
    const sharedState = readShareState<{ input?: string; checkIp?: string; checkCidr?: string; splitBits?: 1 | 2 | 3 | 4 }>();
    if (sharedState?.splitBits) this.splitBits.set(sharedState.splitBits);
    if (typeof sharedState?.checkIp === 'string') this.checkIp.set(sharedState.checkIp);
    if (typeof sharedState?.checkCidr === 'string') this.checkCidr.set(sharedState.checkCidr);
    if (incoming) this.input.set(incoming.trim());
    else if (sharedState?.input) this.input.set(sharedState.input);
  }

  readonly parsed = computed(() => {
    try {
      const info = parseCidr(this.input());
      const customSplits = splitCidrSubnets(info.cidr, this.splitBits());
      const parentSupernet = supernetCidr(info.cidr);
      const cloudUsableHosts = info.prefix <= 30 ? Math.max(0, info.totalAddresses - 5) : info.usableHosts;
      return { info, customSplits, parentSupernet, cloudUsableHosts, error: '' };
    } catch (e: unknown) {
      return { info: null, customSplits: [], parentSupernet: null, cloudUsableHosts: 0, error: e instanceof Error ? e.message : 'Invalid CIDR' };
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

  readonly overlapStatus = computed<{ status: 'idle' | 'inside' | 'outside' | 'error'; msg: string }>(() => {
    const other = this.checkCidr().trim();
    const cur = this.parsed().info;
    if (!other || !cur) return { status: 'idle', msg: '' };
    try {
      const res = doCidrsOverlap(cur.cidr, other);
      return { status: res.overlap ? 'outside' : 'inside', msg: res.relation };
    } catch {
      return { status: 'error', msg: 'Enter valid CIDR to check overlap' };
    }
  });

  onInput(e: Event): void { this.input.set((e.target as HTMLInputElement).value); }
  onCheckIp(e: Event): void { this.checkIp.set((e.target as HTMLInputElement).value); }
  onCheckCidr(e: Event): void { this.checkCidr.set((e.target as HTMLInputElement).value); }

  readonly cidrSummaryJson = computed(() => {
    const p = this.parsed();
    if (!p.info) return '';
    return JSON.stringify({ ...p.info, cloudUsableHosts: p.cloudUsableHosts, splitSubnets: p.customSplits }, null, 2);
  });

  readonly cidrBinaryText = computed(() => {
    const info = this.parsed().info;
    if (!info) return '';
    return `IPv4 Binary: ${info.binaryIp}\nNetmask Binary: ${info.binaryMask}`;
  });

  readonly cidrCopyVariants: OutputCopyVariant[] = [
    { id: 'nginx', label: 'Copy Nginx allow rule', icon: 'security', action: () => void this.copyExport('nginx') },
    { id: 'terraform', label: 'Copy Terraform cidr_block', icon: 'code', action: () => void this.copyExport('terraform') },
  ];

  loadExample(): void {
    this.input.set('10.24.0.0/22');
    this.checkIp.set('10.24.2.15');
  }

  applyPreset(val: string): void {
    this.input.set(val);
  }

  clear(): void {
    this.input.set('');
    this.checkIp.set('');
    this.checkCidr.set('');
  }

  async share(): Promise<void> {
    if (!this.input().trim()) return;
    const url = buildShareUrl('cidr', {
      input: this.input(),
      checkIp: this.checkIp(),
      checkCidr: this.checkCidr(),
      splitBits: this.splitBits(),
    });
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  async copyExport(kind: 'json' | 'nginx' | 'terraform'): Promise<void> {
    const p = this.parsed();
    if (!p.info) return;
    const i = p.info;
    let payload = '';
    if (kind === 'json') {
      payload = JSON.stringify({ ...i, cloudUsableHosts: p.cloudUsableHosts, splitSubnets: p.customSplits }, null, 2);
    } else if (kind === 'nginx') {
      payload = `allow ${i.cidr};\ndeny all;`;
    } else {
      payload = `cidr_block = "${i.cidr}"`;
    }
    await this.copyField(`exp-${kind}`, payload);
  }

  async copyField(key: string, val: string): Promise<void> {
    if (await copyToClipboard(val)) {
      this.copied.set(key);
      setTimeout(() => this.copied.set(''), 1500);
    }
  }
}
