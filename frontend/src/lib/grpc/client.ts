import * as grpc from "@grpc/grpc-js";

const GRPC_BACKEND_URL = process.env.GRPC_BACKEND_URL ?? "127.0.0.1:50051";

let sharedChannel: grpc.Channel | null = null;

export function getGrpcChannel(): grpc.Channel {
  if (
    !sharedChannel ||
    sharedChannel.getConnectivityState(false) === grpc.connectivityState.SHUTDOWN
  ) {
    sharedChannel = new grpc.Channel(
      GRPC_BACKEND_URL,
      grpc.credentials.createInsecure(),
      {
        "grpc.keepalive_time_ms": 30_000,
        "grpc.keepalive_timeout_ms": 5_000,
      },
    );
  }
  return sharedChannel;
}

export function getGrpcAddress(): string {
  return GRPC_BACKEND_URL;
}

export function probeGrpcChannelReady(timeoutMs = 3000): Promise<boolean> {
  const channel = getGrpcChannel();
  const state = channel.getConnectivityState(true);
  if (state === grpc.connectivityState.READY) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const deadline = new Date(Date.now() + timeoutMs);
    channel.watchConnectivityState(state, deadline, (err) => {
      resolve(!err);
    });
  });
}

export function createAuthMetadata(token?: string): grpc.Metadata {
  const metadata = new grpc.Metadata();
  if (token) {
    metadata.set("authorization", `Bearer ${token}`);
  }
  return metadata;
}
