"use server";

import * as grpc from "@grpc/grpc-js";
import { revalidatePath } from "next/cache";
import { createAuthMetadata } from "@/lib/grpc/client";
import { getDkamailServiceClient } from "@/lib/grpc/services";
import { getSessionToken } from "@/lib/auth/session";

interface GrpcSettingsClient extends grpc.Client {
  SaveSignature(
    req: {
      id: string;
      mailbox_id: string;
      name: string;
      html_body: string;
      text_body: string;
      is_default: boolean;
    },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
  DeleteSignature(
    req: { mailbox_id: string; signature_id: string },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
  DeleteAppPassword(
    req: { mailbox_id: string; app_password_id: string },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
}

interface GrpcFolderActionClient extends grpc.Client {
  CreateFolder(
    req: { mailbox_id: string; name: string; color: string },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
  DeleteFolder(
    req: { mailbox_id: string; folder_id: string },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
}

interface GrpcFilterActionClient extends grpc.Client {
  CreateFilterRule(
    req: {
      mailbox_id: string;
      name: string;
      field_name: string;
      operator: string;
      match_value: string;
      action_type: string;
      target_value: string;
    },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
  DeleteFilterRule(
    req: { mailbox_id: string; rule_id: string },
    md: grpc.Metadata,
    cb: (err: grpc.ServiceError | null) => void,
  ): void;
}

export async function saveSignatureAction(params: {
  id?: string;
  mailboxId: string;
  name: string;
  htmlBody: string;
  textBody: string;
  isDefault: boolean;
}): Promise<{ error?: string }> {
  const token = await getSessionToken();
  if (!token) return { error: "Sesi tidak valid" };
  const client = getDkamailServiceClient<GrpcSettingsClient>(
    "mailboxes/mailboxes.proto",
    "mailboxes",
    "MailboxService",
  );
  const err = await new Promise<grpc.ServiceError | null>((resolve) => {
    client.SaveSignature(
      {
        id: params.id ?? "",
        mailbox_id: params.mailboxId,
        name: params.name,
        html_body: params.htmlBody,
        text_body: params.textBody,
        is_default: params.isDefault,
      },
      createAuthMetadata(token),
      (e) => resolve(e),
    );
  });
  if (err) return { error: err.details || err.message };
  revalidatePath("/mail/settings/general");
  return {};
}

export async function deleteSignatureAction(mailboxId: string, signatureId: string): Promise<void> {
  const token = await getSessionToken();
  if (!token) return;
  const client = getDkamailServiceClient<GrpcSettingsClient>(
    "mailboxes/mailboxes.proto",
    "mailboxes",
    "MailboxService",
  );
  await new Promise<void>((resolve) => {
    client.DeleteSignature(
      { mailbox_id: mailboxId, signature_id: signatureId },
      createAuthMetadata(token),
      () => resolve(),
    );
  });
  revalidatePath("/mail/settings/general");
}

export async function deleteAppPasswordAction(mailboxId: string, id: string): Promise<void> {
  const token = await getSessionToken();
  if (!token) return;
  const client = getDkamailServiceClient<GrpcSettingsClient>(
    "mailboxes/mailboxes.proto",
    "mailboxes",
    "MailboxService",
  );
  await new Promise<void>((resolve) => {
    client.DeleteAppPassword(
      { mailbox_id: mailboxId, app_password_id: id },
      createAuthMetadata(token),
      () => resolve(),
    );
  });
  revalidatePath("/mail/settings/app-passwords");
}

export async function createFolderAction(
  mailboxId: string,
  name: string,
  color = "",
): Promise<{ error?: string }> {
  const token = await getSessionToken();
  if (!token) return { error: "Sesi tidak valid" };
  const client = getDkamailServiceClient<GrpcFolderActionClient>(
    "messages/messages.proto",
    "messages",
    "MessageService",
  );
  const err = await new Promise<grpc.ServiceError | null>((resolve) => {
    client.CreateFolder(
      { mailbox_id: mailboxId, name, color },
      createAuthMetadata(token),
      (e) => resolve(e),
    );
  });
  if (err) return { error: err.details || err.message };
  revalidatePath("/mail/settings/labels");
  revalidatePath("/mail/folders/inbox");
  return {};
}

export async function deleteFolderAction(mailboxId: string, folderId: string): Promise<void> {
  const token = await getSessionToken();
  if (!token) return;
  const client = getDkamailServiceClient<GrpcFolderActionClient>(
    "messages/messages.proto",
    "messages",
    "MessageService",
  );
  await new Promise<void>((resolve) => {
    client.DeleteFolder(
      { mailbox_id: mailboxId, folder_id: folderId },
      createAuthMetadata(token),
      () => resolve(),
    );
  });
  revalidatePath("/mail/settings/labels");
  revalidatePath("/mail/folders/inbox");
}

export async function createFilterRuleAction(params: {
  mailboxId: string;
  name: string;
  fieldName: string;
  operator: string;
  matchValue: string;
  actionType: string;
  targetValue?: string;
}): Promise<{ error?: string }> {
  const token = await getSessionToken();
  if (!token) return { error: "Sesi tidak valid" };
  const client = getDkamailServiceClient<GrpcFilterActionClient>(
    "mailboxes/mailboxes.proto",
    "mailboxes",
    "MailboxService",
  );
  const err = await new Promise<grpc.ServiceError | null>((resolve) => {
    client.CreateFilterRule(
      {
        mailbox_id: params.mailboxId,
        name: params.name,
        field_name: params.fieldName,
        operator: params.operator,
        match_value: params.matchValue,
        action_type: params.actionType,
        target_value: params.targetValue ?? "",
      },
      createAuthMetadata(token),
      (e) => resolve(e),
    );
  });
  if (err) return { error: err.details || err.message };
  revalidatePath("/mail/settings/filters");
  return {};
}

export async function deleteFilterRuleAction(mailboxId: string, ruleId: string): Promise<void> {
  const token = await getSessionToken();
  if (!token) return;
  const client = getDkamailServiceClient<GrpcFilterActionClient>(
    "mailboxes/mailboxes.proto",
    "mailboxes",
    "MailboxService",
  );
  await new Promise<void>((resolve) => {
    client.DeleteFilterRule(
      { mailbox_id: mailboxId, rule_id: ruleId },
      createAuthMetadata(token),
      () => resolve(),
    );
  });
  revalidatePath("/mail/settings/filters");
}
