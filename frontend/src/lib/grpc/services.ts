import path from "path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { getGrpcAddress } from "./client";

const PROTO_ROOT =
  process.env.PROTO_DIR ?? path.resolve(process.cwd(), "../backend/proto");

const loaderCache = new Map<string, grpc.GrpcObject>();

export function loadProtoPackage(relativeProtoPath: string): grpc.GrpcObject {
  const cached = loaderCache.get(relativeProtoPath);
  if (cached) {
    return cached;
  }

  const fullPath = path.join(PROTO_ROOT, relativeProtoPath);
  const packageDefinition = protoLoader.loadSync(fullPath, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
    includeDirs: [PROTO_ROOT],
  });

  const grpcObject = grpc.loadPackageDefinition(packageDefinition);
  loaderCache.set(relativeProtoPath, grpcObject);
  return grpcObject;
}

export function createGrpcClient<T extends grpc.Client>(
  ServiceConstructor: new (
    address: string,
    credentials: grpc.ChannelCredentials,
  ) => T,
): T {
  return new ServiceConstructor(
    getGrpcAddress(),
    grpc.credentials.createInsecure(),
  );
}
