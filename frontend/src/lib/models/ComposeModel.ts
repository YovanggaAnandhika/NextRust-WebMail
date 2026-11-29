export interface ComposeModelConfig {
  mailboxId: string;
  fromAddress: string;
  defaultTo?: string[];
  defaultSubject?: string;
  inReplyTo?: string;
}

export class ComposeModel {
  readonly mailboxId: string;
  readonly fromAddress: string;
  toAddresses: string[];
  ccAddresses: string[];
  subject: string;
  bodyHtml = "";
  bodyText = "";
  readonly inReplyTo?: string;

  constructor(config: ComposeModelConfig) {
    this.mailboxId = config.mailboxId;
    this.fromAddress = config.fromAddress;
    this.toAddresses = config.defaultTo ?? [];
    this.ccAddresses = [];
    this.subject = config.defaultSubject ?? "";
    this.inReplyTo = config.inReplyTo;
  }

  validateInput(toAddresses: string[], subject: string): string | null {
    if (toAddresses.length === 0) {
      return "Minimal satu alamat penerima wajib diisi";
    }
    if (!subject.trim()) {
      return "Subjek email wajib diisi";
    }
    return null;
  }
}
