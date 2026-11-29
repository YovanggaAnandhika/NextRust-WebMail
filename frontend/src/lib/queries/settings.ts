import * as grpc from "@grpc/grpc-js";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

export interface SignatureData {
  id: string;
  mailboxId: string;
  name: string;
  htmlBody: string;
  textBody: string;
  isDefault: boolean;
}

export interface AppPasswordData {
  id: string;
  label: string;
  createdAt: string;
}

export interface FolderData {
  id: string;
  name: string;
  slug: string;
  systemRole: string;
  color: string;
}

export interface FilterRuleData {
  id: string;
  name: string;
  fieldName: string;
  operator: string;
  matchValue: string;
  actionType: string;
  targetValue: string;
}

interface GrpcMailboxSettingsClient extends grpc.Client {
  ListSignatures(
    req: { mailbox_id: string },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        items: Array<{
          id: string;
          mailbox_id: string;
          name: string;
          html_body: string;
          text_body: string;
          is_default: boolean;
        }>;
      },
    ) => void,
  ): void;
  ListAppPasswords(
    req: { mailbox_id: string },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: { items: Array<{ id: string; label: string; created_at: string }> },
    ) => void,
  ): void;
  ListFilterRules(
    req: { mailbox_id: string },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        items: Array<{
          id: string;
          name: string;
          field_name: string;
          operator: string;
          match_value: string;
          action_type: string;
          target_value: string;
        }>;
      },
    ) => void,
  ): void;
}

interface GrpcFolderClient extends grpc.Client {
  ListFolders(
    req: { mailbox_id: string },
    md: grpc.Metadata,
    cb: (
      err: grpc.ServiceError | null,
      res?: {
        items: Array<{
          id: string;
          name: string;
          slug: string;
          system_role: string;
          color: string;
        }>;
      },
    ) => void,
  ): void;
}

export async function fetchSignatures(mailboxId: string): Promise<SignatureData[]> {
  const token = await getSessionToken();
  if (!token || !mailboxId) return [];
  try {
    const client = getDkamailServiceClient<GrpcMailboxSettingsClient>(
      "mailboxes/mailboxes.proto",
      "mailboxes",
      "MailboxService",
    );
    return await new Promise((resolve) => {
      client.ListSignatures({ mailbox_id: mailboxId }, createAuthMetadata(token), (err, res) => {
        if (err || !res?.items) {
          resolve([]);
          return;
        }
        resolve(
          res.items.map((s) => ({
            id: s.id,
            mailboxId: s.mailbox_id,
            name: s.name,
            htmlBody: s.html_body,
            textBody: s.text_body,
            isDefault: s.is_default,
          })),
        );
      });
    });
  } catch {
    return [];
  }
}

export async function fetchFilterRules(mailboxId: string): Promise<FilterRuleData[]> {
  const token = await getSessionToken();
  if (!token || !mailboxId) return [];
  try {
    const client = getDkamailServiceClient<GrpcMailboxSettingsClient>(
      "mailboxes/mailboxes.proto",
      "mailboxes",
      "MailboxService",
    );
    return await new Promise((resolve) => {
      client.ListFilterRules({ mailbox_id: mailboxId }, createAuthMetadata(token), (err, res) => {
        if (err || !res?.items) {
          resolve([]);
          return;
        }
        resolve(
          res.items.map((r) => ({
            id: r.id,
            name: r.name,
            fieldName: r.field_name,
            operator: r.operator,
            matchValue: r.match_value,
            actionType: r.action_type,
            targetValue: r.target_value,
          })),
        );
      });
    });
  } catch {
    return [];
  }
}

export async function fetchAppPasswords(mailboxId: string): Promise<AppPasswordData[]> {
  const token = await getSessionToken();
  if (!token || !mailboxId) return [];
  try {
    const client = getDkamailServiceClient<GrpcMailboxSettingsClient>(
      "mailboxes/mailboxes.proto",
      "mailboxes",
      "MailboxService",
    );
    return await new Promise((resolve) => {
      client.ListAppPasswords({ mailbox_id: mailboxId }, createAuthMetadata(token), (err, res) => {
        if (err || !res?.items) {
          resolve([]);
          return;
        }
        resolve(
          res.items.map((a) => ({
            id: a.id,
            label: a.label,
            createdAt: a.created_at,
          })),
        );
      });
    });
  } catch {
    return [];
  }
}

export async function fetchFilterRules(mailboxId: string): Promise<FilterRuleData[]> {
  const token = await getSessionToken();
  if (!token || !mailboxId) return [];
  try {
    const client = getDkamailServiceClient<GrpcMailboxSettingsClient>(
      "mailboxes/mailboxes.proto",
      "mailboxes",
      "MailboxService",
    );
    return await new Promise((resolve) => {
      client.ListFilterRules({ mailbox_id: mailboxId }, createAuthMetadata(token), (err, res) => {
        if (err || !res?.items) {
          resolve([]);
          return;
        }
        resolve(
          res.items.map((r) => ({
            id: r.id,
            name: r.name,
            fieldName: r.field_name,
            operator: r.operator,
            matchValue: r.match_value,
            actionType: r.action_type,
            targetValue: r.target_value,
          })),
        );
      });
    });
  } catch {
    return [];
  }
}

export async function fetchFolders(mailboxId: string): Promise<FolderData[]> {
  const token = await getSessionToken();
  if (!token || !mailboxId) return [];
  try {
    const client = getDkamailServiceClient<GrpcFolderClient>(
      "messages/messages.proto",
      "messages",
      "MessageService",
    );
    return await new Promise((resolve) => {
      client.ListFolders({ mailbox_id: mailboxId }, createAuthMetadata(token), (err, res) => {
        if (err || !res?.items) {
          resolve([]);
          return;
        }
        resolve(
          res.items.map((f) => ({
            id: f.id,
            name: f.name,
            slug: f.slug,
            systemRole: f.system_role,
            color: f.color,
          })),
        );
      });
    });
  } catch {
    return [];
  }
}

export async function fetchFilterRules(mailboxId: string): Promise<FilterRuleData[]> {
  const token = await getSessionToken();
  if (!token || !mailboxId) return [];
  try {
    const client = getDkamailServiceClient<GrpcMailboxSettingsClient>(
      "mailboxes/mailboxes.proto",
      "mailboxes",
      "MailboxService",
    );
    return await new Promise((resolve) => {
      client.ListFilterRules({ mailbox_id: mailboxId }, createAuthMetadata(token), (err, res) => {
        if (err || !res?.items) {
          resolve([]);
          return;
        }
        resolve(
          res.items.map((r) => ({
            id: r.id,
            name: r.name,
            fieldName: r.field_name,
            operator: r.operator,
            matchValue: r.match_value,
            actionType: r.action_type,
            targetValue: r.target_value,
          })),
        );
      });
    });
  } catch {
    return [];
  }
}
